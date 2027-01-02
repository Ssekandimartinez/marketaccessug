import { historyPanel, promotions } from "./promotions";
import { sql } from "drizzle-orm";
import {
  type State,
  type Row,
  loginRequired,
  check,
  uuid,
  conditions,
} from "./core";
import {
  type Result,
  type Child,
  Form,
  Tick,
  Field,
  Select,
  Cards,
  Head,
  money,
  date,
} from "./ui";
import { Password } from "./info";
import { Gallery, Specs } from "./pages";
import { SellerShell, Performance } from "./seller";
import { Eye, Phone, MessageCircle, Layers } from "lucide-react";
export function Metrics({ r }: { r: Row }) {
  return (
    <div className="grid">
      {Object.entries(r).map(([k, v]) => (
        <div key={k} className="panel">
          {k}
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Chart({ rows }: { rows: Row[] }) {
  return rows.length ? (
    <div className="panel">
      {rows.map((r) => (
        <div className="row" key={r.label}>
          {r.label}
          <meter value={+r.n} max={Math.max(...rows.map((r) => +r.n))} /> {r.n}
        </div>
      ))}
    </div>
  ) : (
    <p>No activity recorded.</p>
  );
}
function Photos({ keys, id }: { keys: string[]; id?: string }) {
  return (
    <div data-upload-ad={id || ""}>
      <label>
        {id ? "Add up to eight photos" : "Profile photo or logo"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={!!id}
        />
      </label>
      <div className="row photos">
        {keys.map((k) => (
          <div key={k}>
            <img src={"/media/" + k} alt="Uploaded preview" />
            <input type="hidden" name={id ? "images" : "avatar"} value={k} />
          </div>
        ))}
      </div>
      <progress hidden max="100" />
      <output />
    </div>
  );
}
function PostingGuide({ links = false }: { links?: boolean }) {
  const steps = [
    ["Choose a category", "Pick the closest match, then choose a subcategory."],
    ["Describe your offer", "Use a specific title like \"Samsung Galaxy A14, 64 GB\". Mention what is included and any faults."],
    ["Add specifications", "Select the condition. Fill in any details you know, such as storage or colour."],
    ["Set a price", "Enter the amount in UGX, such as 350000. Choose Fixed or Negotiable."],
    ["Upload photos", "Add 1 to 8 of your own photos. Show the whole item in daylight and take close-ups of any damage."],
    ["Add your location", "Enter the district and town where buyers can find the item."],
    ["Check your contact details", "Use a phone number you are happy to share publicly. You can hide WhatsApp."],
    ["Preview and submit", "Choose Preview to check your ad, then Submit for review. Choose Save draft to finish later."],
  ];
  return (
    <details className="posting-guide">
      <summary>How to post an ad</summary>
      <ol>
        {steps.map(([title, tip], index) => (
          <li key={title}>
            {links ? <a href={`#ad-step-${index + 1}`}>{title}</a> : <strong>{title}</strong>}
            <div>{tip}</div>
          </li>
        ))}
      </ol>
    </details>
  );
}

async function editor({ q, url }: State, cats: Row[], u: Row) {
  const id = url.searchParams.get("id");
  const [r] =
    id && uuid(id)
      ? await q(
          sql`select * from inventory where id=${id} and owner=${u.id} and status!='Removed'`,
        )
      : [];
  check(!id || r, "Listing unavailable.", 404);
  const key = id || crypto.randomUUID(),
    cat =
      cats.find(
        (c) => c.slug === (url.searchParams.get("category") || r?.category),
      ) || cats[0];
  check(cat, "No enabled categories.");
  return (
    <Form a="save" id={key} cls="panel editor">
      <h2>{r ? "Edit listing" : "Post an Ad"}</h2>
      <p>
        Free for 30 days after approval. Editing removes an ad from public view
        until reviewed.
      </p>
      {!r && <PostingGuide links />}
      <fieldset id="ad-step-1" tabIndex={-1}>
        <legend>1. Choose a category</legend>
        <Select k="category" items={cats} value={cat.slug} />
        {cats.map((x) => (
          <div key={x.slug} data-cat={x.slug} hidden={x !== cat}>
            <Select k="sub" label="Subcategory" items={x.subs} value={r?.sub} />
          </div>
        ))}
      </fieldset>
      <fieldset id="ad-step-2" tabIndex={-1}>
        <legend>2. Describe your offer</legend>
        <Field
          k="title"
          value={
            r?.title ?? url.searchParams.get("title")?.trim().slice(0, 110)
          }
          max={110}
        />
        <Field k="description" type="area" max={4000} value={r?.description} />
      </fieldset>
      <fieldset id="ad-step-3" tabIndex={-1}>
        <legend>3. Specifications</legend>
        <Select k="condition" items={conditions} value={r?.condition} />
        {cats.map((x) => (
          <div key={x.slug} data-cat={x.slug} hidden={x !== cat}>
            {x.attrs.map((k: string) => (
              <Field
                key={k}
                label={k}
                k={"spec." + k}
                value={r?.specs[k]}
                optional
              />
            ))}
          </div>
        ))}
      </fieldset>
      <fieldset id="ad-step-4" tabIndex={-1}>
        <legend>4. Set a price</legend>
        <Field k="price" label="Price in UGX" type="number" value={r?.price} />
        <Select
          k="pricing"
          items={["Fixed", "Negotiable"]}
          value={r?.pricing}
        />
      </fieldset>
      <fieldset id="ad-step-5" tabIndex={-1}>
        <legend>5. Your own photos</legend>
        <Photos keys={r?.images || []} id={key} />
      </fieldset>
      <fieldset id="ad-step-6" tabIndex={-1}>
        <legend>6. Location</legend>
        <Field k="district" max={60} value={r?.district} />
        <Field k="town" max={60} value={r?.town} />
      </fieldset>
      <fieldset id="ad-step-7" tabIndex={-1}>
        <legend>7. Public contact</legend>
        <p>
          Buyers will see your name ({u.name}), profile image, number and
          listing location.
        </p>
        <Field
          k="phone"
          label="Public telephone"
          type="tel"
          value={r?.phone || u.phone}
        />
        <Tick
          k="noWhatsApp"
          label="Hide WhatsApp on this listing"
          on={r?.specs?._contact?.whatsapp === false}
        />
        <Field
          k="whatsapp"
          type="tel"
          optional
          label="Different WhatsApp number (optional)"
          value={r?.specs?._contact?.alternate || ""}
        />
        <p>
          WhatsApp uses your public telephone unless you enter another Ugandan
          number. Paste your full social profile links or enter usernames.
          Buyers can open these public links from your listing.
        </p>
        <Field
          k="instagram"
          optional
          max={2048}
          label="Instagram profile link or username (optional)"
          value={r?.specs?._contact?.instagram}
        />
        <Field
          k="facebook"
          optional
          max={2048}
          label="Facebook link or username (optional)"
          value={r?.specs?._contact?.facebook}
        />
      </fieldset>
      <fieldset id="ad-step-8" tabIndex={-1}>
        <legend>8. Preview and submit</legend>
        <button type="button" id="preview">
          Preview
        </button>
        <div id="summary" className="pre" />
        <div className="row">
          <button name="intent" value="draft">
            Save draft
          </button>
          <button className="orange">Submit for review</button>
        </div>
      </fieldset>
    </Form>
  );
}
export async function dashboard(
  s: State,
  cats: Row[],
  tab = "",
): Promise<Result> {
  const { q, url } = s,
    u = loginRequired(s);
  if (u.buyer_only && url.pathname === "/post")
    return {
      title: "Start selling",
      body: <main className="narrow"><section className="panel">
        <h1>Start selling</h1>
        <PostingGuide />
        {url.searchParams.has("verify") ? <Form a="verify-seller">
          <p>Enter the eight-digit code sent to {u.login}. It expires in 10 minutes.</p>
          <label>Seller code<input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" /></label>
          <Select k="kind" label="Sell as" items={["Individual", "Business"]} />
          <button>Verify and continue</button>
          <a href="/post">Request another code</a>
        </Form> : <Form a="seller-code">
          <p>Verify {u.login} before posting your first ad. You’ll keep your favorites and messages.</p>
          <button>Send seller code</button>
        </Form>}
        <a href="/">Back to shopping</a>
      </section></main>,
    };
  if (url.pathname === "/post")
    return {
      title: "Post an Ad",
      body: <main className="narrow">{await editor(s, cats, u)}</main>,
    };
  const links: Record<string, string> = {
    "": "Overview",
    listings: "My Listings",
    post: "Post New Advertisement",
    inbox: "Inbox",
    favorites: "Favorites",
    analytics: "Analytics",
    promotions: "Promotions",
    profile: "My Profile",
    notifications: "Notifications",
    settings: "Account Settings",
  };
  check(Object.hasOwn(links, tab), "Page unavailable.", 404);
  const parts: Child[] = [];
  if (tab === "favorites") {
    const saved = await q(sql`select l.* from favorites f join live l on l.id=f.ad where f.owner=${u.id} order by published desc`);
    const demos = s.c.env.CATALOG ? await q(sql`select l.*,true as saved from demo_favorites f join preview_listings l on l.id=f.ad where f.owner=${u.id} and l.demo order by published desc`) : [];
    if (saved.length) parts.push(<Cards rows={saved} />);
    if (demos.length) parts.push(<><h2>Saved demo listings</h2><Cards rows={demos} /></>);
    if (!saved.length && !demos.length) parts.push(
      <div className="seller-empty">
        <h3>No favorites yet</h3>
        <p>Tap the heart on a listing to save it here.</p>
        <a href="/listings">Browse listings</a>
      </div>,
    );
  }
  if(s.c.env.CATALOG && (!tab || tab==="listings")){
    const accounts=await q(sql`select a.seller,d.name,a.account from demo_access a join demo_sellers d on d.id=a.seller where (a.account=${u.id} or a.buyer=${u.id}) and (select demo from settings where id=1)`);
    if(accounts.length) parts.push(<section key="demo-logins"><h2>Demo listings</h2>
      {accounts.map(a=><p key={a.seller}><a href={"/demo-seller/"+a.seller}>{a.account===u.id?"My demo storefront":a.name+" - browse and message"}</a></p>)}
      <a href="/inbox">Open demo conversations</a></section>);
  }
  if (["", "listings", "analytics"].includes(tab)) {
    const rows = await q(
      sql`select a.*,count(*) filter(where e.kind='View') views,count(*) filter(where e.kind='WhatsApp') whatsapp,count(*) filter(where e.kind='Telephone') calls from inventory a left join events e on e.ad=a.id where owner=${u.id} group by a.id,a.owner,a.category,a.sub,a.title,a.description,a.price,a.pricing,a.condition,a.district,a.town,a.phone,a.specs,a.images,a.status,a.reason,a.sponsored,a.created,a.updated,a.published,a.expires,a.slot,a.state order by a.created desc`,
    );
    const sum = (k: string) => rows.reduce((n, r) => n + Number(r[k]), 0);
    if (tab !== "listings")
      parts.push(
        <Performance
          rows={rows}
          values={[
            rows.filter((r) => r.state === "Active").length,
            rows.filter((r) => r.state === "Pending").length,
            sum("views"),
            sum("calls") + sum("whatsapp"),
          ]}
        />,
      );
    if (tab === "analytics") {
      parts.push(
        <>
          <Head>Daily views and contact clicks</Head>
          <Chart
            rows={await q(
              sql`select to_char(e.created,'YYYY-MM-DD') label,count(*) n from events e join ads a on a.id=e.ad where owner=${u.id} group by 1 order by 1 desc limit 30`,
            )}
          />
          <Head>Most viewed</Head>
        </>,
      );
      rows.sort((a, b) => +b.views - +a.views);
    } else
      parts.push(
        !tab ? (
          <Head href="/dashboard/listings" label="View all">
            Recent listings
          </Head>
        ) : (
          <p>{rows.length} listings</p>
        ),
      );
    if (!rows.length)
      parts.push(
        <div className="seller-empty">
          <Layers size={32} />
          <h3>No ads yet.</h3>
          <p>Post your first ad to start tracking views and buyer interest.</p>
          <a href="/post">Create a listing</a>
        </div>,
      );
    for (const r of rows.slice(0, tab ? undefined : 3)) {
      const actions = ["Removed"];
      if (r.state === "Active") actions.unshift("Paused", "Sold");
      if (["Paused", "Expired"].includes(r.state)) actions.unshift("Pending");
      parts.push(
        <section className="panel seller-ad">
          <div className="seller-ad-top">
            {r.images.length > 0 && (
              <img src={"/media/" + r.images[0]} alt="" />
            )}
            <div>
              <div className="seller-state">
                <mark data-state={r.state}>{r.state}</mark>
                {r.sponsored && <mark>Sponsored</mark>}
              </div>
              <h3>
                {r.state === "Active" ? (
                  <a href={"/listing/" + r.id}>{r.title}</a>
                ) : (
                  r.title
                )}
              </h3>
              <b>{money(r.price)}</b>
            </div>
            <span>{date(r.published)}</span>
          </div>
          {r.reason && <p>{r.reason}</p>}
          <div className="seller-clicks">
            <span>
              <Eye size={15} />
              {r.views} views
            </span>
            <span>
              <MessageCircle size={15} />
              {r.whatsapp} WhatsApp clicks
            </span>
            <span>
              <Phone size={15} />
              {r.calls} phone clicks
            </span>
          </div>
          <details>
            <summary>Preview</summary>
            <Gallery r={r} />
            <Specs r={r} />
          </details>
          {r.state !== "Removed" && (
            <Form a="status" id={r.id} cls="row">
              <a href={"/post?id=" + r.id}>Edit</a>
              {actions.map((x) => (
                <button key={x} name="status" value={x}>
                  {
                    (
                      {
                        Paused: "Pause",
                        Sold: "Mark sold",
                        Removed: "Remove",
                        Pending: "Renew for review",
                      } as Row
                    )[x]
                  }
                </button>
              ))}
            </Form>
          )}
        </section>,
      );
    }
  }
  if ((!tab && u.alerts) || tab === "notifications") {
    const rows = await q(
      sql`select * from notices where owner=${u.id} order by created desc limit ${tab ? 100 : 5}`,
    );
    parts.push(
      <>
        <Head>Account activity</Head>
        <div className="seller-notices">
          {!rows.length && <p>No recent activity.</p>}
          {rows.map((r, i) => (
            <p key={i}>
              <time>{date(r.created)}</time>
              {r.message}
            </p>
          ))}
        </div>
      </>,
    );
  }
  if (tab === "promotions")
    parts.push(await historyPanel(s, u), await promotions(s, u));
  if (tab === "profile")
    parts.push(
      <Form a="profile" cls="panel">
        {url.searchParams.has("saved") && <p role="status">Profile saved.</p>}
        <h2>Profile details</h2>
        <Field k="name" label="Display name" value={u.name} max={80} />
        <Photos keys={u.avatar ? [u.avatar] : []} />
        <Field
          label="About you or your business"
          k="bio"
          type="area"
          max={1200}
          value={u.bio}
          optional
        />
        <Field k="location" label="Location" value={u.location} optional />
        <Field
          k="phone"
          label="Contact phone"
          type="tel"
          optional
          value={u.phone}
        />
        {!u.buyer_only && <><h2>Visibility and verification</h2>
        <Tick
          k="visible"
          label="Publish profile, membership date and contact details"
          on={u.visible}
        />
        <Tick k="verify" label="Request manual verification" /></>}
        <button>Save profile</button>
      </Form>,
    );
  if (tab === "settings")
    parts.push(
      <Form a="settings" cls="panel">
        <h2>Sign-in details</h2>
        <p>
          {u.login} · Saving signs out all devices. Leave new password blank to
          keep it.
        </p>
        <Field k="current" type="password" label="Current password" />
        <Password optional />
        <h2>Account preferences</h2>
        {!u.buyer_only && <Tick
          k="alerts"
          label="Show recent activity in overview"
          on={u.alerts}
        />}
        <Tick k="deactivate" label="Deactivate account and hide all listings" />
        <button>Update account</button>
      </Form>,
    );
  if (tab === "settings" && !u.buyer_only && u.role === "member")
    parts.push(
      <details className="panel">
        <summary>Delete account permanently</summary>
        <Form a="delete-account">
          <p>This removes your profile, listings, photos, favorites, reviews and listing conversations for both participants. You?ll be signed out on all devices.</p>
          <Field k="current" type="password" label="Current password" />
          <Tick k="permanent" label="I understand this cannot be undone" />
          <button>Delete my account permanently</button>
        </Form>
      </details>,
    );
  if (["/favorites", "/profile", "/settings"].includes(url.pathname))
    return {
      title: links[tab],
      body: <main className={tab === "favorites" ? "wrap" : "narrow"}>
        <h1>{links[tab]}</h1>
        {parts.map((part, i) => <div key={i}>{part}</div>)}
      </main>,
    };
  return {
    title: links[tab],
    body: (
      <SellerShell u={u} links={links} tab={tab}>
        {parts.map((x, i) => (
          <div key={i}>{x}</div>
        ))}
      </SellerShell>
    ),
  };
}
