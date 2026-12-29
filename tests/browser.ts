import { chromium } from "playwright";
import assert from "node:assert/strict";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { local } from "../src/local";
import app from "../src/worker";
const { bindings, pg } = await local(".work/browser-" + crypto.randomUUID());
const site = new Hono()
  .use("*", serveStatic({ root: "./public" }))
  .all("*", (c) => app.fetch(c.req.raw, bindings));
const server = serve({ fetch: site.fetch, hostname: "127.0.0.1", port: 4187 });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: "http://127.0.0.1:4187" });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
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
  await page.goto("/discover/jobs");
  await page.hover("[data-dept=family]");
  await page.click("[data-menu=family] .intro a");
  await page.waitForURL("**/discover/family");
  await page.click(".pick-toggle");
  await page.hover(".pick-list [data-choice=vehicles]");
  await page.click("[data-sub=Cars]");
  await page.click(".finder button[type=submit]");
  await page.waitForURL("**/listings?*");
  assert.equal(new URL(page.url()).searchParams.get("sub"), "Cars");
  assert.equal(new URL(page.url()).searchParams.get("category"), "vehicles");
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: 940 });
    await page.goto("/");
    await fits();
    await page.screenshot({ path: ".work/home" + width + ".png" });
  }
  await page.click("#toggle");
  await page.click('nav a[href="/register"]');
  const fill = (k: string, v: string) =>
    page.fill('body [name="' + k + '"]', v);
  const login = async () => {
    await fill("login", "browser@example.org");
    await fill("password", "browser pass 123");
  };
  await login();
  await fill("name", "Browser test");
  await fill("confirm", "browser pass 123");
  await page.check("[name=consent]");
  await page.click("main button");
  await page.waitForURL("**/login*");
  await login();
  await page.click("main button");
  await page.waitForURL("**/dashboard");
  await fits();
  await page.goto("/post");
  await fits();
  await fill("title", "Item test");
  await fill("description", "Sample only");
  await fill("price", "450");
  await page.setInputFiles("input[type=file]", "public/brand/favicon-512.png");
  await page.waitForFunction(
    () => document.querySelector("output")?.textContent === "Uploaded",
  );
  await fill("district", "Kampala");
  await fill("town", "Central");
  await fill("phone", "0700000000");
  await page.click("#preview");
  await page.click("button.orange");
  await page.waitForURL("**/dashboard/listings");
  await fits();
  assert.match(await page.innerText("main"), /Pending/);
  await page.goto("/");
  await page.click("#search-toggle");
  await fill("location", "Kampala");
  await page.click(".finder button[type=submit]");
  await page.waitForURL("**/listings?*");
  await fits();
  assert.deepEqual(errors, []);
  console.log("Browser flow passed");
} finally {
  await browser.close();
  server.close();
  await pg.close();
}
