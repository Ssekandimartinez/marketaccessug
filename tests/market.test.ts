import test from "node:test";
import assert from "node:assert/strict";
import { local } from "../src/local";
import app from "../src/worker";
import sharp from "sharp";
import { digest } from "../src/core";
import { cloudinary } from "../src/cloudinary";
import { createHash } from "node:crypto";

test("Cloudinary signs private upload, delivery and deletion", async () => {
  const key = "cld-" + "a".repeat(64);
  const id = "market-access-ug/" + key;
  const path = "v1/" + id + ".webp";
  const hash = (value: string) => createHash("sha256").update(value + "secret");
  const store = cloudinary("cloudinary://123:secret@demo", async (url, init) => {
    if (!init?.body) {
      const signature = hash(path).digest("base64url").slice(0, 8);
      assert.equal(url, "https://res.cloudinary.com/demo/image/authenticated/s--" + signature + "--/" + path);
      return new Response("image", { headers: { "Content-Type": "image/webp" } });
    }
    const form = init.body as FormData;
    const upload = form.has("file");
    assert.equal(url, "https://api.cloudinary.com/v1_1/demo/image/" + (upload ? "upload" : "destroy"));
    const params = (upload ? "overwrite=false" : "invalidate=true") +
      "&public_id=" + id + "&timestamp=" + form.get("timestamp") + "&type=authenticated";
    assert.equal(form.get("signature"), hash(params).digest("hex"));
    assert.equal(form.get("type"), "authenticated");
    return Response.json(upload ? { public_id: id, type: "authenticated", format: "webp" } : { result: "ok" });
  });
  await store.put(key, new ArrayBuffer(32));
  assert.equal(await new Response((await store.get(key))?.body).text(), "image");
  await store.delete(key);
  await assert.rejects(store.get("../other"));
});
import { readFile } from "node:fs/promises";
test("marketplace integration", async () => {
  const { pg, bindings } = await local(".work/test-" + crypto.randomUUID());
  const sql = async (query: string, params: any[] = []) =>
    (await pg.query<any>(query, params)).rows;
  let cookie = "";
  const clients = new Map<string, number>();
  const origin = "http://localhost";
  async function req(
    path: string,
    fields?: Record<string, string> | Uint8Array,
    code = fields ? 303 : 200,
  ) {
    const raw = fields instanceof Uint8Array;
    // Model separate browsers so the buyer, seller and admin don't share an IP quota.
    if (!clients.has(cookie)) clients.set(cookie, clients.size + 1);
    const r = await app.request(
      origin + path,
      {
        headers: {
          origin,
          "cf-connecting-ip": "192.0.2." + clients.get(cookie),
          cookie,
          "Content-Type": raw
            ? "image/webp"
            : "application/x-www-form-urlencoded",
        },
        method: raw ? "PUT" : fields ? "POST" : "GET",
        body: raw
          ? new Uint8Array(fields)
          : fields
            ? new URLSearchParams(fields)
            : undefined,
      },
      bindings,
    );
    const body = await r.text();
    assert.equal(r.status, code, path + " " + body.slice(-300));
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    return body;
  }
  try {
    await req("/about");
    assert.match(await req("/survey"), /How easy was it/);
    const survey = { audience: "Buyer", task: "Finding a product", outcome: "Partly", ease: "3", feedback: "Improve filters" };
    await req("/api/survey", { ...survey, ease: "6" }, 400);
    await req("/api/survey", survey);
    await req("/api/survey", { ...survey, audience: "Seller", ease: "5", feedback: "" });
    assert.match(await req("/survey"), /feedback has been recorded/);
    assert.doesNotMatch(await req("/survey?sent=1"), /feedback has been recorded/);
    await req("/nonexistent-page", undefined, 404);
    for (const path of [
      "/",
      "/contact",
      "/safety",
      "/terms",
      "/privacy",
      "/businesses",
      "/categories",
      "/categories/electronics",
      "/listings",
      "/sitemap.xml",
      "/robots.txt",
    ])
      await req(path);
    assert.match(await req("/"), /DEMO — NOT A REAL LISTING/);
    await req("/api/presign", {}, 401);
    assert.equal(
      (
        await app.request(
          origin + "/api/support",
          { method: "POST", headers: { origin: "https://foreign.invalid" } },
          bindings,
        )
      ).status,
      403,
    );
    await req("/api/support", {
      name: "Test",
      email: "support@example.org",
      subject: "Help",
      message: "Test message",
    });
    const password = "testing password 123",
      login = "test@example.org";
    const credentials = { login, password };
    const account = {
      ...credentials,
      confirm: password,
      kind: "Individual",
      name: "Test",
      consent: "on",
      role: "super",
    };
    const register = async (login: string) => {
      await req("/api/signup-code", { login });
      await req("/api/register", { ...account, login, code: "00000000" }, 400);
      await req("/api/register", { ...account, login, code: "12345678" });
    };
    for (const path of ["/register", "/register?seller=1"]) {
      const form = await req(path);
      assert.match(form, /Email address/);
      assert.doesNotMatch(form, /Ugandan phone/);
    }
    for (const action of ["buyer", "signup-code", "register"]) {
      await req("/api/" + action, { ...account, login: "0771234567" }, 400);
    }
    await req("/api/register", account, 400);
    await register(login);
    await req("/api/login", credentials);
    const seller = cookie;
    assert.match(await req("/dashboard"), /Seller account/);
    const [u] = await sql("select * from users");
    assert.equal(u.role, "member");
    await req("/admin", undefined, 403);
    await req("/api/demo", {}, 403);
    await req("/api/profile", { name: "Tester", visible: "on", verify: "on" });
    await req("/seller/" + u.id);
    const review = { id: u.id, rating: "5", feedback: "Prompt delivery" };
    await req("/api/review", review, 403);
    for (const page of [
      "",
      "/listings",
      "/analytics",
      "/favorites",
      "/promotions",
      "/notifications",
      "/profile",
      "/settings",
    ])
      await req("/dashboard" + page);
    await req("/post");
    const id = crypto.randomUUID();
    const { key } = JSON.parse(await req("/api/presign?ad=" + id, {}, 200));
    const img = await sharp({
      create: { width: 50, height: 50, channels: 3, background: "blue" },
    })
      .webp()
      .toBuffer();
    await req("/api/upload?key=" + key, new Uint8Array(60), 400);
    await req("/api/upload?key=" + key, new Uint8Array(1500001), 400);
    await req("/api/upload?key=" + key, img, 204);
    await req("/api/upload?key=" + key, img, 403);
    const ad = {
      id,
      category: "electronics",
      sub: "Phones",
      title: "Blue phone",
      description: "test phone",
      condition: "Used",
      price: "500",
      pricing: "Fixed",
      phone: "0700000000",
      whatsapp: "0770000001",
      instagram: "@demo_shop",
      tiktok: "https://www.tiktok.com/@demo_shop?lang=en",
      youtube: "@demo-shop",
      facebook: "Demo.Shop",
      district: "Kampala",
      town: "Central",
      images: key,
    };
    await req("/api/save", { ...ad, instagram: "bad/link" }, 400);
    await req("/api/save", { ...ad, facebook: "https://facebook.com.example.org/demo" }, 400);
    await req("/api/save", { ...ad, instagram: "https://www.instagram.com/reel/abc123/" }, 400);
    await req("/api/save", { ...ad, tiktok: "https://tiktok.com.evil.org/@shop" }, 400);
    await req("/api/save", { ...ad, youtube: "https://youtube.com/watch?v=123" }, 400);
    await req("/api/save", { ...ad, whatsapp: "123" }, 400);
    await req("/api/save", { ...ad, price: "-2" }, 400);
    await req("/api/save", { ...ad, intent: "draft", noWhatsApp: "on",
      instagram: "https://www.instagram.com/demo_shop/?igsh=abc",
      facebook: "https://m.facebook.com/profile.php?id=123456789&ref=share" });
    const [{ contact }] = await sql("select specs->'_contact' as contact from ads");
    assert.equal(contact.tiktok, "https://www.tiktok.com/@demo_shop");
    assert.equal(contact.youtube, "https://www.youtube.com/@demo-shop");
    assert.equal(contact.instagram, "https://www.instagram.com/demo_shop/");
    assert.equal(contact.facebook, "https://www.facebook.com/profile.php?id=123456789");
    assert.equal((await sql("select specs->'_contact'->'whatsapp' as active from ads"))[0].active, false);
    await req("/api/save", { ...ad, images: "", intent: "draft" }, 403);
    await req("/api/save", { ...ad, intent: "draft", images: key });
    assert.match(await req("/dashboard"), /Seller account/);
    assert.doesNotMatch(await req("/seller/" + u.id), /demo_shop|123456789/);
    await req("/api/save", ad);
    await req("/api/status", { id, status: "Active" }, 400);
    await req("/listing/" + id, undefined, 404);
    await register("other@example.org");
    await req("/api/login", { ...credentials, login: "other@example.org" });
    const admin = cookie;
    await pg.exec("create table preview_samples(id uuid primary key, demo boolean, published timestamptz); create view preview_listings as select * from preview_samples");
    for (const version of ["006", "007"])
      await pg.exec((await readFile("db/" + version + ".sql", "utf8")).split("grant select")[0]);
    Object.assign(bindings, { CATALOG: true });
    assert.match(await req("/businesses"), /Demo sellers/);
    await req("/api/review", { ...review, id: "0" });
    assert.match(await req("/demo-seller/0"), /Prompt delivery/);
    assert.doesNotMatch(await req("/seller/" + u.id), /Prompt delivery/);
    await req("/api/delete-review", { id: "0", author: (await sql("select author from demo_reviews"))[0].author });
    assert.match(await req("/demo-seller/0"), /No reviews yet/);
    Object.assign(bindings, { CATALOG: false });
    await req("/api/review", { ...review, rating: "0" }, 400);
    await req("/api/review", review);
    assert.match(await req("/seller/" + u.id), /Prompt delivery/);
    await req("/api/review", { ...review, rating: "4", feedback: "Helpful seller" });
    const [entry] = await sql("select * from seller_reviews");
    assert.equal(entry.rating, 4);
    cookie = seller;
    const deletion = { id: u.id, author: entry.author };
    await req("/api/delete-review", deletion, 403);
    cookie = admin;
    await req("/api/delete-review", deletion);
    assert.match(await req("/seller/" + u.id), /No reviews yet/);
    await req("/api/status", { id, status: "Removed" }, 403);
    await req("/api/save", ad, 403);
    await req("/media/" + key, undefined, 404);
    const role = async (r: string) =>
      sql("update users set role=$1 where id!=$2", [r, u.id]);
    await role("support");
    await req("/admin/survey", undefined, 403);
    await req("/admin/support");
    await req("/admin/listings", undefined, 403);
    await role("moderator");
    await req("/admin/queue");
    await req("/api/role", { id: u.id, role: "super" }, 403);
    const moderate = async (status: string, reason = "", code = 303) =>
      req(
        "/api/moderate",
        {
          id,
          status,
          reason,
          version: (
            await sql("select updated::text v from ads where id=$1", [id])
          )[0].v,
        },
        code,
      );
    await moderate("Rejected", "", 400);
    await moderate("Rejected", "More detail");
    cookie = seller;
    await req("/api/save", ad);
    cookie = admin;
    await moderate("Active");
    const checkout = { id, plan: "Spotlight", confirm: "on" };
    await req("/api/trial-promotion", checkout, 400);
    cookie = seller;
    await req("/api/trial-promotion", { ...checkout, plan: "Business Plus" }, 400);
    await req("/api/trial-promotion", checkout);
    await req("/api/trial-promotion", checkout, 400);
    assert.match(await req("/"), /Test · Spotlight/);
    for (const path of ["/packages", "/advertising", "/dashboard/promotions"]) {
      const page = await req(path);
      assert.match(page, /Free promotions/);
      assert.doesNotMatch(page, /checkout|UGX|No charge|Prices are examples/i);
    }
    await req("/api/stop-promotion", { id });
    assert.match(await req("/dashboard/promotions"), /Start free promotion/);
    assert.doesNotMatch(await req("/"), /Test · Spotlight/);
    await sql("update users set kind='Business' where id=$1", [u.id]);
    await req("/api/trial-promotion", { ...checkout, plan: "Business Plus" });
    assert.match(await req("/"), /trial-business/);
    await req("/api/stop-promotion", { id });
    await sql("update users set kind='Individual' where id=$1", [u.id]);
    cookie = admin;
    assert.equal(
      (await sql("select expires='infinity'::timestamptz ok from ads"))[0]
        .ok,
      true,
    );
    const buyer = (await sql("select id from users where login='other@example.org'"))[0].id;
    const thread = "/inbox/" + id + "/" + buyer;
    const msg = {id, buyer, message: "Can we meet <today>?"};
    await req("/inbox/" + id);
    await req("/api/send-message", {...msg,message:" "},400);
    await req("/api/send-message", {...msg,buyer:u.id},404);
    await req("/api/send-message", msg);
    assert.match(await req(thread), /Can we meet &lt;today&gt;/);
    cookie = seller;
    assert.match(await req("/inbox"), /1.*unread/);
    await req("/api/send-message", {...msg,buyer:u.id},404);
    assert.match(await req(thread), /Can we meet/);
    await req("/api/read-messages", {id,buyer,through:"1"},204);
    assert.doesNotMatch(await req("/inbox"), /1 unread/);
    await req("/api/send-message", {...msg,message:"Yes, after lunch."});
    cookie = "";
    await req(thread,undefined,302);
    await req("/api/send-message",msg,401);
    await register("third@example.org");
    await req("/api/login",{...credentials,login:"third@example.org"});
    await req(thread,undefined,404);
    await req("/api/send-message",msg,404);
    assert.doesNotMatch(await req("/inbox"),/after lunch/);
    cookie = admin;
    assert.match(await req(thread), /after lunch/);
    const storefront = (await req("/seller/" + u.id)).split('class="store-body"')[1].split("</section>")[0];
    for (const link of ["wa.me/256770000001", "tiktok.com/@demo_shop", "youtube.com/@demo-shop",
      "instagram.com/demo_shop/", "facebook.com/Demo.Shop"]) assert.ok(storefront.includes(link), link);
    assert.ok(!storefront.includes("data-ad="));
    const listingHtml = await req("/listing/" + id);
    assert.ok(listingHtml.includes("https://wa.me/256770000001"));
    assert.ok(listingHtml.includes("https://www.tiktok.com/@demo_shop"));
    assert.ok(listingHtml.includes("https://www.youtube.com/@demo-shop"));
    assert.ok(listingHtml.includes("https://www.instagram.com/demo_shop/"));
    assert.ok(listingHtml.includes("https://www.facebook.com/Demo.Shop"));
    assert.ok(!listingHtml.includes("_contact"));
    await req("/media/" + key);
    // Simulate enabling R2 after a database-backed upload.
    await pg.exec((await readFile("db/004.sql", "utf8")).replace("create extension if not exists pgcrypto;", ""));
    await sql("insert into media_files values ($1,$2)", [key, img]);
    await pg.exec(await readFile("db/014.sql", "utf8"));
    const get = bindings.MEDIA.get;
    bindings.MEDIA.get = async () => null;
    assert.equal(await req("/media/" + key), img.toString());
    bindings.MEDIA.get = get;
    const usage = async () => Number((await sql("select used_bytes from photo_usage"))[0].used_bytes);
    assert.equal(await usage(), img.length);
    await sql("update photo_usage set used_bytes=200000000");
    assert.equal((await sql("update media_files set content=content||content returning id")).length, 0);
    await sql("update photo_usage set used_bytes=$1", [img.length]);
    await sql("delete from media_files where id=$1", [key]);
    assert.equal(await usage(), 0);
    await req("/api/event", { id, kind: "WhatsApp" }, 204);
    await req("/api/favorite", { id });
    await req("/api/report", { id, kind: "Other" });
    const [report] = await sql("select id from reports");
    await req(
      "/api/report-status",
      { id: report.id, status: "Dismissed" },
      400,
    );
    await req("/api/report-status", { id: report.id, status: "Under Review" });
    await req("/api/report-status", { id: report.id, status: "Action Taken" });
    await role("super");
    await sql("insert into users(login,name,hash,kind,buyer_only) values('new@example.org','New shop','unused','Individual',true)");
    assert.match(await req("/admin/users"), /New shop[^]*?Buyer/);
    assert.doesNotMatch(await req("/admin/sellers"), /New shop/);
    await sql("update users set buyer_only=false where login='new@example.org'");
    assert.match(await req("/admin/sellers"), /New shop[^]*?Registered seller · No listings yet/);
    await sql("update users set blocked=true where login='new@example.org'");
    assert.match(await req("/admin/users"), /New shop[^]*?Suspended account[^]*?Reactivate/);
    await sql("delete from users where login='new@example.org'");
    const results = await req("/admin/survey");
    assert.match(results, /Improve filters/);
    assert.match(results, /4\.0\/5/);
    for (const page of [
      "",
      "/listings",
      "/reports",
      "/users",
      "/categories",
      "/verification",
      "/analytics",
      "/audit",
      "/admins",
      "/settings",
    ])
      await req("/admin" + page);
    await req("/api/demo", {});
    await req("/api/verify", {
      id: u.id,
      version: (
        await sql("select updated::text v from users where id=$1", [u.id])
      )[0].v,
      status: "Verified",
    });
    assert.match(await req("/businesses?q=esTE"), /<h3>Tester/);
    assert.match(await req("/businesses?q=zzzzz"), /No matching sellers/);
    assert.match(await req("/api/sellers?q=esTE"), /"name":"Tester"/);
    assert.match(await req("/listings?q=esTE"), /Blue phone/);
    assert.match(await req("/admin/sellers"), /Active seller[^]*?Verified seller/);
    assert.match(
      await req(
        "/listings?verified=on&kind=Individual&town=Central&sub=Phones",
      ),
      /Blue phone/,
    );
    await req("/api/category", {
      name: "Test",
      slug: "test",
      subs: "Sub",
      attrs: "Size",
      pos: "16",
      enabled: "on",
    });
    await req("/categories/test");
    assert.doesNotMatch(await req("/"), /DEMO — NOT/);
    assert.match(
      await req(
        "/listings?q=phone&location=Central&min=20&max=500&category=electronics&condition=Used&sort=low",
      ),
      /Blue phone/,
    );
    assert.doesNotMatch(await req("/listings?min=600"), /Blue phone/);
    cookie = seller;
    await req("/api/status", { id, status: "Paused" });
    await req("/api/status", { id, status: "Pending" });
    cookie = admin;
    await moderate("Active");
    await sql("update ads set expires=now()-interval '1 day'");
    assert.match(await req("/admin/sellers"), /Seller · No live listings/);
    await req("/listing/" + id, undefined, 404);
    cookie = seller;
    await req("/api/status", { id, status: "Pending" });
    cookie = admin;
    assert.match(await req("/admin/sellers"), /Listing pending approval/);
    await moderate("Active");
    cookie = seller;
    await req("/api/status", { id, status: "Sold" });
    await req("/api/status", { id, status: "Removed" });
    await req("/api/save", ad, 403);
    await sql(
      "insert into ads(owner,title,status,images,category,price) select $1,'Sample '||i,'Pending','{}','other',i from generate_series(1,14)i",
      [u.id],
    );
    const rows = await sql("select id from ads where status='Pending'");
    for (const r of rows.slice(0, 5))
      await sql("update ads set status='Active' where id=$1", [r.id]);
    await assert.rejects(
      sql("update ads set status='Active' where id=$1", [rows[5].id]),
    );
    await assert.rejects(
      sql("update ads set images=array_fill('a'::text,array[9])"),
    );
    await sql("update ads set status='Paused' where title like 'Sample %'");
    for (const r of rows) {
      const [account] = await sql(
        "insert into users(login,name,kind,hash) values($1,'Test','Business','none') returning id",
        [r.id + "@example.org"],
      );
      await sql("update ads set owner=$1,status='Pending' where id=$2", [
        account.id,
        r.id,
      ]);
      await sql("update ads set status='Active' where id=$1", [r.id]);
    }
    const sorted = await req("/listings?sort=low");
    assert.ok(sorted.indexOf("Sample 1<") < sorted.indexOf("Sample 2<"));
    assert.doesNotMatch(sorted, /Sample 14</);
    assert.match(await req("/listings?sort=low&page=2"), /Sample 14</);
    assert.match(await req("/listings?sort=high"), /Sample 14</);
    await req("/api/logout", {});
    cookie = seller;
    await req("/dashboard", undefined, 302);
    await sql(
      "insert into tokens values($1,$2,'reset',now()+interval '1 minute')",
      [await digest("test"), u.id],
    );
    await req("/api/reset", { token: "test", password, confirm: password });
    await req(
      "/api/reset",
      { token: "test", password, confirm: password },
      400,
    );
    await req("/api/login", credentials);
    await sql("update tokens set expires=now()");
    await req("/dashboard", undefined, 302);
    await req("/api/login", credentials);
    const activeSession = cookie;
    const removeAccount = { current: password, permanent: "on" };
    assert.match(await req("/dashboard/settings"), /Delete my account permanently/);
    await req("/api/delete-account", { current: password }, 400);
    await req("/api/delete-account", { ...removeAccount, current: "incorrect" }, 400);
    await req("/api/delete-account", removeAccount);
    assert.equal((await sql("select id from users where id=$1", [u.id])).length, 0);
    assert.equal((await sql("select id from ads where owner=$1", [u.id])).length, 0);
    assert.equal((await sql("select id from media where owner=$1", [u.id])).length, 0);
    await req("/api/login", credentials, 401);
    cookie = activeSession;
    await req("/dashboard", undefined, 302);
    for (let i = 0; i < 10; i++) await req("/api/support", {}, 400);
    await req("/api/support", {}, 429);
    await req("/api/buyer", { login: "shop@example.org", password, name: "Shopper", consent: "on" });
    for (const path of ["/dashboard", "/dashboard/listings", "/dashboard/analytics", "/dashboard/profile"])
      await req(path, undefined, 302);
    for (const path of ["/", "/favorites", "/profile", "/settings"])
      assert.doesNotMatch(await req(path), /href="\/dashboard|Seller account|Buyer account/);
    assert.match(await req("/post"), /Send seller code/);
    await req("/post/analytics", undefined, 404);
    await req("/api/save", {}, 403);
    await req("/api/profile", { name: "Shopper", visible: "on" }, 403);
    await req("/api/delete-account", removeAccount, 403);
    const shopper = cookie;
    await req("/api/seller-code", {});
    cookie = shopper + "; " + cookie;
    await req("/api/verify-seller", { kind: "Business", code: "00000000" }, 400);
    await req("/api/save", {}, 403);
    await req("/api/verify-seller", { kind: "Business", code: "12345678" });
    cookie = shopper;
    assert.match(await req("/post"), /name="title"/);
  } finally {
    await pg.close();
  }
});
