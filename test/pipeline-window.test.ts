// Pipeline window-gate tests (change #8) — the evidence-jobs pipeline
// chains into enqueueSubmit directly, bypassing the HTTP intake gate.
// enqueueSubmit is now the single choke point: when the window is closed,
// every enqueue path refuses with window_closed and nothing is queued.
// Run with: bun test. The E2E part spawns the real server on a temp port
// with a temp DATA_DIR and a throwaway token; the open-pipeline case does
// one real fetch to https://example.com (the pipeline's verify step).
// No secret values are printed.
import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import { mkdtempSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openStore, seed, setSetting, type Ctx } from "../src/store.ts";
import { enqueueSubmit, WindowClosedError } from "../src/queue.ts";
import { buildTestPdf } from "./validate.test.ts";

const TEST_PORT = 3194;
const TEST_TOKEN = "sim-test-pipeline-window";
let serverProc: ReturnType<typeof Bun.spawn> | null = null;
let serverDir = "";
const baseUrl = `http://127.0.0.1:${TEST_PORT}`;
const auth = { Authorization: `Bearer ${TEST_TOKEN}` };

function pkg() {
  const claims = {
    seed_domain: "ajrtest.example",
    category_claim: "judol",
    found_at: new Date().toISOString(),
    ai_used: "GLM 5.4 via 9Router — pipeline window test",
    claims: [
      { item_code: "EVID_BASIC", evidence_page: 2 },
      { item_code: "EVID_KEYWORD", evidence_page: 3 },
    ],
  };
  const dossierBuf = buildTestPdf([
    { text: "cover", image: false },
    { text: "Bukti situs aktif http status 200", image: true },
    { text: "slot gacor judi online", image: true },
  ]);
  return {
    claimsBuf: Buffer.from(JSON.stringify(claims)),
    dossierBuf,
    claimsName: "claims.json",
    dossierName: "dossier.pdf",
  };
}

