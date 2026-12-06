// Storage — bun:sqlite (built into Bun, no dependency). PGlite-compatible
// shape for a later upgrade; for the single-machine rehearsal install the
// design allows PGlite, and SQLite covers the same role here.
import { Database } from "bun:sqlite";
import { randomUUID } from "node:crypto";

export interface Ctx {
  db: Database;
  dataDir: string;
  filesDir: string;
}

export function openStore(dataDir: string): Ctx {
  const db = new Database(`${dataDir}/sim.db`, { create: true });
  // Two processes share this file (main server + MCP server): a busy
  // timeout lets transient write locks wait instead of failing at open.
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE IF NOT EXISTS teams (
      id TEXT PRIMARY KEY, name TEXT, contact_email TEXT, members INTEGER, status TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY, team_id TEXT, provider TEXT, masked TEXT, issued_at TEXT, expires_at TEXT, revoked_at TEXT, rpm_limit INTEGER
    );
    -- AJR's own API keys (auth upgrade 2026-12-06): only the SHA-256 hash is
    -- stored; the plaintext key is shown once at creation and never again.
    -- scope: 'read' (GET only) or 'submit' (read + write). Distinct from
    -- the legacy 'api_keys' table above, which is the mock Netra gateway key.
    CREATE TABLE IF NOT EXISTS ajr_api_keys (
      id TEXT PRIMARY KEY, key_hash TEXT UNIQUE, prefix TEXT, label TEXT, team_id TEXT,
      scope TEXT, created_at TEXT, expires_at TEXT, revoked_at TEXT, last_used_at TEXT
    );
    -- Google OAuth users (dashboard login via Gmail).
    CREATE TABLE IF NOT EXISTS users (
      google_sub TEXT PRIMARY KEY, email TEXT, name TEXT, picture TEXT, created_at TEXT, last_login_at TEXT
    );
    -- Dashboard sessions for Gmail logins (cookie ajr_session).
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY, user_email TEXT, created_at TEXT, expires_at TEXT
    );
    CREATE TABLE IF NOT EXISTS ai_usage (
      id TEXT PRIMARY KEY, api_key_id TEXT, team_id TEXT, model TEXT, provider TEXT, status TEXT,
      tokens INTEGER, seed_domain TEXT, submission_id TEXT, recorded INTEGER, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, team_id TEXT, seed_domain TEXT, category_claim TEXT, found_at TEXT,
      status TEXT, update_count INTEGER, cluster_id TEXT, provisional_points REAL, final_points REAL,
      combined INTEGER, claims_json TEXT, dossier_path TEXT, dossier_hash TEXT, dossier_pages INTEGER,
      ai_used TEXT, submitted_at TEXT, accepted_at TEXT, queue_receipt_id TEXT, score_trace_json TEXT
    );
    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY, submission_id TEXT, item_code TEXT, evidence_page INTEGER, ref_id TEXT,
      verdict TEXT, verdict_reason TEXT, points_awarded REAL, score_reason TEXT
    );
    CREATE TABLE IF NOT EXISTS clusters (
      id TEXT PRIMARY KEY, label TEXT, first_reporter_team_id TEXT, member_count INTEGER,
      capped_points REAL, signal_classes_json TEXT
    );
    CREATE TABLE IF NOT EXISTS cluster_members (
      cluster_id TEXT, seed_domain TEXT, submission_id TEXT, is_first_report INTEGER, credit_type TEXT,
      PRIMARY KEY (cluster_id, seed_domain)
    );
    CREATE TABLE IF NOT EXISTS verdict_events (
      id TEXT PRIMARY KEY, claim_id TEXT, from_state TEXT, to_state TEXT, actor TEXT, reason TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY, actor TEXT, action TEXT, entity_type TEXT, entity_id TEXT, detail_json TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY, title TEXT, body TEXT, published_at TEXT, published_by TEXT
    );
    CREATE TABLE IF NOT EXISTS queue_jobs (
      id TEXT PRIMARY KEY, kind TEXT, team_id TEXT, seed_domain TEXT, status TEXT, priority REAL,
      payload_json TEXT, receipt_json TEXT, error_json TEXT, submission_id TEXT,
      created_at TEXT, updated_at TEXT, accepted_at TEXT
    );
    CREATE TABLE IF NOT EXISTS evidence_jobs (
      id TEXT PRIMARY KEY, team_id TEXT, seed_domain TEXT, kind TEXT, status TEXT, result_json TEXT, created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS candidates (
      id TEXT PRIMARY KEY, domain TEXT, source TEXT, status TEXT, created_at TEXT
    );
  `);
  return { db, dataDir, filesDir: `${dataDir}/files` };
}

export const nowIso = () => new Date().toISOString();
export const newId = () => randomUUID();

export function getSetting(ctx: Ctx, key: string, fallback: string): string {
  const row = ctx.db.query("SELECT value FROM settings WHERE key = ?").get(key) as { value: string } | null;
  return row ? row.value : fallback;
}
export function setSetting(ctx: Ctx, key: string, value: string) {
  ctx.db.query("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}

export function audit(ctx: Ctx, actor: string, action: string, entityType: string, entityId: string, detail: unknown) {
  ctx.db.query(
    "INSERT INTO audit_events (id, actor, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
  ).run(newId(), actor, action, entityType, entityId, JSON.stringify(detail ?? {}), nowIso());
}

export function seed(ctx: Ctx) {
  const { db } = ctx;
  const hasTeam = db.query("SELECT COUNT(*) c FROM teams").get() as { c: number };
  if (hasTeam.c > 0) return;
  const t = nowIso();
  db.query("INSERT INTO teams (id, name, contact_email, members, status, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    "ther12k", "ther12k", "rizkyz@gmail.com", 1, "active", t,
  );
  db.query(
    "INSERT INTO api_keys (id, team_id, provider, masked, issued_at, expires_at, revoked_at, rpm_limit) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run("key-ther12k-netra", "ther12k", "Netra", "ntra-••••-8f3a", t, "2026-12-07T00:00:00+07:00", null, 30);
  db.query("INSERT INTO notices (id, title, body, published_at, published_by) VALUES (?, ?, ?, ?, ?)").run(
    newId(),
    "Simulasi IMPHNEN Hackathon 303 — jendela latihan dibuka",
    "Ini server SIMULASI, bukan portal asli. Skor di sini adalah skor latihan. Jendela latihan: 30 menit (mode drill) atau sampai ditutup admin. Best-submission rehearsal: kirim paket gabungan sebelum 23:59 WIB.",
    t, "admin",
  );
  // Fictional leaderboard teams (labelled as such — replay mode mixes one real
  // final state with fictional teams for practice only).
  const fictional: [string, string, number][] = [
    ["tim-fiksi-01", "Tim Fiksi 01", 132.4],
    ["tim-fiksi-02", "Tim Fiksi 02", 121.0],
    ["tim-fiksi-03", "Tim Fiksi 03", 98.5],
    ["tim-fiksi-04", "Tim Fiksi 04", 76.2],
    ["tim-fiksi-05", "Tim Fiksi 05", 54.0],
  ];
  for (const [id, name, _score] of fictional) {
    db.query("INSERT INTO teams (id, name, contact_email, members, status, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
      id, name, `${id}@fiksi.local`, 2, "fictional", t,
    );
  }
  setSetting(ctx, "stack_discounts", "false");
  setSetting(ctx, "judge_mode", "deterministic");
  setSetting(ctx, "strict_preflight", "true");
  setSetting(ctx, "window_open", "true");
  setSetting(ctx, "window_close_at", "2026-12-06T23:59:00+07:00");
  setSetting(ctx, "gap_next_eligible_ther12k", "");
  setSetting(ctx, "submission_counter", "0");
  setSetting(ctx, "queue_counter", "0");
}

export function nextSubmissionId(ctx: Ctx): string {
  const n = parseInt(getSetting(ctx, "submission_counter", "0"), 10) + 1;
  setSetting(ctx, "submission_counter", String(n));
  return `SUB-${String(n).padStart(6, "0")}`;
}
export function nextQueueId(ctx: Ctx): string {
  const n = parseInt(getSetting(ctx, "queue_counter", "0"), 10) + 1;
  setSetting(ctx, "queue_counter", String(n));
  return `Q-${String(n).padStart(6, "0")}`;
}

export function teamTotal(ctx: Ctx, teamId: string): number {
  const row = ctx.db.query(
    "SELECT COALESCE(SUM(final_points), 0) s FROM submissions WHERE team_id = ? AND status IN ('SCORED','AUDIT_HELD','FINAL')",
  ).get(teamId) as { s: number };
  return Math.round(row.s * 10) / 10;
}

export function teamSubmissionCount(ctx: Ctx, teamId: string): number {
  const row = ctx.db.query(
    "SELECT COUNT(*) c FROM submissions WHERE team_id = ? AND status IN ('SUBMITTED','JUDGING','SCORED','AUDIT_HELD','FINAL')",
  ).get(teamId) as { c: number };
  return row.c;
}

export function teamClusterCount(ctx: Ctx, teamId: string): number {
  const row = ctx.db.query(
    "SELECT COUNT(DISTINCT cluster_id) c FROM submissions WHERE team_id = ? AND cluster_id IS NOT NULL AND status IN ('SUBMITTED','JUDGING','SCORED','AUDIT_HELD','FINAL')",
  ).get(teamId) as { c: number };
  return row.c;
}

export function clusterCapRemaining(ctx: Ctx, teamId: string, clusterId: string | null): number {
  if (!clusterId) return 20;
  const row = ctx.db.query(
    "SELECT COALESCE(SUM(final_points), 0) s FROM submissions WHERE team_id = ? AND cluster_id = ? AND status IN ('SCORED','AUDIT_HELD','FINAL')",
  ).get(teamId, clusterId) as { s: number };
  return Math.max(0, 20 - row.s);
}
