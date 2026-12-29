import assert from "node:assert/strict";
import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import { local } from "../src/local";
import app from "../src/worker";

const { bindings, pg } = await local(".work/links");
const site = new Hono()
  .use("*", serveStatic({ root: "./public" }))
  .all("*", (c) => app.fetch(c.req.raw, bindings));
const origin = "http://localhost";
const urls = new Set(["/", "/robots.txt", "/sitemap.xml"]);
const ids = new Map<string, Set<string>>();
const anchors: URL[] = [];
const errors: string[] = [];
try {
  for (const path of urls) {
    assert.ok(urls.size < 2000, "Check for unbounded pagination");
    const res = await site.request(origin + path);
    const add = (href: string) => {
      const url = new URL(
        href.replaceAll("&#x27;", "'").replaceAll("&amp;", "&"),
        origin + path,
      );
      if (url.origin !== origin) return;
      urls.add(url.pathname + url.search);
      if (url.hash && url.hash !== "#top") anchors.push(url);
    };
    if (res.status >= 300 && res.status < 400) {
      add(res.headers.get("location")!);
      continue;
    }
    if (!res.ok) errors.push(path + " " + res.status);
    if (!res.headers.get("content-type")?.includes("text/html")) {
      await res.arrayBuffer();
      continue;
    }
    const html = await res.text();
    ids.set(
      path,
      new Set(Array.from(html.matchAll(/ id="([^"]+)"/g), (m) => m[1])),
    );
    for (const m of html.matchAll(/ (?:href|src)="([^"]*)"/g)) add(m[1]);
  }
  for (const url of anchors) {
    if (
      !ids
        .get(url.pathname + url.search)
        ?.has(decodeURIComponent(url.hash.slice(1)))
    )
      errors.push(url.href);
  }
  console.log(urls.size, "internal URLs checked,", ids.size, "HTML pages");
  assert.deepEqual([...new Set(errors)], []);
} finally {
  await pg.close();
}
