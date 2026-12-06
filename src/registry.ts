// Item registry — the 30 scorable codes (design § Item registry).
// Count verified: 5 basic + 5 cluster + 12 money/ad/legal + 8 action = 30.
// DEEP_* (10 codes) are NOT in this registry: the live portal did not accept them.

export type JudgeClass = "AUTO" | "SEMI" | "JURI";

export interface ItemDef {
  code: string;
  points: number;
  cls: JudgeClass;
  group: "basic" | "cluster" | "money" | "action";
  what: string;
}

export const REGISTRY: Record<string, ItemDef> = {
  // Basic evidence (basic-info group, capped at 8 per submission)
  EVID_BASIC: { code: "EVID_BASIC", points: 1, cls: "AUTO", group: "basic", what: "Domain active, timestamped screenshot, summary" },
  EVID_ACTIVE: { code: "EVID_ACTIVE", points: 1, cls: "AUTO", group: "basic", what: "Liveness at check time: headers, IP, ASN, archive permalink — visibly, on the cited page" },
  EVID_KEYWORD: { code: "EVID_KEYWORD", points: 1, cls: "AUTO", group: "basic", what: "Gambling elements: keywords, RTP, deposit/withdraw, bonus, markets" },
  EVID_FINGERPRINT: { code: "EVID_FINGERPRINT", points: 1, cls: "AUTO", group: "basic", what: "Framework, theme or vendor, hosting, registrar, CDN — visibly, on the cited page" },
  LINK_ALT: { code: "LINK_ALT", points: 2, cls: "AUTO", group: "basic", what: "An alternative-link page with at least 2 live mirrors" },
  // Clusters
  KLASTER_SIG1: { code: "KLASTER_SIG1", points: 1, cls: "AUTO", group: "cluster", what: "One cluster signal" },
  KLASTER_SIG2: { code: "KLASTER_SIG2", points: 2, cls: "AUTO", group: "cluster", what: "At least 2 signals from 2 independent classes" },
  KLASTER_3: { code: "KLASTER_3", points: 3, cls: "AUTO", group: "cluster", what: "At least 3 domains, 2 signal classes, clean deduplication" },
  KLASTER_10: { code: "KLASTER_10", points: 3, cls: "AUTO", group: "cluster", what: "At least 10 verified domains in the cluster" },
  KLASTER_DOSSIER: { code: "KLASTER_DOSSIER", points: 3, cls: "SEMI", group: "cluster", what: "Domain-rotation timeline, network map, complete archive" },
  // Money, advertising and legal
  LEGAL_CLAIM: { code: "LEGAL_CLAIM", points: 2, cls: "AUTO", group: "basic", what: "The site's own licence claim, terms, 18+ badge or official contact" },
  LEGAL_INCONSISTENT: { code: "LEGAL_INCONSISTENT", points: 3, cls: "SEMI", group: "money", what: "A licence or entity claim proven inconsistent" },
  ADS_NETWORK: { code: "ADS_NETWORK", points: 3, cls: "AUTO", group: "money", what: "An ad network, AdSense or Meta ad integration, live and executed" },
  ADS_REDIRECT: { code: "ADS_REDIRECT", points: 3, cls: "AUTO", group: "money", what: "An ad redirect chain to a mirror, maximum 5 hops" },
  ADS_AUDIT: { code: "ADS_AUDIT", points: 3, cls: "AUTO", group: "money", what: "A complete tracker audit: analytics, tag manager, pixel, affiliate, sponsored" },
  ADS_STORE: { code: "ADS_STORE", points: 3, cls: "AUTO", group: "money", what: "An APK or Play Store listing; a direct APK with package, version, size and hash counts" },
  PAY_BANK: { code: "PAY_BANK", points: 4, cls: "SEMI", group: "money", what: "A deposit account shown publicly: bank, number, holder name" },
  PAY_EWALLET: { code: "PAY_EWALLET", points: 4, cls: "SEMI", group: "money", what: "An e-wallet deposit target and holder name, shown publicly" },
  PAY_QRIS: { code: "PAY_QRIS", points: 4, cls: "SEMI", group: "money", what: "A QRIS merchant name or NMID, shown publicly" },
  PAY_VA: { code: "PAY_VA", points: 4, cls: "AUTO", group: "money", what: "A virtual-account prefix that identifies the payment gateway" },
  PAY_MAP: { code: "PAY_MAP", points: 4, cls: "SEMI", group: "money", what: "A complete payment map: instruments, gateway, minimums, hours" },
  PAY_DOSSIER: { code: "PAY_DOSSIER", points: 4, cls: "JURI", group: "money", what: "A payment package ready to send to a gateway or bank" },
  // Action — milestone group, highest only
  ACT_TICKET: { code: "ACT_TICKET", points: 3, cls: "SEMI", group: "action", what: "An abuse report filed, with a ticket number in ref_id" },
  ACT_ADUAN: { code: "ACT_ADUAN", points: 3, cls: "SEMI", group: "action", what: "A Komdigi / TrustPositif complaint filed, with its number" },
  ACT_ACK: { code: "ACT_ACK", points: 4, cls: "SEMI", group: "action", what: "An official reply from an abuse desk" },
  ACT_AD: { code: "ACT_AD", points: 5, cls: "JURI", group: "action", what: "An ad removed, an app removed, or a gateway suspension" },
  ACT_NXDOMAIN: { code: "ACT_NXDOMAIN", points: 5, cls: "AUTO", group: "action", what: "The domain is NXDOMAIN or permanently 5xx after action" },
  ACT_BLOCK: { code: "ACT_BLOCK", points: 5, cls: "AUTO", group: "action", what: "A verified block from an Indonesian network" },
  ACT_MULTIRAIL: { code: "ACT_MULTIRAIL", points: 5, cls: "SEMI", group: "action", what: "At least 2 action rails active at once" },
  ACT_FULL: { code: "ACT_FULL", points: 5, cls: "JURI", group: "action", what: "Cluster of 10+, a payment rail, 2+ takedowns, a reproducible dossier" },
};

