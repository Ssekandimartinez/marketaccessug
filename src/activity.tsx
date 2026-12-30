import { sql } from "drizzle-orm";
import type { Query } from "./core";
import { date, Pager } from "./ui";

export async function activityReport(
  q: Query,
  p: URLSearchParams,
  offset: number,
) {
  const filters = [
    ["all", "All activity", sql`true`],
    ["waiting", "Unanswered inquiries", sql`waiting > 0`],
    ["chats", "Two-way chats", sql`chats > 0`],
    ["contacts", "Contact clicks", sql`calls + whatsapp > 0`],
    ["sold", "Marked sold", sql`status = 'Sold'`],
  ] as const;
  const filter = filters.find(([key]) => key === p.get("show")) ?? filters[0];
  // Aggregate each source before joining so multiple clicks never multiply chat counts.
  const rows = await q(sql`
    with threads as (
      select ad,buyer,bool_or(sender=buyer) as asked,bool_or(sender<>buyer) as replied,
        max(created) as last_message
      from listing_messages group by ad,buyer
    ), conversations as (
      select ad,count(*) filter(where asked and not replied) as waiting,
        count(*) filter(where asked and replied) as chats,max(last_message) as last_message
      from threads group by ad
    ), contacts as (
      select ad,count(*) filter(where kind='Telephone') as calls,
        count(*) filter(where kind='WhatsApp') as whatsapp,max(created) as last_click
      from events where kind in ('Telephone','WhatsApp') group by ad
    ), activity as (
      select a.id,a.title,a.status,u.name as seller,
        coalesce(c.waiting,0) as waiting,coalesce(c.chats,0) as chats,
        coalesce(e.calls,0) as calls,coalesce(e.whatsapp,0) as whatsapp,
        greatest(c.last_message,e.last_click,case when a.status='Sold' then a.updated end) as recent
      from ads a join users u on u.id=a.owner
      left join conversations c on c.ad=a.id left join contacts e on e.ad=a.id
      where a.status='Sold' or c.ad is not null or e.ad is not null
    ), totals as (
      select coalesce(sum(waiting),0) as inquiries,coalesce(sum(chats),0) as discussions,
        coalesce(sum(calls+whatsapp),0) as clicks,count(*) filter(where status='Sold') as sold
      from activity
    )
    select totals.*,page.* from totals left join (
      select * from activity where ${filter[2]} order by recent desc,id limit 21 offset ${offset}
    ) page on true order by recent desc,id`);
  const summary = rows[0];
  return (
    <div className="trade-report">
      <section className="sheet">
        <h2>All-time marketplace activity</h2>
        <p>
          A two-way chat means both parties sent messages about a listing. They
          may be negotiating. Phone and WhatsApp clicks do not confirm a
          conversation.
        </p>
        <p>
          Sellers mark listings sold. This does not verify payment, the buyer or
          the final price.
        </p>
        <nav aria-label="Filter activity">
          {filters.map(([key, label], i) => {
            const count = [
              null,
              summary.inquiries,
              summary.discussions,
              summary.clicks,
              summary.sold,
            ][i];
            return (
              <a
                key={key}
                href={"?show=" + key}
                aria-current={filter[0] === key ? "page" : undefined}
              >
                {label}
                {count != null && (
                  <b>{Number(count).toLocaleString("en-UG")}</b>
                )}
              </a>
            );
          })}
        </nav>
      </section>
      <section className="sheet">
        <h2>By listing · Latest activity first</h2>
        {!summary.id ? (
          <p>No matching activity on this page.</p>
        ) : (
          rows.slice(0, 20).map((r) => (
            <article key={r.id}>
              <div>
                <b>{r.title}</b>
                <div>
                  {r.seller} · {date(r.recent)}
                </div>
                <strong>
                  {r.status === "Sold" ? "Marked sold" : r.status}
                </strong>
              </div>
              <dl>
                {[
                  ["Unanswered", r.waiting],
                  ["Two-way chats", r.chats],
                  ["Phone clicks", r.calls],
                  ["WhatsApp clicks", r.whatsapp],
                ].map(([label, n]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))
        )}
        <Pager p={p} more={rows.length > 20} />
      </section>
    </div>
  );
}
