// Window gate tests — intake rejects when the submission window is closed,
// validate (preview-only) and reads stay open. Run with: bun test. Temp
// DBs only; the endpoint tests spawn the real server on a temp port with a
// temp DATA_DIR and a throwaway token. No secret values are printed.
import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildTestPdf } from "./validate.test.ts";

const TEST_PORT = 3193;
const TEST_TOKEN = "sim-test-window";
let serverProc: ReturnType<typeof Bun.spawn> | null = null;
let serverDir = "";
const baseUrl = `http://127.0.0.1:${TEST_PORT}`;
const auth = { Authorization: `Bearer ${TEST_TOKEN}` };

function validClaims() {
  return {
    seed_domain: "ajrtest.example",
    category_claim: "judol",
    found_at: new Date().toISOString(),
    ai_used: "GLM 5.4 via 9Router — test package",
    claims: [
      { item_code: "EVID_BASIC", evidence_page: 2 },
      { item_code: "EVID_KEYWORD", evidence_page: 3 },
    ],
  };
}

function imgDossierB64(): string {
  // Pages 2-3 carry an Image XObject each, so the pre-submit checker counts
  // both claims (preview 2) instead of zeroing them as no-image.
  return buildTestPdf([
    { text: "cover", image: false },
    { text: "Bukti situs aktif http status 200", image: true },
    { text: "slot gacor judi online", image: true },
  ]).toString("base64");
}

function submitBody() {
  return JSON.stringify({ claims: validClaims(), dossier_base64: imgDossierB64() });
}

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

async function submissionsUsed(): Promise<number> {
  const me = (await (
    await fetch(`${baseUrl}/api/v1/teams/me`, { headers: auth })
  ).json()) as Record<string, any>;
  return me.submissions_used as number;
}

async function submissionsList(): Promise<any[]> {
  const body = (await (
    await fetch(`${baseUrl}/api/v1/submissions`, { headers: auth })
  ).json()) as Record<string, any>;
  return body.submissions as any[];
}

beforeAll(async () => {
  serverDir = mkdtempSync(join(tmpdir(), "ajr-window-server-"));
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

describe("window gate", () => {
  test("closed submit → 422 window_closed, nothing queued", async () => {
    await setWindow(false);
    expect(await submissionsUsed()).toBe(0);
    expect(await submissionsList()).toHaveLength(0);
    const r = await fetch(`${baseUrl}/api/v1/submissions`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: submitBody(),
    });
    expect(r.status).toBe(422);
    const body = (await r.json()) as Record<string, any>;
    expect(body.error).toBe("window_closed");
    expect(body.message).toMatch(/sudah ditutup/);
    // Nothing queued, no score change, no gap spent.
    expect(await submissionsList()).toHaveLength(0);
    expect(await submissionsUsed()).toBe(0);
  });

  test("closed update → 422 window_closed before any lookup", async () => {
    const r = await fetch(`${baseUrl}/api/v1/submissions/does-not-exist/update`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: submitBody(),
    });
    expect(r.status).toBe(422);
    const body = (await r.json()) as Record<string, any>;
    expect(body.error).toBe("window_closed");
  });

  test("validate still works when closed (preview only, queues nothing)", async () => {
    const r = await fetch(`${baseUrl}/api/v1/submissions/validate`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: submitBody(),
    });
    expect(r.status).toBe(200);
    const body = (await r.json()) as Record<string, any>;
    expect(body.queued).toBe(false);
    expect(body.validation.preview_score).toBe(2);
    expect(await submissionsList()).toHaveLength(0);
    expect(await submissionsUsed()).toBe(0);
  });

  test("reads still work when closed", async () => {
    expect((await fetch(`${baseUrl}/`)).status).toBe(200);
    expect((await fetch(`${baseUrl}/api/v1/teams/me`, { headers: auth })).status).toBe(200);
    expect((await fetch(`${baseUrl}/api/v1/leaderboard`, { headers: auth })).status).toBe(200);
  });

  test("reopen → submit 202 again", async () => {
    await setWindow(true);
    const r = await fetch(`${baseUrl}/api/v1/submissions`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: submitBody(),
    });
    expect(r.status).toBe(202);
    const body = (await r.json()) as Record<string, any>;
    expect(body.queue_id).toBeTruthy();
  });

  test("reopen → update 202 for the submitted package", async () => {
    // The submission row only appears once the worker accepts the queued
    // job (after the gap), so poll until it lands.
    let list: any[] = [];
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      list = await submissionsList();
      if (list.length >= 1) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(list.length).toBeGreaterThanOrEqual(1);
    const id = String(list[0].id);
    const r = await fetch(`${baseUrl}/api/v1/submissions/${id}/update`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: submitBody(),
    });
    expect(r.status).toBe(202);
    const body = (await r.json()) as Record<string, any>;
    expect(body.submission_id).toBe(id);
  });
});
