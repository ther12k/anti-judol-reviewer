# Adoption baseline — dashboard UI swap (Arena "HackArena 2026", live data)

Date: 2026-12-06 ~18:15 WIB. Scope: ONE coherent change only — replace the
sim's dashboard pages with the Arena-chosen design wired to live data.
No scoring, judge, queue, or store changes. Stack stays Bun + Elysia 2 +
SQLite (adopt-project rule: keep the current stack, no migration).

## As-is state (captured before any change; do not overwrite)

- Tests: `bun test` in `~/workspace/imphnen-sim` → **15 pass, 0 fail, exit 0**
  (bun 1.4.4). Command run 2026-12-06 ~18:14 WIB.
- Not a git repository (`git status` → fatal: not a git repository). Revision
  identity is the sha256 of the source files below.
- Deployed URL: https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech
  (InstaBox dailystand-test, m_agrd7dvj6auhaci2tzmh7xogfa).
  Live baseline check 2026-12-06 ~18:15 WIB: `GET /` → 200 (1.05 s),
  `GET /dashboard` (no auth) → 200. Machine awake, no resume needed.
- Current pages: dark navy theme (`#0f172a` background), server-rendered
  HTML, Indonesian text. Routes: `/`, `/dashboard`, `/submit`,
  `/leaderboard`, `/queue`, `/receipts`, `/submissions/:id`, `/rules`,
  `/api/v1/*`. Operator token referred to by name only (sim token).
- Live DB state at baseline: SUB-000001 (combined best) SCORED 6/6, the only
  submission; ther12k 6 pts, rank #6 of 6 (5 fictional teams above).

## Source-file hashes at baseline (sha256)

- src/judge.ts   472aef02672353913557b0cbf5a91ff0c3ead34a84a54e9ea90de9554ce6adeb
- src/pdf.ts     d8d3b073277e04c3f4f00a6a71cd21ed6f226bef68d5eb62dbbc57ac5e6d7f58
- src/pdfgen.ts  f03d99e197e68a972a618fa3e2cc507324df1f014333c3588bead672c0c3d8cb
- src/queue.ts   1b99fba58866bae2174db244fe566cd425b172d3378d5ea989b9a701b9be7f74
- src/registry.ts 613024710995e6b415a67a7af6f5300b78ed52e8d901f73efba0d88cdf9ac5e3
- src/scoring.ts 2fde75ff276eeebebb5e0a04c1f631374a224c1ddf622eb807c75fc15a033c62
- src/server.ts  99196c50c6f83d3a9617490080ad66fb4b5aa4103f6751e9c825993be25cb7d7
- src/store.ts   af78f8966c3214c6f3cbbb7b335f54b922fe7fa0bde654b8778f9b0c55fa59ce
- test/scoring.test.ts a22d6ad7c9eeed7a97fe20e46b351e2f0de59cbabfe2330af46b4029deaefe33
- package.json   97efd5d405b648ea6c2e62f02a54f7af514909e84b1a4d8d0bb476f5eef09307

## Chosen design (Arena Option A, "HackArena 2026")

- Preview: https://01a24ae3-f563-7ee2-9ec9-d9459dff2eea.arena.site/
- Comparison: `~/workspace/goals/hackaton-anti-judol-imphnen/files/arena-compare-submit-dashboard-2026-12-06.md`
  (GLM 5.4 pick A; Rizky confirmed). Follow-up polish (vote A + follow-up
  sent, browser task running at time of writing) to be applied on top when
  it lands: mobile stat-row collapse, dark-toggle verification, tabs
  actually switching.
- Extraction: the public link serves a wrapper iframe; the real app source
  was fetched from `?embed=true` with browser headers
  (`/tmp/arena-a/embed2.html`, 438,014 bytes, single-file React app;
  inline module JS 290,785 bytes; compiled Tailwind CSS 144,958 bytes).
  Design tokens extracted verbatim (see "Design tokens" below).

## Why the Arena source is NOT shipped as-is (fallback decision)

The source was extracted cleanly, but live-data wiring into it is not
clean — the fallback from the brief applies (rebuild the layout by hand
from the extracted source + rendered preview). Exact blockers:

1. Mock data is hardcoded as minified top-level constants that do not map
   to the sim's data model: `mt` (team ther12k, rank 14/48, fake members),
   `dt` (12 fake problems A–L), `Ug` (fake leaderboard teams with
   hardcoded score arrays), mock `subs` array. The sim's data is claims,
   receipts, queue jobs, and a SQLite leaderboard.
2. The submit flow is mock React local state with no network. The sim's
   real submit is a multipart upload returning 202 + queue position, with
   async judging. Bolting that into 290 KB of minified React cannot be
   verified without a browser render, and no browser is available here
   (headless rendering already failed per the comparison notes).
3. Patching minified variable references is unverifiable surgery; shipping
   it would risk mock numbers leaking onto the dashboard.

So: the layout is rebuilt by hand in the sim's server-rendered pages,
reusing the Arena design tokens verbatim and the same component structure
(top nav, hero card, stat cards, tabs, tables), with every number coming
from the live sim DB/APIs. No mock numbers anywhere.

## Design tokens (verbatim from the Arena source)

Light `:root`: `--canvas:#fff; --panel:#fff; --panel-2:#f6f6f7;
--line:#e2e2e3; --line-strong:#c2c2c4; --ink:#1b1b1f; --ink-2:#3c3c43;
--ink-muted:#62626a; --ink-faint:#74747c; --accent:#f06292;
--accent-strong:#a3215a; --accent-soft:#f9d5e5; --accent-fg:#fff;
--solid:#1b1b1f; --solid-fg:#fff; --glow:#f0629221;
--sh-card:0 1px 2px #1b1b1f0a,0 1px 0 #1b1b1f05`

