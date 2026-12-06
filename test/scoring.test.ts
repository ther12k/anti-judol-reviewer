// Scoring engine tests — run with: bun test
// The committee sample MUST score exactly 20 on every build (design Phase 1 acceptance).
import { describe, test, expect } from "bun:test";
import { scoreSubmission, committeeSample, type ScoreInput } from "../src/scoring.ts";

const base: Omit<ScoreInput, "claims"> = {
  isFirstReporter: true,
  clusterIndex: 1,
  submissionIndex: 1,
  clusterCapRemaining: 20,
  stackDiscounts: false,
  confirmedFalse: 0,
};

describe("committee sample", () => {
  test("10 claims nominal 29 score exactly 20 (cluster cap binds)", () => {
    const r = committeeSample();
    expect(r.raw).toBe(29);
    expect(r.final).toBe(20);
  });
});

describe("basic-info cap", () => {
  test("combined duplicates: only the first claim per code counts (portal dedup)", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_KEYWORD", verdict: "DIHITUNG" },
        { item_code: "EVID_KEYWORD", verdict: "DIHITUNG" },
        { item_code: "LEGAL_CLAIM", verdict: "DIHITUNG" },
        { item_code: "LINK_ALT", verdict: "DIHITUNG" },
      ],
    });
    // Portal rule (pre-submit checker 2026-12-06): only the first claim per
    // code scores. 2nd/3rd EVID_BASIC and 2nd EVID_KEYWORD are duplicates (0);
    // LEGAL_CLAIM is not a portal item (0). Counted basic = 1 + 1 + 2 = 4.
    expect(r.basicTotal).toBe(4);
    expect(r.final).toBe(4);
    expect(r.trace.filter((t) => t.verdict_out === "TIDAK DIHITUNG").length).toBe(4);
    expect(r.trace.filter((t) => t.reason === "duplicate — only the first claim per code counts").length).toBe(3);
    expect(r.trace.find((t) => t.item_code === "LEGAL_CLAIM")!.reason).toBe("not in portal item list");
  });
  test("distinct basic codes sum to 6 — no cut (LEGAL_CLAIM is not a portal item)", () => {
    const r = scoreSubmission({
      ...base,
      claims: ["EVID_BASIC", "EVID_ACTIVE", "EVID_FINGERPRINT", "EVID_KEYWORD", "LINK_ALT"].map(
        (item_code) => ({ item_code, verdict: "DIHITUNG" as const }),
      ),
    });
    expect(r.final).toBe(6);
  });
});

describe("cluster rules", () => {
  test("duplicate cluster earns x0.1 confirmation credit", () => {
    const r = scoreSubmission({
      ...base,
      isFirstReporter: false,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" },
        { item_code: "PAY_VA", verdict: "DIHITUNG" },
      ],
    });
    // raw 7, all clustered -> cluster part 7 -> confirmation min(0.7, 5) = 0.7
    expect(r.final).toBe(0.7);
  });
  test("duplicate cluster credit capped at 5", () => {
    const r = scoreSubmission({
      ...base,
      isFirstReporter: false,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" },
        { item_code: "KLASTER_3", verdict: "DIHITUNG" },
        { item_code: "PAY_BANK", verdict: "DIHITUNG" },
        { item_code: "PAY_QRIS", verdict: "DIHITUNG" },
        { item_code: "PAY_VA", verdict: "DIHITUNG" },
        { item_code: "ADS_NETWORK", verdict: "DIHITUNG" },
        { item_code: "ADS_REDIRECT", verdict: "DIHITUNG" },
        { item_code: "ACT_TICKET", verdict: "DIHITUNG" },
      ],
    });
    // raw 26 -> cluster part 26 -> cap 20 -> confirmation min(2.0, 5) = 2.0
    expect(r.final).toBe(2);
  });
  test("4th cluster full rate, 5th cluster x0.5", () => {
    const claims = [
      { item_code: "EVID_BASIC", verdict: "DIHITUNG" as const },
      { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" as const },
    ];
    expect(scoreSubmission({ ...base, clusterIndex: 4, claims }).final).toBe(3);
    expect(scoreSubmission({ ...base, clusterIndex: 5, claims }).final).toBe(1.5);
  });
  test("cluster cap headroom binds across submissions", () => {
    const claims = [
      { item_code: "EVID_BASIC", verdict: "DIHITUNG" as const },
      { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" as const },
      { item_code: "PAY_BANK", verdict: "DIHITUNG" as const },
      { item_code: "PAY_QRIS", verdict: "DIHITUNG" as const },
      { item_code: "PAY_VA", verdict: "DIHITUNG" as const },
      { item_code: "ADS_NETWORK", verdict: "DIHITUNG" as const },
    ];
    // raw 18, headroom 3 -> counted 3
    expect(scoreSubmission({ ...base, clusterCapRemaining: 3, claims }).final).toBe(3);
  });
});

