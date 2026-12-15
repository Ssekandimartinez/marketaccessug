# Assessment and decisions
Initially an empty IMAGES directory and one brand ZIP containing eight PNG, ICO and SVG files. No application, Git, deployment configuration, screenshots, credentials or seller inventory were present. Preserve the originals in public/brand. Follow the written layout.
 
Hono routes serve React server-rendered HTML with native forms and small progressive enhancements. No client rendering dependency for indexable pages. Use scoped CSS and Inter. Drizzle parameterized SQL on local PGlite and Neon HTTP in Workers avoids persistent TCP pools. PostgreSQL functions and single statements handle concurrent moderation. Private local files for development, R2 binding in deployment. Use Web Crypto and opaque sessions. Test production CPU before onboarding.
 
Compatibility references
- https://react.dev/reference/react-dom/server/renderToReadableStream
- https://hono.dev/docs/getting-started/cloudflare-workers
- https://orm.drizzle.team/docs/connect-neon
- https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- https://developers.cloudflare.com/r2/api/workers/workers-api-reference/
- https://developers.cloudflare.com/workers/wrangler/install-and-update/

Free plan checks on 2026-12-15
- https://developers.cloudflare.com/workers/platform/limits/ 100,000 requests daily and 10 ms CPU per request. Benchmark hash cost before release.
- https://developers.cloudflare.com/r2/pricing/ Standard 10 GB-month, 1M writes and 10M reads monthly by operation class. Overage costs possible. Do not enable without approval.
- https://neon.com/pricing 100 CU hours monthly per project, 1 GB storage, 5 GB egress. Confirm account limits.
- https://docs.github.com/en/billing/reference/product-usage-included GitHub Free private Actions allowance $12 compute monthly and 500 MB storage. Local Git and tests require no hosted runners.

