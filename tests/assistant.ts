import { reply } from "../src/assistant";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { local } from "../src/local";
import app from "../src/worker";
const { bindings, pg } = await local(".work/help-" + crypto.randomUUID());
const site = new Hono()
  .use("*", serveStatic({ root: "./public" }))
  .all("*", (c) => app.fetch(c.req.raw, bindings));
const server = serve({ fetch: site.fetch, hostname: "127.0.0.1", port: 4197 });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
  page.setDefaultTimeout(5000);
  await page.goto("http://127.0.0.1:4197/");
  await page.getByRole("button", { name: "Ask Amani" }).click();
  await page.click(".help-log button");
  await page.waitForSelector('.bubble a[href="/post"]');
  await page.fill("#market-help input", "What does it cost?");
  await page.press("#market-help input", "Enter");
  await page.waitForSelector('.bubble a[href="/billing"]');
  assert.match(await page.innerText(".help-log"), /five active/);
  await page.keyboard.press("Escape");
  await page.waitForSelector(".bubble", { state: "detached" });
  const result = await reply(["How do I sell?", "What does it cost?"], {
    run: async (_, input) => {
      assert.match(input.messages[1].content, /sell/);
      return { response: "1\nStandard ads are free." };
    },
  });
  assert.equal(result.generated, true);
  assert.equal(result.href, "/billing");
  console.log("Support checks passed");
} finally {
  await browser.close();
  server.close();
  await pg.close();
}
