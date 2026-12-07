// AJR MCP server — second service in the same repo (Rizky's direction:
// one repo, several services, deployed separately). Exposes AJR over
// Streamable HTTP (POST /mcp, JSON-RPC 2.0), authenticated by API key
// (Bearer ajr_...) or the operator token — same auth as /api/v1.
// Runs standalone: `bun run src/mcp.ts` (default port 3001).
//
// Shares the same SQLite file as the main server (WAL mode). It does NOT
// start the queue worker — judging/scoring stays with the main server, so
// a submit here only enqueues and the main worker processes it.
// The read model (leaderboardRows / submissionsList) mirrors server.ts and
// is duplicated here on purpose: server.ts listens on import, so it cannot
// be imported. Pure handlers take ctx as a parameter so tests can import
// this module without starting a server (startup runs only under
// `import.meta.main`).

import { Elysia } from "elysia";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { openStore, seed, getSetting, teamTotal, teamSubmissionCount, teamClusterCount, type Ctx } from "./store.ts";
import { verifyApiKey, type ApiScope } from "./auth.ts";
import { validatePackage, enqueueSubmit, queuePosition, gapWaitSeconds, WindowClosedError, WINDOW_CLOSED_MESSAGE } from "./queue.ts";

const TEAM_ID = "ther12k";
const FICTIONAL_SCORES: Record<string, number> = {
  "tim-fiksi-01": 132.4,
  "tim-fiksi-02": 121.0,
  "tim-fiksi-03": 98.5,
  "tim-fiksi-04": 76.2,
  "tim-fiksi-05": 54.0,
};

export const MCP_PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26"];
export const MCP_SERVER_INFO = { name: "ajr-mcp", version: "0.1.0" };

