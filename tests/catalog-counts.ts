import { local } from "../src/local";
import { seedCatalog } from "../src/catalog";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import app from "../src/worker";
import { digest } from "../src/core";
const { pg, bindings } = await local(".work/catalog-test");
try {
  await seedCatalog(pg);
  const { rows } = await pg.query<{ slug: string; n: number }>(
    `select c.slug,x,count(p.id)::int n from categories c cross join lateral unnest(c.subs) x left join preview_samples p on p.category=c.slug and p.sub=x where c.enabled group by c.slug,x`,
  );
  console.log(
    rows.length,
    new Set(rows.map((r) => r.slug)).size,
    rows.reduce((n, r) => n + Number(r.n), 0),
  );
  assert.ok(rows.length && rows.every((r) => r.n === 1000));
  for (const r of (
    await pg.query<{ path: string }>(
      "select distinct images[1] as path from preview_samples",
    )
  ).rows)
    assert.ok(existsSync("public" + r.path));
  const origin = "http://localhost";
  const session = crypto.randomUUID();
  await pg.query(
    `with u as (insert into users(login,hash,name,kind,role) values('catalog@example.invalid','test','Test','Individual','super') returning id)
    insert into tokens select $1,id,'session',now()+interval '1 hour' from u`,
    [await digest(session)],
  );
  const request = async (
    path: string,
    fields?: Record<string, string>,
    status = fields ? 303 : 200,
  ) => {
    const response = await app.request(
      origin + path,
      {
        method: fields ? "POST" : "GET",
        headers: { origin, cookie: "session=" + session },
        body: fields ? new URLSearchParams(fields) : undefined,
      },
      { ...bindings, CATALOG: true },
    );
    const html = await response.text();
    assert.equal(response.status, status, path + html.slice(-160));
    return html;
  };
  const id = (
    await pg.query<{ id: string }>(
      "select id from preview_samples where sub='Cars' limit 1",
    )
  ).rows[0].id;
  assert.match(await request("/admin"), /Demo listings/);
  assert.match(await request("/admin/listings"), /Demo listings/);
  assert.match(await request("/admin/demos?q=" + id), /Hide demo/);
  await request("/demo-seller/"+(parseInt(id,16)%132));
  await request("/api/demo-message",{id,message:"Reply first",reply:"on"},404);
  await request("/api/demo-message",{id,message:"Is it available?"});
  assert.match(await request("/inbox"), /Is it available/);
  await request("/api/demo-message",{id,message:"Yes, it is.",reply:"on"});
  assert.match(await request("/inbox/"+id), /Yes, it is/);
  await request("/api/demo-favorite", { id });
  assert.match(await request("/dashboard/favorites"), /Saved demo listings/);
  await request("/api/demo-visibility", { id, hide: "on" });
  await request("/sample/" + id, undefined, 404);
  await request("/api/demo-visibility", { id, hide: "off" });
  await request("/sample/" + id);
  await request("/api/demo-favorite", { id, remove: "on" });
  assert.doesNotMatch(
    await request("/dashboard/favorites"),
    /Saved demo listings/,
  );
  await request("/api/demo", {});
  await request("/sample/" + id, undefined, 404);
  await request("/api/demo", { demo: "on" });
  await pg.exec("update users set role='member'");
  await request("/admin/demos", undefined, 403);
  await request("/api/demo-visibility", { id, hide: "on" }, 403);
  console.log("Catalog admin and favorites passed");
} finally {
  await pg.close();
}
