# Agentic Ads and Computer Use — bounded implementation

## Available in this preview

- Follow-up: budget controls show an immediate illustrative reach/results estimate using the existing planner CPM and 60% reach assumption, not a live platform prediction. Six local strategy skills review traffic intent, audience/geography, creative testing, Pixel/CAPI readiness, funnel reporting and approval. Age/gender/interests/placements now travel with the same validated draft, including JSON export. Pixel, CAPI and paired measurement can be selected as intent only. These changes do not supply an autonomous live optimizer or install/send tracking.

- `/ads`: existing objectives, targeting, budgets, upload/export and pricing remain unchanged. Added campaign brief validation, deterministic standard-mode copy/creative directions, copy handoff into existing creative form, downloadable JSON draft and conversion-configuration review.
- Tracking fields are configuration only: no tags installed, no conversion events sent, no claims of provider receipt.
- All four requested channels have explicit setup-required states and unavailable metrics. No advertising write transport exists, so approval cannot accidentally launch a campaign. Future publish/spend/budget actions require separate explicit approval.
- Existing `/agent` still redirects to `/studio`. Computer Use is exposed inside the shared CreativeChat used by Studio/Canvas, not a competing agent or new page; no Rainfrog MCP was added.
- Authenticated `/api/agent-computer-use` uses Browserless's documented HTTPS `/function` interface. Fixed server-owned code only; no client script/shell execution. One short-lived page per action, no retained cookies or customer credentials. Screenshots and action logs stay in the current account's browser state and clear on account changes.
- Public-documentation hosts only, HTTPS only, no query strings, URL credentials or redirects. Server fetch supplies bounded public HTML; remote browser disables JavaScript and intercepts ALL network requests, rendering supplied HTML offline. Forms/inputs/iframes removed. Supported interactions: open, scroll and inspect/select a public link for another separately approved navigation. Sensitive actions are blocked, including login, purchase, submit, arbitrary typing and downloads.
- Stop aborts the request and suppresses late results/next actions. Remote request/page limits bound any in-flight work to 20 seconds; immediate provider-side cancellation is not claimed. No continuous or persistent remote session is provided.

## Verification performed

- 34 passing focused tests across six files: campaign input validation, exact approval gates, missing integrations/no metrics, planned budgets, configuration-only tracking, missing browser credentials, fixed-domain protections, sensitive action blocking, offline network interception and browser closure with free mocks; existing Ads and auth guard regressions included.
- Signed-in local UI: empty brief error, real brief and HTTPS destination, $140 planned budget, draft generation, selected copy reads back through the existing creative form, all four reporting states.
- Signed-in Studio: Computer Use displays missing credentials and disables execution; authenticated endpoint returns setup-required 503 without a provider call. Signed-out request returns 401.
- Phone Ads screenshot and no-horizontal-overflow check after welcome screen. Desktop screenshots reviewed.
- Latest automatic preview validation: build OK. Standalone manual typecheck/build not run because this environment delegates those checks to its harness; no independent full-suite or production validation is claimed.
- No paid generation/browser tests, live ad requests, campaigns, budget changes, payment changes or publishing.

## External blockers / deliberately unavailable

- No Meta or Google Ads connection is linked. Verified connector routing, account selection and access must exist before implementing live reads or writes; credentials were not invented.
- TikTok Marketing API advertiser credentials are absent. TikTok profile/posting or Spark authorization does not establish Marketing API access.
- Spotify approved advertising API access is unavailable; Spotify Web API music access cannot support advertising campaigns or ad reporting.
- `BROWSERLESS_API_TOKEN` is absent. It must be obtained from Browserless and securely saved before real browser execution can be tested. Provider usage can cost money; each available action must be reviewed and approved first.
- No autonomous LLM browser loop, arbitrary internet browsing or logged-in account operations. These need separately reviewed isolation, secret handling and sensitive-action approval contracts rather than relaxing this restricted adapter.

## Changed files

- `AGENTS.md`
- `roadmap.md`
- `docs/AGENTIC_ADS_COMPUTER_USE.md`
- `src/components/ads/AgenticAdsStudio.tsx`
- `src/components/guy/CreativeChat.tsx`
- `src/components/agentic/AdsOperationsPanel.tsx`
- `src/components/agentic/ComputerUsePanel.tsx`
- `src/lib/agentic/ads.ts`
- `src/lib/agentic/ads.test.ts`
- `src/lib/agentic/browser-policy.ts`
- `src/lib/agentic/browser-policy.test.ts`
- `src/lib/agentic/browser.server.ts`
- `src/lib/agentic/browser.server.test.ts`
- `src/lib/agentic/status.functions.ts`
- `src/routes/api/agent-computer-use.ts`
- `src/routeTree.gen.ts` (automatically regenerated)

Preview: https://id-preview--e84c86a8-749e-41bc-a578-0647310e18aa.lovable.app