// ---------- read model (mirrors server.ts) ----------
function leaderboardRows(ctx: Ctx) {
  const rows: { team: string; score: number; submissions: number; clusters: number; fictional: boolean; pending: number }[] = [];
  const teams = ctx.db.query("SELECT id, name, status FROM teams").all() as { id: string; name: string; status: string }[];
  for (const t of teams) {
    if (t.status === "fictional") {
      rows.push({ team: t.name, score: FICTIONAL_SCORES[t.id] ?? 0, submissions: 20 + t.id.charCodeAt(9) % 8, clusters: 12, fictional: true, pending: 0 });
    } else {
      const held = ctx.db.query(
        "SELECT COUNT(*) c FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? AND c.verdict = 'DITAHAN'",
      ).get(t.id) as { c: number };
      rows.push({
        team: t.name,
        score: teamTotal(ctx, t.id),
        submissions: teamSubmissionCount(ctx, t.id),
        clusters: teamClusterCount(ctx, t.id),
        fictional: false,
        pending: held.c,
      });
    }
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

function submissionsList(ctx: Ctx, teamId: string) {
  return ctx.db
    .query("SELECT * FROM submissions WHERE team_id = ? ORDER BY accepted_at DESC, submitted_at DESC")
    .all(teamId) as Record<string, unknown>[];
}

// ---------- auth ----------
export interface McpAuth {
  kind: "operator" | "apikey";
  scope: ApiScope | "operator";
}

export function authenticateMcp(ctx: Ctx, operatorToken: string, req: Request): McpAuth | null {
  const h = req.headers.get("authorization") ?? "";
  if (h === `Bearer ${operatorToken}`) return { kind: "operator", scope: "operator" };
  if (h.startsWith("Bearer ")) {
    const v = verifyApiKey(ctx, h.slice("Bearer ".length));
    if (v.ok) return { kind: "apikey", scope: v.meta.scope };
  }
  return null;
}

// ---------- tools ----------
export const MCP_TOOLS = [
  {
    name: "ajr_status",
    description: "Team status: score, rank, submissions used, clusters, gap wait, window close.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ajr_leaderboard",
    description: "Leaderboard rows (score, submissions, clusters, held claims). Fictional teams are labelled.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ajr_submission",
    description: "One submission with its per-claim verdicts.",
    inputSchema: { type: "object", properties: { submission_id: { type: "string" } }, required: ["submission_id"] },
  },
  {
    name: "ajr_queue_status",
    description: "Queue job status with live position and ETA.",
    inputSchema: { type: "object", properties: { queue_id: { type: "string" } }, required: ["queue_id"] },
  },
  {
    name: "ajr_receipts",
    description: "Accepted submissions (receipts).",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "ajr_submit_report",
    description: "Submit a report: claims JSON object + dossier PDF (base64). Returns a 202-style queue receipt; judging/scoring runs async on the main server. Requires submit scope.",
    inputSchema: {
      type: "object",
      properties: {
        claims: { type: "object" },
        dossier_base64: { type: "string" },
        combined: { type: "boolean" },
      },
      required: ["claims", "dossier_base64"],
    },
  },
];

function toolText(data: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function toolError(message: string) {
  return { content: [{ type: "text", text: message }], isError: true };
}

async function callTool(ctx: Ctx, auth: McpAuth, name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const needsSubmit = name === "ajr_submit_report";
  if (needsSubmit && auth.kind === "apikey" && auth.scope === "read") {
    return toolError("insufficient_scope: this API key is read-only; use a submit-scope key or the operator token.");
  }
  switch (name) {
    case "ajr_status": {
      const team = ctx.db.query("SELECT * FROM teams WHERE id = ?").get(TEAM_ID) as Record<string, unknown>;
      return toolText({
        team,
        score: teamTotal(ctx, TEAM_ID),
        rank: leaderboardRows(ctx).findIndex((r) => r.team === "ther12k") + 1,
        submissions_used: teamSubmissionCount(ctx, TEAM_ID),
        clusters_counted: teamClusterCount(ctx, TEAM_ID),
        gap_wait_seconds: gapWaitSeconds(ctx, TEAM_ID),
        window_close_at: getSetting(ctx, "window_close_at", ""),
      });
    }
    case "ajr_leaderboard":
      return toolText({ leaderboard: leaderboardRows(ctx) });
    case "ajr_submission": {
      const id = String(args.submission_id ?? "");
      if (!id) return toolError("submission_id is required.");
      const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | null;
      if (!sub) return toolError(`Submission not found: ${id}`);
      const claims = ctx.db.query("SELECT * FROM claims WHERE submission_id = ? ORDER BY rowid").all(id);
      return toolText({ ...sub, claims });
    }
    case "ajr_queue_status": {
      const id = String(args.queue_id ?? "");
      if (!id) return toolError("queue_id is required.");
      const job = ctx.db.query("SELECT * FROM queue_jobs WHERE id = ?").get(id) as Record<string, unknown> | null;
      if (!job) return toolError(`Queue job not found: ${id}`);
      const pos = job.status === "QUEUED" ? queuePosition(ctx, id) : { position: 0, etaSeconds: 0 };
      return toolText({ ...job, position: pos.position, eta_seconds: pos.etaSeconds });
    }
    case "ajr_receipts":
      return toolText({ receipts: submissionsList(ctx, TEAM_ID).filter((s) => s.accepted_at) });
    case "ajr_submit_report": {
      if (!args.claims || typeof args.claims !== "object" || typeof args.dossier_base64 !== "string") {
        return toolError("claims (object) and dossier_base64 (string) are required.");
      }
      const claimsBuf = Buffer.from(JSON.stringify(args.claims));
      const dossierBuf = Buffer.from(args.dossier_base64, "base64");
      const combined = args.combined === true;
      const v = validatePackage({ claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, combined);
      if (!v.ok) return toolError(`Package invalid: ${v.errors.join("; ")}`);
      let receipt;
      try {
        receipt = enqueueSubmit(
          ctx,
          { claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" },
          TEAM_ID, combined, false,
        );
      } catch (e) {
        // Window gate (change #8): enqueueSubmit is the single choke point —
        // a closed window must answer with a clean tool error, not a 500.
        if (e instanceof WindowClosedError) return toolError(`window_closed: ${WINDOW_CLOSED_MESSAGE}`);
        throw e;
      }
      return toolText({ ...receipt, message: "Accepted into the queue. Judging/scoring runs async — check ajr_queue_status." });
    }
    default:
      return toolError(`Unknown tool: ${name}`);
  }
}

// ---------- JSON-RPC ----------

export interface RpcResult {
  status: number;
  body: unknown;
}

function rpcError(id: unknown, code: number, message: string): RpcResult {
  return { status: 200, body: { jsonrpc: "2.0", id: id ?? null, error: { code, message } } };
}

export async function handleMcpRpc(ctx: Ctx, auth: McpAuth | null, body: unknown): Promise<RpcResult> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return rpcError(null, -32600, "Invalid Request: expected a single JSON-RPC object.");
  }
  const req = body as { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
  const isNotification = req.id === undefined;
  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return rpcError(req.id, -32600, "Invalid Request.");
  }
  if (!auth) {
    if (isNotification) return { status: 202, body: null };
    return { status: 401, body: { jsonrpc: "2.0", id: req.id ?? null, error: { code: -32001, message: "unauthorized: Bearer API key (ajr_...) or operator token required." } } };
  }
  const ok = (result: unknown): RpcResult =>
    isNotification ? { status: 202, body: null } : { status: 200, body: { jsonrpc: "2.0", id: req.id, result } };
  switch (req.method) {
    case "initialize": {
      const asked = (req.params?.protocolVersion as string | undefined) ?? "";
      return ok({
        protocolVersion: MCP_PROTOCOLS.includes(asked) ? asked : MCP_PROTOCOLS[0],
        capabilities: { tools: {} },
        serverInfo: MCP_SERVER_INFO,
      });
    }
    case "notifications/initialized":
    case "notifications/cancelled":
      return { status: 202, body: null };
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: MCP_TOOLS });
    case "tools/call": {
      const p = (req.params ?? {}) as { name?: string; arguments?: Record<string, unknown> };
      if (!p.name) return rpcError(req.id, -32602, "tools/call requires params.name.");
      const tool = MCP_TOOLS.find((t) => t.name === p.name);
      if (!tool) return rpcError(req.id, -32602, `Unknown tool: ${p.name}`);
      const result = await callTool(ctx, auth, p.name, p.arguments ?? {});
      return ok(result);
    }
    default:
      return rpcError(req.id, -32601, `Method not found: ${req.method}`);
  }
}

// ---------- HTTP transport (Streamable HTTP) — runs only as entry point ----------
if (import.meta.main) {
  const PORT = parseInt(process.env.MCP_PORT ?? "3001", 10);
  const DATA_DIR = process.env.DATA_DIR ?? join(import.meta.dir, "..", "data");
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(join(DATA_DIR, "files"), { recursive: true });
  const mcpCtx = openStore(DATA_DIR);
  seed(mcpCtx);

  // Operator token: same source as the main server (env, else the stored
  // setting). Never generate a new one here — it must match the main server.
  const OPERATOR_TOKEN = process.env.SIM_API_TOKEN ?? getSetting(mcpCtx, "api_token", "");
  if (!OPERATOR_TOKEN) {
    console.error("[mcp] FATAL: no operator token (SIM_API_TOKEN env or stored api_token setting). Start the main server first.");
    process.exit(1);
  }

  const app = new Elysia()
    .post("/mcp", async ({ request }) => {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error." } }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const auth = authenticateMcp(mcpCtx, OPERATOR_TOKEN, request);
      const r = await handleMcpRpc(mcpCtx, auth, body);
      if (r.status === 202) return new Response(null, { status: 202 });
      return new Response(JSON.stringify(r.body), { status: r.status, headers: { "content-type": "application/json" } });
    })
    .get("/mcp", () =>
      new Response(JSON.stringify({ error: "method_not_allowed", message: "AJR MCP is Streamable HTTP: POST JSON-RPC to /mcp." }), {
        status: 405,
        headers: { "content-type": "application/json" },
      }),
    )
    .get("/", () =>
      new Response(JSON.stringify({ service: "ajr-mcp", version: MCP_SERVER_INFO.version, tools: MCP_TOOLS.map((t) => t.name), endpoint: "/mcp" }), {
        headers: { "content-type": "application/json" },
      }),
    )
    .listen({ hostname: "0.0.0.0", port: PORT });

  console.log(`[mcp] AJR MCP server listening on :${PORT} (data: ${DATA_DIR}) — tools: ${MCP_TOOLS.map((t) => t.name).join(", ")}`);
  void app;
}
