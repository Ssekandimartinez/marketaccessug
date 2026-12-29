import { chromium } from "playwright";
import assert from "node:assert/strict";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { local } from "../src/local";
import app from "../src/worker";
const { bindings, pg } = await local(".work/browser-" + crypto.randomUUID());
await pg.exec("update settings set demo=true");
const site = new Hono()
  .use("*", serveStatic({ root: "./public" }))
  .all("*", (c) => app.fetch(c.req.raw, bindings));
const server = serve({ fetch: site.fetch, hostname: "127.0.0.1", port: 0 });
const browser = await chromium.launch(
  process.env.CHROME ? { channel: "chrome" } : {},
);
try {
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:" + address.port,
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400)
      r.text().then((x) => console.error(r.url(), r.status(), x.slice(-350)));
  });
  page.setDefaultTimeout(15000);
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      page.url(),
    );

  const paths = new Set<string>();
  const groups = await (await page.request.get("/products/index.json")).json();
  for (const [i, group] of groups.entries()) {
    const items = await (
      await page.request.get("/products/" + i + ".json")
    ).json();
    assert.equal(items.length, group.products);
    const before = paths.size;
    for (const [, keys] of items)
      for (const key of keys) {
        assert.match(key, /^[a-f0-9]{8}$/);
        paths.add(key);
      }
    assert.equal(paths.size - before, group.count);
  }
  assert.equal(paths.size, 200000);
  await page.goto("/demo-products", { waitUntil: "domcontentloaded" });
  const grid = page.locator(".product-grid button");
  await grid.first().waitFor();
  await fits();
  const first = grid.first().locator("img");
  await first.evaluate((img: HTMLImageElement) => img.decode());
  await grid.nth(1).click();
  const full = page.locator("#product-demo dialog > img");
  await full.evaluate((img: HTMLImageElement) => img.decode());
  await page.locator(".product-thumbs button").nth(1).click();
  await full.evaluate((img: HTMLImageElement) => img.decode());
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 820 });
  await fits();
  await page.locator(".product-pages button").last().click();
  assert.match(await page.locator(".product-pages span").innerText(), /^2 /);
  await page.locator("#product-demo select").selectOption("1");
  await page.locator("#product-demo input").fill("shoes");
  await grid.first().waitFor();
  assert.match(await grid.first().innerText(), /shoes/i);
  await fits();
  await pg.exec("update settings set demo=false");
  assert.equal((await page.request.get("/demo-products")).status(), 404);
  assert.deepEqual(errors, []);
  console.log("200,000 unique paths, gallery and demo visibility passed");
} finally {
  await browser.close();
  server.close();
  await pg.close();
}
