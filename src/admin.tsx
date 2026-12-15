import { sql } from "drizzle-orm";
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
import { Metrics, Chart, Shell } from "./dashboard";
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
      audit: "Audit Logs",
      settings: "Platform Settings",
      admins: "Admin Management",
    });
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
  if ((!tab || tab === "analytics") && full) {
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
    parts.push(
      <p>
        Paid placement disabled. Sponsored placements cannot be purchased or
        activated.
      </p>,
    );
  if (tab === "settings")
    parts.push(
      <Form a="demo">
        <Tick
          k="demo"
          on={(await q(sql`select demo from settings`))[0].demo}
          label="Show separate demonstration section"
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
          ? sql`exists(select from ads where owner=users.id)`
          : sql`true`;
    show(
      await q(
        sql`select id,login,name,kind,visible,avatar,bio,location,role,verification,blocked,created,updated::text as version from users where ${where} order by created desc ${limit}`,
      ),
      (r) => (
        <>
          <Avatar r={r} />
          <h3>
            {r.name} · {r.role} · {r.verification}
          </h3>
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
      <Shell base="/admin" links={links} tab={tab}>
        {parts.map((x, i) => (
          <div key={i}>{x}</div>
        ))}
      </Shell>
    ),
  };
}
