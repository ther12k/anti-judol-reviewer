// Pre-submit checker — portal-rule validation, ONE shared module
// (docs/pre-submit-checker.md). Both the preview endpoint and the scoring
// path go through here, so preview == actual score.
//
// Portal rules replicated:
//  1. Dedup per item_code — only the FIRST claim per code (claims.json order)
//     scores; later duplicates are ignored (0).
//  2. Image check — every evidence page must contain an image/screenshot;
//     a text-only page scores 0 for that item.
//  3. Score preview — estimated score from the distinct codes that pass,
//     using the same code table and cap/gate logic as scoring.
//
// Decisions (recorded in adoption-baseline change record #5):
//  - Warn, never reject: failing items are zeroed WITH a reason; the
//    submission is still accepted. Only structural validation rejects.
//  - JURI items preview as held (0) — they never auto-finalise.
//  - A PDF whose images cannot be scanned at all yields "cannot-verify":
//    excluded from the preview (not silently zeroed); the worker fails open.

import { createHash } from "node:crypto";
import { REGISTRY } from "./registry.ts";
import { scoreSubmission, type ScoreClaim } from "./scoring.ts";
import { pageImageMap } from "./pdf.ts";
import {
  getSetting,
  clusterCapRemaining,
  teamSubmissionCount,
  type Ctx,
} from "./store.ts";

export const DUPLICATE_REASON = "duplicate — only the first claim per code counts";
export const UNKNOWN_CODE_REASON = "not in portal item list";
export const CANNOT_VERIFY_REASON =
  "Gambar di halaman bukti tidak bisa diverifikasi (PDF tidak bisa dipindai) — item ini dikeluarkan dari preview, bukan 0.";
export const NO_IMAGE_REASON = (page: number) =>
  `Halaman ${page} tidak memuat gambar/screenshot — item ini 0 (portal: tiap halaman bukti wajib ada gambar).`;
export const JURI_HELD_REASON =
  "Item JURI — ditahan untuk peninjauan komite (tidak pernah difinalisasi otomatis).";

export type ItemCheckStatus =
  | "counted" // passed the checks and counted points
  | "cut" // passed the checks but the engine cut it to 0 (cap / milestone / gate)
  | "duplicate" // later same-code claim
  | "no-image" // evidence page has no image
  | "unknown-code" // not in the portal item list
  | "cannot-verify" // PDF image map unavailable
  | "held"; // JURI item — held for auditor

export interface ItemVerdict {
  item_code: string;
  evidence_page: number;
  status: ItemCheckStatus;
  registry_points: number;
  /** points this item contributes to the preview; null when excluded (cannot-verify) */
  preview_points: number | null;
  reason: string;
}

export interface PreviewContext {
  isFirstReporter: boolean;
  clusterIndex: number;
  submissionIndex: number;
  clusterCapRemaining: number;
  stackDiscounts: boolean;
}

export interface PreviewClaimsDoc {
  seed_domain: string;
  claims: { item_code: string; evidence_page: number; ref_id?: string }[];
}

export interface PreviewResult {
  preview_score: number;
  preview_score_note: string;
  items: ItemVerdict[];
  /** distinct item codes in the registry (codes that could score) */
  distinct_codes: number;
  /** registry points of items that passed the checks, before caps */
  counted_points_nominal: number;
  image_check: { parse_ok: boolean; pages_with_image: number[]; page_count: number };
  cannot_verify_count: number;
}

// Cluster id derivation — shared by the worker (queue.ts) and the preview so
// both compute the same cluster for the same seed.
export function deriveClusterId(seedDomain: string, signalClasses: string[]): string {
  const h = createHash("sha256").update([seedDomain, ...[...signalClasses].sort()].join("|")).digest("hex").slice(0, 8);
  return `CL-${h}`;
}

// Scoring context for a not-yet-submitted package — mirrors the worker's
// cluster logic (queue.ts), with the submission counted as the next one.
export function previewContext(ctx: Ctx, teamId: string, claims: PreviewClaimsDoc): PreviewContext {
  const hasClusterClaim = claims.claims.some((c) => REGISTRY[c.item_code]?.group === "cluster");
  let isFirstReporter = true;
  let clusterIndex = 0;
  let capRemaining = 20;
  if (hasClusterClaim) {
    const clusterId = deriveClusterId(claims.seed_domain, ["seed"]);
    const other = ctx.db.query("SELECT team_id FROM cluster_members WHERE cluster_id = ?").get(clusterId) as { team_id: string } | null;
    isFirstReporter = !other || other.team_id === teamId;
    const teamsClusters = ctx.db
      .query("SELECT DISTINCT cluster_id FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL")
      .all(teamId) as { cluster_id: string }[];
    clusterIndex = teamsClusters.findIndex((r) => r.cluster_id === clusterId) + 1 || teamsClusters.length + 1;
    capRemaining = clusterCapRemaining(ctx, teamId, clusterId);
  }
  return {
    isFirstReporter,
    clusterIndex,
    submissionIndex: teamSubmissionCount(ctx, teamId) + 1,
    clusterCapRemaining: capRemaining,
    stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true",
  };
}

