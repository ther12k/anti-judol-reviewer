// HTTP server — Bun + Elysia 2 (Agentic Setup stack: Bun + Elysia 2 + SQLite).
// Migrated 2026-12-06 from plain Bun.serve (zero deps) to Elysia 2.0.0-rc.7.
// Routes and behaviour are identical to the Bun.serve build: same paths,
// same status codes, same response bodies. Handlers read the raw Request
// (request.formData() / request.json()) exactly as before — Elysia's parsed
// `body` is deliberately never used, because Elysia's form parser mangles
// dotted field names ("claims.json" -> nested object) and would break uploads.
// API base /api/v1 per the design's API table (Phase 1 + Phase 2 subset).
// Pages are server-rendered HTML, Indonesian participant-facing text.

import { Elysia } from "elysia";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { openStore, seed, getSetting, setSetting, audit, nowIso, newId, nextQueueId, teamTotal, teamSubmissionCount, teamClusterCount } from "./store.ts";
import {
  ensureBootstrapKey, createApiKey, listApiKeys, revokeApiKey, verifyApiKey,
  createSession, validateSession, deleteSession, upsertGoogleUser,
  googleConfig, buildGoogleAuthUrl, newOAuthState, exchangeCodeForTokens,
  fetchGoogleUserinfo, emailAllowed, SESSION_COOKIE, SESSION_TTL_SECONDS,
  type ApiScope,
} from "./auth.ts";
import { validatePackage, preflightChecks, enqueueSubmit, queuePosition, gapWaitSeconds, startWorker, isWindowOpen, WindowClosedError, WINDOW_CLOSED_MESSAGE, type QueueReceipt } from "./queue.ts";
import { previewSubmission, previewContext, SCREENSHOT_WARNING_CODE } from "./validate.ts";
import { scoreSubmission, type Verdict } from "./scoring.ts";
import { REGISTRY, BASIC_CAP, CLUSTER_CAP, GAP_SECONDS } from "./registry.ts";
import { shell, esc, verdictBadge, fmtGap, greeting, gapRing, icon, type TabKey } from "./ui.ts";

const PORT = parseInt(process.env.PORT ?? "3000", 10);
const DATA_DIR = process.env.DATA_DIR ?? join(import.meta.dir, "..", "data");
mkdirSync(DATA_DIR, { recursive: true });
mkdirSync(join(DATA_DIR, "files"), { recursive: true });
const ctx = openStore(DATA_DIR);
seed(ctx);

// Operator token: env SIM_API_TOKEN, else generated once and stored.
let API_TOKEN = process.env.SIM_API_TOKEN ?? getSetting(ctx, "api_token", "");
if (!API_TOKEN) {
  API_TOKEN = `sim-${randomUUID().slice(0, 12)}`;
  setSetting(ctx, "api_token", API_TOKEN);
}
console.log(`[sim] API token (login / Bearer): ${API_TOKEN}`);

const TEAM_ID = "ther12k";

// API keys (auth upgrade 2026-12-06): env-seeded bootstrap key, if set.
// Only whether one was seeded is logged — never the value.
const BOOTSTRAP_SEEDED = ensureBootstrapKey(ctx, TEAM_ID);
console.log(`[sim] API keys: bootstrap ${BOOTSTRAP_SEEDED ? "seeded" : "not set / already present"}; Google OAuth ${googleConfig() ? "configured" : "NOT configured (set GOOGLE_CLIENT_ID/SECRET — see docs/google-oauth-setup.md)"}`);

const FICTIONAL_SCORES: Record<string, number> = {
  "tim-fiksi-01": 132.4,
  "tim-fiksi-02": 121.0,
  "tim-fiksi-03": 98.5,
  "tim-fiksi-04": 76.2,
  "tim-fiksi-05": 54.0,
};

// ---------- helpers ----------
const json = (data: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "content-type": "application/json", ...extraHeaders },
  });
const err = (status: number, code: string, message: string, extra: Record<string, unknown> = {}) =>
  json({ error: code, message, ...extra }, status);

// Window gate (change #6 — window closed 2026-12-06 23:59 WIB): when the
// submission window is closed, intake rejects BEFORE any validation or
// queueing work — no queue entry, no gap spent, no score change. Validate
// (preview-only) and reads stay open. The check itself lives in queue.ts
// (change #8) so every enqueue path shares it; the handlers below keep the
// early check so a closed window still answers 422 without reading the
// upload, and the race guard after it so a window that closes mid-intake
// still answers 422 instead of 500.
const windowClosedErr = () => err(422, "window_closed", WINDOW_CLOSED_MESSAGE);

type AuthInfo =
  | { kind: "operator" }
  | { kind: "apikey"; scope: ApiScope; keyId: string }
  | { kind: "session"; email: string };

function cookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// Auth resolution (auth upgrade 2026-12-06): operator token (Bearer or
// sim_token cookie) > API key (Bearer ajr_..., hashed in SQLite, scope
// read/submit) > Gmail session cookie (ajr_session). The operator token
// keeps working during the transition.
function authInfo(req: Request): AuthInfo | null {
  const h = req.headers.get("authorization") ?? "";
  if (h === `Bearer ${API_TOKEN}`) return { kind: "operator" };
  if (h.startsWith("Bearer ")) {
    const v = verifyApiKey(ctx, h.slice("Bearer ".length));
    if (v.ok) return { kind: "apikey", scope: v.meta.scope, keyId: v.meta.id };
  }
  const c = cookies(req);
  if (c.sim_token === API_TOKEN) return { kind: "operator" };
  if (c[SESSION_COOKIE]) {
    const email = validateSession(ctx, c[SESSION_COOKIE]);
    if (email) return { kind: "session", email };
  }
  return null;
}

function authed(req: Request): boolean {
  return authInfo(req) !== null;
}

function isOperator(req: Request): boolean {
  return authInfo(req)?.kind === "operator";
}

function teamClaimCount(): number {
  const row = ctx.db.query(
    "SELECT COUNT(*) c FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ?",
  ).get(TEAM_ID) as { c: number };
  return row.c;
}

