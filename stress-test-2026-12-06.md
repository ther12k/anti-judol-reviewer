# AJR sim — stress test, 2026-12-06

Local test server: `bun run src/server.ts` from a scratch copy in `/tmp/ajr-load/srccopy`
(identical to the repo except one line moved — see §8), `PORT=3100`,
`DATA_DIR=/tmp/ajr-load/data` (fresh SQLite), `SIM_GAP_SECONDS` default = 5.
Machine: this VM, 4 vCPU / 8 GiB (only ~550 MB free at test time — box is loaded).
Client: Bun `fetch` pool on the same VM (loopback). No `ab`/`wrk`/`hey` installed.
Live: read-only GETs on the public InstaBox URL, ≤50 concurrent, ≤60 s per burst.
No POST was ever sent to live. Repo untouched (no commit/push); `bun test` after: 44 pass / 0 fail.

## Verdict (one line)

**The queue protects intake completely — 250/250 submissions accepted with zero
errors — but it does NOT make the load disappear: drain is strictly serial at
1 job per 5 s (the gap), so a 200-burst needs ~17 min to clear and the last
submitter waits ~17 min for a score. Rizky's hypothesis is half right:
no errors, no 503s — but throughput is capped at 12 submissions/minute.**

## 1. Read load — local, idle queue

200 requests per cell, loopback, client + server share the VM (client-bound at high RPS).

| path | conc | RPS | p50 | p95 | p99 | max | errors |
|---|---|---|---|---|---|---|---|
| `/` | 10 | 3,856 | 2.5 ms | 4.8 ms | 5.5 ms | 7.6 ms | 0 |
| `/` | 50 | 12,078 | 3.6 ms | 4.9 ms | 5.4 ms | 5.8 ms | 0 |
| `/` | 100 | 9,400 | 9.5 ms | 10.9 ms | 11.6 ms | 15.1 ms | 0 |
| `/` | 200 | 5,221 | 9.4 ms | 36.5 ms | 37.2 ms | 37.3 ms | 0 |
| `/dashboard` | 10 | 8,056 | 0.8 ms | 4.2 ms | 4.8 ms | 4.8 ms | 0 |
| `/dashboard` | 50 | 10,662 | 3.0 ms | 8.2 ms | 8.2 ms | 8.2 ms | 0 |
| `/dashboard` | 100 | 2,491 | 16.8 ms | 63.0 ms | 63.5 ms | 63.5 ms | 0 |
| `/dashboard` | 200 | 12,263 | 9.1 ms | 14.9 ms | 15.0 ms | 15.0 ms | 0 |
| `/api/v1/leaderboard` | 10 | 10,652 | 0.8 ms | 1.8 ms | 2.2 ms | 2.3 ms | 0 |
| `/api/v1/leaderboard` | 50 | 14,761 | 2.8 ms | 4.6 ms | 5.1 ms | 6.5 ms | 0 |
| `/api/v1/leaderboard` | 100 | 22,844 | 2.8 ms | 5.7 ms | 5.9 ms | 6.0 ms | 0 |
| `/api/v1/leaderboard` | 200 | 13,489 | 12.6 ms | 13.4 ms | 13.4 ms | 13.4 ms | 0 |

Peak observed: **22,844 RPS** (`/api/v1/leaderboard`, conc 100, p95 5.7 ms).
RPS does not rise monotonically with concurrency — the loopback client saturates
first, not the server. Zero errors at every level up to 200 concurrent.
The HTTP layer is not the bottleneck.

## 2. Burst intake — POST /api/v1/submissions (operator token, JSON body)

Valid 1-claim packages (`EVID_BASIC`), unique seed per submission, fresh `found_at`.

| burst | conc | wall | intake RPS | 202 | other | p50 | p95 | max |
|---|---|---|---|---|---|---|---|---|
| 1 (smoke) | 1 | 0.01 s | 82 | 1 | 0 | 10.4 ms | 10.4 ms | 10.4 ms |
| 50 | 20 | 0.05 s | 1,010 | 50 | 0 | 16.7 ms | 19.1 ms | 25.8 ms |
| 200 | 20 | 0.18 s | 1,093 | 200 | 0 | 15.9 ms | 38.8 ms | 53.3 ms |
| 500 | 20 | 0.41 s | 1,235 | 500 | 0 | 10.8 ms | 43.1 ms | 63.5 ms |