// Run the three portal checks over a package and estimate its score.
// The estimate feeds scoreSubmission with the same verdict mapping the
// worker applies (DIHITUNG for counted, TIDAK VALID for no-image /
// unknown-code, TIDAK DIHITUNG for duplicates, DITAHAN for JURI and
// cannot-verify), so preview == actual score for the same package.
export function previewSubmission(
  claims: PreviewClaimsDoc,
  dossierBuf: Buffer,
  context: PreviewContext,
): PreviewResult {
  const images = pageImageMap(dossierBuf);
  const seen = new Set<string>();
  const scoreClaims: ScoreClaim[] = [];
  const items: ItemVerdict[] = [];

  for (const c of claims.claims) {
    const def = REGISTRY[c.item_code];
    const base: ItemVerdict = {
      item_code: c.item_code,
      evidence_page: c.evidence_page,
      status: "counted",
      registry_points: def?.points ?? 0,
      preview_points: null,
      reason: "",
    };
    if (!def) {
      base.status = "unknown-code";
      base.reason = UNKNOWN_CODE_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "TIDAK VALID" });
      items.push(base);
      continue;
    }
    if (seen.has(c.item_code)) {
      base.status = "duplicate";
      base.reason = DUPLICATE_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "TIDAK DIHITUNG" });
      items.push(base);
      continue;
    }
    seen.add(c.item_code);
    if (!images.parseOk) {
      base.status = "cannot-verify";
      base.reason = CANNOT_VERIFY_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "DITAHAN" });
      items.push(base);
      continue;
    }
    if (!images.pageHasImage[c.evidence_page - 1]) {
      base.status = "no-image";
      base.reason = NO_IMAGE_REASON(c.evidence_page);
      scoreClaims.push({ item_code: c.item_code, verdict: "TIDAK VALID", score_reason: base.reason });
      items.push(base);
      continue;
    }
    if (def.cls === "JURI") {
      base.status = "held";
      base.reason = JURI_HELD_REASON;
      scoreClaims.push({ item_code: c.item_code, verdict: "DITAHAN" });
      items.push(base);
      continue;
    }
    base.status = "counted";
    base.reason = "DIHITUNG.";
    scoreClaims.push({ item_code: c.item_code, verdict: "DIHITUNG" });
    items.push(base);
  }

  const result = scoreSubmission({
    claims: scoreClaims,
    isFirstReporter: context.isFirstReporter,
    clusterIndex: context.clusterIndex,
    submissionIndex: context.submissionIndex,
    clusterCapRemaining: context.clusterCapRemaining,
    stackDiscounts: context.stackDiscounts,
    confirmedFalse: 0,
  });

  // Map the engine trace back onto the items (same order). A "counted" item
  // the engine cut to 0 (cap / milestone / gate) becomes "cut" with the
  // engine's reason; other statuses keep the checker's reason.
  result.trace.forEach((t, i) => {
    const item = items[i];
    item.preview_points = t.counted_points;
    if (item.status === "counted") {
      if (t.verdict_out === "DIHITUNG" && t.counted_points > 0) {
        item.reason = "DIHITUNG.";
      } else if (t.counted_points === 0) {
        item.status = "cut";
        item.reason = t.reason || "TIDAK DIHITUNG — 0.";
      }
    }
  });

  const distinctCodes = new Set(
    claims.claims.filter((c) => REGISTRY[c.item_code]).map((c) => c.item_code),
  ).size;
  const countedNominal = items
    .filter((it) => it.status === "counted" || it.status === "cut")
    .reduce((s, it) => s + it.registry_points, 0);
  const cannotVerifyCount = items.filter((it) => it.status === "cannot-verify").length;

  return {
    preview_score: result.final,
    preview_score_note:
      "Perkiraan sementara sebelum judging — JURI ditahan (0) dan skor final bisa berbeda setelah judging." +
      (cannotVerifyCount > 0
        ? ` ${cannotVerifyCount} item dikeluarkan dari preview karena gambarnya tidak bisa diverifikasi.`
        : ""),
    items,
    distinct_codes: distinctCodes,
    counted_points_nominal: countedNominal,
    image_check: {
      parse_ok: images.parseOk,
      pages_with_image: images.pageHasImage.map((has, i) => (has ? i + 1 : -1)).filter((n) => n > 0),
      page_count: images.pageCount,
    },
    cannot_verify_count: cannotVerifyCount,
  };
}