Dark `.dark`: `--canvas:#0a0a0a; --panel:#131313; --panel-2:#1c1c1c;
--line:#262626; --line-strong:#3d3d3d; --ink:#f5f5f5; --ink-2:#d4d4d4;
--ink-muted:#a1a1a1; --ink-faint:#8c8c8c; --accent:#f5f5f5;
--accent-strong:#f5f5f5; --accent-soft:#242424; --accent-fg:#0a0a0a;
--solid:#f5f5f5; --solid-fg:#0a0a0a; --glow:#ffffff0e` (dark = black/grey
only, no green, no pink — per Rizky's rule).

`.hero-glow{background:radial-gradient(70% 90% at 88% 0%,var(--glow),transparent 70%)}`
Font: Inter. Theme key: `ha26-theme` in localStorage, `.dark` on `<html>`.

## Live-data mapping (every number from the sim DB — no mock)

- Points counted = `teamTotal(ctx, "ther12k")` (sum of final_points).
- "X of N claims counted" + progress segments = team's claims across all
  submissions; pink = DIHITUNG, dark grey = DITAHAN, light grey = other
  (TIDAK VALID / TIDAK DIHITUNG / pending). X = DIHITUNG claim count.
- "Nth place holds P points. You need D more" = the leaderboard team
  directly above ther12k (real row) and the point gap; if ther12k leads,
  the line says so.
- Gap timer = `gapWaitSeconds(ctx, "ther12k")`, ticking client-side from
  the server-rendered remaining seconds; ring shows remaining/300 s.
- Stat cards: Rank #N of M (real leaderboard), DIHITUNG = DIHITUNG claim
  count, DITAHAN = DITAHAN claim count (+ how many have a judge reply =
  non-empty verdict_reason), In testing = submissions in non-final status
  (+ latest active receipt id).
- Tabs (Overview / Submissions / Queue / Leaderboard) switch content on
  /dashboard; the standalone routes (/queue, /leaderboard, /receipts,
  /submissions/:id, /submit, /rules, /) keep working in the same shell.

## Change record (append-only; corrections are new entries)

- 2026-12-06 ~18:15 WIB — baseline captured above. No code changed yet.
- 2026-12-06 ~18:25 WIB — CHANGE DONE: dashboard UI swap, Arena
  "HackArena 2026" wired to live data.
  - Files changed: `src/ui.ts` (new — Arena shell, tokens verbatim, tab +
    theme + gap-countdown JS) and `src/server.ts` (page rendering only:
    `page()` now delegates to the Arena shell; all page bodies reskinned;
    all routes, API handlers, auth, queue intake, judging and scoring
    untouched). No changes to scoring/judge/queue/store/registry/pdf/tests.
  - Tests: `bun test` 15/15 pass, exit 0, before and after the change.
    No test added, deleted, skipped, or relaxed.
  - Build: `bun build --target=bun src/server.ts` exit 0, 0.53 MB,
    sha256 540f873a606050897de538bd2e654cbadb9921d0efe0d0fcc1ba9fd32bfa679f.
  - Local verification (port 3100, existing local DB): all pages 200;
    login 303; dashboard shows live data — bignum 7 after the worker
    processed a stale queued job (see note below), 7/7 claims counted,
    7 pink segments, gap timer with real receipt Q-000003, rank #6 of 6;
    API teams/me score 7 rank 6 subs 2 gap ticking down; submit form
    fields intact; zero mock-data leaks (no #202, no rank #14, no fake
    teams/members). Dark-toggle markup + mobile 2-col media query present.
  - NOTE (local DB only, not a code change): starting the local server
    ran the pre-existing worker, which processed stale queued job Q-000003
    (example.com, chained from the earlier pipeline smoke test) →
    SUB-000002 SCORED 1 pt. Local DB is now 7 pts / 2 submissions. This
    is stock worker behaviour on server start, not caused by this change.
    Live DB unaffected (6 pts / 1 submission).
  - Deploy: transfer script quirk hit — remote `bundle.b64` was appended
    to, not truncated, so the first transfer decoded to old+new bundle
    (duplicate declarations). Fixed by `rm bundle.b64` on the machine and
    re-transferring; remote sha256 then matched local exactly
    (540f873a…). The script's final parse check fails on plain `bun build`
    (browser target cannot import `bun:sqlite`) — known quirk; verified
    remotely with `bun build --target=bun` → BUN_TARGET_OK. Server
    restarted by PID (old 185449 → new 191735), live `/` → 200.
  - Live verification (deployed URL): login 303; /dashboard 200 — bignum
    6, "6 of 6 claims counted", 6 pink segments, "Ready to submit"
    (gap 0), all 4 tab panels, theme toggle, stat grid; API teams/me
    score 6 rank 6 subs 1 gap 0; /submit, /leaderboard, /queue, /rules,
    /receipts, /submissions/SUB-000001 all 200 with claims + score trace;
    zero mock-data leaks.
  - NOT browser-verified (no browser available to this worker):
    clicking the dark toggle, switching tabs, the gap countdown ticking,
    and the rendered mobile layout. Markup + JS for all four are present
    and were code-checked; a live-browser check is still open.
  - OPEN: the polished follow-up version of Arena Option A (mobile
    stat-row collapse, dark-toggle verification, tabs switching) had not
    landed when this change finished. The mobile 2×2 stat grid and the
    tab/dark-toggle code are already in this build per the follow-up
    direction doc; apply the follow-up's exact preview changes on top
    when its link arrives.

## Baseline #2 — polished follow-up Option B on top (2026-12-06 ~18:45 WIB)

One coherent change only: replace the first-round A stat tiles with the
polished follow-up Option B (compact 2×2 grid, tighter/shorter tiles),
plus GLM 5.4's pink-accent stat values and Rizky's padding fixes (steps
padding, tab bar too narrow). No scoring, judge, queue, or store changes.
No new Arena rounds — Rizky: implement directly.

- Tests: `bun test` in `~/workspace/imphnen-sim` → **15 pass, 0 fail,
  exit 0** (bun 1.4.4). Run 2026-12-06 ~18:42 WIB.
- Live baseline check ~18:42 WIB: `GET /` → 200 (1.45 s),
  `GET /dashboard` → 200 (1.10 s). Machine awake, no resume needed.
  API `teams/me`: score 6, rank 6, subs 1, gap 0.
- Source-file hashes at baseline #2 (sha256):
  - src/server.ts 9a0367bceeae616292de748218d5035a78eef87ca65117f60d0c4f9c4f26597d
  - src/ui.ts 8fe93dde21ab82751577a45a8f28b7e79ed2acb684afa1d37b0cb1005ff4d1a6
  - all other src/*.ts, test/*.ts, package.json unchanged from baseline #1.
- Live build at baseline #2: first-round A (bundle sha256
  540f873a606050897de538bd2e654cbadb9921d0efe0d0fcc1ba9fd32bfa679f),
  deployed ~18:25 WIB.
- Target design: polished follow-up Option B —
  https://01a24b19-2936-75ee-b18f-d7d481141935.arena.site/
  (comparison file updated with the round + GLM pick + Rizky's notes).
  Extraction: `?embed=true` with Referer header
  (`/tmp/arena-b/embed2.html`, 438,001 bytes; the first curl without
  Referer got a 302 to `/` and an empty body — Referer is required).
  Tokens identical to A. Diff A→B is surgical: stat card `p-4 sm:p-5`
  → `p-3 sm:p-5`, label `text-sm` → `text-xs sm:text-sm`, value
  `text-[32px]` → `mt-1 text-[27px] sm:text-[32px]`, sub `mt-2 text-xs`
  → `mt-1 text-[11px] leading-snug sm:mt-2 sm:text-xs`, grid gap
  `gap-3` → `gap-2 sm:gap-3`, aside `order-first` → `order-2`
  (no aside exists in the sim's single-column rebuild — N/A), and the
  Cloudflare beacon script removed (never shipped anyway). No changes
  to the steps/tab sections in B — those are Rizky's new fixes.
- OPEN QUESTION (from a garbled voice note, recorded not resolved):
  Rizky said "padding di step-step" and "tab-nya terlalu sempit".
  The tab bar is unambiguous (widen tab padding). "Steps" has no
  single matching element in the sim: the closest step-like areas are
  the hero gap strip, the Timeline list, and the score-trace `<pre>`
  ("Jejak skor (per langkah)"). This change widens padding on all
  three (gap strip 14px→18px, timeline items 5px→9px, trace `<pre>`
  14px→18px) and records the interpretation here; if Rizky meant a
  different element, he can point at it and it gets one more pass.

## Change record #2 — polished Option B on top (2026-12-06 ~18:45–18:55 WIB)

- Files changed: `src/ui.ts` ONLY (CSS + header comment). No changes
  to server.ts, scoring, judge, queue, store, registry, pdf, tests.
  Verified by sha256 after the change: every other file matches
  baseline #2 exactly; ui.ts
  fbfb3822bf9a56073f41808f06994fc8d478e1f153519a71abc489e772f6fbc8.
- What changed in ui.ts (all inside the CSS template literal):
  - Stat tiles → Option B: padding 18px 20px → 12px 14px mobile /
    20px ≥640px; label 14px → 12px mobile / 14px ≥640px; value 38px
    → 27px mobile / 32px ≥640px, margin-top 8px → 4px mobile /
    8px ≥640px; sub 13px → 11px (line-height 1.35) mobile /
    12px ≥640px, margin-top 8px ≥640px; grid gap 14px → 8px mobile /
    12px ≥640px.
  - GLM 5.4 note: `.stat-value` now `color:var(--accent)` — pink
    #f06292 in light mode, neutral white in dark mode (token already
    does this; no pink in dark, per Rizky's rule).
  - Rizky's padding notes: `.tab` 9px 14px → 11px 18px mobile /
    12px 20px ≥640px, `.tabs` gap 4px → 6px; `.gap-strip` 14px 18px
    → 18px 20px, gap 16px → 18px; `.timeline-item` 5px 0 → 9px 0;
    score-trace `pre` 14px → 18px.
  - Tokens unchanged (identical in A and B). No mock data touched.
- Tests: `bun test` 15/15 pass, exit 0, before and after the change.
  No test added, deleted, skipped, or relaxed.
- Build: `bun build --target=bun src/server.ts` exit 0, 0.53 MB,
  sha256 ace4198a2056974ab6e182a28894bbe72ae4b9c4b7b180ff607754587aac93c2.
- Local verification (port 3100, existing local DB — 7 pts / 2 subs
  from baseline #1, no queued jobs pending, no new worker processing):
  login 303; all pages 200 (/, /dashboard, /submit, /leaderboard,
  /queue, /rules, /receipts, /submissions/SUB-000001, /submissions/
  SUB-000002); API teams/me score 7 rank 6 subs 2 gap 0; dashboard
  bignum 7, "7 of 7 claims counted", 7 pink segments, stat values
  #6 / 7 / 0 / 0, 4 tab panels + 4 tab links, theme toggle, gap
  strip, "Ready to submit"; submit form fields intact
  (claims.json, dossier.pdf, combined); all new CSS rules present in
  served HTML, old values absent (no 38px stat, no 9px 14px tab);
  zero mock-data leaks (no 14/48, rank #14, #202, fake problem
  names, model names). The "4 tab panels" check first read FAIL
  because the probe string also matched the JS; re-counted by panel
  class — all 4 present.
- Deploy: same URL. Transfer quirk hit again as documented — remote
  `bundle.b64` removed first (`rm -f`), then transfer (79 chunks,
  705,280 chars); remote sha256 matched local exactly (ace4198a…).
  The script's final parse check failed as documented (plain `bun
  build` browser target cannot import `bun:sqlite`) — verified
  remotely with `bun build --target=bun` → BUN_TARGET_OK.
  Server restarted by PID (old 191735 → new 198178); localhost:3000
  / → 200. (Note: `cat server.log` in the start command failed —
  the foreground shell's cwd was not the app dir; the server itself
  started fine and the log lives in the app dir. Not a defect.)
- Live verification (deployed URL): login 303; /dashboard 200 —
  bignum 6, "6 of 6 claims counted", 6 pink segments, stat values
  #6 / 6 / 0 / 0, "Ready to submit" (gap 0), all 4 tab panels,
  theme toggle; /submit, /leaderboard, /queue, /rules, /receipts,
  /submissions/SUB-000001 all 200; API teams/me score 6 rank 6
  subs 1 gap 0 — matches the live DB (SUB-000001 only); submission
  detail shows the score trace ("Jejak skor (per langkah)"); zero
  mock-data leaks; old CSS values absent.
- NOT browser-verified (no browser available to this worker):
  clicking the dark toggle, switching tabs, the gap countdown
  ticking, and the rendered mobile layout / actual visual padding.
  Markup + CSS for all of them are present and were code-checked
  against the served HTML; a live-browser visual check is still
  open — worth one look on a phone, since Rizky's notes were about
  how it looks on mobile.
- OPEN: the "steps" interpretation (see baseline #2 open question)
  — if Rizky meant a different element than gap strip / timeline /
  score trace, one more targeted padding pass is needed.

## Baseline #3 — auth upgrade: Gmail login + API keys + MCP server (2026-12-06 ~20:30 WIB)

Rizky's decision (2026-12-06): (1) dashboard login via Gmail (Google OAuth 2.0), preferred over the operator token; (2) API-key auth for /api/v1 so apps/other clients can consume the API; (3) build an MCP server for AJR too. One repo, several services.

- Tests: `bun test` in `~/workspace/imphnen-sim` → **15 pass, 0 fail, exit 0** (bun 1.4.4). Run 2026-12-06 ~20:30 WIB.
- Live baseline check ~20:30 WIB: `GET /` → 200, `GET /dashboard` → 200. API `teams/me`: **score 13, rank 6, subs 2, gap 108** — NOTE: live DB moved since baseline #2 (was 6 pts / 1 sub); a second submission scored live and a gap is ticking. Recorded as-is; not caused by this change.
- Source-file hashes at baseline #3 (sha256) — identical to baseline #2 for all files:
  - src/server.ts 9a0367bceeae616292de748218d5035a78eef87ca65117f60d0c4f9c4f26597d
  - src/ui.ts fbfb3822bf9a56073f41808f06994fc8d478e1f153519a71abc489e772f6fbc8
  - src/store.ts af78f8966c3214c6f3cbbb7b335f54b922fe7fa0bde654b8778f9b0c55fa59ce
  - src/judge.ts 472aef02672353913557b0cbf5a91ff0c3ead34a84a54e9ea90de9554ce6adeb
  - src/pdf.ts d8d3b073277e04c3f4f00a6a71cd21ed6f226bef68d5eb62dbbc57ac5e6d7f58
  - src/pdfgen.ts f03d99e197e68a972a618fa3e2cc507324df1f014333c3588bead672c0c3d8cb
  - src/queue.ts 1b99fba58866bae2174db244fe566cd425b172d3378d5ea989b9a701b9be7f74
  - src/registry.ts 613024710995e6b415a67a7af6f5300b78ed52e8d901f73efba0d88cdf9ac5e3
  - src/scoring.ts 2fde75ff276eeebebb5e0a04c1f631374a224c1ddf622eb807c75fc15a033c62
  - test/scoring.test.ts a22d6ad7c9eeed7a97fe20e46b351e2f0de59cbabfe2330af46b4029deaefe33
  - package.json 97efd5d405b648ea6c2e62f02a54f7af514909e84b1a4d8d0bb476f5eef09307
- Live build at baseline #3: polished Option B (bundle sha256 ace4198a2056974ab6e182a28894bbe72ae4b9c4b7b180ff607754587aac93c2), deployed ~18:55 WIB.
- Transfer script note: `/tmp/transfer-sim.py` is gone (ephemeral /tmp). This change recreates the transfer as a durable repo script `scripts/transfer.py` using the same chunked-base64 method (rm remote bundle.b64 first, verify remote sha256, verify remotely with `bun build --target=bun`).

## Change record #3 — auth upgrade deployed (2026-12-06 ~20:30–20:47 WIB)

- Files changed (sha256 after the change):
  - src/auth.ts (NEW) 77f2777ab6d6f77557b7fc8f6900f7866a4ec15b2f0424d03834de7199273ead
  - src/mcp.ts (NEW) d200f670f440fa31088ce0e51f547a57a762ff028859b5c7962f236acff17f14
  - src/server.ts 5253d39a52fee6f071e45bbfffea0188d16bd81f79ec5d39e071e60b7837c410
  - src/store.ts 782aee46ecc9ecf404aed73fc6d4de404ccb678f2b52c1411db146d25697c768
  - test/auth.test.ts (NEW) a42a13baebb34289df4f7bc68cd4c0e6d3f66da6ee1cbb4b62dad20331733c19
  - test/mcp.test.ts (NEW) 0e91908e72ec3b6ee3e324fa8ce21b2fc98b7b5ef2784c821b677ffbec2ffd3b
  - docs/google-oauth-setup.md (NEW) 109a8cb4b007e2299dc3d1ae1dba5b00c01c01ac543da4c1dee99b621dd5aad5
  - scripts/transfer.py (NEW) 80cbcd488b62bbdc5366136c5086bfd898e59e0b8dbf3b646a08cc30b0938dc8
  - README.md fe8134d8a9b6da3614e933ef1599a50061cdf1fa8a8c0e7c94b4240b83c55e16
  - Unchanged from baseline #3: src/ui.ts fbfb3822…, src/scoring.ts 2fde75ff…,
    src/judge.ts 472aef02…, src/pdf.ts d8d3b073…, src/pdfgen.ts f03d99e1…,
    test/scoring.test.ts a22d6ad7…, package.json 97efd5d4….
- What changed:
  - store.ts: new tables `ajr_api_keys` (hashed keys), `users` (Google
    OAuth), `sessions`; `PRAGMA busy_timeout = 5000` (two processes share
    one SQLite file — without it the MCP startup hit SQLITE_BUSY).
  - auth.ts (new): API keys (`ajr_` + 32 hex, SHA-256 stored, plaintext
    shown once, scopes read/submit, revocation, expiry, last-used
    tracking, env-seeded bootstrap via `AJR_BOOTSTRAP_API_KEY`);
    sessions (30-day cookie `ajr_session`); Google OAuth helpers
    (auth URL, code exchange, userinfo, allowlist via
    `GOOGLE_ALLOWED_EMAILS`; client ID/secret from env only).
  - server.ts: scope-aware auth (operator token > API key > Gmail
    session; operator token keeps working); read-scope keys GET-only
    (403 on writes); admin endpoints `POST/GET /api/v1/admin/api-keys`
    + `POST /api/v1/admin/api-keys/:id/revoke` (operator only); OAuth
    routes `/auth/google`, `/auth/google/callback`, `/auth/logout`;
    dashboard login page offers "Masuk dengan Gmail" + operator token
    form; dashboard shows session email + logout for Gmail logins.
  - mcp.ts (new, standalone service, port 3001): Streamable HTTP
    `POST /mcp`, JSON-RPC 2.0, Bearer API key or operator token; 6 tools
    — `ajr_status`, `ajr_leaderboard`, `ajr_submission`,
    `ajr_queue_status`, `ajr_receipts`, `ajr_submit_report` (submit
    scope). Shares the same SQLite file, does NOT start the queue worker.
  - README.md: auth-upgrade section (Gmail login, API keys, MCP server,
    both bundles/ports) + `scripts/transfer.py` replaces the lost
    `/tmp/transfer-sim.py` in the rebuild instructions.
- Tests: `bun test` → **44 pass, 0 fail, exit 0** (was 15/15; +29 new
  auth/MCP tests in test/auth.test.ts + test/mcp.test.ts). No test added,
  deleted, skipped, or relaxed beyond the new files. One bug fixed
  during the work: `verifyApiKey` returned the row fetched before the
  `last_used_at` update, so the returned meta had null last_used_at.
- Builds: `bun build --target=bun src/server.ts` exit 0, 0.54 MB,
  sha256 d563e8d67a9dcd72b370d8971ac64f7114f821dbf00beacf3223f4a035693f2b;
  `bun build --target=bun src/mcp.ts` exit 0, 0.44 MB, sha256
  4c71562e1fd1eefe5dc2720ee4df36cb9c1d0ca8adb9a1909e5e3d3078db7570.
- Local verification (temp DB, ports 3100/3101, test token) — all green:
  main `/` 200, dashboard shows Gmail button, `/auth/google`
  unconfigured renders setup page (200), no-auth API → 401, operator →
  200; admin create key → 201 with `ajr_` prefix; key GET → 200; read
  key POST → 403; revoke → 200 then key → 401; MCP `/` service info,
  no-auth initialize → 401, tools/list with key → 6 tools, ajr_status →
  score 0 rank 6; MCP submit end-to-end: ajr_submit_report → Q-000001
  QUEUED → main worker processed → DONE → SUB-000001 SCORED 1 pt.
- Deploy (same URL): both bundles transferred with `scripts/transfer.py`
  (sim 89 chunks, mcp 73 chunks; remote sha256 matched local exactly,
  BUN_TARGET_OK both). Bootstrap API key file created on the machine
  (`.bootstrap-key`, mode 600, generated on-machine, value never
  printed); server log confirms "bootstrap seeded". Operator token was
  taken from the previous server log on the machine (never printed or
  copied out) so the same token keeps working. Servers restarted by PID
  (old sim 209052 → new 211698; MCP new 211699); localhost :3000 → 200,
  :3001 → 200. MCP port published: https://3001-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech.
- Live verification (deployed URLs, ~20:47 WIB) — all green: `/` → 200;
  dashboard shows "Masuk dengan Gmail"; `/auth/google` shows the setup
  page (OAuth not configured — expected, blocked on Rizky, see below);
  admin create key → 201; teams/me with key → **score 22, rank 6,
  subs 4, gap 0**; read key POST → 403; MCP `/` service info (6 tools);
  no-auth initialize → 401; tools/list with key → 6 tools; ajr_status
  → score 22 rank 6 subs 4 (matches the main server — same DB).
  Temp verification keys revoked (200); revoked key GET → 401.
  NOTE: live DB moved again since baseline #3 (was 13 pts / 2 subs,
  gap 108; now 22 pts / 4 subs, gap 0) — two more submissions scored
  live. Not caused by the auth work (this change submitted nothing
  live); recorded as-is.
- BLOCKED on Rizky (live Gmail login): the OAuth client does not exist
  yet — nobody can create it except Rizky in Google Cloud Console.
  Exact steps in `docs/google-oauth-setup.md` (create project, consent
  screen, test users, OAuth client ID web app, authorized redirect URI
  = InstaBox URL + `/auth/google/callback`, put the values on the
  machine, restart). Until then the Gmail button renders the setup
  page and the operator token + API keys are the working logins.
- NOTE — two working-tree changes made at ~20:43 WIB, AFTER the
  deployed bundles were built (~20:35 WIB), were NOT in the live build
  at deploy time: src/registry.ts (GAP_SECONDS 300 → env
  `SIM_GAP_SECONDS`, default 5s for rehearsal) and src/queue.ts
  (preflightChecks gains `existingSubmissionId` so an update no longer
  rejects itself; bug found by scenario tests 2026-12-06). CORRECTION
  (~20:50 WIB): those two changes WERE deployed in parallel by the
  parent agent at ~20:43 WIB — the live sim bundle is now
  d2878ff85bd8ab4fe6c611894afb00ab8e28e959b28984509134e13d7a93f519
  (rebuilt from the working tree, sim restarted PID 211794 at 20:43:58
  WIB), and the auth code is in that build (server log shows the new
  "API keys:" line). The MCP bundle on disk is unchanged (4c71562e…).
  Side effect of that parallel restart: the MCP process was stopped
  and not restarted — the MCP public URL returned "nothing listening"
  at ~20:48 WIB. Restarted by this worker at ~20:50 WIB (new PID
  211974, :3001 → 200, operator token taken from the server log
  on-machine, never printed). Live re-verification after the restart
  (~20:51 WIB): sim `/` → 200, dashboard Gmail button present,
  create key → 201, teams/me → score 30 rank 6 subs 4 gap 0, MCP
  service info (6 tools), ajr_status → score 30 rank 6 subs 4,
  temp key revoked (200) → 401. NOTE: live score moved 22 → 30
  between the 20:47 and 20:51 checks with subs still 4 — not caused
  by this change (this change submitted nothing live); recorded as-is.
- NOTE — git: the local repo still has no commits (the 20:39 WIB push
  went via the snapshot API, commit ee113c77 on GitHub, not a local git
  commit). Local `git status` shows the auth files as untracked
  (docs/, scripts/, src/auth.ts, src/mcp.ts, test/auth.test.ts,
  test/mcp.test.ts) and README/adoption-baseline/server/store/ui/
  queue/registry as staged+modified. The next push needs these staged
  too; push itself is still held for Rizky's security check.

## Change record #4 — TDZ fix: source starts from a fresh checkout (2026-12-06 ~22:31 WIB)

- Bug (found by the stress-test worker 2026-12-06): `src/server.ts:45` called
  `ensureBootstrapKey(ctx, TEAM_ID)` before `const TEAM_ID` (line 49) — TDZ
  `ReferenceError` when run from source with Bun. Live only worked because the
  built bundle transpiles `const` to hoisted `var` (undefined, a no-op without
  the bootstrap env). A fresh checkout could not start from source.
- Fix (one coherent change, only `src/server.ts`): moved
  `const TEAM_ID = "ther12k";` above the API-keys block, before the
  `ensureBootstrapKey` call. No other file changed. No test deleted, skipped,
  or relaxed.
- Checks — local (exit codes): `bun test` → 44 pass / 0 fail, exit 0.
  Start from source with temp DATA_DIR (`PORT=3199 DATA_DIR=/tmp/ajr-tdz`,
  throwaway test token): `/` → 200, `/dashboard` → 200, log shows the
  bootstrap line with no TDZ/ReferenceError, listening on :3199.
  `bun build --target=bun src/server.ts` → exit 0, 0.54 MB.
- Live redeploy HELD: the live sim is in active rehearsal use tonight
  (submit ~23:00 WIB in the other chat) and the running bundle already works;
  redeploy the fixed bundle after the submit. The repo push carries the fix
  now so a fresh checkout is already correct.
- Still open from the stress test (§8.2): latent intake collision — the claims
  file is named from the dossier hash only, so two submissions with
  byte-identical dossiers would overwrite each other's claims file. Not fixed
  in this change.

## Change record #5 — pre-submit checker: portal dedup, image check, score preview (2026-12-07 ~00:00–00:10 WIB)

- Requirement: docs/pre-submit-checker.md (Rizky, 2026-12-06 23:43 WIB, via
  hackathon chat): AJR must validate like the IMPHNEN portal before
  accepting — (1) dedup per item_code, only the FIRST claim per code scores
  (v14's 40 items scored only 4 codes); (2) screenshot check, every evidence
  page must contain an image (v15 ACT_TICKET scored 0 — page 8 had no image);
  (3) score preview from distinct passing codes.
- Registry correction (verified via VM browser test 2026-12-06 23:46, main
  hackathon chat): LEGAL_CLAIM is NOT in the portal's item list. Removed from
  the registry (30 → 29 codes), from BASIC_GROUP, from the judge's switch,
  and from the pipeline package generator (queue.ts). It now scores 0 with
  reason "not in portal item list". EVID_FINGERPRINT is 1 point — registry
  already said 1, no change.
- Files changed (one coherent change):
  - `src/validate.ts` (new) — the ONE shared module for the rules: dedup,
    image verdicts, score preview via scoreSubmission, preview context
    (mirrors the worker's cluster logic), deriveClusterId (moved here from
    queue.ts so the worker can import the checker without a cycle).
  - `src/scoring.ts` — step 0 dedup (strict claims.json order, first wins;
    later duplicates TIDAK DIHITUNG, reason "duplicate — only the first
    claim per code counts") + unknown codes → TIDAK DIHITUNG, reason "not in
    portal item list", both before every cap/gate/milestone; eligible set now
    read from verdict_out so duplicates can never consume cap headroom or
    satisfy a gate; caller-supplied specific reasons (score_reason) survive
    scoring instead of being overwritten by generic reasons.
  - `src/pdf.ts` — `pageImageMap`: per-page Image XObject detection (page
    Resources /XObject, inherited Resources fallback, one level of Form
    XObject nesting). Inline images (BI…ID…EI) are NOT detected — documented
    limitation. Page order is file order, same as extractPdfPages, so
    evidence_page N maps to the same page in both.
  - `src/queue.ts` — pipeline generator no longer emits LEGAL_CLAIM; worker
    applies the image rule in the judging loop (DIHITUNG + imageless page →
    TIDAK VALID with the no-image reason, reason preserved via score_reason);
    if the PDF cannot be scanned at all, the worker fails open (keeps the
    judge's verdict) and audits it; trace is now applied per claim ROW (not
    per item_code) — required for duplicates to record correctly.
  - `src/server.ts` — new `POST /api/v1/submissions/validate` (same upload
    shape as submit, same auth; returns per-item verdicts + preview score,
    queues NOTHING); the submit 202 receipt now includes the validation
    block; audit rescore also fixed to per-row updates.
  - `src/registry.ts`, `src/judge.ts` — LEGAL_CLAIM removal (above).
  - `docs/pre-submit-checker.md` — status updated to built + deployed live.
  - `test/scoring.test.ts` — TWO tests updated to the corrected portal
    behaviour (not relaxed): "combined duplicates" now expects dedup
    (basicTotal 4, final 4, 4 TIDAK DIHITUNG) and "distinct basic codes"
    now sums to 6 (LEGAL_CLAIM gone). Comments explain the rule change.
  - `test/validate.test.ts` (new, 15 tests) — dedup in scoring, LEGAL_CLAIM
    → 0, image map (XObject / text-only / unparseable), preview math
    (counted, no-image, dedup, JURI held, cannot-verify excluded), and
    endpoint tests against a spawned server (validate returns a preview and
    queues nothing, no-image preview 0, validate requires auth, submit
    receipt includes validation).
- Decisions on the spec's open questions: WARN, never reject — failing items
  are zeroed WITH a reason; the submission is still accepted (202). Only
  structural validation still hard-rejects (422). Separate validate endpoint
  + validation block in the submit receipt. Image method: XObject parsing
  (above). Preview assumes DIHITUNG for AUTO/SEMI items and DITAHAN for
  JURI (they never auto-finalise); the preview note says the final score can
  differ after judging.
- Checks — local (exit codes): `bun test` → **59 pass / 0 fail, exit 0**
  (was 44; +15 new). `bun build --target=bun src/server.ts` → exit 0,
  0.55 MB, sha256 ddd0820e…. E2E from source with temp DATA_DIR
  (`/tmp/ajr-e2e.ts`, throwaway token, combined package with a duplicate
  EVID_BASIC): all 9 checks PASS — validate preview 2 (counted/duplicate/
  counted), submit 202 with validation preview 2, submission reached SCORED,
  real final_points 2 (dedup applied), claim rows first-DIHITUNG / dup-0 /
  keyword-DIHITUNG, duplicate row reason is the dedup reason.
- Checks — live (deployed, same InstaBox URL): bundle transferred with
  `scripts/transfer.py` (90 chunks, remote sha256 matches local,
  BUN_TARGET_OK). Sim restarted by PID (old 214744 → new 224121) with the
  operator token from the on-machine server log only (never printed/copied
  out). MCP bundle unchanged and NOT restarted (PID 214745 still running).
  Live verification ~00:07 WIB: `/` → 200; `POST /api/v1/submissions/validate`
  → 200, queued=false, preview_score 2, items counted/duplicate/counted,
  distinct_codes 2; teams/me before and after: score 30, subs 4, gap 0 —
  subs unchanged (nothing queued); MCP public no-auth initialize → 401
  (listening, enforcing auth).
- Pushed to the public repo (snapshot API): commit 8f976a4d, 26 files, head
  verified 73c5e46d before pushing, no divergence. Sync record updated
  (5 entries).
- NOT fixed here (still open): claims-file collision for byte-identical
  dossiers (stress test §8.2). Note: the repo's `sim-bundle.mjs` is a stale
  build artifact from an earlier build — the deployed bundle is
  /tmp/sim-bundle.mjs (ddd0820e…); rebuild after checkout per README.

## Change record #6 — window gate: intake rejects when the window is closed (2026-12-07 ~08:05 WIB)

- Requirement (Rizky, 2026-12-06 22:47 WIB "Nnti dmatikan test submitny",
  approved 2026-12-07 08:01 WIB): the submission window closed 2026-12-06
  23:59 WIB, but intake never checked it — POST /submissions and POST
  /submissions/:id/update accepted with no window check; the dashboard only
  showed window_close_at as a label. A `window_open` setting already
  existed (seeded "true" in store.ts:140, toggled by POST
  /admin/window/open|close, operator-token auth) but nothing read it.
- Fix (one coherent change, only `src/server.ts` + tests): a module-level
  `isWindowOpen()` helper (`getSetting(ctx, "window_open", "true") !==
  "false"`) is checked FIRST in both intake handlers, before readPackage /
  lookup / validation / queueing. When closed both return 422
  `window_closed` ("Jendela submit sudah ditutup — sim tidak lagi menerima
  submisi baru."). No queue entry, no gap spent, no score change.
  POST /submissions/validate (preview-only, queues nothing) and all reads
  (dashboard, leaderboard, teams/me, receipts) are intentionally untouched
  and keep working while closed.
- Tests: `test/window.test.ts` (new, 6 tests, own spawned server on port
  3193 with temp DATA_DIR): closed submit → 422 window_closed + nothing
  queued (submissions list 0, submissions_used 0); closed update on a
  nonexistent id → 422 window_closed (gate runs before the lookup); validate
  still 200 with preview 2 + queued false while closed; reads 200 while
  closed; reopen → submit 202; reopen → update 202. To reuse the
  image-bearing PDF builder, `buildTestPdf` in test/validate.test.ts is now
  exported (one-word change, no behaviour change).
- Checks — local (exit codes): `bun test` → **65 pass / 0 fail, exit 0**
  (was 59; +6 new). `bun build --target=bun src/server.ts` → exit 0,
  0.55 MB, sha256 e58ddf1e…. E2E from source with temp DATA_DIR (port 3199,
  throwaway token, multipart upload): close → submit 422 window_closed,
  update 422 window_closed, validate 200 queued=false, teams/me subs 0;
  reopen → submit 202 QUEUED Q-000001, update 202 on SUB-000001, teams/me
  subs 1 gap 5. One first-pass failure while writing the tests: the
  validate-when-closed test expected preview 2 with a text-only dossier —
  the pre-submit checker correctly previewed 0 (no-image); fixed by using
  the image-bearing test PDF, not by touching the checker.
- Checks — live: NOT DONE — BLOCKED. The InstaBox host is gone:
  `instabox.py list-machines` shows only `android-pro-trials` (suspended);
  `get-machine m_agrd7dvj6auhaci2tzmh7xogfa` → "machine not found";
  the public URL returns 404. The connector lists machines "in any state
  except deleted", so dailystand-test was deleted (not suspended). The live
  sim, its SQLite DB (last known: score 30, 4 subs), the MCP service, the
  operator token and the bootstrap key went with it; there is no restore
  command in the instabox helper. No replacement machine was created — that
  is new infrastructure with a new public URL and a fresh (empty) DB, and
  needs Rizky's decision. The code + tests + repo push below are done; the
  live redeploy and the live window-close must wait for a host.
- Known gap (not fixed here, out of scope): the evidence-jobs pipeline
  chains into `enqueueSubmit` directly, bypassing the HTTP intake gate — a
  pipeline-chained submit could still enqueue while the window is closed.
  Fix would be a window check inside `enqueueSubmit` or in the pipeline
  worker; separate change.
- NOT fixed here (still open): claims-file collision for byte-identical
  dossiers (stress test §8.2).

## Change record #7 — host recreated + redeploy + window closed live (2026-12-07 ~08:10–08:20 WIB)

- Requirement (Rizky, approved 2026-12-07 08:08 WIB): recreate the
  InstaBox host and redeploy the sim + MCP, then close the submission
  window live. The old host `dailystand-test`
  (`m_agrd7dvj6auhaci2tzmh7xogfa`) was deleted (see record #6) with its
  DB, MCP, operator token and bootstrap key; the account had no machines
  at all (`list-machines` → empty, verified before creating). No code
  changes — pure redeploy of repo head d7d3b7f9 (pre-submit checker +
  window gate) on a fresh host; fresh DB is correct, old rehearsal data
  is NOT restored.
- New host: `dailystand-test` (`m_agre4ddp6cqdm52nz7ligzjs6q`),
  agent-browser, 4 vCPU / 8 GiB, free plan. Created 08:09 WIB
  (`create-machine`, op op_agre4ddp6aq52o735liz6i3zau); `get-machine`
  showed `running` on the first poll. Bun 1.4.4 on the machine.
  App dir `/data/home/imphnen-sim/`, data at `/data/home/data` (bundle-
  relative `../data`, as before).
- Transfer script fix (required for the redeploy, `scripts/transfer.py`
  only): the `--machine-id` argument was parsed but never used —
  `instabox_exec` hardcoded the old `MACHINE_ID`, so the first transfer
  hit the deleted machine (404 "machine not found"). Fixed:
  `instabox_exec` now takes `machine_id`, all call sites pass
  `args.machine_id`, and the default `MACHINE_ID` is the new machine.
  No sim code changed.
- Builds (from repo head, exit 0): `bun test` → **65 pass / 0 fail**
  (before the transfer); `bun build --target=bun src/server.ts` →
  0.55 MB, sha256 e58ddf1e… (same as record #6); `bun build
  --target=bun src/mcp.ts` → 0.44 MB, sha256 d6688626….
- Transfer: sim 91 chunks + MCP 73 chunks, remote sha256 matched local
  exactly both, BUN_TARGET_OK both.
- Start: sim `nohup env PORT=3000 bun run sim-bundle.mjs` → PID 5425,
  `:3000 /` → 200, log shows generated operator token + "listening on
  :3000 (data: /data/home/data)". MCP first start failed: the leading
  `cd ... && nohup ... &` backgrounded the `cd` too, so the MCP start
  ran in the wrong cwd (bundle not found, no mcp.log in the app dir).
  Restarted with absolute paths → PID 5515, `:3001 /` → 200, same data
  dir. Both listen on 0.0.0.0.
- Published: sim https://3000-agre4ddp6cqdm52nz7ligzjs6q.instabox.tech,
  MCP https://3001-agre4ddp6cqdm52nz7ligzjs6q.instabox.tech (both
  public, no expiry).
- Window closed live: operator token taken from the on-machine server
  log only (never printed/copied out); `POST /api/v1/admin/window/close`
  → 200 `{"window_open": false}`.
- Live verification (public URLs, ~08:19 WIB): `/` → 200 (2.6 s),
  `/dashboard` → 200 (2.7 s), MCP `/` → 200; `POST
  /api/v1/submissions/validate` (temp submit-scope API key, created +
  revoked on-machine; key never left the machine) → 200,
  preview_score 2, items counted/counted, pages_with_image [2,3],
  queued=false; `POST /api/v1/submissions` with the same test package
  → **422 window_closed** ("Jendela submit sudah ditutup — sim tidak
  lagi menerima submisi baru."); `teams/me` → score 0, rank 6,
  submissions_used 0, clusters 0, gap 0, window_close_at
  2026-12-06T23:59:00+07:00 (fresh DB); submissions list → [];
  MCP no-auth initialize → 401; temp key revoked (200) → teams/me
  with it → 401 (dead).
- Files changed: `scripts/transfer.py` (machine-id fix + new default),
  `README.md` (new machine id, URLs, PIDs, window-closed note),
  this baseline (record #7). No sim source, test, or scoring change.
- Pushed to the public repo (snapshot API): commit 9b387c06, 27 files,
  head verified d7d3b7f9 before pushing, no divergence. Sync record
  updated (7 entries).
- NOT fixed here (still open): claims-file collision for byte-identical
  dossiers (stress test §8.2); evidence-jobs pipeline bypasses the HTTP
  window gate (record #6) — a pipeline-chained submit could still
  enqueue while the window is closed.

## Change record #8 — window gate closed at the choke point: enqueueSubmit (2026-12-07 ~08:35–08:45 WIB)

- Requirement (Rizky, "lanjut" 2026-12-07 08:32 WIB): close the gap recorded
  in #6 — the evidence-jobs pipeline chained into `enqueueSubmit` directly,
  bypassing the HTTP intake gate, so a pipeline-chained submit could still
  enqueue while the window is closed. The HTTP handlers already rejected
  with 422 window_closed; `enqueueSubmit` itself did not check.
- Fix (one coherent change — the window check now lives in ONE place and
  every enqueue path funnels through it):
  - `src/queue.ts` — exports `WINDOW_CLOSED_MESSAGE`,
    `WindowClosedError` (`.code = "window_closed"`) and `isWindowOpen(ctx)`
    (`getSetting(ctx, "window_open", "true") !== "false"`).
    `enqueueSubmit` throws `WindowClosedError` as its FIRST line, before
    any file write, validation, or queue insert. `processPipelineJob`
    checks the window FIRST — before the external verify fetch and before
    the evidence job is marked done — and on a closed window fails cleanly
    via `failWindowClosed()`: queue job FAILED with
    `{errors: [message], code: "window_closed"}`, evidence job status
    "failed" with the same reason, audit event `pipeline.window_closed`.
    The catch block also handles the race (window closes mid-verify):
    `enqueueSubmit` throws, the same clean failure runs. Nothing is
    enqueued, no gap is spent, no score changes.
  - `src/server.ts` — the local `isWindowOpen` closure is gone; both
    intake handlers now call the shared `isWindowOpen(ctx)` and keep
    their early 422 (unchanged behaviour). The two `enqueueSubmit` calls
    are wrapped in a race guard: a `WindowClosedError` there still answers
    422 `window_closed`, never 500.
  - `src/mcp.ts` — `ajr_submit_report` catches `WindowClosedError` from
    `enqueueSubmit` and returns a clean tool error
    (`window_closed: <message>`) instead of a 500. The MCP submit path
    was a third unguarded enqueue path; it is now closed too.
- Files changed: `src/queue.ts`, `src/server.ts`, `src/mcp.ts`,
  `test/pipeline-window.test.ts` (new),
  `test/mcp.test.ts` (one test added),
  `sim-bundle.mjs` (refreshed to the deployed build — it was stale since
  record #3, sha d2878ff8; now 4495e684…), this baseline (record #8).
- Tests: `bun test` → **70 pass / 0 fail, exit 0** (was 65; +5 new).
  - `test/pipeline-window.test.ts` (4 tests): unit — closed `enqueueSubmit`
    throws `WindowClosedError` (code `window_closed`), writes no files and
    queues nothing; open enqueues normally with a receipt. E2E on a spawned
    server (port 3194, temp DATA_DIR): closed pipeline job → evidence
    "failed" + queue FAILED, both with `code: "window_closed"`, audit
    `pipeline.window_closed` present, submissions 0; open pipeline job
    (example.com, one real fetch) → evidence "done", chained submit
    enqueued and scored, submissions 1.
  - `test/mcp.test.ts` (1 test added): window closed →
    `ajr_submit_report` is a `window_closed` tool error, nothing queued.
  - No test deleted, skipped, or relaxed. HTTP behaviour unchanged
    (existing window tests still pass: submit/update 422, validate 200).
- Build: `bun build --target=bun src/server.ts` → exit 0, 0.55 MB,
  sha256 4495e68413483238356ca0d1a98fbf510f53e77992ba6e7e41d4c77d9eeb6255.
- Checks — live (deployed, same InstaBox host
  m_agre4ddp6cqdm52nz7ligzjs6q): bundle transferred with
  `scripts/transfer.py --machine-id m_agre4ddp6cqdm52nz7ligzjs6q`
  (91 chunks, remote sha256 matches local exactly, BUN_TARGET_OK).
  Sim restarted by PID (old 5425 → new 8618); MCP bundle unchanged and
  NOT restarted (PID 5515 still running).
  - Token note: the first restart attempt used a token grep'd from
    `server.log` (`sim-[0-9a-f]{8,}`) — it answered 401, so the restart
    was aborted before killing anything (guard worked). The log token is
    NOT the live token. The authoritative token is the `api_token`
    setting in the SQLite DB; it was read on-machine with bun:sqlite
    (never printed) and verified 200 before the restart. Future restarts
    should read the DB setting, not grep the log.
  - Live verification (public URLs + on-machine checks, ~08:42 WIB):
    `/` → 200, `/dashboard` → 200, MCP `/` → 200; `POST
    /api/v1/submissions` → **422 window_closed**; `POST
    /api/v1/submissions/validate` → 200, preview_score 2, queued=false;
    `POST /api/v1/evidence-jobs` (ajrtest.example) → 202, job Q-000001 →
    evidence status **failed** with
    `{error: "Jendela submit sudah ditutup …", code: "window_closed"}`,
    queue status **FAILED** with the same code, audit
    `pipeline.window_closed` present; `teams/me` → subs **0**, score 0
    (nothing queued, no score change); MCP no-auth initialize → 401.
    The failed pipeline job row (Q-000001) is the verification artifact
    itself — a refused job, not a submission.
  - Temp verification files on the machine (/tmp/token.mjs,
    /tmp/verify-window.sh, /tmp/v-claims.json, /tmp/v-dossier.pdf,
    /tmp/sub-out.json, /tmp/val-out.json) were removed after the checks.
- Pushed to the public repo (snapshot API): commit 3fafb50451138f23b9a9fb8baf0983d36b44bf53, head verified 9b387c06 before pushing, no divergence; head re-verified after. Sync record updated (8 entries). (Note: this "pushed" line was filled in after the push, so it rides on the next push.)
- NOT fixed here (still open): claims-file collision for byte-identical
  dossiers (stress test §8.2).
