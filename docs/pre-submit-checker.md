# Pre-submit checker — AJR requirement

Status: **built + deployed live 2026-12-07 ~00:05 WIB** (change record #5 in
adoption-baseline-2026-12-06.md); **image check changed to warning-only
2026-12-07 ~11:30 WIB** (change record #9). Decisions on the open
questions: warn, never reject (failing items zeroed with reasons — since #9
the image finding is a warning that costs nothing); separate `POST
/api/v1/submissions/validate` + validation block in the submit 202 receipt;
image detection by parsing PDF Image XObjects per page (inline images not
detected — documented limitation). Originally recorded as a requirement
2026-12-06 23:44 WIB.
Source: Rizky, via hackathon chat 2026-12-06 23:43 WIB (message relayed to the
AJR builder). Evidence for the rules lives in the hackathon chat — v14/v15,
submission #29.

## Why

AJR currently accepts reports and scores them. The real IMPHNEN portal
validates uploads before scoring, and two of its rules changed what scored
on the night of 6 Dec 2026. AJR must replicate the portal's pre-submit
validation so rehearsal scores match real scores.

## The three checks

### 1. Dedup per `item_code` — only the FIRST claim of each code scores

- Portal rule: for each `item_code`, only the first claim counts; later
  claims with the same code are ignored (0 points).
- Evidence: combined v14 had 40 items but only **4 codes** were scored.
- Current AJR gap: `src/scoring.ts` `scoreSubmission` scores every claim.
  The only "first" logic in the sim is first-*reporter* for clusters
  (`src/queue.ts`, `src/scoring.ts`), not per-code dedup. Nothing collapses
  repeat codes within one submission.

### 2. Screenshot / image check — WARNING ONLY (since change #9, 2026-12-07)

- Portal behaviour, as first understood: each evidence page must contain an
  image/screenshot. A page with text only scores 0 for that item.
- Evidence for the strict reading: v15 `ACT_TICKET` scored **0** because
  evidence page 8 had no image.
- Evidence AGAINST the strict reading (AJEW investigation 2026-12-07,
  branch feat/mcp-submission-validation): the organizer's own example
  passed automatic scoring **10 of 10** with no image on any of its 8 pages
  (Poppler `pdfimages` agrees — zero images), and fixed v15 scored **13**
  even though page 7 (`ADS_STORE`) has no image in either build. "Every
  counted claim's evidence page needs an image" is NOT what the portal
  uniformly enforces.
- Current AJR behaviour (change #9): a claim whose evidence page has no
  image keeps its points and carries a `screenshot_missing` warning (per-item
  `warnings` in the preview, `score_reason` on the claim row after judging).
  Same posture as the AJEW MCP check: a cost-free warning until the rule is
  clarified. If the rule is later narrowed (e.g. `ACT_*` only), it is one
  place: the warning site in `src/validate.ts` / the judging loop in
  `src/queue.ts`.
- `cannot-verify` (PDF images cannot be scanned at all) is unchanged: the
  item is excluded from the preview and the worker fails open.

### 3. Score preview — estimated points before submitting

- Before submit, show the estimated score from the distinct codes that pass
  checks 1 (dedup); the image check only warns, it never gates the preview.
- Known components (from the portal learnings): basic cap 8 + ADS 3 +
  ADS_STORE 3 + tickets 3, etc. Exact full formula is the portal's scoring
  table as implemented in `src/scoring.ts` / `src/registry.ts`, applied after
  dedup.
- Current AJR gap: no preview exists. Scoring runs async after queueing;
  the submitter only learns the score from the receipt/leaderboard later.

## Proposed behaviour (to confirm when building)

- Validate at submit intake (synchronous, before queueing): return per-item
  verdicts (counted / ignored-duplicate / no-image → warning, points kept)
  plus the preview score, alongside the queue receipt. Do not silently drop
  items — report why each one scored 0, and surface screenshot warnings.
- Keep the async queue + judging path unchanged; the checker is a gate in
  front of it, not a replacement.
- The preview must use the same code table as scoring (`src/registry.ts`),
  not a second copy of the rules.

## Open questions

- Reject vs warn: does a failing item block the whole submission (422), or
  is it accepted with the item zeroed and the reason shown? Portal behaviour
  suggests zeroed-with-reason, not rejection — confirm.
- Preview endpoint: separate `POST /api/v1/submissions/validate`, or part
  of the submit response? Separate is cleaner for a "check before you send"
  flow.
- Image detection method for PDF pages: parse embedded Image XObjects, or
  render pages and check for non-white pixels? The dossier PDFs are built by
  `src/pdfgen.ts` — the generator knows which pages embed images, so the
  cheapest correct check may be at generation time, not by re-parsing.
- Related latent bug (stress test §8.2, still open): the claims file is named
  from the dossier hash only, so two submissions with byte-identical dossiers
  would overwrite each other's claims file.
