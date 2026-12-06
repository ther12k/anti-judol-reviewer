// Scoring engine — pure deterministic function (design § Scoring engine).
// The step order below is normative: no step may be moved, skipped or applied twice.
// A re-score after any verdict change reruns the whole sequence from step 1.
// Intermediate values are never rounded; only the final per-submission result is
// rounded to one decimal, half up.
//
// INTERPRETATION NOTE (documented, not hidden): the worked committee sample
// (10 claims, nominal 29) scores 20 "because the cluster cap in step 7 binds".
// For the cap to bind at 20, the cluster-attributable part must be the whole
// submission subtotal when the submission carries any KLASTER_* claim —
// cluster claims alone (2+3=5) could never bind a 20 cap. So: a submission
// with >=1 cluster claim attributes its ENTIRE raw subtotal to its cluster
// for cap purposes; a submission with no cluster claim attributes 0.
// Per-item attribution of a cap cut: claims are cut in reverse claims.json
// order until the counted sum fits the allowed amount.

import {
  REGISTRY,
  BASIC_GROUP,
  BASIC_CAP,
  CLUSTER_CAP,
  CLUSTER_FULL_UNTIL,
  SUBMISSION_FULL_UNTIL,
  CONFIRMATION_RATE,
  CONFIRMATION_CAP,
  FALSE_FINDING_PENALTY,
} from "./registry.ts";

export type Verdict = "DIHITUNG" | "DITAHAN" | "TIDAK VALID" | "TIDAK DIHITUNG";

export interface ScoreClaim {
  item_code: string;
  verdict: Verdict;
  /** reason attached when the claim ends TIDAK DIHITUNG via scoring (cap/milestone/gate) */
  score_reason?: string;
}

export interface ClaimTrace {
  item_code: string;
  registry_points: number;
  verdict_in: Verdict;
  verdict_out: Verdict;
  counted_points: number;
  reason: string;
}

export interface ScoreInput {
  claims: ScoreClaim[];
  /** true when this team is the first reporter of the submission's cluster */
  isFirstReporter: boolean;
  /** 1-based index of this cluster in the team's first-accepted cluster order (0 = no cluster claim) */
  clusterIndex: number;
  /** 1-based index of this submission in the team's accepted order */
  submissionIndex: number;
  /** remaining headroom of the 20-point cluster cap for this cluster */
  clusterCapRemaining: number;
  /** admin setting: do the x0.5 cluster and x0.5 submission discounts stack? default false */
  stackDiscounts: boolean;
  /** auditor-confirmed false/manipulated findings (penalty, never provisional) */
  confirmedFalse: number;
}

export interface ScoreResult {
  final: number;
  basicTotal: number;
  raw: number;
  clusterPart: number;
  clusterPartAfterCap: number;
  credited: number;
  clusterFactor: number;
  submissionFactor: number;
  penalty: number;
  trace: ClaimTrace[];
  steps: string[];
}

export function roundHalfUp1(n: number): number {
  return Math.round(n * 10 + 1e-9) / 10;
}

