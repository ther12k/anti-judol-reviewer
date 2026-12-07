// Pre-submit checker tests — dedup, image check, preview, endpoints.
// Run with: bun test. Temp DBs only; the endpoint tests spawn the real
// server on a temp port with a temp DATA_DIR and a throwaway token. No
// secret values are printed.
import { describe, test, expect, beforeEach, afterEach, beforeAll, afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scoreSubmission, type ScoreInput } from "../src/scoring.ts";
import {
  previewSubmission,
  previewContext,
  DUPLICATE_REASON,
  UNKNOWN_CODE_REASON,
} from "../src/validate.ts";
import { pageImageMap } from "../src/pdf.ts";
import { buildDossierPdf } from "../src/pdfgen.ts";
import { openStore, seed, type Ctx } from "../src/store.ts";

// Minimal PDF builder for tests: pages with an optional 1x1 RGB Image XObject.
// Object layout: 1 Catalog, 2 Pages, 3 Font, 4 Image (shared), then per page
// i: page obj 5+i*2, content obj 6+i*2.
export function buildTestPdf(pages: { text: string; image: boolean }[]): Buffer {
  const objects: { num: number; body: Buffer }[] = [];
  const addObj = (num: number, body: string | Buffer) =>
    objects.push({ num, body: Buffer.isBuffer(body) ? body : Buffer.from(body, "latin1") });
  const n = pages.length;
  addObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
  addObj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${n} >>`);
  addObj(3, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  addObj(
    4,
    Buffer.concat([
      Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width 1 /Height 1 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Length 3 >>\nstream\n`,
        "latin1",
      ),
      Buffer.from([0, 0, 0]),
      Buffer.from(`\nendstream`, "latin1"),
    ]),
  );
  pages.forEach((page, i) => {
    const pageObj = 5 + i * 2;
    const contentObj = 6 + i * 2;
    const xobj = page.image ? ` /XObject << /Im1 4 0 R >>` : "";
    addObj(
      pageObj,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >>${xobj} >> /Contents ${contentObj} 0 R >>`,
    );
    const draw = page.image ? "q 1 0 0 1 0 0 cm /Im1 Do Q\n" : "";
    const stream = `BT /F1 10 Tf 14 TL 56 800 Td (${page.text}) Tj ET\n${draw}`;
    addObj(contentObj, `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`);
  });
  const ordered = [...objects].sort((a, b) => a.num - b.num);
  let pdf = Buffer.from("%PDF-1.4\n", "latin1");
  const offsets: number[] = [0];
  for (const o of ordered) {
    offsets.push(pdf.length);
    pdf = Buffer.concat([pdf, Buffer.from(`${o.num} 0 obj\n`, "latin1"), o.body, Buffer.from("\nendobj\n", "latin1")]);
  }
  const xrefPos = pdf.length;
  const count = ordered.length + 1;
  let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let i = 1; i < count; i++) xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  xref += `trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.concat([pdf, Buffer.from(xref, "latin1")]);
}

const base: Omit<ScoreInput, "claims"> = {
  isFirstReporter: true,
  clusterIndex: 1,
  submissionIndex: 1,
  clusterCapRemaining: 20,
  stackDiscounts: false,
  confirmedFalse: 0,
};

let dir = "";
let ctx: Ctx;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "ajr-validate-test-"));
  ctx = openStore(dir);
  seed(ctx);
});

afterEach(() => {
  ctx.db.close();
  rmSync(dir, { recursive: true, force: true });
});

