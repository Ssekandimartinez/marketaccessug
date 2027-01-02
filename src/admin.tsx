import { sql } from "drizzle-orm";
import { demoImages, demoTitle } from "./demo-images";
import { historyPanel } from "./promotions";
import {
  type State,
  type Row,
  check,
  loginRequired,
  roles,
  mod,
  uuid,
} from "./core";
import {
  type Result,
  type Child,
  Field,
  Tick,
  Select,
  Form,
  Head,
  Avatar,
  date,
  money,
  profile,
  Pager,
} from "./ui";
import { Metrics, Chart } from "./dashboard";
import { Overview, ConsoleLayout } from "./console";
import { activityReport } from "./activity";
import { Gallery, Specs } from "./pages";
function Category({ r = {} }: { r?: Row }) {
  return (
    <details className="panel">
      <summary>{r.name || "Add category"}</summary>
      <Form a="category">
        <label>
          Slug
          <input
            name="slug"
            required
            readOnly={!!r.slug}
            defaultValue={r.slug}
          />
        </label>
        <Field k="name" value={r.name} />
        <Field
          k="subs"
          label="Subcategories separated by commas"
          max={600}
          value={r.subs?.join(", ")}
        />
        <Field
          k="attrs"
          label="Attributes separated by commas"
          max={600}
          value={r.attrs?.join(", ")}
          optional
        />
        <Field k="pos" label="Position" type="number" value={r.pos || 1} />
        <Tick k="enabled" label="Enabled" on={r.enabled ?? true} />
        <button>Save category</button>
      </Form>
    </details>
  );
}
export async function admin(s: State, tab = ""): Promise<Result> {
  const { q, url } = s,
    u = loginRequired(s),
    full = u.role === "super",
    p = url.searchParams;
  const links: Record<string, string> = { "": "Overview" };
  if (mod(u))
    Object.assign(links, {
      listings: "Listings",
      queue: "Moderation Queue",
      reports: "Reports",
    });
  if (full)
    Object.assign(links, {
      users: "Users",
      sellers: "Sellers",
      categories: "Categories",
      promotions: "Promotions",
      verification: "Verification",
      analytics: "Analytics",
      activity: "Buyer & seller activity",
      survey: "Survey feedback",
      audit: "Audit Logs",
      settings: "Platform Settings",
      admins: "Admin Management",
    });
  if (full && s.c.env.CATALOG) links.demos = "Demo listings";
  if (full || u.role === "support") links.support = "Support";
  check(
    u.role !== "member" && Object.hasOwn(links, tab),
    "Access denied.",
    403,
  );
  const parts: Child[] = [];
  const offset =
    Math.min(100000, Math.max(0, (parseInt(p.get("page") || "1") || 1) - 1)) *
    20;
  const limit = sql`limit 21 offset ${offset}`;
  function show(rows: Row[], render: (r: Row) => Child) {
    if (!rows.length) parts.push(<p>No matching records.</p>);
    rows
      .slice(0, 20)
      .forEach((r) =>
        parts.push(<section className="panel">{render(r)}</section>),
      );
    parts.push(<Pager p={p} more={rows.length > 20} />);
  }
  if (!tab && full) {
    const period = p.get("days") === "30" ? 30 : 7;
    const [r] = await q(sql`select
      (select count(*) from users) "Registered users",
      (select count(distinct owner) from live) "Active sellers",
      (select count(*) from live where sponsored) "Sponsored",
      (select count(*) from users where verification='Requested') "Verification requests",
      (select count(*) from reports where status in ('New','Under Review')) "Open reports",
      (select count(*) from messages where not closed) "Open tickets",
      count(*) "Total listings", count(*) filter(where status='Pending') "Pending listings" from ads`);
    const days = await q(sql`with dates as (
      select (now() at time zone 'Africa/Kampala')::date - i as d
      from generate_series(0,${period}::int-1) i
    ), events as (
      select created, 'ads' as kind from ads where created >= now()-interval '30 days'
      union all select created, 'members' from users where created >= now()-interval '30 days'
      union all select created, 'reports' from reports where created >= now()-interval '30 days'
    )
    select to_char(d,'DD Mon') label, count(*) filter(where kind='ads') ads,
      count(*) filter(where kind='members') members, count(*) filter(where kind='reports') reports
    from dates left join events on (created at time zone 'Africa/Kampala')::date=d
    group by d order by d`);
    const categories = await q(sql`select coalesce(c.name,l.category,'Uncategorized') label,count(*) n
      from live l left join categories c on c.slug=l.category group by 1 order by 2 desc,1`);
    parts.push(<Overview r={r} days={days} categories={categories} period={period}/>);
  }
  if (tab === "activity" && full)
    parts.push(await activityReport(q, p, offset));
  if (tab === "survey" && full) {
    const [summary] = await q(sql`select count(*) as total, round(avg(ease),1) as ease,
      count(*) filter(where outcome='Yes') as completed,
      count(*) filter(where outcome='Partly') as partial,
      count(*) filter(where outcome='No') as failed from survey_responses`);
    parts.push(<section className="panel">
      <h2>{summary.total} responses</h2>
      <p>Average ease of use {summary.ease ? summary.ease + "/5" : "—"}</p>
      <p>Completed {summary.completed} · Partly completed {summary.partial} · Unable to finish {summary.failed}</p>
      <a href="/survey">Open survey</a>
    </section>);
    show(await q(sql`select * from survey_responses order by created desc, id ${limit}`), r => <>
      <h3>{r.audience} · {r.task}</h3>
      <small>{date(r.created)}</small>
      <p>Completed? {r.outcome} · Ease of use {r.ease}/5</p>
      {r.feedback && <p className="survey-comment">{r.feedback}</p>}
    </>);
  }
  if (tab === "analytics" && full) {
    const [r] = await q(
      sql`select (select count(*) from users) "Registered users",(select count(distinct owner) from live) "Active sellers",count(*) "Total listings",(select count(*) from live) "Active",count(*) filter(where status='Pending') "Pending",(select count(*) from reports) "Reports",(select count(*) from live where sponsored) "Sponsored" from ads`,
    );
    parts.push(<Metrics r={r} />);
    for (const [table, name] of [
      ["users", "Registrations"],
      ["ads", "Listing activity"],
      ["reports", "Reports"],
    ])
      parts.push(
        <>
          <Head>{name} by day</Head>
          <Chart
            rows={await q(
              sql`select to_char(created,'YYYY-MM-DD') label,count(*) n from ${sql.identifier(table)} group by 1 order by 1 desc limit 30`,
            )}
          />
        </>,
      );
    parts.push(
      <>
        <Head>Category activity</Head>
        <Chart
          rows={await q(
            sql`select category label,count(*) n from live group by 1 order by 2 desc`,
          )}
        />
      </>,
    );
  }
  if (!tab && !full)
    parts.push(
      <p>
        Open {mod(u) ? "Moderation Queue or Reports" : "Support"} to review
        incoming requests.
      </p>,
    );
  if (tab === "categories") {
    parts.push(<Category />);
    for (const r of await q(sql`select * from categories order by pos`))
      parts.push(<Category r={r} />);
  }
  if (tab === "promotions")
    parts.push(await historyPanel(s));
  if (full && s.c.env.CATALOG && ["", "listings", "demos", "settings"].includes(tab)) {
    const [stats] = await q(sql`select count(*)::int as total, count(*) filter(where hidden)::int as hidden,
      (select demo from settings where id=1) as enabled from preview_samples`);
    parts.push(<section className="panel">
      <h2><a href="/admin/demos">Demo listings</a></h2>
      <p>{stats.total.toLocaleString("en")} examples · {stats.enabled ? (stats.total-stats.hidden).toLocaleString("en") : 0} visible</p>
      <p>Seller totals and moderation queues exclude demo listings.</p>
      <a href="/admin/settings">Change catalog visibility</a>
    </section>);
  }
  if (tab === "demos") {
    const term = (p.get("q") || "").trim().slice(0,120);
    const category = p.get("category") || "";
    const cats = await q(sql`select slug,name from categories order by name`);
    parts.push(<form className="panel" method="get" action="/admin/demos">
      <label>Category<select name="category" defaultValue={category}>
        <option value="">All categories</option>
        {cats.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select></label>
      <label>Title or listing ID<input name="q" defaultValue={term} maxLength={120}/></label>
      <Tick k="hidden" on={p.has("hidden")} label="Only hidden demos"/>
      <button>Search</button> <a href="/admin/demos">Clear</a>
    </form>);
    const rows = await q(sql`select id, title, category, sub, images, demo, sponsored, price, hidden
      from preview_samples where true
      ${category ? sql`and category=${category}` : sql.raw("")}
      ${p.has("hidden") ? sql`and hidden` : sql.raw("")}
      ${uuid(term) ? sql`and id=${term}` : term ? sql`and strpos(lower(title),lower(${term}))>0` : sql.raw("")}
      order by published desc,id ${limit}`);
    show(rows, r=><>
      <img loading="lazy" width="140" src={demoImages(r)[0]} alt={demoTitle(r)}/>
      <h3>{demoTitle(r)}</h3><p>{r.sub} · {money(r.price)}</p>
      {r.hidden ? <p>Hidden</p> : <a href={"/sample/"+r.id}>View demo</a>}
      <Form a="demo-visibility" id={r.id}>
        <input type="hidden" name="filters" value={p.toString()}/>
        <button name="hide" value={r.hidden ? "off":"on"}>{r.hidden ? "Restore demo":"Hide demo"}</button>
      </Form>
    </>);
  }
  if (tab === "settings")
    parts.push(
      <Form a="demo">
        <Tick
          k="demo"
          on={(await q(sql`select demo from settings`))[0].demo}
          label="Show demo listings on the public site"
        />
        <button>Save settings</button>
      </Form>,
    );
  if (["queue", "listings"].includes(tab)) {
    const ad = p.get("ad"),
      seller = p.get("seller");
    const where =
      tab === "queue"
        ? sql`status='Pending'`
        : ad && uuid(ad)
          ? sql`id=${ad}`
          : seller && uuid(seller)
            ? sql`owner=${seller}`
            : sql`true`;
    show(
      await q(
        sql`select *,updated::text as version from inventory where ${where} order by updated desc ${limit}`,
      ),
      (r) => (
        <>
          <h2>
            {r.title} · {r.state}
          </h2>
          <p>
            {money(r.price)} · {r.district}, {r.town} · +{r.phone}
          </p>
          <Gallery r={r} />
          <Specs r={r} />
          <p>{r.reason}</p>
          {r.state !== "Removed" && (
            <Form a="moderate" id={r.id}>
              <input type="hidden" name="version" value={r.version} />
              <Field
                k="reason"
                label="Reason or requested changes (required to reject)"
                max={500}
                optional
              />
              <div className="row">
                {r.state === "Pending" && (
                  <>
                    <button name="status" value="Active">
                      Approve
                    </button>
                    <button name="status" value="Rejected">
                      Reject / request changes
                    </button>
                  </>
                )}
                <button name="status" value="Removed">
                  Remove
                </button>
              </div>
            </Form>
          )}
        </>
      ),
    );
  }
  if (tab === "reports")
    show(
      await q(sql`select * from reports order by created desc ${limit}`),
      (r) => (
        <>
          <h3>
            {r.reason} · {r.status}
          </h3>
          <a href={"/admin/listings?ad=" + r.ad}>Inspect listing</a>
          <Form a="report-status" id={r.id} cls="row">
            {(r.status === "New"
              ? ["Under Review"]
              : r.status === "Under Review"
                ? ["Action Taken", "Dismissed"]
                : []
            ).map((k) => (
              <button key={k} name="status" value={k}>
                {k}
              </button>
            ))}
          </Form>
        </>
      ),
    );
  if (tab === "support")
    show(
      await q(
        sql`select * from messages order by closed,created desc ${limit}`,
      ),
      (r) => (
        <>
          <h3>
            {r.subject} · {r.name}
          </h3>
          {r.email}
          <p>{r.message}</p>
          {r.closed ? (
            "Closed"
          ) : (
            <Form a="close" id={r.id}>
              <button>Close ticket</button>
            </Form>
          )}
        </>
      ),
    );
  if (tab === "audit")
    show(
      await q(sql`select * from audit order by created desc ${limit}`),
      (r) => (
        <>
          {String(r.created)} · {r.actor}
          <p>
            {r.action} · {r.target} · {r.detail}
          </p>
        </>
      ),
    );
  if (["sellers", "users", "verification", "admins"].includes(tab)) {
    const where =
      tab === "verification"
        ? sql`verification in ('Requested','Verified')`
        : tab === "sellers"
          ? sql`(not buyer_only and role='member') or exists(select from ads where owner=users.id)`
          : sql`true`;
    if (tab === "sellers")
      parts.push(<p>Registered sellers appear here before their first listing. Active sellers have at least one live listing.</p>);
    show(
      await q(
        sql`select u.*,
          exists(select from ads where owner=u.id) as has_ads,
          exists(select from ads where owner=u.id and status='Pending') as pending,
          exists(select from live where owner=u.id) as active
          from (select id,login,name,kind,visible,avatar,bio,location,role,verification,blocked,buyer_only,created,updated::text as version
            from users where ${where} order by created desc,id ${limit}) u
          order by u.created desc,u.id`,
      ),
      (r) => (
        <>
          <Avatar r={r} />
          <h3>{r.name} · {r.role}</h3>
          <p>
            <strong>
              {r.buyer_only ? "Buyer" : r.role !== "member" && !r.has_ads ? "Staff account"
                : r.active ? "Active seller" : !r.has_ads ? "Registered seller · No listings yet"
                : r.pending ? "Seller" : "Seller · No live listings"}
            </strong>
            {r.pending && " · Listing pending approval"}
            {r.blocked && <strong> · Suspended account</strong>}
          </p>
          {!r.buyer_only && (r.role === "member" || r.has_ads || r.verification !== "None") && (
            <p>{r.verification === "Verified" ? "Verified seller"
              : r.verification === "Requested" ? "Verification requested"
              : r.verification === "Declined" ? "Verification declined" : "Unverified"}</p>
          )}
          {r.login} · {r.kind} · {date(r.created)} · {r.location}
          <p>{r.bio}</p>
          <div className="row">
            {r.visible && !r.blocked && <a href={profile(r)}>Profile</a>}
            <a href={"/admin/listings?seller=" + r.id}>Listings</a>
          </div>
          {u.id !== r.id &&
            (tab === "admins" ? (
              <Form a="role" id={r.id}>
                <Select k="role" items={roles} value={r.role} />
                <button>Assign role</button>
              </Form>
            ) : tab === "verification" ? (
              <Form a="verify" id={r.id} cls="row">
                <input type="hidden" name="version" value={r.version} />
                {r.verification === "Verified" ? (
                  <button name="status" value="None">
                    Revoke verification
                  </button>
                ) : (
                  <>
                    <button name="status" value="Verified">
                      I checked identity and ownership • Verify
                    </button>
                    <button name="status" value="Declined">
                      Decline
                    </button>
                  </>
                )}
              </Form>
            ) : (
              r.role !== "super" && (
                <Form a="block" id={r.id}>
                  <button name="block" value={r.blocked ? "off" : "on"}>
                    {r.blocked ? "Reactivate" : "Suspend"}
                  </button>
                </Form>
              )
            ))}
        </>
      ),
    );
  }
  return {
    title: links[tab],
    body: (
      <ConsoleLayout user={u} links={links} tab={tab}>
        {parts.map((x, i) => (
          <div key={i}>{x}</div>
        ))}
      </ConsoleLayout>
    ),
  };
}