export function scoreSubmission(input: ScoreInput): ScoreResult {
  const steps: string[] = [];
  const trace: ClaimTrace[] = input.claims.map((c) => ({
    item_code: c.item_code,
    registry_points: REGISTRY[c.item_code]?.points ?? 0,
    verdict_in: c.verdict,
    verdict_out: c.verdict,
    counted_points: 0,
    // A caller-supplied specific reason (e.g. the image check) survives
    // scoring: generic reasons below only fill in when this is empty.
    reason: c.score_reason ?? "",
  }));
  const byCode = (code: string) => trace.find((t) => t.item_code === code)!;

  // Step 0 — per-code dedup (portal rule, pre-submit checker 2026-12-06):
  // only the FIRST claim per item_code (claims.json order) scores. Later
  // duplicates are TIDAK DIHITUNG. Unknown codes (not in the portal item
  // list, e.g. LEGAL_CLAIM) also score 0 here. This runs before every
  // cap/gate/milestone so a duplicate can never consume cap headroom or
  // satisfy a gate.
  const seenCodes = new Set<string>();
  for (const t of trace) {
    if (!REGISTRY[t.item_code]) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "not in portal item list";
      continue;
    }
    if (seenCodes.has(t.item_code)) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "duplicate — only the first claim per code counts";
    } else {
      seenCodes.add(t.item_code);
    }
  }

  // Step 1 — eligible set: only DIHITUNG enters. DITAHAN contributes 0 and is
  // excluded from every cap, gate, threshold and multiplier. Eligible is
  // read from verdict_out (not verdict_in) so step-0 duplicates and unknown
  // codes never consume cap headroom or satisfy a gate.
  let eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  for (const t of trace) {
    if (t.verdict_in === "DITAHAN") {
      t.counted_points = 0;
      if (!t.reason) t.reason = "DITAHAN — ditahan untuk peninjauan komite; 0 sementara, tidak masuk cap/gate/pengali.";
    } else if (t.verdict_in === "TIDAK VALID") {
      t.counted_points = 0;
      if (!t.reason) t.reason = "TIDAK VALID — 0.";
    }
  }

  // Step 3 — action milestone: only the highest-points eligible ACT_* counts.
  const actClaims = eligible.filter((t) => REGISTRY[t.item_code]?.group === "action");
  if (actClaims.length > 1) {
    const best = [...actClaims].sort((a, b) => b.registry_points - a.registry_points)[0];
    for (const t of actClaims) {
      if (t !== best) {
        t.verdict_out = "TIDAK DIHITUNG";
        t.reason = `Milestone aksi: hanya ${best.item_code} (${best.registry_points} poin) yang dihitung; klaim ini digantikan.`;
      }
    }
    eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  }

  // Step 4 — gates, tested on the post-milestone eligible set, before any cap.
  // 5-pt claim needs >=1 other eligible claim worth 1-4 pts; JURI needs >=1 eligible AUTO.
  const hasOtherLow = (t: ClaimTrace) =>
    eligible.some((o) => o !== t && o.registry_points >= 1 && o.registry_points <= 4);
  const hasAuto = eligible.some((o) => REGISTRY[o.item_code]?.cls === "AUTO");
  for (const t of [...eligible]) {
    if (t.registry_points === 5 && !hasOtherLow(t)) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "Gate: klaim 5 poin butuh minimal satu klaim lain 1–4 poin dalam submisi yang sama.";
    } else if (REGISTRY[t.item_code]?.cls === "JURI" && !hasAuto) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = "Gate: klaim JURI butuh minimal satu klaim AUTO dalam submisi yang sama.";
    }
  }
  eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");

  // Step 5 — basic-info cap (8 per submission). Claims are consumed in
  // claims.json order; claims past the cap become TIDAK DIHITUNG.
  let basicRunning = 0;
  let basicTotal = 0;
  for (const t of eligible) {
    if (!BASIC_GROUP.includes(t.item_code)) continue;
    if (basicRunning + t.registry_points > BASIC_CAP) {
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = `Cap info dasar: grup info dasar situs paling banyak ${BASIC_CAP} poin per submisi.`;
    } else {
      basicRunning += t.registry_points;
    }
  }
  basicTotal = basicRunning;
  eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  steps.push(`basic=${basicTotal} (cap ${BASIC_CAP})`);

  // Step 6 — subtotal.
  const raw = eligible.reduce((s, t) => s + t.registry_points, 0);
  steps.push(`raw=${raw}`);

  // Step 7 — cluster cap (20 per cluster per team, in accepted order).
  // A submission carrying any KLASTER_* claim attributes its whole raw to its
  // cluster (see interpretation note above); otherwise its cluster part is 0.
  const hasClusterClaim = eligible.some((t) => REGISTRY[t.item_code]?.group === "cluster");
  let clusterPart = hasClusterClaim ? raw : 0;
  let clusterPartAfterCap = clusterPart;
  if (hasClusterClaim && clusterPart > input.clusterCapRemaining) {
    clusterPartAfterCap = input.clusterCapRemaining;
    // Attribute the cut in reverse claims.json order until the counted sum fits.
    let cut = clusterPart - clusterPartAfterCap;
    for (let i = trace.length - 1; i >= 0 && cut > 0; i--) {
      const t = trace[i];
      if (t.verdict_out !== "DIHITUNG") continue;
      t.verdict_out = "TIDAK DIHITUNG";
      t.reason = `Cap klaster: poin untuk satu klaster dibatasi ${CLUSTER_CAP} per tim; kelebihan ${cut} poin dipotong di sini.`;
      cut -= t.registry_points;
    }
    eligible = trace.filter((t) => t.verdict_out === "DIHITUNG");
  }
  const nonClusterPart = raw - clusterPart;
  steps.push(`clusterPart=${clusterPart} -> after cap ${clusterPartAfterCap} (headroom ${input.clusterCapRemaining})`);

  // Step 8 — duplicate / confirmation credit (cluster part only, once per cluster per team).
  let credited = clusterPartAfterCap + nonClusterPart;
  if (hasClusterClaim && !input.isFirstReporter) {
    const conf = Math.min(clusterPartAfterCap * CONFIRMATION_RATE, CONFIRMATION_CAP);
    credited = conf + nonClusterPart;
    steps.push(`confirmation credit: cluster part ${clusterPartAfterCap} x ${CONFIRMATION_RATE} (cap ${CONFIRMATION_CAP}) = ${conf}`);
  }

  // Steps 9+10 — order multipliers. Non-stacking default: apply only the
  // single applicable discount (factor = min of the two).
  const clusterFactor = !hasClusterClaim
    ? 1.0
    : input.clusterIndex >= 1 && input.clusterIndex <= CLUSTER_FULL_UNTIL
      ? 1.0
      : 0.5;
  const submissionFactor =
    input.submissionIndex >= 1 && input.submissionIndex <= SUBMISSION_FULL_UNTIL ? 1.0 : 0.5;
  const combinedFactor = input.stackDiscounts
    ? clusterFactor * submissionFactor
    : Math.min(clusterFactor, submissionFactor);
  let ordered = credited * combinedFactor;
  steps.push(`factors: cluster x${clusterFactor} (cluster #${input.clusterIndex || "—"}), submission x${submissionFactor} (#${input.submissionIndex}), stack=${input.stackDiscounts} -> combined x${combinedFactor}`);

  // Step 11 — penalty (auditor-confirmed only, never provisional, never multiplied).
  const penalty = FALSE_FINDING_PENALTY * input.confirmedFalse;
  ordered -= penalty;

  // Step 12 — rounding (final per-submission result only, half up, 1 decimal).
  const final = roundHalfUp1(ordered);

  for (const t of trace) {
    if (t.verdict_out === "DIHITUNG") {
      t.counted_points = t.registry_points;
      if (!t.reason) t.reason = "DIHITUNG.";
    } else {
      t.counted_points = 0;
      if (!t.reason) t.reason = t.verdict_out === "TIDAK VALID" ? "TIDAK VALID — 0." : "TIDAK DIHITUNG — 0.";
    }
  }

  return {
    final,
    basicTotal,
    raw,
    clusterPart,
    clusterPartAfterCap,
    credited,
    clusterFactor,
    submissionFactor,
    penalty,
    trace,
    steps,
  };
}

/** The committee's own worked sample: 10 claims, nominal 29, must score exactly 20. */
export function committeeSample(): ScoreResult {
  const codes = [
    "EVID_BASIC",
    "LINK_ALT",
    "KLASTER_SIG2",
    "KLASTER_3",
    "PAY_BANK",
    "PAY_QRIS",
    "PAY_VA",
    "ADS_NETWORK",
    "ADS_REDIRECT",
    "ACT_TICKET",
  ];
  return scoreSubmission({
    claims: codes.map((item_code) => ({ item_code, verdict: "DIHITUNG" as Verdict })),
    isFirstReporter: true,
    clusterIndex: 1,
    submissionIndex: 1,
    clusterCapRemaining: 20,
    stackDiscounts: false,
    confirmedFalse: 0,
  });
}