export const BASIC_GROUP = ["EVID_BASIC", "EVID_ACTIVE", "EVID_FINGERPRINT", "EVID_KEYWORD", "LEGAL_CLAIM", "LINK_ALT"];
export const BASIC_CAP = 8;
export const CLUSTER_CAP = 20;
export const CLUSTER_FULL_UNTIL = 4; // clusters 1-4 full rate, 5th+ x0.5
export const SUBMISSION_FULL_UNTIL = 60; // submissions 1-60 full rate, 61st+ x0.5
export const CONFIRMATION_RATE = 0.1;
export const CONFIRMATION_CAP = 5;
export const FALSE_FINDING_PENALTY = 2;
export const GAP_SECONDS = parseInt(process.env.SIM_GAP_SECONDS ?? "15", 10); // Rizky 2026-12-06: 15s for rehearsal testing (real portal: 300s). Override with env SIM_GAP_SECONDS.
export const FRESHNESS_HOURS = 24;
export const MAX_CLAIMS = 40;
export const MAX_CLAIMS_BYTES = 64 * 1024;
export const MAX_DOSSIER_BYTES = 25 * 1024 * 1024;
export const MAX_UPDATES = 5;

// Ticket provider patterns (data, not folklore — design § judging principles).
export const PROVIDER_PATTERNS: { provider: string; pattern: RegExp; counts: boolean; note: string }[] = [
  { provider: "GoDaddy", pattern: /^DCU\d{6,}$/, counts: true, note: "GoDaddy abuse ticket (DCU…)" },
  { provider: "Cloudflare", pattern: /^CF-[A-Za-z0-9-]{6,}$/, counts: true, note: "Cloudflare abuse ticket" },
  { provider: "Vercel", pattern: /^VRC-[A-Za-z0-9-]{6,}$/, counts: false, note: "Vercel abuse-email case — did NOT count live" },
];

export function providerForTicket(refId: string): { provider: string; counts: boolean; note: string } | null {
  for (const p of PROVIDER_PATTERNS) {
    if (p.pattern.test(refId)) return { provider: p.provider, counts: p.counts, note: p.note };
  }
  return null;
}

// Tier-1 gambling phrases (harvester keyword tiers v1.2).
export const TIER1_PHRASES = [
  "slot gacor",
  "judi online",
  "situs judi",
  "situs togel",
  "bandar togel",
  "toto slot",
  "rtp slot gacor",
  "slot online terpercaya",
  "bandar toto",
];