describe("dedup in scoring", () => {
  test("second same-code claim scores 0, first wins", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_KEYWORD", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(2);
    expect(r.trace[0].verdict_out).toBe("DIHITUNG");
    expect(r.trace[1].verdict_out).toBe("TIDAK DIHITUNG");
    expect(r.trace[1].reason).toBe(DUPLICATE_REASON);
  });
  test("duplicate never consumes basic-cap headroom", () => {
    // 6 distinct basic points is the max (LEGAL_CLAIM is not a portal item);
    // duplicates add nothing even when the cap would otherwise bind.
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_ACTIVE", verdict: "DIHITUNG" },
        { item_code: "EVID_FINGERPRINT", verdict: "DIHITUNG" },
        { item_code: "EVID_KEYWORD", verdict: "DIHITUNG" },
        { item_code: "LINK_ALT", verdict: "DIHITUNG" },
        { item_code: "LINK_ALT", verdict: "DIHITUNG" },
      ],
    });
    expect(r.basicTotal).toBe(6);
    expect(r.final).toBe(6);
  });
  test("LEGAL_CLAIM scores 0 — not in portal item list", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "LEGAL_CLAIM", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(1);
    const t = r.trace.find((x) => x.item_code === "LEGAL_CLAIM")!;
    expect(t.verdict_out).toBe("TIDAK DIHITUNG");
    expect(t.reason).toBe(UNKNOWN_CODE_REASON);
    expect(t.counted_points).toBe(0);
  });
});

describe("PDF image map", () => {
  test("pages with an Image XObject are detected, text-only pages are not", () => {
    const pdf = buildTestPdf([
      { text: "cover", image: false },
      { text: "screenshot page", image: true },
      { text: "text page", image: false },
      { text: "another screenshot", image: true },
    ]);
    const m = pageImageMap(pdf);
    expect(m.parseOk).toBe(true);
    expect(m.pageCount).toBe(4);
    expect(m.pageHasImage).toEqual([false, true, false, true]);
  });
  test("text-only generated dossier has no images", () => {
    const pdf = buildDossierPdf(
      [
        { title: "Cover", body: "hello" },
        { title: "Page 2", body: "more text" },
      ],
      "test footer",
    );
    const m = pageImageMap(pdf);
    expect(m.parseOk).toBe(true);
    expect(m.pageHasImage).toEqual([false, false]);
  });
  test("unparseable bytes are cannot-verify, not silently zero", () => {
    const m = pageImageMap(Buffer.from("not a pdf at all"));
    expect(m.parseOk).toBe(false);
    expect(m.pageHasImage).toEqual([]);
  });
});

