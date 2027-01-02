import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import {
  findProfiles,
  type Env,
  type State,
  type Query,
  loginRequired,
  mod,
  uuid,
  random,
  digest,
  check,
  Problem,
} from "./core";
import { action } from "./actions";
import { photoStore } from "./cloudinary";
import { assistant } from "./assistant";
import { profile } from "./ui";
import { page, Layout } from "./pages";
const app = new Hono<Env>();
app.use(
  "*",
  secureHeaders({
    referrerPolicy: "same-origin",
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "blob:", "https://amazon-berkeley-objects.s3.amazonaws.com"],
      frameAncestors: ["'none'"],
      baseUri: ["'none'"],
      formAction: ["'self'"],
      objectSrc: ["'none'"],
    },
  }),
);
app.use("*", bodyLimit({ maxSize: 1600000 }));
app.onError((e, c) => {
  const err =
    e instanceof Problem
      ? e
      : String(e.cause).includes("Five active")
        ? new Problem(
            "Five active listings already. Pause one before approval.",
          )
        : new Problem(
            "Unable to complete this request. Please check your entries and try again.",
            503,
          );
  if (c.env?.LOCAL && err.code === 503)
    console.error(e.name, String(e.cause).split("\n")[0]);
  return c.html(
    renderToStaticMarkup(
      <html lang="en">
        <head>
          <title>Market Access UG</title>
          <link rel="stylesheet" href="/style.css" />
        </head>
        <body>
          <main>
            <h1>{err.message}</h1>
            <a href="/">Home</a> · <a href="/login">Login</a> ·{" "}
            <a href="/contact">Support</a>
          </main>
        </body>
      </html>,
    ),
    err.code,
  );
});
app.all("*", async (c) => {
  const url = new URL(c.req.url),
    path = url.pathname,
    method = c.req.method;
  c.header("Cache-Control", "private, no-store");
  if (path === "/demo-products" || path.startsWith("/sample/")) c.header("X-Robots-Tag", "noindex");
  if (path === "/robots.txt")
    return c.text(
      "User-agent: *\nDisallow: /admin\nDisallow: /dashboard\nDisallow: /api/\nSitemap: " +
        url.origin +
        "/sitemap.xml",
    );
  if (method !== "GET" && method !== "HEAD")
    check(
      c.req.header("origin") === url.origin,
      "Invalid request origin.",
      403,
    );
  const db = c.env.LOCAL ? null : drizzle(c.env.DATABASE_URL);
  const q: Query =
    c.env.LOCAL || (async (query) => (await db!.execute(query)).rows);
  const sid = getCookie(c, "session");
  const isPage = (method === "GET" || method === "HEAD") && !path.startsWith("/media/") && !path.startsWith("/api/") && path !== "/sitemap.xml";
  const unread = isPage ? sql`, (select count(*)::int from listing_messages where recipient=u.id and read_at is null) as unread` : sql.raw("");
  const [[user], cats] = await Promise.all([
    sid
      ? digest(sid).then(key => q(
          sql`select u.*${unread} from users u join tokens t on t.owner=u.id where t.key=${key} and t.expires>now() and t.purpose='session' and not blocked`,
        ))
      : [],
    isPage ? q(sql`select * from categories where enabled order by pos,name`) : [],
  ]);
  const state: State = { q, c, url, user };
  if (path === "/api/sellers" && c.req.method === "GET") {
    if (!url.searchParams.get("q")?.trim()) return c.json([]);
    const {rows,demos} = await findProfiles(state, 5);
    return c.json([
      ...rows.map(r => ({name:r.name, kind:r.kind, href:profile(r)})),
      ...demos.map(r => ({name:r.name, kind:"Demo - " + r.kind, href:"/demo-seller/" + r.id})),
    ].slice(0,5));
  }
  if (path === "/sitemap.xml") {
    const rows = await q(
      sql`select '/categories/'||slug as path from categories where enabled union all select '/listing/'||id from live limit 49000`,
    );
    c.header("Content-Type", "application/xml");
    return c.body(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        [
          "/",
          "/listings",
          "/businesses",
          "/contact",
          "/safety",
          ...rows.map((r) => r.path),
        ]
          .map((p) => "<url><loc>" + url.origin + p + "</loc></url>")
          .join("") +
        "</urlset>",
    );
  }
  if (method === "GET" && path.startsWith("/media/")) {
    const key = path.slice(7);
    const [r] = await q(
      sql`select 1 from media m where m.id=${key} and ready and (owner=${user?.id || null} or ${mod(user)} or exists(select from live where m.id=any(images) or avatar=m.id) or exists(select from users where avatar=m.id and visible and not blocked))`,
    );
    check(r, "Image unavailable.", 404);
    // A private bucket can be enabled while earlier photos still live in Neon.
    const file = (await photoStore(c.env, key)?.get(key)) ??
      (await q(sql`select encode(content,'base64') as data from media_files where id=${key}`))[0];
    check(file, "Image unavailable.", 404);
    const body = "data" in file
      ? Uint8Array.from(atob(file.data), ch => ch.charCodeAt(0))
      : file.body;
    return new Response(body, {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
      },
    });
  }
  if (method === "POST" || method === "PUT") {
    const a = path.split("/")[2];
    check(/^\/api\/[a-z-]+$/.test(path), "Unknown endpoint.", 404);
    const limit = ["login", "delete-account", "register", "buyer", "signup-code", "seller-code", "verify-seller", "forgot", "support", "reset", "assistant", "survey"].includes(
      a,
    )
      ? 10
      : a === "event"
        ? 150
        : 60;
    const key = await digest(
      (c.req.header("cf-connecting-ip") || "local") +
        ":" +
        (limit === 10 ? a : limit),
    );
    const [rate] = await q(
      sql`insert into limits values(${key},1,now()+interval '10 minutes') on conflict(key) do update set n=case when limits.expires<=now() then 1 else limits.n+1 end,expires=case when limits.expires<=now() then now()+interval '10 minutes' else limits.expires end returning n`,
    );
    check(rate.n <= limit, "Too many attempts. Try again in ten minutes.", 429);
    if (a === "presign" || a === "upload") return media(state, a);
    check(
      method === "POST" && Number(c.req.header("content-length") || 0) < 65536,
    );
    if (a === "assistant") return assistant(c);
    const to = await action(state, a);
    return to ? c.redirect(to, 303) : c.body(null, 204);
  }
  if (user?.buyer_only && /^\/dashboard(\/|$)/.test(path)) {
    const target = path.slice("/dashboard".length);
    return c.redirect(["/favorites", "/settings", "/profile", "/inbox"].includes(target) ? target : "/");
  }
  if (!user && /^\/(post|dashboard|admin|favorites|settings|profile)(\/|$)/.test(path))
    return c.redirect("/login" + (path === "/post" ? "?next=/post" + encodeURIComponent(url.search) : ""));
  if (path === "/inbox" || path.startsWith("/inbox/")) {
    c.header("X-Robots-Tag", "noindex");
    if (!user) return c.redirect("/login?next=" + encodeURIComponent(path.split("/").slice(0,3).join("/")));
  }
  const result = await page(state, cats);
  const stream = await renderToReadableStream(
    <Layout state={state} cats={cats} {...result} />,
  );
  c.header("Content-Type", "text/html; charset=utf-8");
  return c.body(stream);
});
async function media(s: State, a: string) {
  const { q, c, url } = s,
    u = loginRequired(s);
  if (a === "presign") {
    const ad = url.searchParams.get("ad") || null;
    check(!ad || uuid(ad));
    const key = (c.env.CLOUDINARY_URL ? "cld-" : "") + random();
    const [r] = await q(
      sql`insert into media(id,owner,ad) select ${key},${u.id},${ad}::uuid where not exists(select from ads where id=${ad} and (owner<>${u.id} or status='Removed')) and (select count(*) from media where owner=${u.id} and created>now()-interval '1 day')<80 returning id`,
    );
    check(r, "Upload denied or daily allowance reached.", 403);
    return c.json({ key });
  }
  const key = url.searchParams.get("key") || "";
  check(c.req.header("content-type") === "image/webp", "WebP required.");
  const buf = await c.req.arrayBuffer(),
    v = new DataView(buf);

  const tag = (i: number) => String.fromCharCode(...new Uint8Array(buf, i, 4));
  check(
    buf.byteLength >= 30 &&
      buf.byteLength <= 1500000 &&
      tag(0) === "RIFF" &&
      tag(8) === "WEBP" &&
      v.getUint32(4, true) + 8 === buf.byteLength &&
      tag(12) === "VP8 " &&
      v.getUint32(16, true) + 20 + (v.getUint32(16, true) % 2) ===
        buf.byteLength &&
      v.getUint8(23) === 157 &&
      v.getUint16(24) === 0x012a &&
      [26, 28].every(
        (i) => v.getUint16(i, true) > 0 && v.getUint16(i, true) <= 1600,
      ),
    "Use a still WebP under 1.5 MB, at most 1600 pixels.",
  );
  const [r] = await q(
    sql`update media set bytes=${buf.byteLength} where id=${key} and owner=${u.id} and expires>now() and bytes is null returning id`,
  );
  check(r, "Expired or used upload.", 403);
  const store = photoStore(c.env, key);
  if (store) {
    await store.put(key, buf);
  } else {
    const bytes = new Uint8Array(buf);
    let raw = "";
    for (let i = 0; i < bytes.length; i += 16384)
      raw += String.fromCharCode(...bytes.subarray(i, i + 16384));
    const [saved] = await q(sql`insert into media_files(id,content)
      select ${key},decode(${btoa(raw)},'base64')
      where (select coalesce(sum(octet_length(content)),0) from media_files) + ${bytes.length} <= 200000000
      returning id`);
    check(saved, "Image storage is full. Contact support.", 503);
  }
  await q(sql`update media set ready=true where id=${key}`);
  return c.body(null, 204);
}
export default app;