**Max clean burst tested: 500/500 accepted, zero 5xx, zero SQLITE_BUSY.**
Intake does, per POST: JSON parse → `validatePackage` (incl. PDF text extraction)
→ two file writes → one SQLite INSERT. WAL + `busy_timeout = 5000` held up;
no writer-lock error appeared at conc 20. Intake latency stays <60 ms.

## 3. Drain — the queue is the bottleneck

Worker: one tick per second, one job at a time, `processSubmitJob` is fully serial.
Acceptance is gated by the per-team gap (5 s): while the gap runs the worker
returns immediately, so at most one acceptance per 5 s. Judging adds ~350 ms
per claim (1 claim here) plus scoring queries — negligible next to the gap.

| burst | jobs | drain time | pace | final |
|---|---|---|---|---|
| 1 | 1 | ~0 s (gap was 0) | — | 1 DONE, 1 SCORED, 0 FAILED |
| 50 (+1 smoke = 51) | 51 | **250.2 s** | 2 jobs / 10 s, exactly 1 / 5.0 s | 51 DONE, 51 SCORED, 0 FAILED |
| 200 | 200 | **~1,006 s (~16.8 min)** | 1 / 5.0 s | 251 DONE total, 251 SCORED, 0 FAILED |

Drain clock for the 200: watcher-measured 1,005.6 s from ~2 s after intake
(first 2 of the 200 already DONE when the watcher started); burst start to
last DONE ≈ 1,008 s. Intermediate snapshots: 38/200 at +189 s, 99/200 at
+493 s, 159/200 at +797 s — dead steady at 5.0 s/job throughout.

Measured directly (two DB snapshots 30.05 s apart mid-drain): 6 jobs / 30.05 s =
**5.0 s per job**. The gap is a metronome: drain time ≈ N × 5 s.
At the real portal gap (300 s) the same queue would drain 200 submissions in
~16.7 hours — the design's 5 s rehearsal gap is what makes this test fast,
not a different architecture.

Consequence: with a burst of 200, the last submitter's ETA is ~17 min and the
queue depth stays >100 for the first ~8 min. Nothing fails — it just waits.

## 4. Reads while the queue drains

Same read matrix run ~20 s into the 50-drain (conc 50/100, n=200):

| path | conc | RPS | p50 | p95 | errors |
|---|---|---|---|---|---|
| `/` | 50 | 10,057 | 4.6 ms | 5.9 ms | 0 |
| `/` | 100 | 14,580 | 5.4 ms | 9.1 ms | 0 |
| `/dashboard` | 50 | 24,446 | 2.1 ms | 2.8 ms | 0 |
| `/dashboard` | 100 | 24,995 | 3.2 ms | 4.2 ms | 0 |
| `/api/v1/leaderboard` | 50 | 18,525 | 2.4 ms | 3.9 ms | 0 |
| `/api/v1/leaderboard` | 100 | 21,982 | 3.2 ms | 4.4 ms | 0 |

Reads are unaffected by draining — same ms latencies, zero errors.
The worker's judging (350 ms sleeps) does not block the event loop, and SQLite
WAL lets reads run alongside the writer.

## 5. Live — read-only, public InstaBox URL

100 requests per cell, GET only, no POST to live.

| path | conc | RPS | p50 | p95 | p99 | max | errors |
|---|---|---|---|---|---|---|---|
| `/` | 10 | 9.0 | 978 ms | 3,385 ms | 4,065 ms | 4,122 ms | 0 |
| `/` | 50 | 10.2 | 1,390 ms | 9,489 ms | 9,660 ms | 9,850 ms | 0 |
| `/dashboard` | 10 | 12.5 | 773 ms | 1,262 ms | 1,318 ms | 1,350 ms | 0 |
| `/dashboard` | 50 | 36.2 | 1,064 ms | 1,597 ms | 1,656 ms | 1,686 ms | 0 |
| `/leaderboard` | 10 | 12.5 | 909 ms | 1,173 ms | 1,184 ms | 1,204 ms | 0 |
| `/leaderboard` | 50 | 37.5 | 830 ms | 1,470 ms | 1,561 ms | 1,569 ms | 0 |

