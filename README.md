# IMPHNEN Submission-Server Simulation — build & deploy notes

Built 2026-12-06 (Phase 1 + Phase 2 of the design doc in
`~/workspace/goals/hackaton-anti-judol-imphnen/files/imphnen-submission-server-simulation-design/`).

## Stack — Agentic Setup (migrated 2026-12-06 ~17:30 WIB)

- **Bun 1.4.4 + Elysia 2.0.0-rc.7 + SQLite (bun:sqlite, `src/store.ts`, `sim.db`)** —
  the storage was already `bun:sqlite`; the migration rewrote only the HTTP layer
  (`src/server.ts`) from plain `Bun.serve` (zero deps) to Elysia 2. Routes,
  status codes, response bodies, auth, queue intake, judging and scoring are
  identical. `package.json` pins `elysia: 2.0.0-rc.7` (no stable 2.0.0 exists
  yet on npm — latest stable is 1.4.32; Rizky's other projects still pin 1.4.x).
- **One Elysia quirk found during migration:** handlers read the raw `Request`
  (`request.formData()` / `request.json()`) exactly as before and never touch
  Elysia's parsed `body` — Elysia's form parser mangles dotted field names
  (`claims.json` becomes a nested object and the File is lost). Also,
  Elysia 2.0.0-rc.7 does not populate the `onError` context `code` for routing
  errors (it is `undefined`); the 404 handler branches on the error object
  (`error.status === 404` / `error.code === "not-found"`) instead, which also
  covers the Elysia 1.x `"NOT_FOUND"` spelling.
- Scoring, registry and store schema untouched — only `src/server.ts` changed.

## What is deployed

- **URL:** https://3000-agre4ddp6cqdm52nz7ligzjs6q.instabox.tech
- **Machine:** InstaBox `dailystand-test` (`m_agre4ddp6cqdm52nz7ligzjs6q`), agent-browser, 4 vCPU / 8 GiB
  (recreated 2026-12-07 ~08:10 WIB — the previous machine
  `m_agrd7dvj6auhaci2tzmh7xogfa` was deleted with its DB; this is a fresh
  host with a fresh DB, redeployed from repo head 3fafb504 with change #9
  (image check warning-only). Sim PID 16331, MCP PID 5515. Window closed
  live on first start — the sim no longer accepts submissions, see change
  record #7 in `adoption-baseline-2026-12-06.md`.)
- **On the machine:** `/data/home/imphnen-sim/sim-bundle.mjs` (single-file Bun bundle of `src/`)
  and `/data/home/imphnen-sim/mcp-bundle.mjs` (MCP server, `src/mcp.ts`),
  both running via nohup — main server on port 3000, MCP server on port
  3001 (public URL https://3001-agre4ddp6cqdm52nz7ligzjs6q.instabox.tech
  after `publish-port`). Data (SQLite) at `/data/home/data/sim.db`
  (note: `../data` relative to the bundle, i.e. `/data/home/data`, not inside `imphnen-sim/`).
  Both processes share the one SQLite file (WAL mode + `PRAGMA
  busy_timeout = 5000` so the second process does not fail on a locked DB
  at startup — found during local verification 2026-12-06).
- **Operator token (login + Bearer):** set via env `SIM_API_TOKEN` on the machine (never commit the live value); if unset, the server generates one at first start and prints it in the log.
- **Source of truth on this VM:** `~/workspace/imphnen-sim/` (`src/server.ts` (Elysia 2) +
  `src/{registry,scoring,judge,queue,store,pdf,pdfgen}.ts`, `test/scoring.test.ts`, `package.json` with the
  `elysia` dependency — `bun install` once after checkout).
  Rebuild with `bun build --target=bun src/server.ts --outfile=/tmp/sim-bundle.mjs`,
  re-transfer with `scripts/transfer.py` (`python3 scripts/transfer.py --bundle /tmp/sim-bundle.mjs --remote sim-bundle.mjs`;
  chunked base64, removes the remote `.b64` first, verifies remote sha256
  and `bun build --target=bun`), restart on the machine
  (`pkill -f sim-bundle.mjs; nohup env PORT=3000 SIM_API_TOKEN=$SIM_API_TOKEN bun run sim-bundle.mjs > server.log 2>&1 &`) — token dari env, jangan tulis nilainya di sini.
  Note: the transfer script's remote parse check runs plain `bun build` (browser
  target) and fails on the `bun:sqlite` import — the bundle is still valid; verify
  remotely with `bun build --target=bun ./sim-bundle.mjs --outfile=/dev/null` instead.
  Restart by PID (`pgrep -x bun`) rather than `pkill -f sim-bundle.mjs`, whose pattern
  can match the shell running the command itself.

## Auth upgrade (2026-12-06) — Gmail login + API keys + MCP server

- **Dashboard login:** Gmail (Google OAuth 2.0, preferred) or the operator
  token — the login page offers both. Setup: `docs/google-oauth-setup.md`
  (Rizky must create the OAuth client in Google Cloud Console; the server
  cannot do that step). Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_ALLOWED_EMAILS` (comma list; empty = any Google account),
  `GOOGLE_REDIRECT_URI` (default `PUBLIC_BASE_URL` +
  `/auth/google/callback`). Without credentials the Gmail button still
  shows, but `/auth/google` renders the setup page. Sessions are stored
  in SQLite (`sessions` table, 30-day cookie `ajr_session`); logout at
  `/auth/logout`.
- **API keys for /api/v1:** format `ajr_` + 32 hex chars, sent as
  `Authorization: Bearer ajr_...`. Only the SHA-256 hash is stored
  (`ajr_api_keys` table). Scopes: `read` (GET only) or `submit`
  (read + write); a read key gets 403 on writes. Admin (operator token
  only): `POST /api/v1/admin/api-keys` (creates a key — plaintext shown
  once, never again), `GET /api/v1/admin/api-keys` (metadata only),
  `POST /api/v1/admin/api-keys/:id/revoke`. An env-seeded bootstrap key
  is supported via `AJR_BOOTSTRAP_API_KEY` (stored on first start if
  absent). The operator token keeps working alongside keys. Revocation
  and expiry are enforced; `last_used_at` is tracked.
- **MCP server:** `src/mcp.ts` — a second service in the same repo,
  Streamable HTTP (`POST /mcp`, JSON-RPC 2.0), authenticated by API key
  or operator token. Tools: `ajr_status`, `ajr_leaderboard`,
  `ajr_submission`, `ajr_queue_status`, `ajr_receipts`,
  `ajr_submit_report` (submit scope). Runs standalone:
  `bun run src/mcp.ts` (default port 3001, `MCP_PORT` env; same
  `DATA_DIR` as the main server). It does NOT run the queue worker —
  submits only enqueue; the main server judges/scores. Build with
  `bun build --target=bun src/mcp.ts --outfile=/tmp/mcp-bundle.mjs`
  and transfer the same way (`--remote mcp-bundle.mjs`).

## What works (verified)

- Scoring engine: 15/15 tests pass, committee sample = exactly 20 (cluster cap binds).
- Queue intake (Rizky's requirement): `POST /api/v1/submissions` (multipart claims.json + dossier.pdf,
  `combined=1` for merged packages) returns **202 Accepted + receipt + queue position + ETA** immediately;
  judging/scoring runs async from the queue. No 503 on submit, ever.
- Lifecycle: QUEUED → pre-flight → SUBMITTED (acceptance, gap starts) → JUDGING → SCORED;
  pre-flight failure never spends the gap (5 seconds; configurable via env SIM_GAP_SECONDS, real portal: 300s).
- Deterministic judge (visible-beats-asserted, page-mismatch, JURI → DITAHAN, SEMI KLASTER_DOSSIER/LEGAL_INCONSISTENT → DITAHAN).
- Evidence pipeline: `POST /api/v1/evidence-jobs` (verify → generate → chain into submit queue).
- Pages: `/` landing, `/dashboard`, `/submit`, `/leaderboard` (pinned own row), `/queue`, `/receipts`,
  `/submissions/:id` (per-claim verdicts + score trace), `/rules` (registry + 12-step scoring order).
- API: `/api/v1/*` per the design table (teams/me, api-key, ai-usage, mock gateway `/ai/chat/completions`,
  candidates, evidence-jobs, packages/preflight, submissions + updates (max 5), receipts, leaderboard,
  clusters, notices, audit-events, queue/:id, admin window/notices, audit queue/decide with full rescore).
  Quality reports return 501 (Phase 3).

## Rehearsal result (combined best submission, run on the deployed server 2026-12-06 ~17:20 WIB, Bun.serve build)

- `POST /api/v1/submissions` → **202**, `Q-000001`, position 1, ETA 0, nominal 6.
- Queue → **DONE**, submission `SUB-000001`, status **SCORED**, **6 / 6 points**:
  EVID_BASIC p3 DIHITUNG, EVID_KEYWORD p5 DIHITUNG, EVID_BASIC p6 DIHITUNG,
  EVID_KEYWORD p8 DIHITUNG, EVID_BASIC p9 DIHITUNG, EVID_KEYWORD p11 DIHITUNG.
- Score trace: `basic=6 (cap 8) | raw=6 | clusterPart=0 | factors: cluster x1, submission x1 (#1) | combined x1`.
- Leaderboard: ther12k #6 with 6 pts (5 fictional teams above, labelled as such).
- Gap enforced after acceptance: `gap_wait_seconds: 286` on the next check; a queued submit shows the
  gap inside its ETA instead of erroring.
- Pipeline smoke test (local server): `example.com` → verify 200 → EVID_BASIC package → chained submit
  queued with ETA including the gap.

## Rehearsal re-run (Elysia 2 build, deployed server, 2026-12-06 ~17:30 WIB)

After the Elysia 2 migration the remote DB was reset to fresh (same as the first
deploy) and the rehearsal was re-run end to end on the same URL:
`POST /api/v1/submissions` → **202**, `Q-000001`, position 1, ETA 0, nominal 6 →
**SCORED 6/6** (same six DIHITUNG verdicts, same pages), `gap_wait_seconds: 297`,
leaderboard ther12k #6. Tests: **15/15 pass**, committee sample exactly 20.
Unknown API route: 404 JSON with auth, 401 without; unknown page: HTML 404 — all
identical to the Bun.serve build.

## Caveats

- **Machine auto-suspends after 1800 s idle** (InstaBox free plan). If the URL stops responding,
  resume the machine (`instabox.py start-machine --id m_agre4ddp6cqdm52nz7ligzjs6q`); the server
  restarts are via nohup so it must be re-started manually after a suspend/resume — data persists on disk.
- The rehearsal used a **fresh database** on the deployed server, so the combined package is the only
  submission there. Re-submitting the same seed would be rejected by pre-flight as "already submitted"
  (route to update instead) — that is the intended portal behaviour, not a bug.
- The combined package's duplicate item codes (EVID_BASIC/EVID_KEYWORD twice each) are accepted only
  with `combined=1`; the portal's acceptance of that merge is still unproven — same caveat as the
  real 23:59 WIB submission.
- Judge is deterministic only (Phase 1). No recorded/model judge, no cluster engine beyond stable
  content-derived IDs, no trace gateway (mock endpoint logs attempts), no auditor console UI
  (API only), no quality-report queue — all Phase 3.
- Local test server (port 3000 on this VM) was stopped after verification; its DB at
  `~/workspace/imphnen-sim/data/` still holds the local rehearsal (SUB-000001, 6 pts).

## Still needs Rizky — the design's 5 open decisions

1. Single-team rehearsal vs full multi-team contest (built single-team first; data model already multi-team).
2. How real the judge should be (deterministic now; model/recorded in Phase 3).
3. Evidence pipeline inside the server or beside it (currently beside it, through API + EvidenceJob records).
4. Where it runs long-term (currently InstaBox dailystand-test, localhost-bound behind the InstaBox public URL).
5. How quality-report credits combine with the window score (separate ledger recommended until the committee rules).
