import { chromium } from "playwright";
import { existsSync } from "node:fs";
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
const browser = await chromium.launch(process.env.TEST_BROWSER ? { channel: process.env.TEST_BROWSER } :
  !existsSync(chromium.executablePath()) && existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe")
    ? { channel: "chrome" } : {});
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
  await page.goto("/contact");
  await page.click("#ask-market");
  const chat = page.locator("#market-help");
  const send = chat.locator("form button");
  const question = chat.locator("input");
  for (const [index, text] of ["hey", "How do I post an ad?", "What does it cost?"].entries()) {
    await question.fill(text);
    if (index === 2) await question.press("Enter");
    else await send.click();
    await chat.locator(".bubble a").nth(index).waitFor();
    assert.equal(await send.innerText(), "Send");
    assert.equal(await send.getAttribute("aria-busy"), null);
    assert.ok(await send.isEnabled());
  }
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
  for (const width of [1440, 1024, 801, 768, 601, 568, 320, 375]) {
    await page.setViewportSize({ width, height: width === 568 ? 320 : 940 });
    await page.goto("/");
    await fits();
    const shortcuts = page.locator(".phone-links");
    assert.deepEqual(await shortcuts.locator(":scope > :visible").allTextContents(), [
      "Ask Amani", "How to sell", "Find a job", "Buying safely", "How to post an ad",
    ]);
    if (width > 600) {
      assert.equal(await page.locator(".phone-cats").isVisible(), false);
      await shortcuts.getByText("Ask Amani").click();
      await page.locator("#market-help[open]").waitFor();
      await page.keyboard.press("Escape");
    }
    if (width === 320 || width === 768 || width === 1440) {
      assert.equal(await shortcuts.getByText("How to sell").getAttribute("href"), "/faq");
      await shortcuts.getByText("How to post an ad").click();
      await page.locator(".posting-guide li").last().waitFor();
      assert.equal(await page.locator(".posting-guide li").count(), 8);
      const postLinks = page.locator('main a[href="/post"]');
      assert.deepEqual(await postLinks.allTextContents(), ["Advertise", "Post an Ad →"]);
      await fits();
      await page.goto("/");
    }
    const tagline = await page.getByText("Discover great deals across Uganda.", { exact: true }).boundingBox();
    assert.ok(tagline);
    const feed = await page.locator(".home-tagline + #phone-feed").boundingBox();
    assert.ok(feed && tagline.y + tagline.height <= feed.y);
    assert.equal(await page.getByText("Just arrived", { exact: true }).count(), 1);
    if (width <= 600) {
      const categories = await page.locator(".phone-cats").boundingBox();
      assert.ok(categories && categories.y + categories.height <= tagline.y);
    }
    await page.screenshot({ path: ".work/home" + width + ".png" });
    if (width <= 600) {
      const categories = page.locator(".phone-cats a");
      const count = await categories.count();
      assert.ok(count > 0);
      const photos = await categories.evaluateAll(async links => Promise.all(links.map(async link => {
        const image = link.querySelector("img");
        if (!image) throw new Error("Missing category photo for " + link.textContent);
        image.loading = "eager";
        await image.decode();
        return image.currentSrc;
      })));
      assert.equal(new Set(photos).size, count, "Each category should have its own photo");
      const sections = page.locator("footer details");
      const opened = page.locator("footer details[open]");
      assert.equal(await sections.count(), 4);
      assert.deepEqual(await page.locator(".footer-columns h3").allTextContents(), ["About us", "Support"]);
      assert.equal(await opened.count(), 0);
      await sections.first().locator("summary").click();
      assert.ok(await sections.first().locator("a").first().isVisible());
      await sections.last().locator("summary").press("Enter");
      assert.equal(await opened.count(), 1);
      assert.ok(await page.isVisible("#popular"));
      for (const group of await page.locator(".footer-columns section").all()) {
        assert.ok(await group.locator("a").first().isVisible());
      }
      await page.setViewportSize({ width: 1024, height: 940 });
      await page.waitForSelector("footer details:not([open])", { state: "detached" });
      await page.setViewportSize({ width, height: 940 });
      await page.waitForSelector("footer details[open]", { state: "detached" });
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    if (width > 800) {
      await page.hover("[data-dept=family]");
      assert.ok(await page.isVisible("[data-menu=family]"));
      await page.locator(".pick-toggle").press("Enter");
      assert.ok(await page.isHidden("[data-menu=family]"));
      assert.ok(await page.isVisible(".pick-menu"));
      await page.click(".finder input");
      assert.ok(await page.isHidden(".pick-menu"));
      assert.ok(await page.isVisible("#nav"));
      continue;
    }
    await page.click("#toggle");
    assert.ok(await page.isVisible("#nav"));
    await page.click("#search-toggle");
    assert.equal(await page.getAttribute("#toggle", "aria-expanded"), "false");
    assert.ok(await page.isHidden("#nav"));
    await page.click(".finder input");
    assert.ok(await page.isVisible(".finder"));
    if (width <= 600) {
      assert.ok(await page.isHidden(".phone-search"));
      assert.ok(await page.isHidden(".phone-prompt"));
      assert.equal(await page.locator(".finder input[name=q]").evaluate(
        input => getComputedStyle(input).fontSize,
      ), "16px");
      await page.click(".pick-toggle");
      await fits();
      await page.locator(".pick-list [data-choice=vehicles]").click({ trial: true });
      await page.click(".pick-toggle");
    }
    await page.click("#toggle");
    assert.equal(await page.getAttribute("#search-toggle", "aria-expanded"), "false");
    assert.ok(await page.isHidden(".finder"));
    if (width <= 600) assert.ok(await page.isVisible(".phone-search"));
    await page.locator("main").dispatchEvent("click");
    assert.ok(await page.isHidden("#nav"));
  }
  await page.click("#toggle");
  await page.click('nav a[href="/register"]');
  const fill = (k: string, v: string) =>
    page.fill('body [name="' + k + '"]', v);
  const login = async () => {
    await fill("login", "browser@example.org");
    await fill("password", "browser pass 123");
  };
  await page.getByText("Register as a seller").click();
  await page.getByRole("button", { name: "Send signup code" }).waitFor();
  await page.getByText("Register as a buyer").click();
  await login();
  await fill("name", "Browser test");
  await page.check("[name=consent]");
  await page.getByRole("button", { name: "Create buyer account" }).click();
  await page.waitForURL("**/");
  await page.goto("/dashboard");
  await page.waitForURL("**/");
  await page.goto("/favorites");
  await page.getByRole("heading", { name: "Favorites", exact: true }).waitFor();
  await fits();
  await page.goto("/survey?sent=1");
  await page.selectOption("[name=audience]", "Buyer");
  await page.selectOption("[name=task]", "Finding a product");
  await page.selectOption("[name=outcome]", "Yes");
  await page.selectOption("[name=ease]", "4");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await page.getByText("Your feedback has been recorded.").waitFor();
  await page.reload();
  await page.locator("[name=audience]").waitFor();
  await page.goto("/post");
  await page.locator(".posting-guide summary").click();
  assert.equal(await page.locator(".posting-guide li").count(), 8);
  await page.getByRole("button", { name: "Send seller code" }).click();
  await fill("code", "12345678");
  await page.getByRole("button", { name: "Verify and continue" }).click();
  await page.locator("[name=title]").waitFor();
  await page.locator(".posting-guide summary").click();
  await page.locator(".posting-guide a").nth(4).click();
  await page.locator("#ad-step-5:target input[type=file]").waitFor();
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
  for (const width of [1280, 930, 768, 320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await fits();
    await page.waitForFunction(() => {
      const tab = document.querySelector('.seller-menu [aria-current="page"]');
      const bounds = tab?.getBoundingClientRect();
      return bounds && bounds.left >= 0 && bounds.right <= innerWidth;
    });
  }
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
