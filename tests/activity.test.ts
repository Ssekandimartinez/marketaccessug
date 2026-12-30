import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { admin } from "../src/admin";
import { local } from "../src/local";
import type { State } from "../src/core";

test("super admin activity separates conversations, contact clicks and reported sales", async () => {
  const { pg, bindings } = await local(".work/activity-" + crypto.randomUUID());
  try {
    async function report(role = "super", show = "all") {
      const state = {
        q: bindings.LOCAL,
        c: { env: bindings } as State["c"],
        user: { role, name: "Admin" },
        url: new URL("https://example.org/admin/activity?show=" + show),
      };
      return renderToStaticMarkup((await admin(state, "activity")).body);
    }
    for (const role of ["member", "support", "moderator"])
      await assert.rejects(report(role), { code: 403 });
    assert.match(await report(), /No matching activity/);
    await pg.exec(`
      insert into users(login,name,hash,kind) select n,n,'dummy','Individual' from unnest(array['Seller','Buyer1','Buyer2']) n;
      insert into ads(owner,title,images,status) select id,'Bicycle','{}','Pending' from users where name='Seller';
      insert into ads(owner,title,images,status) select id,'Camera','{}','Sold' from users where name='Seller';
      insert into listing_messages(ad,buyer,sender,recipient,body)
        select a.id,u.id,u.id,a.owner,'private question' from ads a cross join users u where u.name like 'Buyer%' and a.title='Bicycle';
      insert into listing_messages(ad,buyer,sender,recipient,body)
        select a.id,u.id,a.owner,u.id,'private reply' from ads a cross join users u cross join generate_series(1,2)
        where u.name='Buyer1' and a.title='Bicycle';
      insert into events(ad,kind) select id,k from ads cross join unnest(array['View','Telephone','Telephone','WhatsApp']) k where title='Bicycle';
    `);
    const page = await report();
    assert.doesNotMatch(page, /private question|private reply|Buyer1/);
    assert.match(page, /Unanswered inquiries<b>1/);
    assert.match(page, /Two-way chats<b>1/);
    assert.match(page, /Contact clicks<b>3/);
    assert.match(page, /Marked sold<b>1/);
    assert.doesNotMatch(await report("super", "sold"), /Bicycle/);
    assert.doesNotMatch(await report("super", "chats"), /Camera/);
  } finally {
    await pg.close();
  }
});