describe("preview", () => {
  const claimsDoc = {
    seed_domain: "ajrtest.example",
    claims: [
      { item_code: "EVID_BASIC", evidence_page: 2 },
      { item_code: "EVID_KEYWORD", evidence_page: 3 },
    ],
  };
  const imgPdf = () =>
    buildTestPdf([
      { text: "cover", image: false },
      { text: "Bukti situs aktif http status 200", image: true },
      { text: "slot gacor judi online", image: true },
    ]);

  test("preview counts image-backed items (basic math)", () => {
    const p = previewSubmission(claimsDoc, imgPdf(), previewContext(ctx, "ther12k", claimsDoc));
    expect(p.preview_score).toBe(2);
    expect(p.distinct_codes).toBe(2);
    expect(p.items.map((i) => i.status)).toEqual(["counted", "counted"]);
    expect(p.items.map((i) => i.preview_points)).toEqual([1, 1]);
    expect(p.image_check.pages_with_image).toEqual([2, 3]);
    expect(p.items.flatMap((i) => i.warnings)).toEqual([]);
    expect(p.screenshot_warning_count).toBe(0);
  });
  test("preview warns on text-only pages but still counts them", () => {
    // Change #9 (2026-12-07): the image finding is a warning that costs
    // nothing — the portal does not uniformly enforce it (organizer example
    // passed 10/10 with zero images; fixed v15 scored 13 with imageless
    // page 7). Points stay; each item carries a screenshot_missing warning.
    const textPdf = buildDossierPdf(
      [
        { title: "Cover", body: "cover" },
        { title: "Page 2", body: "Bukti situs aktif" },
        { title: "Page 3", body: "slot gacor" },
      ],
      "test",
    );
    const p = previewSubmission(claimsDoc, textPdf, previewContext(ctx, "ther12k", claimsDoc));
    expect(p.preview_score).toBe(2);
    expect(p.items.map((i) => i.status)).toEqual(["counted", "counted"]);
    expect(p.items.map((i) => i.preview_points)).toEqual([1, 1]);
    expect(p.screenshot_warning_count).toBe(2);
    expect(p.items[0].warnings).toHaveLength(1);
    expect(p.items[0].warnings[0].code).toBe("screenshot_missing");
    expect(p.items[0].warnings[0].page).toBe(2);
    expect(p.items[0].warnings[0].message).toMatch(/tidak memuat gambar/);
    expect(p.items[1].warnings[0].page).toBe(3);
    expect(p.preview_score_note).toMatch(/peringatan saja/);
  });
  test("preview dedups and drops unknown codes", () => {
    const dup = {
      seed_domain: "ajrtest.example",
      claims: [
        { item_code: "EVID_BASIC", evidence_page: 2 },
        { item_code: "EVID_BASIC", evidence_page: 2 },
        { item_code: "EVID_BASIC", evidence_page: 2 },
        { item_code: "EVID_KEYWORD", evidence_page: 3 },
        { item_code: "EVID_KEYWORD", evidence_page: 3 },
        { item_code: "LEGAL_CLAIM", evidence_page: 4 },
        { item_code: "LINK_ALT", evidence_page: 5 },
      ],
    };
    const pdf = buildTestPdf([
      { text: "cover", image: false },
      { text: "p2", image: true },
      { text: "p3", image: true },
      { text: "p4", image: true },
      { text: "p5", image: true },
    ]);
    const p = previewSubmission(dup, pdf, previewContext(ctx, "ther12k", dup));
    expect(p.preview_score).toBe(4);
    expect(p.distinct_codes).toBe(3);
    expect(p.items.map((i) => i.status)).toEqual([
      "counted",
      "duplicate",
      "duplicate",
      "counted",
      "duplicate",
      "unknown-code",
      "counted",
    ]);
  });
  test("preview holds JURI items at 0", () => {
    const juri = {
      seed_domain: "ajrtest.example",
      claims: [
        { item_code: "EVID_BASIC", evidence_page: 2 },
        { item_code: "PAY_DOSSIER", evidence_page: 3 },
      ],
    };
    const p = previewSubmission(juri, imgPdf(), previewContext(ctx, "ther12k", juri));
    expect(p.preview_score).toBe(1);
    expect(p.items[1].status).toBe("held");
  });
  test("preview excludes cannot-verify items instead of zeroing them", () => {
    const p = previewSubmission(claimsDoc, Buffer.from("garbage"), previewContext(ctx, "ther12k", claimsDoc));
    expect(p.cannot_verify_count).toBe(2);
    expect(p.items.map((i) => i.status)).toEqual(["cannot-verify", "cannot-verify"]);
    expect(p.items[0].preview_points).toBe(0);
    expect(p.preview_score_note).toMatch(/dikeluarkan dari preview/);
  });
});

// ----- HTTP endpoint tests: real server on a temp port + temp DB -----
const TEST_PORT = 3192;
const TEST_TOKEN = "sim-test-validate";
let serverProc: ReturnType<typeof Bun.spawn> | null = null;
let serverDir = "";
const baseUrl = `http://127.0.0.1:${TEST_PORT}`;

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
  return buildTestPdf([
    { text: "cover", image: false },
    { text: "Bukti situs aktif http status 200", image: true },
    { text: "slot gacor judi online", image: true },
  ]).toString("base64");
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

