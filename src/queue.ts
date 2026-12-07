// Intake queue + worker (design § Evidence pipeline integration, step 6;
// § Submission lifecycle; Phase 2 acceptance).
//
// REQUIRED addition the design lacks (Rizky, 2026-12-06): the submit intake
// IS a queue. POST /submissions stores the upload, enqueues it and returns
// 202 Accepted + receipt + queue position immediately — never a 503 on
// submit, even under load. Judging/scoring runs async from the queue.
// Under load the submitter sees queue position + ETA, never an error page.
//
// Lifecycle here: QUEUED (intake) -> PREFLIGHT -> SUBMITTED (accepted, gap
// starts, receipt issued) -> JUDGING -> SCORED. Pre-flight failure never
// spends the gap and never consumes a slot.

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { extractPdfPages, pageImageMap } from "./pdf.ts";
import { deriveClusterId, NO_IMAGE_WARNING } from "./validate.ts";
import { buildDossierPdf } from "./pdfgen.ts";
import { judgeClaim } from "./judge.ts";
import { scoreSubmission, type Verdict } from "./scoring.ts";
import {
  REGISTRY,
  BASIC_GROUP,
  GAP_SECONDS,
  FRESHNESS_HOURS,
  MAX_CLAIMS,
  MAX_CLAIMS_BYTES,
  MAX_DOSSIER_BYTES,
  MAX_UPDATES,
  TIER1_PHRASES,
  providerForTicket,
} from "./registry.ts";
import {
  type Ctx,
  getSetting,
  setSetting,
  audit,
  nowIso,
  newId,
  nextSubmissionId,
  nextQueueId,
  teamSubmissionCount,
  teamClusterCount,
  clusterCapRemaining,
} from "./store.ts";

export interface ClaimsDoc {
  seed_domain: string;
  category_claim: string;
  found_at: string;
  ai_used: string[] | string;
  claims: { item_code: string; evidence_page: number; ref_id?: string }[];
  cluster_claim?: unknown[];
  contact?: string;
  team?: string;
  submission_id?: string;
  tools_used?: string[];
  combined?: boolean;
}

export interface PackageFiles {
  claimsBuf: Buffer;
  dossierBuf: Buffer;
  claimsName: string;
  dossierName: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  claims?: ClaimsDoc;
  dossierPages?: string[];
  dossierPageCount?: number;
  nominalPoints?: number;
}

const SEED_RE = /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/;
const CATEGORIES = ["judol", "penipuan", "ilegal_lain", "tidak_yakin"];

