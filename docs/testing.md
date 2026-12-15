# Verification
Local run on 2026-12-15 passed the PostgreSQL migration, expanded integration suite, Chromium flow, Worker smoke test, TypeScript, lint and Wrangler dry run. The disk-backed test databases were unusually slow on repeated runs. Test databases now default to memory and test media stays on D:. Local development still uses disk persistence. No deployed endpoint was tested.

All commands are listed in README. TypeScript checks source and tests. Oxlint covers application code, browser enhancement and tests. The build bundles Worker code in dist using Wrangler dry-run and reads public assets.

- tests/market.test.ts uses a fresh PGlite database and HTTP requests against the application. Exercises auth, reset consumption, expiry, direct role attempts, moderation, limits, seller boundaries, uploads, filters, profile visibility, reporting, audit access and activity.
- tests/browser.ts uses isolated storage and headless Chromium at 1440, 768 and 375 pixels. Screenshots are saved in .work. The mobile flow registers, signs in, prepares a draft preview, uploads a supplied icon as test data, submits for review and searches. Browser errors fail the test. This test caught an Origin failure from the original referrer header and a browser WebP container difference.
- tests/runtime.mjs runs a local Worker, checks Web Crypto and simulated R2 then renders React using stubbed query results. This cannot validate Neon, latency or the cloud CPU budget.
- Verify with real devices, screen readers, concurrent writes, slow connections, failed recovery delivery, browser image rotation and live database/storage before production. Test only with authorized test accounts. No real calls, outbound messages or payments are part of local tests.

