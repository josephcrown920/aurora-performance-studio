# Aurora Kie private test worker

This is a **read-only** Cloudflare Worker scaffold, not a deployed endpoint. It does not create billable jobs.

Deploy from repository root using `npx wrangler deploy --config workers/kie-test/wrangler.toml` after authenticating with your Cloudflare account.

Configure secrets using `npx wrangler secret put AURORA_TEST_TOKEN --config workers/kie-test/wrangler.toml` and `npx wrangler secret put KIE_API_KEY --config workers/kie-test/wrangler.toml`. Do not put secrets in GitHub or public Lovable frontend code. Optionally configure ALLOWED_ORIGIN for a trusted Lovable origin, but keep the test token server-side: a browser bearer token is not secret.

Endpoints: `GET /health` (public); `GET /api/kie/connection` (authorized, configuration-only); `GET /api/kie/task?taskId=...` (authorized, read-only status).

Before allowing paid generation: implement durable atomic account spend reservations, authenticated users, rate limits, verified model schemas/pricing, and a total $4 test cap. Never expose KIE_API_KEY to browser code.
