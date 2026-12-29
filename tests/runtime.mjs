import { unstable_dev } from "wrangler";
import assert from "node:assert/strict";
const worker = await unstable_dev("tests/runtime-worker.ts", {
  local: true,
  experimental: { disableExperimentalWarning: true },
});
try {
  const response = await worker.fetch();
  const html = await response.text();
  assert.equal(response.status, 200, html.slice(0, 300));
  assert.match(html, /Market Access Uganda classifieds/);
  console.log(
    "Worker SSR, local R2 and Web Crypto passed with stub data source",
  );
} finally {
  await worker.stop();
}
