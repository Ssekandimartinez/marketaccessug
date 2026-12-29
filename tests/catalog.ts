import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL: process.env.CATALOG_URL || "http://127.0.0.1:4176" });
  const errors: string[] = [];
  page.on("pageerror", e=>errors.push(e.message));
  page.on("response", response=>{if(response.status()>=400) errors.push(response.url())});
  page.setDefaultTimeout(15000);
  for (const width of [1265, 375]) {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    if (width > 800) await page.click(".welcome button");
    assert.equal(await page.locator(".showcase .ad-wrap").count(), 4);
    assert.equal(
      await page
        .locator(".showcase img")
        .evaluateAll(
          (images) =>
            new Set(images.map((img) => img.getAttribute("src"))).size,
        ),
      4,
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.ok(
      await page
        .locator(".home-ad")
        .evaluate((el) =>
          el.nextElementSibling?.classList.contains("showcase"),
        ),
    );
    await page.screenshot({ path: ".work/catalog-" + width + ".png" });
  }
  await page.locator(".showcase .card").first().click();
  await page.waitForURL("**/sample/*");
  assert.match(await page.innerText("main"), /Demo listing/);
  assert.equal(
    await page.locator("main a[href^='tel:'],main a[href*='wa.me']:not([href^='https://wa.me/?text='])").count(),
    0,
  );
  await page.setViewportSize({ width: 1265, height: 900 });
  for (const [path, count] of [
    ["/categories/vehicles/Cars?page=84", 4],
    ["/categories/vehicles/Cars?page=85", 0],
    ["/discover/jobs", 12],
    ["/listings?category=electronics&sub=Phones&sort=low&location=Kampala", 12],
    ["/listings?q=laptop", 12],
  ] as const) {
    const start = Date.now();
    const res = await page.goto(path);
    console.log(path, res?.status(), Date.now() - start);
    assert.equal(res?.status(), 200);
    assert.equal(await page.locator("main .card").count(), count);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
