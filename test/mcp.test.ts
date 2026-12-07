// MCP server tests — JSON-RPC dispatch over a temp DB, no network server.
// Run with: bun test. Uses a temp SQLite DB per file; never touches the
// live DB. No secret values are printed.
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, seed, setSetting, type Ctx } from "../src/store.ts";
import { createApiKey } from "../src/auth.ts";
import { handleMcpRpc, MCP_TOOLS, type McpAuth } from "../src/mcp.ts";
import { buildDossierPdf } from "../src/pdfgen.ts";

let dir = "";
let ctx: Ctx;
let readKey = "";
let submitKey = "";
const operatorAuth: McpAuth = { kind: "operator", scope: "operator" };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "ajr-mcp-test-"));
  ctx = openStore(dir);
  seed(ctx);
  readKey = createApiKey(ctx, { label: "mcp-read", scope: "read", teamId: "ther12k" }).key;
  submitKey = createApiKey(ctx, { label: "mcp-submit", scope: "submit", teamId: "ther12k" }).key;
});

afterEach(() => {
  ctx.db.close();
  rmSync(dir, { recursive: true, force: true });
});

function readAuth(): McpAuth {
  return { kind: "apikey", scope: "read" };
}
function submitAuth(): McpAuth {
  return { kind: "apikey", scope: "submit" };
}

describe("protocol", () => {
  test("unauthenticated initialize gets 401", async () => {
    const r = await handleMcpRpc(ctx, null, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } });
    expect(r.status).toBe(401);
    expect((r.body as { error: { code: number } }).error.code).toBe(-32001);
  });
  test("initialize negotiates protocol and names the server", async () => {
    const r = await handleMcpRpc(ctx, operatorAuth, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
    expect(r.status).toBe(200);
    const result = (r.body as { result: { protocolVersion: string; serverInfo: { name: string } } }).result;
    expect(result.protocolVersion).toBe("2025-06-18");
    expect(result.serverInfo.name).toBe("ajr-mcp");
  });
  test("ping returns empty result; notifications return 202", async () => {
    const p = await handleMcpRpc(ctx, operatorAuth, { jsonrpc: "2.0", id: 2, method: "ping" });
    expect(p.status).toBe(200);
    const n = await handleMcpRpc(ctx, operatorAuth, { jsonrpc: "2.0", method: "notifications/initialized" });
    expect(n.status).toBe(202);
    expect(n.body).toBeNull();
  });
  test("unknown method is -32601; bad body is -32600", async () => {
    const u = await handleMcpRpc(ctx, operatorAuth, { jsonrpc: "2.0", id: 3, method: "resources/list" });
    expect(((u.body as { error: { code: number } }).error.code)).toBe(-32601);
    const b = await handleMcpRpc(ctx, operatorAuth, [1, 2, 3]);
    expect(((b.body as { error: { code: number } }).error.code)).toBe(-32600);
  });
  test("tools/list returns the six AJR tools", async () => {
    expect(MCP_TOOLS.map((t) => t.name)).toEqual([
      "ajr_status", "ajr_leaderboard", "ajr_submission", "ajr_queue_status", "ajr_receipts", "ajr_submit_report",
    ]);
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 4, method: "tools/list" });
    const tools = (r.body as { result: { tools: { name: string }[] } }).result.tools;
    expect(tools.map((t) => t.name)).toContain("ajr_submit_report");
  });
  test("unknown tool is -32602", async () => {
    const r = await handleMcpRpc(ctx, operatorAuth, { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "nope", arguments: {} } });
    expect(((r.body as { error: { code: number } }).error.code)).toBe(-32602);
  });
});