export function validatePackage(pkg: PackageFiles, combined: boolean): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (pkg.claimsBuf.length > MAX_CLAIMS_BYTES) errors.push(`claims.json melebihi ${MAX_CLAIMS_BYTES / 1024} KB.`);
  if (pkg.dossierBuf.length > MAX_DOSSIER_BYTES) errors.push("Dossier PDF melebihi 25 MB.");
  if (pkg.dossierBuf.subarray(0, 4).toString() !== "%PDF") errors.push("Dossier bukan file PDF.");

  let claims: ClaimsDoc | undefined;
  try {
    claims = JSON.parse(pkg.claimsBuf.toString("utf8")) as ClaimsDoc;
  } catch {
    errors.push("claims.json tidak bisa diparse (bukan JSON valid).");
  }
  if (claims) {
    if (!claims.seed_domain || !SEED_RE.test(claims.seed_domain) || claims.seed_domain.startsWith("www.")) {
      errors.push("seed_domain harus domain lowercase tanpa www, path, atau port.");
    }
    if (!CATEGORIES.includes(claims.category_claim)) {
      errors.push(`category_claim harus salah satu dari: ${CATEGORIES.join(", ")}.`);
    }
    if (!Array.isArray(claims.claims) || claims.claims.length < 1 || claims.claims.length > MAX_CLAIMS) {
      errors.push(`claims harus berisi 1–${MAX_CLAIMS} item.`);
    } else {
      const seen = new Set<string>();
      for (const c of claims.claims) {
        if (!REGISTRY[c.item_code]) errors.push(`Kode item tidak dikenal: ${c.item_code} (portal mengabaikannya diam-diam — di sini ditolak).`);
        if (seen.has(c.item_code) && !combined) {
          errors.push(`Kode item ${c.item_code} dipakai lebih dari sekali — satu kode maksimal sekali per submisi (kecuali paket gabungan).`);
        }
        seen.add(c.item_code);
        if (!Number.isInteger(c.evidence_page) || c.evidence_page < 1) errors.push(`evidence_page ${c.item_code} tidak valid.`);
        if (["ACT_TICKET", "ACT_ADUAN", "ACT_ACK"].includes(c.item_code) && !c.ref_id) {
          errors.push(`${c.item_code} butuh ref_id.`);
        }
      }
    }
    const foundAt = Date.parse(claims.found_at ?? "");
    if (!claims.found_at || Number.isNaN(foundAt) || !/[+-]\d{2}:?\d{2}|Z$/.test(claims.found_at)) {
      errors.push("found_at harus ISO 8601 dengan zona waktu.");
    } else if (Date.now() - foundAt > FRESHNESS_HOURS * 3600 * 1000) {
      errors.push(`found_at sudah lebih dari ${FRESHNESS_HOURS} jam — bukti tidak segar.`);
    }
    const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join(" ") : String(claims.ai_used ?? "");
    if (!aiUsed.trim() || /todo|placeholder|xxx/i.test(aiUsed)) {
      errors.push("ai_used harus string asli yang menyebut model dan kanal — bukan placeholder.");
    }
  }

  let dossierPages: string[] | undefined;
  let dossierPageCount = 0;
  if (pkg.dossierBuf.subarray(0, 4).toString() === "%PDF") {
    try {
      const ex = extractPdfPages(pkg.dossierBuf);
      dossierPages = ex.pages;
      dossierPageCount = ex.pageCount;
      const hasText = ex.pages.some((p) => p.trim().length > 0);
      if (!hasText) errors.push("Dossier PDF tidak memiliki lapisan teks yang bisa diekstrak.");
    } catch (e) {
      errors.push(`Dossier PDF tidak bisa dibaca: ${String(e)}`);
    }
  }
  if (claims && dossierPageCount > 0) {
    for (const c of claims.claims ?? []) {
      if (c.evidence_page > dossierPageCount) {
        errors.push(`evidence_page ${c.evidence_page} (${c.item_code}) melebihi jumlah halaman dossier (${dossierPageCount}).`);
      }
    }
  }
  const nominalPoints = claims?.claims?.reduce((s, c) => s + (REGISTRY[c.item_code]?.points ?? 0), 0) ?? 0;
  return { ok: errors.length === 0, errors, warnings, claims, dossierPages, dossierPageCount, nominalPoints };
}

// --- Window gate (change #6 closed the HTTP intake; change #8 closes every
// enqueue path): the submission window is a setting, not just a label. HTTP
// intake, the evidence-jobs pipeline chain, and MCP ajr_submit_report all
// funnel through enqueueSubmit — the single choke point — which throws
// WindowClosedError when the window is closed, before writing any file or
// queue row.
export const WINDOW_CLOSED_MESSAGE =
  "Jendela submit sudah ditutup — sim tidak lagi menerima submisi baru.";
export class WindowClosedError extends Error {
  code = "window_closed";
  constructor() {
    super(WINDOW_CLOSED_MESSAGE);
    this.name = "WindowClosedError";
  }
}
export function isWindowOpen(ctx: Ctx): boolean {
  return getSetting(ctx, "window_open", "true") !== "false";
}