Zero errors, but 100–300× slower than local: the app itself answers in ~ms
locally, so live latency is the InstaBox tunnel / shared-host path, not the
app. RPS caps around ~10/s on `/` and ~37/s on the other pages — looks like
the proxy serialises or throttles somewhere upstream. `/` at conc 50 hit
p95 ≈ 9.5 s (worst cell); no InstaBox rate-limit error surfaced (all 200s).
Do not read these numbers as app performance.

## 6. Where it breaks first

1. **Drain pace (the gap) — breaks first, by design.** 1 acceptance / 5 s
   per team, single worker, fully serial. Throughput ceiling: 12/min,
   720/hour at the 5 s rehearsal gap. This is the binding constraint at any
   burst size; intake and reads have 100× headroom over it.
2. **HTTP layer — never broke.** 200 concurrent reads, 0 errors, p95 < 40 ms
   local. Intake 200 concurrent POSTs at conc 20: 0 errors, p95 39 ms.
3. **SQLite writer lock — never broke.** WAL + `busy_timeout = 5000`; 20
   concurrent intake writers produced no SQLITE_BUSY. (Not tested beyond
   conc 20 on writes.)
4. **Judging time — negligible.** 350 ms per claim; with the 40-claim max it
   would be ~14 s per job, still dwarfed by the gap at 5 s only if claims
   are few. With many-claim packages judging becomes the second bottleneck.

## 7. What the queue does and does not do

- Does: absorb any burst without a single 5xx/503; every submitter gets a
  202 + position + ETA immediately; reads stay fast while draining; nothing
  is lost (751 jobs accepted across all bursts; 251 drained + SCORED, 0 FAILED;
  the 500-burst was intake-only and left draining when the test server stopped).
- Does not: make the work go faster. The queue converts a burst into a
  5-second-per-submission trickle. Under a real 300 s gap the same 200-burst
  would take ~17 hours to score. If Rizky wants bursts to clear fast, the
  fix is not a bigger queue — it is parallel workers and/or a shorter gap,
  i.e. change the drain, not the intake.

## 8. Bugs / observations found while testing (not part of the numbers)

1. **The repo source does not start.** `src/server.ts:45` calls
   `ensureBootstrapKey(ctx, TEAM_ID)` before `const TEAM_ID = "ther12k"`
   (line 49) → `ReferenceError: Cannot access 'TEAM_ID' before
   initialization`. The live server only works because the built bundle
   uses `var` (hoisted → `undefined` at that call, a no-op without the
   bootstrap env var). A fresh checkout cannot start from source. Fix:
   move the `TEAM_ID` declaration above line 45. The load test ran from a
   scratch copy in `/tmp` with exactly that one line moved; the repo was
   not modified.
2. **Intake file naming can collide.** `enqueueSubmit` names the claims file
   from the dossier hash only (`${hash}-claims.json`). Two different
   submissions with byte-identical dossiers would overwrite each other's
   claims file and the worker would judge the wrong claims (plus a
   duplicate-seed preflight failure). Real dossiers differ per seed, so
   this is latent, not live — but the filename should include a job id.
3. **Worker ticks can overlap in principle.** `setInterval(tick, 1000)` does
   not await the previous tick; two ticks could pick the same QUEUED job in
   the window before its status flips to ACCEPTED. The 5 s gap makes the
   window tiny in practice; no duplicate was observed.
4. **Background-session stdout lags.** The drain-watcher's own timestamps
   stayed perfectly steady (2 jobs / 10 s) while its output reached me
   minutes late — a delivery artefact of background exec sessions, not a
   server slowdown. Verified by direct timed DB snapshots (6 jobs / 30.05 s).

## Repro

- Server (scratch copy, temp DB): `PORT=3100 DATA_DIR=/tmp/ajr-load/data SIM_API_TOKEN=<test-token> bun run src/server.ts` from `/tmp/ajr-load/srccopy`.
- Load script: `/tmp/ajr-load/load.ts` (Bun, no new deps). `bun load.ts read|burst|drain …`.
- Raw results: `/tmp/ajr-load/results.jsonl` (one JSON line per run).
- Live checks were GET-only on `https://3000-agrd7dvj6auhaci2tzmh7xogfa.instabox.tech`.