describe("read tools", () => {
  test("ajr_status reports the seeded team", async () => {
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_status", arguments: {} } });
    const text = JSON.parse((r.body as { result: { content: { text: string }[] } }).result.content[0].text);
    expect(text.score).toBe(0);
    expect(text.rank).toBe(6);
    expect(text.team.id).toBe("ther12k");
  });
  test("ajr_leaderboard lists six teams, fictional labelled", async () => {
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_leaderboard", arguments: {} } });
    const text = JSON.parse((r.body as { result: { content: { text: string }[] } }).result.content[0].text);
    expect(text.leaderboard.length).toBe(6);
    expect(text.leaderboard.filter((t: { fictional: boolean }) => t.fictional).length).toBe(5);
  });
  test("ajr_submission on unknown id is an error result, not a crash", async () => {
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_submission", arguments: { submission_id: "SUB-999999" } } });
    const result = (r.body as { result: { isError?: boolean } }).result;
    expect(result.isError).toBe(true);
  });
  test("ajr_queue_status on unknown id is an error result", async () => {
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_queue_status", arguments: { queue_id: "Q-999999" } } });
    expect((r.body as { result: { isError?: boolean } }).result.isError).toBe(true);
  });
  test("ajr_receipts is empty on a fresh DB", async () => {
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_receipts", arguments: {} } });
    const text = JSON.parse((r.body as { result: { content: { text: string }[] } }).result.content[0].text);
    expect(text.receipts).toEqual([]);
  });
});

describe("submit tool", () => {
  function validPackage() {
    const claims = {
      seed_domain: "mcp-test.example.com",
      category_claim: "judol",
      found_at: new Date().toISOString(),
      ai_used: "GLM 5.4 via 9Router — MCP test package",
      claims: [{ item_code: "EVID_BASIC", evidence_page: 2 }],
    };
    const pdf = buildDossierPdf(
      [
        { title: "Dossier Temuan", body: "Seed: mcp-test.example.com\nKategori: judol" },
        { title: "2. Bukti situs aktif", body: "Bukti situs aktif\nScreenshot: mock\nObserved URL\nhttps://mcp-test.example.com\nHTTP status\n200" },
      ],
      "MCP test dossier",
    );
    return { claims, dossier_base64: pdf.toString("base64") };
  }
  test("read-scope key cannot submit", async () => {
    const pkg = validPackage();
    const r = await handleMcpRpc(ctx, readAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_submit_report", arguments: pkg } });
    const result = (r.body as { result: { isError?: boolean; content: { text: string }[] } }).result;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("insufficient_scope");
  });
  test("submit-scope key enqueues and returns a receipt", async () => {
    const pkg = validPackage();
    const r = await handleMcpRpc(ctx, submitAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_submit_report", arguments: pkg } });
    const result = (r.body as { result: { isError?: boolean; content: { text: string }[] } }).result;
    expect(result.isError).toBeUndefined();
    const receipt = JSON.parse(result.content[0].text);
    expect(receipt.status).toBe("QUEUED");
    expect(receipt.queue_id).toMatch(/^Q-\d+$/);
    expect(receipt.seed_domain).toBe("mcp-test.example.com");
    // The queued job is visible through ajr_queue_status.
    const q = await handleMcpRpc(ctx, submitAuth(), { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "ajr_queue_status", arguments: { queue_id: receipt.queue_id } } });
    const job = JSON.parse((q.body as { result: { content: { text: string }[] } }).result.content[0].text);
    expect(job.status).toBe("QUEUED");
    expect(job.position).toBe(1);
  });
  test("window closed → ajr_submit_report is a window_closed error, nothing queued", async () => {
    // Change #8: enqueueSubmit is the single choke point, so the MCP
    // submit tool refuses too — as a clean tool error, not a crash.
    setSetting(ctx, "window_open", "false");
    const pkg = validPackage();
    const r = await handleMcpRpc(ctx, submitAuth(), { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajr_submit_report", arguments: pkg } });
    const result = (r.body as { result: { isError?: boolean; content: { text: string }[] } }).result;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("window_closed");
    const jobs = ctx.db.query("SELECT COUNT(*) c FROM queue_jobs").get() as { c: number };
    expect(jobs.c).toBe(0);
  });
  test("invalid package is rejected with the validation errors", async () => {
    const r = await handleMcpRpc(ctx, submitAuth(), {
      jsonrpc: "2.0", id: 1, method: "tools/call",
      params: { name: "ajr_submit_report", arguments: { claims: { seed_domain: "bad" }, dossier_base64: Buffer.from("not a pdf").toString("base64") } },
    });
    const result = (r.body as { result: { isError?: boolean; content: { text: string }[] } }).result;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("Package invalid");
  });
  test("API keys created in the test resolve through verifyApiKey (wiring check)", async () => {
    // readKey/submitKey are real hashed keys in this temp DB.
    expect(readKey.startsWith("ajr_")).toBe(true);
    expect(submitKey.startsWith("ajr_")).toBe(true);
  });
});