// Page shell: Arena "HackArena 2026" design (src/ui.ts). `active` is the
// nav tab; `onDashboard` makes the tabs switch sections on /dashboard
// instead of navigating. The team chip shows the live claim count.
function page(title: string, body: string, active: TabKey = "", onDashboard = false): Response {
  return new Response(shell({ title, body, active, onDashboard, teamChipValue: teamClaimCount() }), {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

async function readPackage(req: Request): Promise<{ claimsBuf: Buffer; dossierBuf: Buffer; combined: boolean } | { error: Response }> {
  const ct = req.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const form = await req.formData();
    const claimsFile = form.get("claims.json") ?? form.get("claims");
    const dossierFile = form.get("dossier.pdf") ?? form.get("dossier");
    const combined = String(form.get("combined") ?? "") === "1" || String(form.get("combined") ?? "") === "true";
    if (!(claimsFile instanceof File) || !(dossierFile instanceof File)) {
      return { error: err(400, "missing_files", "Kirim claims.json dan dossier.pdf sebagai multipart (field claims.json + dossier.pdf).") };
    }
    return {
      claimsBuf: Buffer.from(await claimsFile.arrayBuffer()),
      dossierBuf: Buffer.from(await dossierFile.arrayBuffer()),
      combined,
    };
  }
  // JSON alternative for scripting: { claims: {...}, dossier_base64: "...", combined: true }
  try {
    const body = (await req.json()) as { claims: unknown; dossier_base64: string; combined?: boolean };
    if (!body.claims || !body.dossier_base64) {
      return { error: err(400, "missing_files", "Kirim {claims, dossier_base64} sebagai JSON, atau multipart claims.json + dossier.pdf.") };
    }
    return {
      claimsBuf: Buffer.from(JSON.stringify(body.claims)),
      dossierBuf: Buffer.from(body.dossier_base64, "base64"),
      combined: body.combined === true,
    };
  } catch {
    return { error: err(400, "bad_body", "Body tidak bisa dibaca (multipart atau JSON).") };
  }
}

function submissionsList(teamId: string) {
  return ctx.db
    .query("SELECT * FROM submissions WHERE team_id = ? ORDER BY accepted_at DESC, submitted_at DESC")
    .all(teamId) as Record<string, unknown>[];
}

function leaderboardRows() {
  const rows: { team: string; score: number; submissions: number; clusters: number; fictional: boolean; pending: number }[] = [];
  const teams = ctx.db.query("SELECT id, name, status FROM teams").all() as { id: string; name: string; status: string }[];
  for (const t of teams) {
    if (t.status === "fictional") {
      rows.push({ team: t.name, score: FICTIONAL_SCORES[t.id] ?? 0, submissions: 20 + t.id.charCodeAt(9) % 8, clusters: 12, fictional: true, pending: 0 });
    } else {
      const pending = ctx.db.query(
        "SELECT COALESCE(SUM(c.points_awarded),0) s FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? AND c.verdict = 'DITAHAN'",
      ).get(t.id) as { s: number };
      void pending;
      const held = ctx.db.query(
        "SELECT COUNT(*) c FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? AND c.verdict = 'DITAHAN'",
      ).get(t.id) as { c: number };
      rows.push({
        team: t.name,
        score: teamTotal(ctx, t.id),
        submissions: teamSubmissionCount(ctx, t.id),
        clusters: teamClusterCount(ctx, t.id),
        fictional: false,
        pending: held.c,
      });
    }
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
}

// ---------- server (Elysia 2) ----------
const app = new Elysia()
  .onError(({ error, request }) => {
    // Elysia 2.0.0-rc.7 does not populate the onError context `code` for
    // routing errors (it is undefined); branch on the error object instead.
    // NotFound carries status 404 and code "not-found" (Elysia 1.x used
    // "NOT_FOUND" — both spellings are accepted here). Wrong-method on an
    // existing path is also a NotFound, matching the old if-chain's 404.
    const status = (error as { status?: number })?.status;
    const errCode = (error as { code?: string })?.code;
    if (status === 404 || errCode === "not-found" || errCode === "NOT_FOUND") {
      const url = new URL(request.url);
      if (url.pathname.startsWith("/api/v1")) {
        if (!authed(request)) return err(401, "unauthorized", "Butuh Authorization: Bearer <token> atau cookie login.");
        return err(404, "not_found", `Rute API tidak dikenal: ${request.method} ${url.pathname.slice("/api/v1".length) || "/"}`);
      }
      return page("Tidak ditemukan", `<h1 class="page-title">404</h1><p class="page-sub">Halaman tidak ditemukan. <a href="/">Kembali ke beranda</a>.</p>`);
    }
  })
  // ----- public pages -----
  .get("/", () => {
    const rows = leaderboardRows();
    const mine = rows.findIndex((r) => r.team === "ther12k") + 1;
    return page(
      "Beranda",
      `<h1 class="page-title">Simulasi Server Submisi IMPHNEN 303</h1>
        <p class="page-sub">Portal latihan yang meniru portal asli 6 Desember 2026 — format submisi, aturan skor, status judging, dan leaderboard yang sama — ditambah perbaikan yang tidak dimiliki portal asli: <b>antrian submit</b> (tidak ada lagi 503 saat submit), pre-flight sebelum gap terbuang, dan antrian laporan kualitas pasca-jendela.</p>
        <div class="card"><b>Status tim ther12k:</b> skor <b>${rows.find((r) => r.team === "ther12k")?.score ?? 0}</b> — peringkat ${mine || "—"} dari ${rows.length} tim (latihan).<br>
        <span class="muted">Jendela latihan ditutup ${esc(getSetting(ctx, "window_close_at", ""))} WIB. Skor di sini adalah skor latihan, bukan skor panitia.</span></div>
        <div class="card"><b>Cara mencoba submit:</b> buka <a href="/submit">Submit</a>, unggah claims.json + dossier.pdf. Server menjawab <b>202 Accepted</b> + posisi antrian — lalu judging berjalan async. Pantau di <a href="/dashboard#queue">Antrian</a> dan <a href="/dashboard">Dashboard</a>.<br><br><a class="btn-solid" href="/submit">+ New submission</a></div>
        <div class="card"><b>Yang sudah dibangun (Fase 1 + 2):</b> scoring engine deterministik (12 langkah, sampel komite = 20 poin — teruji), judge deterministik, lifecycle + gap ${GAP_SECONDS} detik, antrian submit (202, bukan 503), pre-flight, pipeline kandidat → verifikasi → generate → antrian → receipt, leaderboard + baris posisi sendiri yang menempel.</div>
        <div class="card"><b>Belum dibangun (Fase 3–4):</b> cluster engine + trace gateway + recorded/model judge, konsol auditor, dashboard ketidaksepakatan judge, antrian laporan kualitas, mode replay/what-if, dan golden replay offline.</div>`,
    );
  })
  .get("/rules", () => {
    const rows = Object.values(REGISTRY)
      .map((d) => `<tr><td><b>${d.code}</b></td><td>${d.points}</td><td>${d.cls}</td><td>${esc(d.what)}</td></tr>`)
      .join("");
    return page(
      "Aturan & Skor",
      `<h1 class="page-title">Aturan &amp; Skor</h1>
        <p class="page-sub">Urutan scoring bersifat normatif (12 langkah): eligible → milestone aksi → gate → cap info dasar (8) → subtotal → cap klaster (20) → kredit konfirmasi (×0.1, maks 5) → pengali urutan klaster (klaster 1–4 ×1.0, ke-5+ ×0.5) → pengali urutan submisi (1–60 ×1.0, ke-61+ ×0.5) → penalti (−2 per temuan palsu terkonfirmasi auditor) → pembulatan 1 desimal (half-up). Diskon ×0.5 <b>tidak</b> menumpuk secara default (<code>stack_discounts=false</code>).</p>
        <p class="muted" style="margin-top:10px">Interpretasi yang didokumentasikan: submisi yang membawa klaim KLASTER_* mengatribusikan SELURUH subtotalnya ke klaster untuk keperluan cap 20 — ini satu-satunya bacaan yang membuat sampel komite (nominal 29) menjadi 20. Pemotongan cap diatribusikan ke klaim dalam urutan claims.json terbalik.</p>
        <div class="card"><table><tr><th>Kode</th><th>Poin</th><th>Kelas</th><th>Syarat</th></tr>${rows}</table></div>
        <p class="muted" style="margin-top:12px">Gap ${GAP_SECONDS} detik dimulai <b>saat acceptance</b> saja (bukan saat upload/antri). DITAHAN = 0 sementara, tidak masuk cap/gate/pengali. TIDAK VALID ≠ TIDAK DIHITUNG. DEEP_* (10 kode) tidak diterima portal — hanya di antrian laporan kualitas pasca-jendela (Fase 3).</p>`,
    );
  })
  .get("/dashboard", ({ request }) => {
    if (!authed(request)) {
      return page("Login", `<h1 class="page-title">Login</h1><p class="page-sub">Masuk dengan Gmail atau token operator:</p><div class="card"><p style="margin-bottom:12px"><a class="btn-solid" href="/auth/google">Masuk dengan Gmail</a></p><p class="muted" style="margin-bottom:12px">Login Gmail memakai akun Google (OAuth 2.0). Token operator tetap bisa dipakai di bawah.</p><form method="post" action="/auth/login"><input name="token" type="password" placeholder="sim-..." style="width:280px"><br><br><button class="btn-solid" type="submit">Masuk dengan token</button></form></div>`);
    }
    const auth = authInfo(request);
    const sessionLine =
      auth?.kind === "session"
        ? `<p class="muted">Login sebagai ${esc(auth.email)} (Gmail) · <a href="/auth/logout">Keluar</a></p>`
        : "";
    const subs = submissionsList(TEAM_ID);
    const total = teamTotal(ctx, TEAM_ID);
    const rows = leaderboardRows();
    const rank = rows.findIndex((r) => r.team === "ther12k") + 1;
    const gapWait = gapWaitSeconds(ctx, TEAM_ID);
    const key = ctx.db.query("SELECT * FROM api_keys WHERE team_id = ?").get(TEAM_ID) as Record<string, unknown>;
    const notices = ctx.db.query("SELECT * FROM notices ORDER BY published_at DESC").all() as Record<string, unknown>[];
    const queue = ctx.db.query("SELECT * FROM queue_jobs WHERE status IN ('QUEUED','ACCEPTED') ORDER BY priority DESC, created_at ASC").all() as Record<string, unknown>[];
    const events = ctx.db.query("SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 15").all() as Record<string, unknown>[];
    // Live claim stats for the hero: one progress segment per claim
    // (pink = DIHITUNG, dark grey = DITAHAN, light grey = other).
    const allClaims = ctx.db.query(
      "SELECT c.verdict, c.verdict_reason FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE s.team_id = ? ORDER BY c.rowid",
    ).all(TEAM_ID) as { verdict: string; verdict_reason: string | null }[];
    const counted = allClaims.filter((c) => c.verdict === "DIHITUNG").length;
    const heldClaims = allClaims.filter((c) => c.verdict === "DITAHAN");
    const heldWithReply = heldClaims.filter((c) => c.verdict_reason && c.verdict_reason.trim()).length;
    const segments = allClaims
      .map((c) => `<span class="seg${c.verdict === "DIHITUNG" ? " on" : c.verdict === "DITAHAN" ? " held" : ""}"></span>`)
      .join("");
    // Team directly above on the leaderboard (real row) + point gap.
    const above = rank > 1 ? rows[rank - 2] : null;
    const need = above ? Math.round((above.score - total) * 10) / 10 : 0;
    const heroNote =
      above && above.score > total
        ? `Rank #${rank - 1} holds <b>${above.score}</b> points. You need <b>${need}</b> more to move above it.`
        : above
          ? `You are level with rank #${rank - 1} at <b>${above.score}</b> points.`
          : `You lead the board — #1 of ${rows.length}.`;
    // In-testing = pipeline jobs still in flight; receipt = latest of them.
    const inFlight = ctx.db.query(
      "SELECT * FROM queue_jobs WHERE team_id = ? AND status IN ('QUEUED','ACCEPTED','JUDGING') ORDER BY created_at DESC",
    ).all(TEAM_ID) as Record<string, unknown>[];
    const latestAccepted = subs.find((s) => s.accepted_at);
    const gapReceipt = latestAccepted ? String(latestAccepted.queue_receipt_id ?? latestAccepted.id) : "—";
    const subsRows = subs.length
      ? `<table><tr><th>ID</th><th>Seed</th><th>Status</th><th>Poin</th><th>Update</th></tr>${subs.map((s) => `<tr><td><a href="/submissions/${esc(String(s.id))}">${esc(String(s.id))}</a></td><td>${esc(String(s.seed_domain))}</td><td>${esc(String(s.status))}</td><td class="tnum">${s.provisional_points ?? 0}</td><td>${s.update_count}/5</td></tr>`).join("")}</table>`
      : `<p class="empty">Belum ada submisi. <a href="/submit">Kirim yang pertama</a>.</p>`;
    const queueRows = queue.length
      ? `<table><tr><th>Antrian</th><th>Seed</th><th>Status</th><th>Prioritas</th></tr>${queue.map((q) => `<tr><td>${esc(String(q.id))}</td><td>${esc(String(q.seed_domain))}</td><td>${esc(String(q.status))}</td><td>${esc(String(q.priority))}</td></tr>`).join("")}</table>`
      : `<p class="empty">Antrian kosong.</p>`;
    const lbRows = rows
      .map((r, i) => `<tr class="${r.team === "ther12k" ? "row-own" : ""}"><td class="tnum">${i + 1}</td><td>${esc(r.team)}${r.fictional ? ' <span class="pill">fiksi</span>' : ""}</td><td class="tnum"><b>${r.score}</b></td><td class="tnum">${r.submissions}</td><td class="tnum">${r.clusters}</td><td>${r.pending ? `${r.pending} DITAHAN` : "—"}</td></tr>`)
      .join("");
    const pinned = rank >= 1 ? `<div class="pinned"><b>Posisi kamu:</b> #${rank} — ther12k — <b>${rows[rank - 1].score}</b> poin (${rows[rank - 1].submissions} submisi, ${rows[rank - 1].clusters} klaster)</div>` : "";
    return page(
      "Dashboard",
      `<div class="tabpanel show" data-panel="overview">
        ${sessionLine}
        <section class="hero"><div class="hero-glow"></div><div class="hero-in">
          <div class="hero-team"><span class="hero-av">${allClaims.length}</span><div><p class="hero-greet">${greeting()}</p><h1 class="hero-name">ther12k</h1></div></div>
          <div class="hero-points"><div><p class="hero-points-label">Points counted</p><p class="bignum tnum">${total}</p></div>
          <div><div class="seg-head"><span><b>${counted}</b> of ${allClaims.length} claims counted</span><span class="mono">${counted}/${allClaims.length}</span></div>
          ${allClaims.length ? `<div class="segments">${segments}</div>` : `<p class="empty">Belum ada klaim — kirim submisi pertama.</p>`}
          <p class="hero-note">${heroNote}</p></div></div>
          <div class="gap-strip" data-gap-seconds="${gapWait}">${gapRing(gapWait)}
            <div class="gap-text"><p class="gap-title" data-gap-title>${gapWait > 0 ? `Next submission opens in ${fmtGap(gapWait)}` : "Ready to submit"}</p>
            <p class="gap-sub" data-gap-sub>${gapWait > 0 ? `${GAP_SECONDS}-second gap running since receipt ${esc(gapReceipt)}.` : `Gap ${GAP_SECONDS} detik sudah lewat — kirim submisi berikutnya.`}</p></div>
            <a class="btn-solid" href="/submit">+ New submission</a><a class="btn-ghost" href="/leaderboard" aria-label="Leaderboard">${icon("trophy")}</a></div>
        </div></section>
        <div class="statgrid">
          <div class="stat"><p class="stat-label">${icon("trophy")} Rank</p><p class="stat-value tnum">#${rank || "—"}</p><p class="stat-sub">of ${rows.length} teams</p></div>
          <div class="stat"><p class="stat-label">${icon("check")} DIHITUNG</p><p class="stat-value tnum">${counted}</p><p class="stat-sub">counted toward points</p></div>
          <div class="stat"><p class="stat-label">${icon("hand")} DITAHAN</p><p class="stat-value tnum">${heldClaims.length}</p><p class="stat-sub">${heldClaims.length ? `${heldWithReply} has a judge reply` : "no held claims"}</p></div>
          <div class="stat"><p class="stat-label">In testing</p><p class="stat-value tnum">${inFlight.length}</p><p class="stat-sub">${inFlight.length ? `receipt ${esc(String(inFlight[0].id))}` : "no active receipt"}</p></div>
        </div>
        <div class="card"><b>Kunci AI:</b> ${esc(String(key?.masked ?? ""))} (${esc(String(key?.provider ?? ""))}) — kedaluwarsa ${esc(String(key?.expires_at ?? ""))} · limit ${esc(String(key?.rpm_limit ?? ""))}/menit · <a href="/api/v1/teams/me/ai-usage">log pemakaian</a><br>
        <span class="muted">Skor <b>${total}</b> · Submisi ${teamSubmissionCount(ctx, TEAM_ID)} (slot penuh-poin: 60) · Klaster ${teamClusterCount(ctx, TEAM_ID)} (penuh: 4) · Jendela latihan ditutup ${esc(getSetting(ctx, "window_close_at", ""))} WIB</span></div>
        <h2 class="section-title">Pengumuman</h2>${notices.map((n) => `<div class="card"><b>${esc(String(n.title))}</b><br>${esc(String(n.body))}</div>`).join("")}
        <h2 class="section-title">Timeline</h2><div class="card">${events.map((e) => `<div class="timeline-item">${esc(String(e.created_at))} — <b>${esc(String(e.action))}</b> ${esc(String(e.entity_id))}</div>`).join("")}</div>
      </div>
      <div class="tabpanel" data-panel="submissions">
        <h1 class="page-title">Submissions</h1><p class="page-sub">Semua submisi tim ther12k. Klik ID untuk per-claim verdicts + jejak skor.</p>
        <div class="card">${subsRows}<p style="margin-top:10px"><a href="/receipts">Lihat receipt →</a></p></div>
      </div>
      <div class="tabpanel" data-panel="queue">
        <h1 class="page-title">Queue</h1><p class="page-sub">Submit bersifat antrian: upload diterima langsung (202), judging/scoring berjalan async. Posisi dan ETA terlihat di sini — tidak ada halaman error saat beban tinggi.</p>
        <div class="card">${queueRows}<p style="margin-top:10px"><a href="/queue">Riwayat antrian lengkap (30 terakhir) →</a></p></div>
      </div>
      <div class="tabpanel" data-panel="leaderboard">
        <h1 class="page-title">Leaderboard (latihan)</h1><p class="page-sub">Poin DITAHAN ditampilkan terpisah — bukan sebagai kegagalan 0 poin. Tim fiksi hanya untuk latihan.</p>
        <div class="card"><table><tr><th>#</th><th>Tim</th><th>Skor</th><th>Submisi</th><th>Klaster</th><th>Tertahan</th></tr>${lbRows}</table></div>
        ${pinned}
      </div>`,
      "overview",
      true,
    );
  })
  .get("/submit", () =>
    page(
      "Submit",
      `<h1 class="page-title">Submit paket</h1>
        <p class="page-sub">Unggah <b>claims.json</b> + <b>dossier.pdf</b>. Server menjawab <b>202 Accepted</b> beserta posisi antrian — judging dan scoring berjalan async. Tidak ada 503 saat submit, walau antrean panjang.</p>
        <div class="card"><form method="post" action="/api/v1/submissions" enctype="multipart/form-data">
          <p style="margin-bottom:12px">claims.json<br><input type="file" name="claims.json" accept=".json" required></p>
          <p style="margin-bottom:12px">dossier.pdf<br><input type="file" name="dossier.pdf" accept=".pdf" required></p>
          <p style="margin-bottom:14px"><label><input type="checkbox" name="combined" value="1"> Paket gabungan (best submission — beberapa domain dalam satu claims.json, kode item boleh berulang)</label></p>
          <p><button class="btn-solid" type="submit">Kirim ke antrian</button></p>
        </form></div>
        <p class="muted" style="margin-top:12px">Atau via curl dengan API key / token operator: <code>curl -X POST /api/v1/submissions -H "Authorization: Bearer ajr_..." -F claims.json=@claims.json -F dossier.pdf=@dossier.pdf</code> — buat API key lewat <code>POST /api/v1/admin/api-keys</code> (butuh token operator).</p>
        <p class="muted">Pre-flight berjalan sebelum gap terbuang: ai_used placeholder, found_at basi, dan klaim EVID_ACTIVE/EVID_FINGERPRINT berbasis teks saja akan ditolak — tanpa menghabiskan gap.</p>`,
    ),
  )
  .get("/leaderboard", () => {
    const rows = leaderboardRows();
    const mine = rows.findIndex((r) => r.team === "ther12k");
    const body = rows
      .map((r, i) => `<tr class="${r.team === "ther12k" ? "row-own" : ""}"><td class="tnum">${i + 1}</td><td>${esc(r.team)}${r.fictional ? ' <span class="pill">fiksi</span>' : ""}</td><td class="tnum"><b>${r.score}</b></td><td class="tnum">${r.submissions}</td><td class="tnum">${r.clusters}</td><td>${r.pending ? `${r.pending} DITAHAN` : "—"}</td></tr>`)
      .join("");
    const pinned = mine >= 0 ? `<div class="pinned"><b>Posisi kamu:</b> #${mine + 1} — ther12k — <b>${rows[mine].score}</b> poin (${rows[mine].submissions} submisi, ${rows[mine].clusters} klaster)</div>` : "";
    return page("Leaderboard", `<h1 class="page-title">Leaderboard (latihan)</h1><p class="page-sub">Poin DITAHAN ditampilkan terpisah — bukan sebagai kegagalan 0 poin. Tim fiksi hanya untuk latihan.</p><div class="card"><table><tr><th>#</th><th>Tim</th><th>Skor</th><th>Submisi</th><th>Klaster</th><th>Tertahan</th></tr>${body}</table></div>${pinned}`, "leaderboard");
  })
  .get("/queue", () => {
    const jobs = ctx.db.query("SELECT * FROM queue_jobs ORDER BY created_at DESC LIMIT 30").all() as Record<string, unknown>[];
    return page(
      "Antrian",
      `<h1 class="page-title">Antrian submit</h1><p class="page-sub">Submit bersifat antrian: upload diterima langsung (202), judging/scoring berjalan async. Posisi dan ETA terlihat di sini — tidak ada halaman error saat beban tinggi.</p>
        <div class="card"><table><tr><th>ID</th><th>Jenis</th><th>Seed</th><th>Status</th><th>Prioritas</th><th>Submisi</th></tr>${jobs.map((j) => `<tr><td>${esc(String(j.id))}</td><td>${esc(String(j.kind))}</td><td>${esc(String(j.seed_domain))}</td><td>${esc(String(j.status))}</td><td>${esc(String(j.priority))}</td><td>${j.submission_id ? `<a href="/submissions/${esc(String(j.submission_id))}">${esc(String(j.submission_id))}</a>` : "—"}</td></tr>`).join("")}</table></div>`,
      "queue",
    );
  })
  .get("/receipts", () => {
    const subs = submissionsList(TEAM_ID).filter((s) => s.accepted_at);
    return page(
      "Receipt",
      `<h1 class="page-title">Receipt</h1><p class="page-sub">Receipt diterbitkan saat acceptance — bukti submisi itu ada.</p>
        <div class="card"><table><tr><th>Submisi</th><th>Seed</th><th>Diterima</th><th>Poin provisional</th><th>Update</th></tr>${subs.map((s) => `<tr><td><a href="/submissions/${esc(String(s.id))}">${esc(String(s.id))}</a></td><td>${esc(String(s.seed_domain))}</td><td>${esc(String(s.accepted_at))}</td><td class="tnum">${s.provisional_points ?? 0}</td><td>${s.update_count}/5</td></tr>`).join("")}</table></div>`,
      "submissions",
    );
  })
  .get("/submissions/:id", ({ params }) => {
    const id = decodeURIComponent(params.id);
    const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | null;
    if (!sub) return page("Tidak ditemukan", `<h1>Submisi ${esc(id)} tidak ditemukan.</h1>`);
    const claims = ctx.db.query("SELECT * FROM claims WHERE submission_id = ? ORDER BY rowid").all(id) as Record<string, unknown>[];
    const trace = sub.score_trace_json ? JSON.parse(String(sub.score_trace_json)) : null;
    return page(
      `Submisi ${id}`,
      `<h1 class="page-title">${esc(String(sub.seed_domain))} — ${esc(String(sub.id))}</h1>
        <div class="card">Status: <b>${esc(String(sub.status))}</b> · Poin provisional: <b>${sub.provisional_points ?? 0}</b> · Update: ${sub.update_count}/5 · Diterima: ${esc(String(sub.accepted_at ?? "—"))}<br>
        <span class="muted">Dossier: ${esc(String(sub.dossier_hash ?? ""))} · ${sub.dossier_pages} halaman · ai_used: ${esc(String(sub.ai_used ?? ""))}</span></div>
        <h2 class="section-title">Klaim</h2><div class="card"><table><tr><th>Kode</th><th>Hal.</th><th>Verdict</th><th>Poin</th><th>Alasan</th></tr>
        ${claims.map((c) => `<tr><td><b>${esc(String(c.item_code))}</b></td><td class="tnum">${c.evidence_page}</td><td>${verdictBadge(String(c.verdict))}</td><td class="tnum">${c.points_awarded ?? 0}</td><td>${esc(String(c.verdict_reason ?? c.score_reason ?? ""))}</td></tr>`).join("")}</table></div>
        ${trace ? `<h2 class="section-title">Jejak skor (per langkah)</h2><pre>${esc(trace.steps?.join("\n") ?? "")}\n\n${trace.trace?.map((t: Record<string, unknown>) => `${t.item_code}: ${t.verdict_in} -> ${t.verdict_out}, ${t.counted_points} poin — ${t.reason}`).join("\n") ?? ""}</pre>` : `<p class="empty">Jejak skor muncul setelah judging selesai.</p>`}`,
      "submissions",
    );
  })
  .get("/files/*", ({ request, params }) => {
    if (!authed(request)) return err(401, "unauthorized", "Butuh token.");
    const name = decodeURIComponent(params["*"]);
    const full = join(DATA_DIR, "files", name);
    if (!existsSync(full) || name.includes("..")) return err(404, "not_found", "File tidak ditemukan.");
    return new Response(readFileSync(full), { headers: { "content-type": name.endsWith(".pdf") ? "application/pdf" : "application/json" } });
  })
  // ----- auth -----
  .post("/auth/login", async ({ request }) => {
    const form = await request.formData().catch(() => null);
    const token = form?.get("token");
    if (token === API_TOKEN) {
      return new Response(null, { status: 303, headers: { "set-cookie": `sim_token=${API_TOKEN}; Path=/; HttpOnly`, location: "/dashboard" } });
    }
    return page("Login", `<h1>Login</h1><p class="bad">Token salah.</p><a href="/dashboard">Coba lagi</a>`);
  })
  // Google OAuth 2.0 — dashboard login via Gmail (auth upgrade 2026-12-06).
  // Client ID/secret come from env only. If not configured, the page says
  // so and points at docs/google-oauth-setup.md instead of failing silently.
  .get("/auth/google", () => {
    const cfg = googleConfig();
    if (!cfg) {
      const redirectUri = `${(process.env.PUBLIC_BASE_URL ?? "https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech").replace(/\/$/, "")}/auth/google/callback`;
      return page(
        "Login Gmail belum disiapkan",
        `<h1 class="page-title">Login Gmail belum disiapkan</h1><p class="page-sub">Google OAuth belum dikonfigurasi di server ini (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET belum diset).</p><div class="card">Langkahnya ada di <code>docs/google-oauth-setup.md</code> di repo: buat OAuth client di Google Cloud Console, set Authorized redirect URI ke <code>${esc(redirectUri)}</code>, lalu isi env di server dan restart.<br><br>Sementara itu, login pakai token operator.<br><br><a class="btn-solid" href="/dashboard">Kembali ke login</a></div>`,
      );
    }
    const state = newOAuthState();
    return new Response(null, {
      status: 303,
      headers: { "set-cookie": `oauth_state=${state}; Path=/; HttpOnly; Max-Age=600`, location: buildGoogleAuthUrl(cfg, state) },
    });
  })
  .get("/auth/google/callback", async ({ request }) => {
    const url = new URL(request.url);
    const cfg = googleConfig();
    if (!cfg) return page("Login gagal", `<h1>Login gagal</h1><p>Google OAuth belum dikonfigurasi.</p><a href="/dashboard">Kembali</a>`);
    const errParam = url.searchParams.get("error");
    if (errParam) return page("Login gagal", `<h1>Login gagal</h1><p>Google menolak login: ${esc(errParam)}.</p><a href="/dashboard">Kembali</a>`);
    const state = url.searchParams.get("state");
    const code = url.searchParams.get("code");
    if (!state || !code || cookies(request).oauth_state !== state) {
      return page("Login gagal", `<h1>Login gagal</h1><p>State OAuth tidak cocok atau kedaluwarsa — coba login lagi dari awal.</p><a href="/dashboard">Kembali</a>`);
    }
    try {
      const tokens = await exchangeCodeForTokens(cfg, code);
      const u = await fetchGoogleUserinfo(tokens.access_token);
      if (!emailAllowed(cfg, u.email)) {
        audit(ctx, "google", "login.denied", "user", u.email, {});
        return page("Login ditolak", `<h1>Login ditolak</h1><p>Akun ${esc(u.email)} tidak ada di daftar yang diizinkan (GOOGLE_ALLOWED_EMAILS).</p><a href="/dashboard">Kembali</a>`);
      }
      upsertGoogleUser(ctx, { google_sub: u.sub, email: u.email, name: u.name, picture: u.picture });
      const sess = createSession(ctx, u.email);
      audit(ctx, u.email, "login.google", "user", u.email, {});
      return new Response(null, {
        status: 303,
        headers: {
          "set-cookie": `${SESSION_COOKIE}=${sess.id}; Path=/; HttpOnly; Max-Age=${SESSION_TTL_SECONDS}`,
          location: "/dashboard",
        },
      });
    } catch (e) {
      return page("Login gagal", `<h1>Login gagal</h1><p>${esc(String(e))}</p><a href="/dashboard">Coba lagi</a>`);
    }
  })
  .get("/auth/logout", ({ request }) => {
    const c = cookies(request);
    if (c[SESSION_COOKIE]) deleteSession(ctx, c[SESSION_COOKIE]);
    return new Response(null, { status: 303, headers: { "set-cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0`, location: "/" } });
  })

  // ----- API -----
  // Mock trace gateway is the only /api/v1 route without auth (same as before);
  // every other API route sits behind the guard below.
  .group("/api/v1", (api) =>
    api
      .post("/ai/chat/completions", async ({ request }) => {
        // Mock trace gateway (Phase 3 gateway is a stub here): logs every attempt.
        const body = (await request.json().catch(() => ({}))) as { model?: string; seed?: string };
        const failRate = parseFloat(process.env.MOCK_FAIL_RATE ?? "0");
        const failed = Math.random() < failRate;
        ctx.db.query(
          "INSERT INTO ai_usage (id, api_key_id, team_id, model, provider, status, tokens, seed_domain, submission_id, recorded, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).run(newId(), "key-ther12k-netra", TEAM_ID, body.model ?? "mock-gateway", "Netra", failed ? "failed" : "success", failed ? 0 : 120, body.seed ?? null, null, 0, nowIso());
        if (failed) return err(503, "provider_unavailable", "Mock provider mengembalikan 503 (latihan flapping). Percobaan tetap tercatat di log.");
        return json({ id: `chatcmpl-mock-${randomUUID().slice(0, 8)}`, object: "chat.completion", choices: [{ message: { role: "assistant", content: "[mock gateway] trace tercatat." } }] });
      })
      .guard({
        beforeHandle: ({ request }) => {
          const a = authInfo(request);
          if (!a) return err(401, "unauthorized", "Butuh Authorization: Bearer <token> atau cookie login.");
          // Read-scope API keys may only GET; writes need submit scope (or
          // operator / Gmail session, which are full-access).
          if (request.method !== "GET" && a.kind === "apikey" && a.scope === "read") {
            return err(403, "insufficient_scope", "API key ini hanya read (GET). Pakai key scope submit atau token operator.");
          }
        },
      })
      // ----- API key administration (operator only — keys cannot create keys) -----
      .post("/admin/api-keys", async ({ request }) => {
        if (!isOperator(request)) return err(403, "forbidden", "Hanya operator yang boleh membuat API key.");
        const body = (await request.json().catch(() => ({}))) as { label?: string; scope?: string; expires_at?: string };
        const scope: ApiScope = body.scope === "read" ? "read" : "submit";
        const { meta, key } = createApiKey(ctx, { label: body.label ?? "unnamed", scope, teamId: TEAM_ID, expiresAt: body.expires_at ?? null });
        return json({ ...meta, key, note: "Simpan key ini sekarang — plaintext tidak akan ditampilkan lagi." }, 201);
      })
      .get("/admin/api-keys", ({ request }) => {
        if (!isOperator(request)) return err(403, "forbidden", "Hanya operator.");
        return json({ keys: listApiKeys(ctx) });
      })
      .post("/admin/api-keys/:id/revoke", ({ request, params }) => {
        if (!isOperator(request)) return err(403, "forbidden", "Hanya operator.");
        const ok = revokeApiKey(ctx, decodeURIComponent(params.id));
        if (!ok) return err(404, "not_found", "API key tidak ditemukan.");
        return json({ ok: true });
      })
      .get("/teams/me", () => {
        const team = ctx.db.query("SELECT * FROM teams WHERE id = ?").get(TEAM_ID) as Record<string, unknown>;
        return json({
          team,
          score: teamTotal(ctx, TEAM_ID),
          rank: leaderboardRows().findIndex((r) => r.team === "ther12k") + 1,
          submissions_used: teamSubmissionCount(ctx, TEAM_ID),
          clusters_counted: teamClusterCount(ctx, TEAM_ID),
          gap_wait_seconds: gapWaitSeconds(ctx, TEAM_ID),
          window_close_at: getSetting(ctx, "window_close_at", ""),
        });
      })
      .get("/teams/me/api-key", () => {
        const key = ctx.db.query("SELECT * FROM api_keys WHERE team_id = ?").get(TEAM_ID);
        return json(key);
      })
      .get("/teams/me/ai-usage", () => {
        const rows = ctx.db.query("SELECT * FROM ai_usage WHERE team_id = ? ORDER BY created_at DESC LIMIT 50").all(TEAM_ID);
        return json({ usage: rows });
      })
      .get("/candidates", () => json({ candidates: ctx.db.query("SELECT * FROM candidates ORDER BY created_at DESC").all() }))
      .post("/candidates/import", async ({ request }) => {
        const body = (await request.json()) as { domains: string[]; source?: string };
        const ids: string[] = [];
        for (const d of body.domains ?? []) {
          const id = newId();
          ctx.db.query("INSERT OR IGNORE INTO candidates (id, domain, source, status, created_at) VALUES (?, ?, ?, ?, ?)").run(
            id, d.toLowerCase(), body.source ?? "import", "new", nowIso(),
          );
          ids.push(id);
        }
        return json({ imported: ids.length, ids });
      })
      .post("/evidence-jobs", async ({ request }) => {
        const body = (await request.json()) as { seed_domain: string; kind?: string };
        if (!body.seed_domain) return err(400, "missing_seed", "seed_domain wajib.");
        const jobId = nextQueueId(ctx);
        const now = nowIso();
        ctx.db.query("INSERT INTO evidence_jobs (id, team_id, seed_domain, kind, status, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
          jobId, TEAM_ID, body.seed_domain, body.kind ?? "verify", "queued", "{}", now,
        );
        ctx.db.query(
          "INSERT INTO queue_jobs (id, kind, team_id, seed_domain, status, priority, payload_json, receipt_json, error_json, submission_id, created_at, updated_at, accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        ).run(jobId, "pipeline", TEAM_ID, body.seed_domain, "QUEUED", 0, JSON.stringify({ seed: body.seed_domain }), "{}", "{}", null, now, now, null);
        return json({ job_id: jobId, status: "QUEUED", status_url: `/api/v1/evidence-jobs/${jobId}` }, 202);
      })
      .get("/evidence-jobs/:id", ({ params }) => {
        const id = decodeURIComponent(params.id);
        const row = ctx.db.query("SELECT * FROM evidence_jobs WHERE id = ?").get(id);
        if (!row) return err(404, "not_found", "Evidence job tidak ditemukan.");
        return json(row);
      })
      .post("/packages/preflight", async ({ request }) => {
        const pkg = await readPackage(request);
        if ("error" in pkg) return pkg.error;
        const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
        if (!v.ok || !v.claims || !v.dossierPages) return json({ ok: false, errors: v.errors, warnings: v.warnings }, 422);
        const pre = preflightChecks(ctx, v.claims, v.dossierPages, TEAM_ID);
        return json({ ok: pre.ok && v.ok, structural: v, preflight: pre, nominal_points: v.nominalPoints }, pre.ok ? 200 : 422);
      })
      // Pre-submit checker (portal rules, docs/pre-submit-checker.md):
      // validate only — queues NOTHING. Same upload shape as submit.
      .post("/submissions/validate", async ({ request }) => {
        const pkg = await readPackage(request);
        if ("error" in pkg) return pkg.error;
        let claims: { seed_domain: string; claims: { item_code: string; evidence_page: number; ref_id?: string }[] };
        try {
          claims = JSON.parse(pkg.claimsBuf.toString("utf8"));
        } catch {
          return json({ ok: false, errors: ["claims.json tidak bisa diparse (bukan JSON valid)."] }, 422);
        }
        if (!Array.isArray(claims.claims) || !claims.seed_domain) {
          return json({ ok: false, errors: ["claims.json harus berisi seed_domain dan daftar claims."] }, 422);
        }
        if (pkg.dossierBuf.subarray(0, 4).toString() !== "%PDF") {
          return json({ ok: false, errors: ["Dossier bukan file PDF."] }, 422);
        }
        const validation = previewSubmission(claims, pkg.dossierBuf, previewContext(ctx, TEAM_ID, claims));
        return json({ ok: true, validation, queued: false, message: "Preview saja — tidak ada yang masuk antrian." });
      })
      .post("/submissions", async ({ request }) => {
        if (!isWindowOpen(ctx)) return windowClosedErr();
        const pkg = await readPackage(request);
        if ("error" in pkg) return pkg.error;
        const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
        if (!v.ok) return json({ ok: false, errors: v.errors, warnings: v.warnings }, 422);
        // NOTE: structural validation runs at intake so the caller gets an
        // immediate, specific rejection — but the upload is still accepted
        // into the queue only when structurally valid. Pre-flight (evidence
        // quality) runs async in the worker and never spends the gap.
        // The pre-submit checker block rides along so the submitter sees the
        // portal-rule verdicts (dedup / image / preview) at submit time.
        const validation = v.claims ? previewSubmission(v.claims, pkg.dossierBuf, previewContext(ctx, TEAM_ID, v.claims)) : null;
        let receipt: QueueReceipt;
        try {
          receipt = enqueueSubmit(ctx, { claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, TEAM_ID, pkg.combined, false);
        } catch (e) {
          if (e instanceof WindowClosedError) return windowClosedErr();
          throw e;
        }
        return json({ ...receipt, validation, message: "Diterima ke antrian. Judging/scoring berjalan async — cek status_url." }, 202);
      })
      .get("/submissions", () => json({ submissions: submissionsList(TEAM_ID) }))
      .get("/submissions/:id", ({ params }) => {
        const id = decodeURIComponent(params.id);
        const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | null;
        if (!sub) return err(404, "not_found", "Submisi tidak ditemukan.");
        const claims = ctx.db.query("SELECT * FROM claims WHERE submission_id = ? ORDER BY rowid").all(id);
        return json({ ...sub, claims });
      })
      .post("/submissions/:id/update", async ({ request, params }) => {
        if (!isWindowOpen(ctx)) return windowClosedErr();
        const id = decodeURIComponent(params.id);
        const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | null;
        if (!sub) return err(404, "not_found", "Submisi tidak ditemukan.");
        if ((sub.update_count as number) >= 5) return err(422, "updates_exhausted", "Maksimal 5 update per submisi.");
        const pkg = await readPackage(request);
        if ("error" in pkg) return pkg.error;
        const v = validatePackage({ claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, pkg.combined);
        if (!v.ok) return json({ ok: false, errors: v.errors }, 422);
        if (v.claims?.seed_domain !== sub.seed_domain) return err(422, "seed_mismatch", "Update harus memakai seed domain yang sama persis.");
        let receipt: QueueReceipt;
        try {
          receipt = enqueueSubmit(ctx, { claimsBuf: pkg.claimsBuf, dossierBuf: pkg.dossierBuf, claimsName: "claims.json", dossierName: "dossier.pdf" }, TEAM_ID, pkg.combined, true, id);
        } catch (e) {
          if (e instanceof WindowClosedError) return windowClosedErr();
          throw e;
        }
        return json({ ...receipt, submission_id: id, message: "Update diterima ke antrian." }, 202);
      })
      .get("/receipts", () => json({ receipts: submissionsList(TEAM_ID).filter((s) => s.accepted_at) }))
      .get("/leaderboard", () => json({ leaderboard: leaderboardRows() }))
      .get("/clusters", () => json({ clusters: ctx.db.query("SELECT * FROM clusters").all() }))
      .get("/clusters/:id", ({ params }) => {
        const id = decodeURIComponent(params.id);
        const c = ctx.db.query("SELECT * FROM clusters WHERE id = ?").get(id);
        if (!c) return err(404, "not_found", "Klaster tidak ditemukan.");
        const members = ctx.db.query("SELECT * FROM cluster_members WHERE cluster_id = ?").all(id);
        return json({ ...(c as object), members });
      })
      .get("/notices", () => json({ notices: ctx.db.query("SELECT * FROM notices ORDER BY published_at DESC").all() }))
      .get("/audit-events", ({ query }) => {
        const since = (query.since as string | undefined) ?? "1970-01-01";
        return json({ events: ctx.db.query("SELECT * FROM audit_events WHERE created_at >= ? ORDER BY created_at ASC LIMIT 200").all(since) });
      })
      .get("/queue/:id", ({ params }) => {
        const id = decodeURIComponent(params.id);
        const job = ctx.db.query("SELECT * FROM queue_jobs WHERE id = ?").get(id) as Record<string, unknown> | null;
        if (!job) return err(404, "not_found", "Antrian tidak ditemukan.");
        const pos = job.status === "QUEUED" ? queuePosition(ctx, id) : { position: 0, etaSeconds: 0 };
        return json({ ...job, position: pos.position, eta_seconds: pos.etaSeconds });
      })

      .post("/admin/window/open", () => {
        setSetting(ctx, "window_open", "true");
        audit(ctx, "admin", "window.open", "window", "main", {});
        return json({ window_open: true });
      })
      .post("/admin/window/close", () => {
        setSetting(ctx, "window_open", "false");
        audit(ctx, "admin", "window.close", "window", "main", {});
        return json({ window_open: false });
      })
      .post("/admin/notices", async ({ request }) => {
        const body = (await request.json()) as { title: string; body: string };
        ctx.db.query("INSERT INTO notices (id, title, body, published_at, published_by) VALUES (?, ?, ?, ?, ?)").run(
          newId(), body.title, body.body, nowIso(), "admin",
        );
        return json({ ok: true }, 201);
      })
      .post("/judge/:id/run", ({ params }) => {
        const id = decodeURIComponent(params.id);
        const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(id) as Record<string, unknown> | null;
        if (!sub) return err(404, "not_found", "Submisi tidak ditemukan.");
        return json({ ok: true, note: "Re-judging manual belum diimplementasikan di build ini — verdict tercatat dari judging saat submit. Gunakan update untuk mengirim ulang." });
      })
      .get("/audit/queue", () => {
        const held = ctx.db.query(
          "SELECT c.*, s.seed_domain FROM claims c JOIN submissions s ON s.id = c.submission_id WHERE c.verdict = 'DITAHAN' ORDER BY c.rowid",
        ).all();
        return json({ held });
      })
      .post("/audit/:id/decide", async ({ request, params }) => {
        const claimId = decodeURIComponent(params.id);
        const body = (await request.json()) as { verdict: string; reason: string };
        if (!["DIHITUNG", "TIDAK VALID"].includes(body.verdict) || !body.reason) {
          return err(400, "bad_decision", "Auditor harus memilih DIHITUNG atau TIDAK VALID beserta alasan.");
        }
        const claim = ctx.db.query("SELECT * FROM claims WHERE id = ?").get(claimId) as Record<string, unknown> | null;
        if (!claim) return err(404, "not_found", "Klaim tidak ditemukan.");
        const from = String(claim.verdict);
        ctx.db.query("UPDATE claims SET verdict = ?, verdict_reason = ? WHERE id = ?").run(body.verdict, body.reason, claimId);
        ctx.db.query("INSERT INTO verdict_events (id, claim_id, from_state, to_state, actor, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
          newId(), claimId, from, body.verdict, "auditor", body.reason, nowIso(),
        );
        // Full rescore of the submission (and its cluster mates) from step 1.
        const subId = String(claim.submission_id);
        const sub = ctx.db.query("SELECT * FROM submissions WHERE id = ?").get(subId) as Record<string, unknown>;
        const claimRows = ctx.db.query("SELECT id, item_code, verdict, score_reason FROM claims WHERE submission_id = ? ORDER BY rowid").all(subId) as { id: string; item_code: string; verdict: Verdict; score_reason: string | null }[];
        const result = scoreSubmission({
          claims: claimRows.map((c) => ({ item_code: c.item_code, verdict: c.verdict })),
          isFirstReporter: true,
          clusterIndex: sub.cluster_id ? 1 : 0,
          submissionIndex: 1,
          clusterCapRemaining: 20,
          stackDiscounts: getSetting(ctx, "stack_discounts", "false") === "true",
          confirmedFalse: 0,
        });
        // Apply per claim ROW (not per item_code) — duplicate codes have one
        // trace entry per occurrence. A screenshot_missing warning recorded
        // on the row (warning-only, change #9) survives the rescore: it is a
        // property of the dossier page, not of the verdict.
        for (let i = 0; i < result.trace.length; i++) {
          const t = result.trace[i];
          const prev = String(claimRows[i].score_reason ?? "");
          const scoreReason = prev.startsWith(`${SCREENSHOT_WARNING_CODE}:`) ? prev : t.reason;
          ctx.db.query("UPDATE claims SET verdict = ?, points_awarded = ?, score_reason = ? WHERE id = ?").run(
            t.verdict_out, t.counted_points, scoreReason, claimRows[i].id,
          );
        }
        ctx.db.query("UPDATE submissions SET provisional_points = ?, final_points = ?, score_trace_json = ? WHERE id = ?").run(
          result.final, result.final, JSON.stringify(result), subId,
        );
        audit(ctx, "auditor", "audit.decide", "claim", claimId, { from, to: body.verdict, rescore: result.final });
        return json({ ok: true, rescore: result.final });
      })
      .all("/quality-reports", () => json({ error: "not_in_build", message: "Antrian laporan kualitas pasca-jendela adalah Fase 3 — belum ada di build ini." }, 501))
      .all("/quality-reports/*", () => json({ error: "not_in_build", message: "Antrian laporan kualitas pasca-jendela adalah Fase 3 — belum ada di build ini." }, 501)),
  )
  .listen({ hostname: "0.0.0.0", port: PORT });

startWorker(ctx);
console.log(`[sim] IMPHNEN submission simulation listening on :${PORT} (data: ${DATA_DIR})`);
console.log(`[sim] judge_mode=${getSetting(ctx, "judge_mode", "deterministic")} stack_discounts=${getSetting(ctx, "stack_discounts", "false")} strict_preflight=${getSetting(ctx, "strict_preflight", "true")}`);