describe("submission order", () => {
  test("60th full rate, 61st x0.5", () => {
    const claims = [{ item_code: "EVID_BASIC", verdict: "DIHITUNG" as const }];
    expect(scoreSubmission({ ...base, submissionIndex: 60, claims }).final).toBe(1);
    expect(scoreSubmission({ ...base, submissionIndex: 61, claims }).final).toBe(0.5);
  });
  test("discounts do not stack by default", () => {
    const claims = [
      { item_code: "EVID_BASIC", verdict: "DIHITUNG" as const },
      { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" as const },
    ];
    // cluster #5 (x0.5) + submission #61 (x0.5), stack off -> x0.5 once = 1.5
    expect(scoreSubmission({ ...base, clusterIndex: 5, submissionIndex: 61, claims }).final).toBe(1.5);
    // stack on -> x0.25 = 0.8 (3 * 0.25 = 0.75 -> half-up 0.8)
    expect(scoreSubmission({ ...base, clusterIndex: 5, submissionIndex: 61, stackDiscounts: true, claims }).final).toBe(0.8);
  });
});

describe("milestones and gates", () => {
  test("action milestone: only highest ACT_* counts", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "ACT_TICKET", verdict: "DIHITUNG" },
        { item_code: "ACT_ACK", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(5); // 1 + 4 (ACT_ACK), ACT_TICKET superseded
    expect(r.trace.find((t) => t.item_code === "ACT_TICKET")!.verdict_out).toBe("TIDAK DIHITUNG");
  });
  test("5-pt claim alone fails its gate", () => {
    const r = scoreSubmission({
      ...base,
      claims: [{ item_code: "ACT_NXDOMAIN", verdict: "DIHITUNG" }],
    });
    expect(r.final).toBe(0);
    expect(r.trace[0].verdict_out).toBe("TIDAK DIHITUNG");
  });
  test("JURI claim without AUTO fails its gate", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "PAY_DOSSIER", verdict: "DIHITUNG" },
        { item_code: "PAY_BANK", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(4); // only PAY_BANK counts
  });
  test("JURI claim with AUTO passes its gate", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "PAY_DOSSIER", verdict: "DIHITUNG" },
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(5);
  });
});

describe("held items and penalties", () => {
  test("DITAHAN contributes 0 and is excluded from caps", () => {
    const r = scoreSubmission({
      ...base,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "EVID_KEYWORD", verdict: "DITAHAN" },
        { item_code: "ACT_TICKET", verdict: "DIHITUNG" },
      ],
    });
    expect(r.final).toBe(4);
  });
  test("confirmed false finding costs -2, never multiplied", () => {
    const r = scoreSubmission({
      ...base,
      clusterIndex: 5,
      claims: [
        { item_code: "EVID_BASIC", verdict: "DIHITUNG" },
        { item_code: "KLASTER_SIG2", verdict: "DIHITUNG" },
      ],
      confirmedFalse: 1,
    });
    expect(r.final).toBe(-0.5); // 3 x 0.5 = 1.5, minus 2 = -0.5
  });
});
