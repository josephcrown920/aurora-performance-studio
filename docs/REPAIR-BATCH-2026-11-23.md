# Bounded connected-repository repair — 2026-11-23

## Implemented
- Soul's pending-character **Upload photos** now navigates to the actual `/soul/train?soulId=…` upload screen instead of calling paid training.
- Soul dashboard/list/detail errors render retry controls rather than an empty list or permanent spinner. Retraining has an in-flight state and is unavailable while an existing job is running.
- Perform Anywhere/GRWM load failures show the actual error and a retry button. Loading a different account/scene ignores late responses from the previous request.
- The performance video becomes a local preview only after its real storage upload succeeds; a failed upload cannot look like an accepted motion source.
- PureMix original/processed selection is React state, so changing settings no longer silently restores the wrong source. Ended playback resets the play control; playback and invalid-input errors are visible even before an audio project exists.
- Settings sign-out cancels protected queries, clears cached account data, reports sign-out errors, and replaces navigation with `/auth` after actual success.

## Exact files
- `AGENTS.md`
- `roadmap.md`
- `src/components/performance/PerformanceVariantWorkflow.tsx`
- `src/routes/puremix.lazy.tsx`
- `src/routes/settings.lazy.tsx`
- `src/routes/soul.index.lazy.tsx`
- `src/routes/soul.train.lazy.tsx`
- `src/routes/soul.train.tsx`
- `src/lib/auth-sign-out.ts`
- `src/lib/auth-sign-out.test.ts`
- `e2e/smoke/bounded-repair.e2e.ts`
- `docs/REPAIR-BATCH-2026-11-23.md`

## Verified
- 43 focused Bun tests, zero failures: sign-out, return paths, MobileNav, scene contracts, FlowAurora identity adapters, existing editor session rules.
- Latest automatic typecheck/build: **build OK**, 04:29:43 UTC. A transient missing Button import was corrected; no remaining compilation errors observed. Manual build/typecheck commands are intentionally not run because this environment runs them automatically.
- Signed-in creator: Create hub → Perform Anywhere → Create scrolled to the saved scene; menu links for Perform Anywhere, Soul and PureMix resolved correctly and dismissed the drawer.
- Signed-in creator: Soul Upload photos opened the actual existing character's upload page without training. A nonexistent character returned `Soul not found`, displayed recovery controls and returned to the real saved character list.
- PureMix: uploaded a generated local one-second WAV tone, performed real browser EQ/compression, obtained a WAV preview, switched Original/Processed, changed EQ, and confirmed the selected audio source remained correct. This is **not** hosted PureMix mastering.
- Existing session restored successfully, survived Chromium browser recreation using saved browser state and page reload, and still opened real signed-in Settings. This is not proof of expired-token refresh, every OAuth/passkey flow, Safari/iOS persistence, or Android persistence. No session credentials are committed.
- Desktop and 390×844 mobile: no page errors or horizontal overflow on the audited entry pages. Existing visual designs retained.

## Errors and blockers
- Retained JavaScript Playwright tests were attempted but could not launch: `chromium_headless_shell-1243` is not installed in the sandbox. Equivalent central flows passed with the sandbox's Python Playwright browser. No missing-browser test is reported as passed.
- Soul training: server explicitly requires `FAL_KEY`; it is absent from configured project secret names. Training and paid image/video output were not invoked.
- Hosted original PureMix: requires a separate deployed Python-capable worker; `/puremix` currently supplies only browser previews. Separation and production AI mixing/mastering remain unavailable. No substitute mastering engine was implemented.
- Separate `/mastering` LANDR route requires `LANDR_MASTERING_API_KEY`; that name is absent from project secrets. No LANDR submission or external provider call was made.
- Perform Anywhere backend adapters and owner-scoped drafts exist and saved drafts load. Paid generation readiness/output remains unverified by design.
- Scene-reference upload was audited and already opened its file chooser correctly; it was not falsely reported as repaired.
- Long-term/device-specific sign-in loss remains unreproduced; generated client already uses persistent sessions and automatic refresh, and was left untouched.

## Scope preservation
No `.github/workflows/`, `integrations/`, billing, provider, ads, database migration, feature removal, FlowAurora design, or Aurora Global repository changes. No Kie requests, provider charges, simulated generation, or publication.

Preview: https://id-preview--e84c86a8-749e-41bc-a578-0647310e18aa.lovable.app

The repair commit SHA is supplied in the completion message; repository sync status requires the Project Settings Git status card and is not inferred from a local commit.