describe("enqueueSubmit is the choke point", () => {
  test("closed → throws WindowClosedError, writes nothing, queues nothing", () => {
    const dir = mkdtempSync(join(tmpdir(), "ajr-enqueue-closed-"));
    try {
      const ctx: Ctx = openStore(dir);
      seed(ctx);
      setSetting(ctx, "window_open", "false");
      expect(() => enqueueSubmit(ctx, pkg(), "ther12k", false, false)).toThrow(WindowClosedError);
      try {
        enqueueSubmit(ctx, pkg(), "ther12k", false, false);
      } catch (e) {
        expect((e as { code?: string }).code).toBe("window_closed");
        expect(String(e)).toContain("sudah ditutup");
      }
      const jobs = ctx.db.query("SELECT COUNT(*) c FROM queue_jobs").get() as { c: number };
      expect(jobs.c).toBe(0);
      const files = existsSync(ctx.filesDir) ? readdirSync(ctx.filesDir) : [];
      expect(files).toHaveLength(0);
      ctx.db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("open → enqueues normally", () => {
    const dir = mkdtempSync(join(tmpdir(), "ajr-enqueue-open-"));
    try {
      const ctx: Ctx = openStore(dir);
      seed(ctx);
      const receipt = enqueueSubmit(ctx, pkg(), "ther12k", false, false);
      expect(receipt.status).toBe("QUEUED");
      expect(receipt.queue_id).toMatch(/^Q-\d+$/);
      const jobs = ctx.db.query("SELECT COUNT(*) c FROM queue_jobs").get() as { c: number };
      expect(jobs.c).toBe(1);
      ctx.db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

async function waitReady(): Promise<boolean> {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${baseUrl}/`, { signal: AbortSignal.timeout(2000) });
      if (r.status === 200) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function setWindow(open: boolean) {
  const r = await fetch(`${baseUrl}/api/v1/admin/window/${open ? "open" : "close"}`, {
    method: "POST",
    headers: auth,
  });
  expect(r.status).toBe(200);
  expect(((await r.json()) as Record<string, unknown>).window_open).toBe(open);
}

async function createEvidenceJob(seedDomain: string): Promise<string> {
  const r = await fetch(`${baseUrl}/api/v1/evidence-jobs`, {
    method: "POST",
    headers: { ...auth, "Content-Type": "application/json" },
    body: JSON.stringify({ seed_domain: seedDomain }),
  });
  expect(r.status).toBe(202);
  const body = (await r.json()) as Record<string, any>;
  expect(body.job_id).toBeTruthy();
  return String(body.job_id);
}

async function getEvidenceJob(id: string): Promise<Record<string, any>> {
  return (await (
    await fetch(`${baseUrl}/api/v1/evidence-jobs/${id}`, { headers: auth })
  ).json()) as Record<string, any>;
}

async function getQueueJob(id: string): Promise<Record<string, any>> {
  return (await (
    await fetch(`${baseUrl}/api/v1/queue/${id}`, { headers: auth })
  ).json()) as Record<string, any>;
}

async function submissionsList(): Promise<any[]> {
  const body = (await (
    await fetch(`${baseUrl}/api/v1/submissions`, { headers: auth })
  ).json()) as Record<string, any>;
  return body.submissions as any[];
}

async function submissionsUsed(): Promise<number> {
  const me = (await (
    await fetch(`${baseUrl}/api/v1/teams/me`, { headers: auth })
  ).json()) as Record<string, any>;
  return me.submissions_used as number;
}

async function auditHas(action: string): Promise<boolean> {
  const body = (await (
    await fetch(`${baseUrl}/api/v1/audit-events`, { headers: auth })
  ).json()) as Record<string, any>;
  return (body.events as any[]).some((e) => e.action === action);
}

beforeAll(async () => {
  serverDir = mkdtempSync(join(tmpdir(), "ajr-pipeline-window-server-"));
  serverProc = Bun.spawn(["bun", "run", "src/server.ts"], {
    cwd: join(import.meta.dir, ".."),
    env: { ...process.env, PORT: String(TEST_PORT), DATA_DIR: serverDir, SIM_API_TOKEN: TEST_TOKEN },
    stdout: "ignore",
    stderr: "ignore",
  });
  expect(await waitReady()).toBe(true);
});

afterAll(() => {
  serverProc?.kill();
  serverProc = null;
  rmSync(serverDir, { recursive: true, force: true });
});

describe("pipeline window gate (E2E)", () => {
  test("closed pipeline job → FAILED with window_closed, nothing enqueued", async () => {
    await setWindow(false);
    expect(await submissionsUsed()).toBe(0);
    const jobId = await createEvidenceJob("ajrtest.example");
    // The worker picks the job up within ~1 s and must fail it fast —
    // the verify fetch must NOT run (no network, no delay).
    let ev: Record<string, any> = {};
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      ev = await getEvidenceJob(jobId);
      if (ev.status === "failed") break;
      await new Promise((r) => setTimeout(r, 300));
    }
    expect(ev.status).toBe("failed");
    expect(JSON.parse(String(ev.result_json))).toMatchObject({ code: "window_closed" });
    const q = await getQueueJob(jobId);
    expect(q.status).toBe("FAILED");
    expect(JSON.parse(String(q.error_json))).toMatchObject({ code: "window_closed" });
    expect(await auditHas("pipeline.window_closed")).toBe(true);
    // Nothing queued, no score change.
    expect(await submissionsList()).toHaveLength(0);
    expect(await submissionsUsed()).toBe(0);
  });

  test("open pipeline job → verify + chain + score, subs 1", async () => {
    await setWindow(true);
    const jobId = await createEvidenceJob("example.com");
    // Verify does a real fetch to example.com; then the chained submit
    // goes through the queue worker (gap 5 s) before it scores.
    let ev: Record<string, any> = {};
    let deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      ev = await getEvidenceJob(jobId);
      if (ev.status === "done") break;
      expect(ev.status).not.toBe("failed");
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(ev.status).toBe("done");
    let list: any[] = [];
    deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      list = await submissionsList();
      if (list.length >= 1) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list[0].seed_domain).toBe("example.com");
    expect(await submissionsUsed()).toBe(1);
  });
});