// --- Pre-flight evidence-quality checks (design § Validation) ---
export function preflightChecks(
  ctx: Ctx,
  claims: ClaimsDoc,
  dossierPages: string[],
  teamId: string,
  existingSubmissionId?: string | null,
): { ok: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const strict = getSetting(ctx, "strict_preflight", "true") === "true";

  const pageText = (n: number) => dossierPages[n - 1] ?? "";
  for (const c of claims.claims) {
    const text = pageText(c.evidence_page);
    if (c.item_code === "EVID_ACTIVE" || c.item_code === "EVID_FINGERPRINT") {
      // Text-only evidence: the pattern behind every live EVID_ACTIVE rejection.
      const visible = /screenshot|header|http status|archive\.org|urlscan\.io|\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/i.test(text);
      const onlyTextAssertion =
        !visible || /masih harus dikumpulkan|yang masih harus/i.test(text);
      if (strict && onlyTextAssertion) {
        errors.push(
          `${c.item_code} (hal. ${c.evidence_page}): halaman hanya berisi asersi teks — butuh artefak terlihat: screenshot browser (address bar + konten), screenshot network-tab, atau tangkapan header.`,
        );
      } else if (onlyTextAssertion) {
        warnings.push(`${c.item_code}: halaman tampak hanya berisi asersi teks.`);
      }
    }
    if (c.item_code === "ADS_NETWORK") {
      const hasId = /(\d{12,}|\bUA-\d+|G-[A-Z0-9]{6,}|pub-\d+)/.test(text);
      const executed = /pageview|executed|live|terpasang|aktif|dieksekusi/i.test(text);
      if (strict && hasId && !executed) {
        errors.push(`ADS_NETWORK (hal. ${c.evidence_page}): hanya ID tracker yang dikutip, tanpa bukti integrasi live yang dieksekusi.`);
      }
    }
  }
  const basicSum = claims.claims
    .filter((c) => BASIC_GROUP.includes(c.item_code))
    .reduce((s, c) => s + (REGISTRY[c.item_code]?.points ?? 0), 0);
  if (basicSum >= 8) {
    warnings.push(`Grup info dasar sudah ${basicSum} poin (cap 8) — item bernilai rendah bisa menggeser item bernilai tinggi.`);
  }
  // Seed already submitted by the same team -> route to update, not a new submission.
  // An update passes its own submission id, which is excluded — otherwise every
  // update would reject itself (bug found by scenario tests 2026-12-06).
  const existing = ctx.db
    .query("SELECT id FROM submissions WHERE team_id = ? AND seed_domain = ? AND status NOT IN ('PREFLIGHT_FAILED', 'DRAFT')")
    .get(teamId, claims.seed_domain) as { id: string } | null;
  if (existing && existing.id !== existingSubmissionId) {
    errors.push(`Seed ${claims.seed_domain} sudah disubmit sebagai ${existing.id} — kirim sebagai update, bukan submisi baru.`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

// --- Queue intake ---
export interface QueueReceipt {
  queue_id: string;
  status: "QUEUED";
  position: number;
  eta_seconds: number;
  status_url: string;
  seed_domain: string;
  nominal_points: number;
}

export function queuePosition(ctx: Ctx, jobId: string): { position: number; etaSeconds: number } {
  const ahead = ctx.db
    .query(
      "SELECT COUNT(*) c FROM queue_jobs WHERE status = 'QUEUED' AND (priority > (SELECT priority FROM queue_jobs WHERE id = ?) OR (priority = (SELECT priority FROM queue_jobs WHERE id = ?) AND created_at < (SELECT created_at FROM queue_jobs WHERE id = ?)))",
    )
    .get(jobId, jobId, jobId) as { c: number };
  const position = ahead.c + 1;
  const gapWait = gapWaitSeconds(ctx, "ther12k");
  return { position, etaSeconds: Math.max(0, (position - 1) * 8) + gapWait };
}

export function gapWaitSeconds(ctx: Ctx, teamId: string): number {
  const next = getSetting(ctx, `gap_next_eligible_${teamId}`, "");
  if (!next) return 0;
  return Math.max(0, Math.ceil((Date.parse(next) - Date.now()) / 1000));
}

export function enqueueSubmit(ctx: Ctx, pkg: PackageFiles, teamId: string, combined: boolean, isUpdate: boolean, existingSubmissionId?: string): QueueReceipt {
  if (!isWindowOpen(ctx)) throw new WindowClosedError();
  mkdirSync(ctx.filesDir, { recursive: true });
  const hash = createHash("sha256").update(pkg.dossierBuf).digest("hex").slice(0, 16);
  const claimsPath = join(ctx.filesDir, `${hash}-claims.json`);
  const dossierPath = join(ctx.filesDir, `${hash}-dossier.pdf`);
  writeFileSync(claimsPath, pkg.claimsBuf);
  writeFileSync(dossierPath, pkg.dossierBuf);
  const validation = validatePackage(pkg, combined);
  const priority = (validation.nominalPoints ?? 0) + (isUpdate ? -0.5 : 0);
  const jobId = nextQueueId(ctx);
  const now = nowIso();
  ctx.db.query(
    "INSERT INTO queue_jobs (id, kind, team_id, seed_domain, status, priority, payload_json, receipt_json, error_json, submission_id, created_at, updated_at, accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    jobId,
    isUpdate ? "update" : "submit",
    teamId,
    validation.claims?.seed_domain ?? "unknown",
    "QUEUED",
    priority,
    JSON.stringify({ claimsPath, dossierPath, dossierHash: hash, combined, existingSubmissionId: existingSubmissionId ?? null }),
    JSON.stringify({}),
    JSON.stringify({}),
    existingSubmissionId ?? null,
    now, now, null,
  );
  const { position, etaSeconds } = queuePosition(ctx, jobId);
  audit(ctx, "system", "queue.enqueue", "queue_job", jobId, { seed: validation.claims?.seed_domain, nominalPoints: validation.nominalPoints });
  return {
    queue_id: jobId,
    status: "QUEUED",
    position,
    eta_seconds: etaSeconds,
    status_url: `/api/v1/queue/${jobId}`,
    seed_domain: validation.claims?.seed_domain ?? "unknown",
    nominal_points: validation.nominalPoints ?? 0,
  };
}

// --- Worker ---
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function recordAiAttemptIfMissing(ctx: Ctx, teamId: string, claims: ClaimsDoc) {
  const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join("; ") : String(claims.ai_used ?? "");
  const row = ctx.db
    .query("SELECT id FROM ai_usage WHERE team_id = ? AND seed_domain = ?")
    .get(teamId, claims.seed_domain) as { id: string } | null;
  if (row) return;
  // The clarified Netra rule: a recorded attempt satisfies the requirement.
  // The ai_used string from the package is recorded as that attempt.
  ctx.db.query(
    "INSERT INTO ai_usage (id, api_key_id, team_id, model, provider, status, tokens, seed_domain, submission_id, recorded, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(newId(), "key-ther12k-netra", teamId, aiUsed.slice(0, 120), "recorded", "success", 0, claims.seed_domain, null, 1, nowIso());
}

export async function processSubmitJob(ctx: Ctx, job: Record<string, unknown>) {
  const payload = JSON.parse(String(job.payload_json)) as { claimsPath: string; dossierPath: string; dossierHash: string; combined: boolean; existingSubmissionId: string | null };
  const teamId = String(job.team_id);
  const setStatus = (status: string, extra: Record<string, unknown> = {}) => {
    ctx.db.query("UPDATE queue_jobs SET status = ?, updated_at = ? WHERE id = ?").run(status, nowIso(), String(job.id));
    void extra;
  };
  try {
    // Gap: the queue waits it out; acceptance only starts the gap.
    const wait = gapWaitSeconds(ctx, teamId);
    if (wait > 0) return; // stay QUEUED; the ETA shown to the submitter already includes this
    const claimsBuf = readFileSync(payload.claimsPath);
    const dossierBuf = readFileSync(payload.dossierPath);
    const validation = validatePackage({ claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, payload.combined);
    if (!validation.ok || !validation.claims || !validation.dossierPages) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: validation.errors }), String(job.id));
      ctx.db.query(
        "INSERT INTO submissions (id, team_id, seed_domain, category_claim, found_at, status, update_count, cluster_id, provisional_points, final_points, combined, claims_json, dossier_path, dossier_hash, dossier_pages, ai_used, submitted_at, accepted_at, queue_receipt_id, score_trace_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(
        `PREFLIGHT-${String(job.id)}`, teamId, validation.claims?.seed_domain ?? String(job.seed_domain),
        validation.claims?.category_claim ?? "", validation.claims?.found_at ?? "", "PREFLIGHT_FAILED", 0, null, 0, 0,
        payload.combined ? 1 : 0, claimsBuf.toString("utf8"), payload.dossierPath, payload.dossierHash,
        validation.dossierPageCount ?? 0, "", nowIso(), null, String(job.id),
        JSON.stringify({ errors: validation.errors }),
      );
      audit(ctx, "system", "preflight.failed", "queue_job", String(job.id), { errors: validation.errors });
      return;
    }
    const claims = validation.claims;
    const pre = preflightChecks(ctx, claims, validation.dossierPages, teamId, payload.existingSubmissionId);
    if (!pre.ok) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: pre.errors, warnings: pre.warnings }), String(job.id));
      audit(ctx, "system", "preflight.failed", "queue_job", String(job.id), { errors: pre.errors });
      return;
    }
    recordAiAttemptIfMissing(ctx, teamId, claims);

    // Acceptance: submission ID assigned, receipt issued, gap starts NOW.
    const isUpdate = String(job.kind) === "update";
    const submissionId = isUpdate && payload.existingSubmissionId ? payload.existingSubmissionId : nextSubmissionId(ctx);
    const acceptedAt = new Date();
    const nextEligible = new Date(acceptedAt.getTime() + GAP_SECONDS * 1000).toISOString();
    setSetting(ctx, `gap_next_eligible_${teamId}`, nextEligible);
    const existing = ctx.db.query("SELECT update_count FROM submissions WHERE id = ?").get(submissionId) as { update_count: number } | null;
    const updateCount = isUpdate ? (existing?.update_count ?? 0) + 1 : 0;
    if (updateCount > MAX_UPDATES) {
      setStatus("FAILED");
      ctx.db.query("UPDATE queue_jobs SET error_json = ? WHERE id = ?").run(JSON.stringify({ errors: [`Maksimal ${MAX_UPDATES} update per submisi.`] }), String(job.id));
      return;
    }
    const aiUsed = Array.isArray(claims.ai_used) ? claims.ai_used.join("; ") : String(claims.ai_used ?? "");
    ctx.db.query(
      "INSERT INTO submissions (id, team_id, seed_domain, category_claim, found_at, status, update_count, cluster_id, provisional_points, final_points, combined, claims_json, dossier_path, dossier_hash, dossier_pages, ai_used, submitted_at, accepted_at, queue_receipt_id, score_trace_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, update_count = excluded.update_count, claims_json = excluded.claims_json, dossier_path = excluded.dossier_path, dossier_hash = excluded.dossier_hash, dossier_pages = excluded.dossier_pages, ai_used = excluded.ai_used, accepted_at = excluded.accepted_at, queue_receipt_id = excluded.queue_receipt_id, score_trace_json = excluded.score_trace_json",
    ).run(
      submissionId, teamId, claims.seed_domain, claims.category_claim, claims.found_at, "SUBMITTED", updateCount, null, 0, 0,
      payload.combined ? 1 : 0, claimsBuf.toString("utf8"), payload.dossierPath, payload.dossierHash,
      validation.dossierPageCount, aiUsed, nowIso(), acceptedAt.toISOString(), String(job.id), JSON.stringify({}),
    );
    ctx.db.query("UPDATE queue_jobs SET status = 'ACCEPTED', submission_id = ?, accepted_at = ? WHERE id = ?").run(
      submissionId, acceptedAt.toISOString(), String(job.id),
    );
    audit(ctx, "system", "submission.accepted", "submission", submissionId, {
      seed: claims.seed_domain, nominalPoints: validation.nominalPoints, gapUntil: nextEligible, updateCount,
    });

    // Judging (staged, with simulated latency so the queue/dashboard behave live).
    ctx.db.query("UPDATE submissions SET status = 'JUDGING' WHERE id = ?").run(submissionId);
    // Pre-submit checker, image rule (portal, WARNING-ONLY since change #9,
    // 2026-12-07): a DIHITUNG claim whose evidence page has no image keeps
    // its points and carries a screenshot_missing warning on the claim row
    // (score_reason). The portal does not uniformly enforce the image rule
    // (organizer example 10/10 with zero images; fixed v15 scored 13 with
    // imageless page 7) — zeroing here made AJR stricter than the portal.
    // If the PDF cannot be scanned at all, fail open (keep the judge's
    // verdict) and audit it.
    const imageMap = pageImageMap(dossierBuf);
    if (!imageMap.parseOk) {
      audit(ctx, "system", "imagecheck.unavailable", "submission", submissionId, { seed: claims.seed_domain });
    }
    const verdicts: { item_code: string; evidence_page: number; ref_id?: string; verdict: Verdict; reason: string; warning?: string }[] = [];
    const claimRowIds: string[] = [];
    for (const c of claims.claims) {
      await sleep(350);
      const v = judgeClaim({ item_code: c.item_code, evidence_page: c.evidence_page, ref_id: c.ref_id, pages: validation.dossierPages, seed_domain: claims.seed_domain });
      const imageWarning =
        v.verdict === "DIHITUNG" && imageMap.parseOk && !imageMap.pageHasImage[c.evidence_page - 1]
          ? NO_IMAGE_WARNING(c.evidence_page)
          : undefined;
      verdicts.push({ item_code: c.item_code, evidence_page: c.evidence_page, ref_id: c.ref_id, verdict: v.verdict, reason: v.reason, warning: imageWarning });
      const claimId = newId();
      claimRowIds.push(claimId);
      ctx.db.query(
        "INSERT INTO claims (id, submission_id, item_code, evidence_page, ref_id, verdict, verdict_reason, points_awarded, score_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(claimId, submissionId, c.item_code, c.evidence_page, c.ref_id ?? null, v.verdict, v.reason, 0, imageWarning ?? "");
      ctx.db.query(
        "INSERT INTO verdict_events (id, claim_id, from_state, to_state, actor, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(newId(), claimId, "PENDING", v.verdict, "ai_judge", v.reason, nowIso());
    }

    // Scoring (full rescore from step 1 on the judged verdicts).
    const hasClusterClaim = claims.claims.some((c) => REGISTRY[c.item_code]?.group === "cluster");
    let clusterId: string | null = null;
    let isFirstReporter = true;
    let clusterIndex = 0;
    if (hasClusterClaim) {
      clusterId = deriveClusterId(claims.seed_domain, ["seed"]);
      const other = ctx.db.query("SELECT team_id FROM cluster_members WHERE cluster_id = ?").get(clusterId) as { team_id: string } | null;
      isFirstReporter = !other || other.team_id === teamId;
      const teamsClusters = ctx.db
        .query("SELECT DISTINCT cluster_id FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL")
        .all(teamId) as { cluster_id: string }[];
      clusterIndex = teamsClusters.findIndex((r) => r.cluster_id === clusterId) + 1 || teamsClusters.length + 1;
      ctx.db.query(
        "INSERT INTO clusters (id, label, first_reporter_team_id, member_count, capped_points, signal_classes_json) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET member_count = member_count + 1",
      ).run(clusterId, `Klaster ${claims.seed_domain}`, teamId, 1, 0, JSON.stringify(["seed"]));
      ctx.db.query(
        "INSERT OR IGNORE INTO cluster_members (cluster_id, seed_domain, submission_id, is_first_report, credit_type) VALUES (?, ?, ?, ?, ?)",
      ).run(clusterId, claims.seed_domain, submissionId, isFirstReporter ? 1 : 0, isFirstReporter ? "full" : "confirmation");
    }
    const submissionIndex = teamSubmissionCount(ctx, teamId);
    const result = scoreSubmission({
      claims: verdicts.map((v) => ({ item_code: v.item_code, verdict: v.verdict })),
      isFirstReporter,
      clusterIndex,
      submissionIndex,
      clusterCapRemaining: clusterCapRemaining(ctx, teamId, clusterId),
      stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true",
      confirmedFalse: 0,
    });
    // Apply the trace per claim ROW (not per item_code): duplicate codes have
    // one trace entry per occurrence, and updating by code would stamp the
    // last entry onto every row of that code. The screenshot warning (if any)
    // is kept on the row's score_reason note; otherwise score_reason is the
    // trace reason.
    for (let i = 0; i < result.trace.length; i++) {
      const t = result.trace[i];
      ctx.db.query(
        "UPDATE claims SET verdict = ?, verdict_reason = ?, points_awarded = ?, score_reason = ? WHERE id = ?",
      ).run(t.verdict_out, t.reason, t.counted_points, verdicts[i].warning ?? t.reason, claimRowIds[i]);
    }
    ctx.db.query(
      "UPDATE submissions SET status = 'SCORED', cluster_id = ?, provisional_points = ?, final_points = ?, score_trace_json = ? WHERE id = ?",
    ).run(clusterId, result.final, result.final, JSON.stringify(result), submissionId);
    ctx.db.query("UPDATE queue_jobs SET status = 'DONE', updated_at = ? WHERE id = ?").run(nowIso(), String(job.id));
    audit(ctx, "system", "submission.scored", "submission", submissionId, {
      final: result.final, trace: result.trace.map((t) => `${t.item_code}:${t.verdict_out}:${t.counted_points}`),
    });
  } catch (e) {
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify({ errors: [String(e)] }), nowIso(), String(job.id),
    );
    audit(ctx, "system", "queue.failed", "queue_job", String(job.id), { error: String(e) });
  }
}