beforeAll(async () => {
  serverDir = mkdtempSync(join(tmpdir(), "ajr-validate-server-"));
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

describe("validate endpoint", () => {
  test("returns a preview and queues nothing", async () => {
    const r = await fetch(`${baseUrl}/api/v1/submissions/validate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TEST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ claims: validClaims(), dossier_base64: imgDossierB64() }),
    });
    expect(r.status).toBe(200);
    const body = (await r.json()) as Record<string, any>;
    expect(body.queued).toBe(false);
    expect(body.validation.preview_score).toBe(2);
    expect(body.validation.items).toHaveLength(2);
    const subs = await (
      await fetch(`${baseUrl}/api/v1/submissions`, { headers: { Authorization: `Bearer ${TEST_TOKEN}` } })
    ).json();
    expect((subs as Record<string, any>).submissions).toHaveLength(0);
    const me = (await (
      await fetch(`${baseUrl}/api/v1/teams/me`, { headers: { Authorization: `Bearer ${TEST_TOKEN}` } })
    ).json()) as Record<string, any>;
    expect(me.submissions_used).toBe(0);
  });
  test("no-image dossier previews full score with screenshot warnings", async () => {
    // Change #9 (2026-12-07): warning-only — the old version of this test
    // expected preview 0 and "no-image" statuses; the portal evidence says
    // that zeroing was stricter than the portal itself.
    const textPdf = buildDossierPdf(
      [
        { title: "Cover", body: "cover" },
        { title: "Page 2", body: "Bukti situs aktif" },
        { title: "Page 3", body: "slot gacor" },
      ],
      "test",
    ).toString("base64");
    const r = await fetch(`${baseUrl}/api/v1/submissions/validate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TEST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ claims: validClaims(), dossier_base64: textPdf }),
    });
    expect(r.status).toBe(200);
    const body = (await r.json()) as Record<string, any>;
    expect(body.queued).toBe(false);
    expect(body.validation.preview_score).toBe(2);
    expect(body.validation.items.map((i: any) => i.status)).toEqual(["counted", "counted"]);
    expect(body.validation.screenshot_warning_count).toBe(2);
    expect(body.validation.items[0].warnings[0].code).toBe("screenshot_missing");
    expect(body.validation.items[0].warnings[0].page).toBe(2);
    expect(body.validation.items[1].warnings[0].page).toBe(3);
  });
  test("validate requires auth", async () => {
    const r = await fetch(`${baseUrl}/api/v1/submissions/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claims: validClaims(), dossier_base64: imgDossierB64() }),
    });
    expect(r.status).toBe(401);
  });
});

describe("submit receipt", () => {
  test("202 receipt includes the validation block", async () => {
    const r = await fetch(`${baseUrl}/api/v1/submissions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TEST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ claims: validClaims(), dossier_base64: imgDossierB64() }),
    });
    expect(r.status).toBe(202);
    const body = (await r.json()) as Record<string, any>;
    expect(body.queue_id).toBeTruthy();
    expect(body.validation).toBeTruthy();
    expect(body.validation.preview_score).toBe(2);
    expect(body.validation.items).toHaveLength(2);
  });
});

describe("worker image warning (E2E)", () => {
  test("no-image items score their points and carry the warning after judging", async () => {
    // Change #9 (2026-12-07): the worker used to downgrade a DIHITUNG claim
    // to TIDAK VALID when its evidence page had no image. Now the points
    // stay and the claim row carries a screenshot_missing warning.
    const claims = { ...validClaims(), seed_domain: "ajrtest-noimg.example" };
    const textPdf = buildDossierPdf(
      [
        { title: "Cover", body: "cover" },
        { title: "Page 2", body: "Bukti situs aktif" },
        { title: "Page 3", body: "slot gacor" },
      ],
      "test",
    ).toString("base64");
    const r = await fetch(`${baseUrl}/api/v1/submissions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TEST_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ claims, dossier_base64: textPdf }),
    });
    expect(r.status).toBe(202);
    // Poll until the worker scores it (gap 5s + judging latency).
    let sub: Record<string, any> | null = null;
    const deadline = Date.now() + 45000;
    while (Date.now() < deadline) {
      const list = (await (
        await fetch(`${baseUrl}/api/v1/submissions`, { headers: { Authorization: `Bearer ${TEST_TOKEN}` } })
      ).json()) as Record<string, any>;
      sub = (list.submissions as Record<string, any>[]).find((s) => s.seed_domain === "ajrtest-noimg.example") ?? null;
      if (sub?.status === "SCORED") break;
      await new Promise((r) => setTimeout(r, 500));
    }
    expect(sub?.status).toBe("SCORED");
    expect(sub?.final_points).toBe(2);
    const detail = (await (
      await fetch(`${baseUrl}/api/v1/submissions/${sub!.id}`, { headers: { Authorization: `Bearer ${TEST_TOKEN}` } })
    ).json()) as Record<string, any>;
    expect(detail.claims.map((c: any) => c.verdict)).toEqual(["DIHITUNG", "DIHITUNG"]);
    expect(detail.claims.map((c: any) => c.points_awarded)).toEqual([1, 1]);
    expect(detail.claims[0].score_reason).toMatch(/^screenshot_missing:/);
    expect(detail.claims[1].score_reason).toMatch(/^screenshot_missing:/);
  }, 60000);
});
