import { sql } from "drizzle-orm";
import type { State, Row } from "./core";
import { date, Form } from "./ui";

export const plans = [
  { name: "Spotlight", days: 7, price: 5000, benefit: "One listing in the rotating homepage spotlight." },
  { name: "Business Plus", days: 30, price: 20000, benefit: "Highlight one listing and link your public business profile from the homepage." },
];

export async function promotions(s: State, owner?: Row) {
  const [settings] = await s.q(sql`select demo from settings where id=1`);
  const ads = owner && settings.demo ? await s.q(sql`select id,title,expires from live l
    where owner=${owner.id} and not exists (select 1 from trial_promotions t where t.ad=l.id and t.ends>now())
    order by published desc`) : [];
  return (
    <section className="panel">
      <h2>Try a promotion</h2>
      <p>Test checkout only. No money is collected. Prices are examples. Placements rotate while demo mode is on and stop when the listing expires or leaves public view.</p>
      {plans.map(plan => (
        <section className="panel" key={plan.name}>
          <h3>{plan.name} · UGX {plan.price.toLocaleString("en")} · {plan.days} days</h3>
          <p>{plan.benefit}</p>
          {!settings.demo ? <p>Testing is closed.</p> : !owner ?
            <a href="/dashboard/promotions">Try {plan.name}</a> :
            plan.name === "Business Plus" && (owner.kind !== "Business" || !owner.visible) ?
              <a href="/dashboard/profile">A public business profile is required</a> :
            !ads.length ? <a href="/dashboard/listings">You need an active listing without a promotion</a> :
            <Form a="trial-promotion">
              <input type="hidden" name="plan" value={plan.name} />
              <label>Choose a listing
                <select required name="id" defaultValue="">
                  <option disabled value="">Select an active listing</option>
                  {ads.map(ad => <option key={ad.id} value={ad.id}>{ad.title} · expires {date(ad.expires)}</option>)}
                </select>
              </label>
              <label className="tick"><input type="checkbox" required name="confirm" /> Show this test promotion publicly</label>
              <button>Confirm test checkout · UGX 0 due</button>
            </Form>}
        </section>
      ))}
    </section>
  );
}

export async function historyPanel(s: State, owner?: Row) {
  const rows = await s.q(sql`select t.*, a.title, l.id is not null and t.ends>now() and
    (select demo from settings where id=1) as active from trial_promotions t join ads a on a.id=t.ad
    left join live l on l.id=t.ad ${owner ? sql`where t.owner=${owner.id}` : sql``}
    order by t.started desc limit 50`);
  return <section className="panel"><h2>Recent test promotions</h2>
    {!rows.length && <p>No test checkouts yet.</p>}
    {rows.map(r => <article key={r.ad}>
      <h3>{r.title}</h3>
      <p>{r.plan} · {r.active ? "Active" : "Inactive"} · Ends {date(r.ends)} · No charge</p>
      {r.active && <Form a="stop-promotion" id={r.ad}>
        {!owner && <input type="hidden" name="admin" value="on" />}
        <button>End promotion</button>
      </Form>}
    </article>)}
  </section>;
}