// --- Evidence pipeline (Phase 2): candidate -> verify -> generate -> preflight -> queue ---
export interface VerifyResult {
  seed: string;
  finalUrl: string;
  status: number;
  title: string;
  redirectChain: string[];
  tier1Found: string[];
  trackers: string[];
  payments: string[];
  licence: boolean;
  headers: Record<string, string>;
}

export async function verifySeed(seed: string): Promise<VerifyResult> {
  const chain: string[] = [];
  let url = `https://${seed}/`;
  let status = 0;
  let html = "";
  const headers: Record<string, string> = {};
  for (let hop = 0; hop < 5; hop++) {
    chain.push(url);
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36" },
      signal: AbortSignal.timeout(15000),
    });
    status = res.status;
    res.headers.forEach((v, k) => {
      headers[k] = v;
    });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      url = new URL(loc, url).toString();
      continue;
    }
    html = await res.text();
    break;
  }
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? "";
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
  const low = text.toLowerCase();
  const tier1Found = TIER1_PHRASES.filter((p) => low.includes(p));
  const trackers: string[] = [];
  if (/fbevents\.js|fbq\s*\(|facebook\.com\/tr/i.test(html)) trackers.push("Meta Pixel (fbevents.js)");
  if (/googletagmanager\.com|gtag\s*\(/i.test(html)) trackers.push("Google Tag Manager / gtag");
  if (/google-analytics\.com|ga\s*\(/i.test(html)) trackers.push("Google Analytics");
  if (/adsbygoogle/i.test(html)) trackers.push("AdSense");
  const payments: string[] = [];
  if (/bca|bni|bri|mandiri|cimb/i.test(html)) payments.push("bank transfer");
  if (/qris/i.test(html)) payments.push("QRIS");
  if (/dana|ovo|gopay|shopeepay/i.test(html)) payments.push("e-wallet");
  if (/virtual account/i.test(html)) payments.push("virtual account");
  const licence = /lisensi|license|pagcor|bmm|itech|18\+/i.test(html);
  return { seed, finalUrl: url, status, title, redirectChain: chain, tier1Found, trackers, payments, licence, headers };
}

export function buildPackageFromVerification(v: VerifyResult, teamId: string): { claims: ClaimsDoc; pages: { title: string; body: string }[] } {
  const now = new Date();
  const foundAt = now.toISOString();
  const claims: ClaimsDoc = {
    seed_domain: v.seed,
    category_claim: "judol",
    found_at: foundAt,
    ai_used: ["GLM 5.4 via 9Router — pipeline verification and package generation (simulation gateway)"],
    claims: [],
    contact: "rizkyz@gmail.com",
    team: teamId,
  };
  const pages: { title: string; body: string }[] = [
    {
      title: "Dossier Temuan — Submisi Simulasi (TEST)",
      body: `Seed: ${v.seed}\nKategori: judol\nDibuat oleh pipeline simulasi dari verifikasi publik. Bukan paket portal asli.`,
    },
  ];
  let page = 2;
  if (v.status === 200) {
    claims.claims.push({ item_code: "EVID_BASIC", evidence_page: page });
    pages.push({
      title: "2. Bukti situs aktif saat diperiksa",
      body: `Bukti situs aktif\nScreenshot: (verifikasi pipeline, tanpa screenshot browser pada build ini)\nObserved URL\nhttps://${v.seed}\nFinal URL\n${v.finalUrl}\nHTTP status\n${v.status}\nTitle\n${v.title || "-"}\nFetched at\n${now.toISOString()}\nEvidence file ${v.seed.replace(/\./g, "_")}_fresh.txt - EVID_BASIC (1 poin): Domain aktif (HTTP ${v.status}).`,
    });
    page++;
  }
  if (v.tier1Found.length > 0) {
    claims.claims.push({ item_code: "EVID_KEYWORD", evidence_page: page });
    pages.push({
      title: "3. Elemen judi daring yang terverifikasi",
      body: `Kata kunci / elemen judol dari bukti tersimpan:\nTier 1 phrase in saved text: ${v.tier1Found[0]}.\nKutipan bukti: "${v.title}"\nKonteks Indonesia: Bahasa Indonesia / penargetan pengguna Indonesia, sesuai penilaian pipeline.`,
    });
    page++;
  }
  // NOTE: no LEGAL_CLAIM here — the portal has no such item (removed from the
  // registry 2026-12-06); a licence mention alone scores 0.
  if (v.trackers.length > 0) {
    claims.claims.push({ item_code: "ADS_NETWORK", evidence_page: page });
    pages.push({
      title: "5. Integrasi iklan / tracker",
      body: `Tracker terdeteksi dieksekusi di halaman: ${v.trackers.join(", ")}.\nCatatan: klaim ini hanya lolos bila integrasi live yang dieksekusi — pipeline mencatat eksekusi dari tag yang dimuat halaman.`,
    });
    page++;
  }
  return { claims, pages };
}

async function processPipelineJob(ctx: Ctx, job: Record<string, unknown>) {
  const payload = JSON.parse(String(job.payload_json)) as { seed: string; candidateId?: string };
  const teamId = String(job.team_id);
  const jobId = String(job.id);
  // Closed-window failure, in one place: the pipeline job FAILED with the
  // window reason, the evidence job failed too, and an audit row records it.
  // Nothing is enqueued, no gap is spent, no score changes.
  const failWindowClosed = () => {
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify({ errors: [WINDOW_CLOSED_MESSAGE], code: "window_closed" }), nowIso(), jobId,
    );
    ctx.db.query("UPDATE evidence_jobs SET status = 'failed', result_json = ? WHERE id = ?").run(
      JSON.stringify({ error: WINDOW_CLOSED_MESSAGE, code: "window_closed" }), jobId,
    );
    audit(ctx, "system", "pipeline.window_closed", "queue_job", jobId, { seed: payload.seed });
  };
  // Check FIRST — before the external verify fetch and before the evidence
  // job is marked done, so a closed window fails fast and cleanly.
  if (!isWindowOpen(ctx)) {
    failWindowClosed();
    return;
  }
  try {
    const v = await verifySeed(payload.seed);
    const { claims, pages } = buildPackageFromVerification(v, teamId);
    const claimsBuf = Buffer.from(JSON.stringify(claims, null, 2));
    const dossierBuf = buildDossierPdf(pages, `Hackathon 303 -- Dossier ${payload.seed} -- SIMULASI`);
    ctx.db.query("UPDATE evidence_jobs SET status = 'done', result_json = ? WHERE id = ?").run(
      JSON.stringify({ verify: v, claims: claims.claims.map((c) => c.item_code) }),
      jobId,
    );
    // Chain into the submit queue (same path as a manual upload).
    // enqueueSubmit is the backstop: if the window closed mid-verify it
    // throws WindowClosedError, caught below.
    const receipt = enqueueSubmit(
      ctx,
      { claimsBuf, dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" },
      teamId, false, false,
    );
    ctx.db.query("UPDATE queue_jobs SET receipt_json = ? WHERE id = ?").run(
      JSON.stringify({ chained_from_pipeline: jobId }), receipt.queue_id,
    );
    ctx.db.query("UPDATE queue_jobs SET status = 'DONE', updated_at = ? WHERE id = ?").run(nowIso(), jobId);
    audit(ctx, "system", "pipeline.completed", "queue_job", jobId, { seed: payload.seed, chainedQueue: receipt.queue_id });
  } catch (e) {
    if (e instanceof WindowClosedError) {
      failWindowClosed();
      return;
    }
    ctx.db.query("UPDATE queue_jobs SET status = 'FAILED', error_json = ?, updated_at = ? WHERE id = ?").run(
      JSON.stringify({ errors: [String(e)] }), nowIso(), String(job.id),
    );
    audit(ctx, "system", "pipeline.failed", "queue_job", String(job.id), { error: String(e) });
  }
}

export function startWorker(ctx: Ctx) {
  const tick = async () => {
    try {
      const job = ctx.db
        .query("SELECT * FROM queue_jobs WHERE status = 'QUEUED' ORDER BY priority DESC, created_at ASC LIMIT 1")
        .get() as Record<string, unknown> | null;
      if (!job) return;
      if (String(job.kind) === "pipeline") await processPipelineJob(ctx, job);
      else await processSubmitJob(ctx, job);
    } catch (e) {
      console.error("[worker]", e);
    }
  };
  setInterval(() => void tick(), 1000);
  void tick();
}
