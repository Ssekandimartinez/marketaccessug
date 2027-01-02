import {Storefront} from "./seller";
import { reviews } from "./reviews";
import { Survey, SurveyPopup } from "./survey";
import { promotions } from "./promotions";
import { getCookie, deleteCookie } from "hono/cookie";
import { demoProfile } from "./demo-sellers";
import { demoImages, demoTitle } from "./demo-images";
import { inbox } from "./inbox";
import { ListingDetail } from "./listing";
import { Footer, directory } from "./footer";
import { sql } from "drizzle-orm";
import { House, Bookmark, SquarePlus, MessageSquareText, Flame, CirclePlus, ShieldCheck, BriefcaseBusiness, BadgeHelp, List, Menu, UserRound, Heart, X, CircleCheck, Search } from "lucide-react";
import {
  type State,
  digest,
  type Row,
  check,
  uuid,
  search,
  conditions,

} from "./core";
import {
  type Result,
  Categories,
  Hero,
  Discovery,
  Head,
  Cards,
  Sellers,
  Demo,

  Select,
  Field,
  Tick,
  Pager,
  date,
  profile,
} from "./ui";
import { info } from "./info";
import { dashboard } from "./dashboard";
import { admin } from "./admin";
const brand = (
  <img
    className="brand"
    src="/brand/market-access-header-logo.svg"
    alt="Market Access UG — Buy, Sell, Promote."
  />
);
export function Layout({
  state,
  cats,
  title,
  body,
  description,
  image,
}: Result & { state: State; cats: Row[] }) {
  const { url, user } = state,
    path = url.pathname;
  const full = title + " | Market Access UG",
    desc =
      description ||
      title +
        " • Discover local products, services and businesses across Uganda. Buy, Sell, Promote.",
    canonical =
      url.origin +
      path +
      (url.searchParams.has("page")
        ? "?page=" + encodeURIComponent(url.searchParams.get("page")!)
        : "");
  const auth = user ? (
    <>
      <a href="/inbox">Inbox{user.unread ? " ("+user.unread+")" : ""}</a>
      {!user.buyer_only && <a href="/dashboard">Dashboard</a>}
      {user.role !== "member" && <a href="/admin">Admin</a>}
    </>
  ) : (
    <>
      <a className="outline" href="/register">
        Register
      </a>
      <span>or</span>
      <a className="sign-in" href="/login">
        <UserRound size={16} /> Log in
      </a>
    </>
  );
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{full}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={canonical} />
        <meta property="og:title" content={full} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={canonical} />
        <meta
          property="og:image"
          content={new URL(image || "/brand/favicon-512.png", url.origin).href}
        />
        <link rel="icon" href="/brand/favicon.ico" />
        <link rel="stylesheet" href="/style.css" />
        {!path.startsWith("/admin") && <link rel="stylesheet" href="/market.css" />}
        {/^\/(dashboard|seller|business|businesses|demo-seller)(\/|$)/.test(path) && <link rel="stylesheet" href="/seller.css" />}
        {path.startsWith("/admin") && <link rel="stylesheet" href="/console.css" />}
        {/^\/(admin|dashboard)(\/|$)/.test(path) && <link rel="stylesheet" href="/dashboard.css" />}
        <script src="/app.js" defer />
        <script src="/assistant.js" defer />
        <link rel="stylesheet" href="/assistant.css" />
        {path === "/" && <link rel="stylesheet" href="/phone-home.css" />}
        {/^\/(admin|dashboard|profile|settings|favorites|post|reset|login|forgot)/.test(path) && (
          <meta name="robots" content="noindex" />
        )}
      </head>
      <body
        id="top"
        className={
          path === "/" || /^\/(discover|listing|sample)\//.test(path) ? "market" : "inside"
        }
      >
        <header>
          <div className="wrap">
            <a href="/">{brand}</a>
            <button
              id="toggle"
              aria-label="Navigation"
              aria-expanded="false"
              aria-controls="nav"
            >
              <Menu />
            </button>
            <nav id="nav">
              <div className="mobile-links">
                <a href="/">Home</a>
                <a href="/categories">Categories</a>
                <a href={user ? user.buyer_only ? "/favorites" : "/dashboard/favorites" : "/login"}>
                  <Heart size={16} /> Favorites
                </a>
                <a href="/post">Post an ad</a>
              </div>
              {auth}
            </nav>
            <button
              id="search-toggle"
              aria-expanded="false"
              aria-controls="market-search"
              aria-label="Search"
            >
              <Search />
            </button>
            {path === "/" && !user && (
              <div className="welcome" hidden>
                <button type="button" aria-label="Close">
                  <X size={22} />
                </button>
                <h2>Hello!</h2>
                <p>
                  Welcome to Market Access UG. Log in or create a new account.
                </p>
                {[
                  "Save your favourite ads",
                  "Post your own ads",
                  "Manage your listings",
                ].map((t) => (
                  <div key={t}>
                    <CircleCheck size={21} />
                    {t}
                  </div>
                ))}
                <div className="welcome-actions">{auth}</div>
              </div>
            )}
          </div>
        </header>
        <Hero buyer={!!user?.buyer_only} cats={cats} signedIn={!!user} params={url.searchParams} />
        {path === "/" && <PhoneHome cats={cats} user={user} />}
        {body}
        {/^\/(listing|sample|inbox)\//.test(path) && <SurveyPopup />}
        <Footer seller={!!user && !user.buyer_only} />
        <button type="button" id="ask-market" aria-haspopup="dialog" aria-controls="market-help">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 4h18v13H9l-6 4zM7 9h10M7 13h6"/></svg>Ask Amani
        </button>
        <dialog id="market-help" aria-label="Amani, Market Access UG support">
          <div className="help-title">Amani · Market Access UG<button type="button" aria-label="Close support">×</button></div>
          <div className="help-log" role="log" aria-label="Support conversation">
            <strong>Hi, I’m Amani! How can I help?</strong>
            <p>Ask about buying, selling or your account. Cloudflare AI may process your questions and can make mistakes. Keep personal details and codes private.</p>
            {["How do I post an ad?", "What does it cost?", "How do I contact a seller?"].map(q=><button type="button" key={q}>{q}</button>)}
          </div>
          <form method="dialog"><input aria-label="Ask a question" autoComplete="off" required maxLength={500} placeholder="Ask a question…" /><button>Send</button></form>
          <a href="/contact">Contact human support</a>
        </dialog>
      </body>
    </html>
  );
}
export async function page(s: State, cats: Row[]): Promise<Result> {
  const { url, q, user } = s,
    path = url.pathname,
    p = url.searchParams,
    [, route, id, sub] = path.split("/");
  if (route === "inbox") return inbox(s, id, sub);
  if (path === "/packages" || path === "/advertising")
    return { title: "Promotion packages", body: <main className="narrow"><h1>Promotion packages</h1>{await promotions(s)}</main> };
  if (path === "/survey") {
    const receipt = getCookie(s.c, "survey-receipt");
    const sent = receipt && (await q(sql`delete from tokens where key=${await digest(receipt)}
      and purpose='survey' and expires>now() returning key`)).length > 0;
    if (receipt) deleteCookie(s.c, "survey-receipt", { path: "/survey" });
    return { title: "Share feedback", body: <Survey sent={!!sent} /> };
  }
  const catalog = !!s.c.env.CATALOG;
  const source = catalog ? sql`preview_listings` : sql`live`;
  if (route === "demo-seller" && catalog) return demoProfile(s,id);
  if (route === "demo-products") {
    const [settings] = await q(sql`select demo from settings where id=1`);
    check(settings?.demo, "Demo catalog unavailable.", 404);
    return {
      title: "Product photos | Demo",
      body: <main id="product-demo">
        <link rel="stylesheet" href="/products.css" />
        <script src="/products.js" defer />
        <h1>Product photos</h1>
        <p>Demo only. These products are not for sale.</p>
        <div className="product-controls">
          <select aria-label="Product category" disabled />
          <input type="search" placeholder="Search this category" aria-label="Search this category" />
        </div>
        <p role="status">Loading photos...</p>
        <div className="product-grid" />
        <div className="product-pages">
          <button type="button" disabled>Previous</button>
          <span />
          <button type="button" disabled>Next</button>
        </div>
        <p>Photos and shortened product titles from <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html">Amazon Berkeley Objects</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
        <dialog aria-label="Product photos">
          <form method="dialog"><button>Close</button></form>
          <h2 />
          <img alt="" />
          <div className="product-thumbs" />
          <a target="_blank" rel="noopener noreferrer">Open original photo</a>
          <p><a className="product-listing" href="/listings">View listing and message seller</a></p>
        </dialog>
      </main>,
    };
  }
  if (route === "sample" && catalog && uuid(id)) {
    const [r] = await q(
      sql`select * from preview_listings where demo and id=${id}`,
    );
    check(r, "Sample unavailable.", 404);
    r.title = demoTitle(r);
    r.kind = parseInt(r.id,16)%3===0 ? "Business" : "Individual";
    const saved = !!user && (await q(sql`select 1 from demo_favorites where owner=${user.id} and ad=${id}`)).length > 0;
    const related = await q(
      sql`select * from preview_listings where lower(category)=lower(${r.category}) and id<>${id} order by published desc,id limit 4`,
    );
    return {
      title: r.title,
      image: demoImages(r)[0],
      body: (
        <ListingDetail r={r} saved={saved} related={related} signedIn={!!user} url={url} category={cats.find(c=>c.slug===r.category)?.name || r.category} />
      ),
    };
  }
  if (route === "admin") return admin(s, id);
  if (["/favorites", "/settings", "/profile"].includes(path)) return dashboard(s, cats, route);
  if (route === "dashboard" || path === "/post") return dashboard(s, cats, id);
  const profiles = (limit: number, offset = 0) =>
    q(
      sql`select id,name,verification,avatar,location,kind from users where visible and not blocked order by created desc,id limit ${limit} offset ${offset}`,
    );
  if (!route) {
    const featured = await q(
        sql`select * from ${source} where sponsored order by published desc limit 4`,
      ),
      recent = await q(
        sql`select * from ${source} order by published desc,id limit ${catalog ? 36 : 12}`,
      );
    const [settings] = await q(sql`select * from settings`);
    if (settings.demo) {
      const trials = await q(sql`select l.*,t.plan as trial,u.visible from trial_promotions t
        join live l on l.id=t.ad join users u on u.id=l.owner where t.ends>now()
        order by random() limit 4`);
      featured.unshift(...trials);
      featured.splice(4);
    }
    const total = catalog && settings.demo
      ? Number((await q(sql`select count(*) as n from ${source}`))[0].n)
      : 0;
    return {
      title: "Buy, Sell, Promote in Uganda",
      body: (
        <>
          <main>
            <h1 className="sr">Market Access Uganda classifieds</h1>
            <a className="home-ad" href="/post">
              <div>
                <b>Market Access UG</b>
                <span>
                  Turn your extras
                  <br />
                  into cash.
                </span>
                <em>Post an ad</em>
              </div>
              <img src="/catalog/seller-phone.webp" alt="" />
            </a>
            {featured.length > 0 && (
              <section className="showcase">
                <Head href="/packages" label="Place your ad here">
                  In the spotlight
                </Head>
                <Cards signedIn={!!user} rows={featured} />
              </section>
            )}
            {settings.demo && <a className="browse-catalog" href="/demo-products">Explore 200,000 product photos &middot; Demo</a>}
            {settings.demo && !recent.length ? (
              <Demo signedIn={!!user} />
            ) : (
              <>
                <Head href="/listings?sort=new" label={total ? "Browse all " + total.toLocaleString("en") + " listings" : undefined}>Just arrived</Head>
                <Cards
                  signedIn={!!user}
                  rows={recent}
                  empty="No live listings yet. Post your first ad for free."
                />
                {total > recent.length && <a className="browse-catalog" href="/listings?sort=new&page=4">More listings &rarr;</a>}
              </>
            )}
            {cats.length > 0 && (
              <section className="post-promo">
                <div className="promo-photos" aria-hidden="true">
                  {["camera", "living", "guitar"].map(photo => (
                    <img key={photo} src={"/catalog/" + photo + ".webp"} alt="" loading="lazy" />
                  ))}
                </div>
                <div>
                  <h2>What can you offer?</h2>
                  <p>Sell a camera, rent out a room or teach guitar. Find people across Uganda looking for what you offer.</p>
                  <span>Free for 30 days after approval</span>
                </div>
                <form action="/post">
                  <input name="title" maxLength={110} aria-label="Ad title" placeholder="What are you offering?" />
                  <select name="category" aria-label="Ad category" required>
                    <option value="">Choose a category</option>
                    {cats.map(cat => <option key={cat.slug} value={cat.slug}>{cat.name}</option>)}
                  </select>
                  <button type="submit">Post a free ad &rarr;</button>
                </form>
              </section>
            )}
          </main>
        </>
      ),
    };
  }
  if (route === "discover") {
    const cat = cats.find((c) => c.slug === id);
    check(cat, "Category unavailable.", 404);
    const rows = await search(
      q,
      new URLSearchParams({ category: cat.slug, sort: "new" }),
      undefined,
      catalog,
    );
    return {
      title: cat.name,
      body: <Discovery cat={cat} rows={rows.slice(0, 12)} signedIn={!!user} />,
    };
  }
  if (route === "categories" && !id)
    return {
      title: "Categories",
      body: (
        <main>
          <h1>Browse categories</h1>
          <Categories cats={cats} />
        </main>
      ),
    };
  if (route === "categories" || route === "listings") {
    if (id) p.set("category", id);
    if (sub) p.set("sub", decodeURIComponent(sub));
    const cat = cats.find((x) => x.slug === p.get("category"));
    check(!id || cat, "Category unavailable.", 404);
    const rows = await search(q, p, undefined, catalog),
      title = cat?.name || "Browse listings";
    const featured = id && !catalog ? await search(q, p, sql`sponsored`) : [];
    const select = (k: string, label: string, items: (string | Row)[]) => (
      <Select
        k={k}
        label={label}
        items={items}
        empty="Any"
        value={p.get(k) || ""}
      />
    );
    const input = (k: string, label: string, type = "text") => (
      <Field
        key={k}
        k={k}
        label={label}
        value={p.get(k) || ""}
        type={type}
        optional
      />
    );
    return {
      title,
      body: (
        <main className="results">
          <div className="crumb">
            <a href="/">Market Access UG</a> / <h1>{title}</h1>
          </div>
          <div className="results-body">
            <details className="filter-panel" open>
              <summary>Filters</summary>
              <form className="filters" action="/listings">
                <h3>Categories</h3>
                <a href="/categories">All categories</a>
                {cat ? (
                  <>
                    <a href={"/categories/" + cat.slug}>{cat.name}</a>
                    {cat.subs.map((x: string) => (
                      <a
                        className="sub"
                        key={x}
                        href={
                          "/categories/" +
                          cat.slug +
                          "/" +
                          encodeURIComponent(x)
                        }
                      >
                        {x}
                      </a>
                    ))}
                  </>
                ) : (
                  cats.map((c) => (
                    <a key={c.slug} href={"/categories/" + c.slug}>
                      {c.name}
                    </a>
                  ))
                )}
                {input("q", "Keywords")}
                {select("category", "Category", cats)}
                {select(
                  "sub",
                  "Subcategory",
                  cat?.subs || [...new Set(cats.flatMap((x) => x.subs))],
                )}
                {input("min", "Min UGX", "number")}
                {input("max", "Max UGX", "number")}
                {input("district", "District")}
                {input("town", "Town")}
                {p.has("location") && input("location", "District or town")}
                {select("condition", "Condition", conditions)}
                {select("kind", "Seller type", ["Individual", "Business"])}
                {cat?.attrs.map((x: string) => input("spec." + x, x))}
                <Select
                  k="sort"
                  label="Sort"
                  items={[
                    "Most relevant",
                    "Newest",
                    "Price low to high",
                    "Price high to low",
                  ].map((name, i) => ({
                    name,
                    slug: ["relevant", "new", "low", "high"][i],
                  }))}
                  value={p.get("sort") || "relevant"}
                />
                <Tick
                  k="verified"
                  label="Verified sellers only"
                  on={p.has("verified")}
                />
                <button>Search</button>
                <a href="/listings">Clear filters</a>
              </form>
            </details>
            <div className="results-list">
              {catalog && rows.some((r) => r.demo) && (
                <p>
                  Demo listings &middot; <a href="/demo-products">Browse 200,000 product photos</a>
                </p>
              )}
              {featured.length > 0 && (
                <>
                  <Head>Featured advertisements</Head>
                  <Cards signedIn={!!user} rows={featured.slice(0, 4)} />
                </>
              )}
              <Head>{id ? "Recent listings" : "Search results"}</Head>
              <Cards signedIn={!!user} rows={rows.slice(0, 12)} />
              <Pager p={p} more={rows.length > 12} />
            </div>
          </div>{" "}
        </main>
      ),
    };
  }
  const offset =
    Math.min(100000, Math.max(0, (parseInt(p.get("page") || "1") || 1) - 1)) *
    12;
  if (route === "businesses") {
    const rows = await profiles(13, offset);
    const demos = catalog ? await q(sql`select * from demo_sellers where (select demo from settings where id=1)
      order by id limit 13 offset ${offset}`) : [];
    return {
      title: "Businesses and sellers",
      body: (
        <main className="seller-directory">
          <h1>Businesses and sellers</h1>
          {(rows.length > 0 || !demos.length) && <Sellers rows={rows.slice(0, 12)} />}
          {demos.length > 0 && <>
            <h2>Demo sellers</h2>
            <p>Practice messaging and reviewing these fictional sellers. Feedback stays separate from real profiles.</p>
            <div className="demo-directory">
              {demos.slice(0,12).map(d => <a key={d.id} href={"/demo-seller/" + d.id}>
                <b>{d.name}</b><small>Demo · {d.kind} · {d.town}</small>
              </a>)}
            </div>
          </>}
          <Pager p={p} more={rows.length > 12 || demos.length > 12} />
        </main>
      ),
    };
  }
  if (["business", "seller"].includes(route) && uuid(id)) {
    const [r] = await q(
      sql`select id,name,avatar,location,verification,kind,created,bio,phone from users where id=${id} and visible and not blocked`,
    );
    check(r && profile(r) === path, "Profile is private or unavailable.", 404);
    const listings = await search(q,new URLSearchParams({page:p.get("page")||"1"}),sql`owner=${id}`);
    return {
      title: r.name,
      body: (
        <main className="seller-page">
          <Storefront r={r} own={user?.id===r.id}/>
          <a href="#reviews">Seller reviews</a>
          <Head>Active listings</Head>
          <Cards
            signedIn={!!user}
            rows={listings.slice(0,12)} empty="No active listings from this seller."/>
          <Pager p={p} more={listings.length>12}/>
          {await reviews(s, r.id)}
        </main>
      ),
    };
  }

  if (route === "listing" && uuid(id)) {
    const [r] = await q(
      sql`select l.*,u.visible,u.created as joined,(select count(*) from events where ad=l.id and kind='View') as views from live l join users u on l.owner=u.id where l.id=${id}`,
    );
    check(r, "This listing is no longer available.", 404);
    const related = await q(
      sql`select * from live where category=${r.category} and id<>${id} order by published desc limit 4`,
    );
    const others = r.visible ? await q(sql`select * from live where owner=${r.owner} and id<>${id} order by published desc limit 4`) : [];
    const [fav] = user
      ? await q(
          sql`select 1 from favorites where ad=${id} and owner=${user.id}`,
        )
      : [];
    return {
      title: r.title,
      description: r.description.slice(0, 150),
      image: "/media/" + r.images[0],
      body: (
        <ListingDetail r={r} others={others} related={related} signedIn={!!user} url={url} category={cats.find(c=>c.slug===r.category)?.name || r.category} own={user?.id===r.owner} saved={!!fav} reported={p.has("sent")} />
      ),
    };
  }
  return directory(path.slice(1), cats.map(({slug,name})=>({slug,name}))) ?? info(s);
}
export function Gallery({ r }: { r: Row }) {
  return (
    <div className="gallery">
      {r.images.map((x: string, i: number) => (
        <a key={x} href={"/media/" + x}>
          <img
            itemProp="image"
            src={"/media/" + x}
            alt={r.title + " photo " + (i + 1)}
            loading={i ? "lazy" : "eager"}
          />
        </a>
      ))}
    </div>
  );
}
export function Specs({ r }: { r: Row }) {
  return (
    <>
      <p className="pre" itemProp="description">
        {r.description}
      </p>
      <p>
        {r.sub} · {r.condition}
      </p>
      {Object.entries(r.specs)
        .filter(([key, v]) => key !== "_contact" && v)
        .map(([k, v]) => (
          <div key={k}>
            {k} · {String(v)}
          </div>
        ))}
    </>
  );
}


const phoneIcons: Record<string, string> = {
  property: "house", "home-living": "chair", vehicles: "automobile", fashion: "t-shirt",
  jobs: "briefcase", electronics: "laptop", family: "teddy_bear", pets: "dog_face",
  leisure: "camping", media: "books", tickets: "admission_tickets", services: "wrench",
  swap: "wrapped_gift", lessons: "graduation_cap", agriculture: "potted_plant",
  construction: "safety_vest", "beauty-care": "sunglasses", sports: "soccer_ball",
  "office-business": "notebook",
};

function PhoneHome({ cats, user }: { cats: Row[]; user: State["user"] }) {
  return <>
    <div className="phone-home phone-prompt">What are you looking for?</div>
    <form className="phone-home phone-search" action="/listings" role="search">
      <input name="location" aria-label="District or town in Uganda" placeholder="All Uganda" list="areas" />
      <datalist id="areas">
        {["Kampala", "Wakiso", "Entebbe", "Jinja", "Mukono", "Gulu", "Mbarara"].map(area => <option key={area} value={area} />)}
      </datalist>
      <input name="q" type="search" aria-label="Search listings" placeholder="I am looking for..." />
      <button aria-label="Search listings"><Search size={20} /></button>
    </form>
    <div className="phone-home phone-browse">
      <div className="phone-links">
        <button type="button" aria-haspopup="dialog" aria-controls="market-help"><MessageSquareText />Ask Amani</button>
        <a href="/faq"><BadgeHelp />How to sell</a>
        <a href="/categories/jobs"><BriefcaseBusiness />Find a job</a>
        <a href="/safety"><ShieldCheck />Buying safely</a>
      </div>
      <div className="phone-cats">
        <a href="/post"><i><CirclePlus /></i>Post ad</a>
        <a href="#phone-feed"><i><Flame /></i>Latest ads</a>
        {cats.map(c => <a key={c.slug} href={"/discover/" + c.slug}>
          <i><img alt="" src={"/departments/" + (phoneIcons[c.slug] || "shopping_bags") + ".webp"} /></i>{c.name}
        </a>)}
      </div>
    </div>
    <div className="phone-home" id="phone-feed">
      <strong>Latest ads</strong>
      <button aria-label="List view" aria-pressed="false"><List size={20} /></button>
    </div>
    <div className="phone-home phone-tabs" role="navigation" aria-label="Marketplace">
      <a href="#top" aria-current="page"><House />Home</a>
      <a href={user ? user.buyer_only ? "/favorites" : "/dashboard/favorites" : "/login"}><Bookmark />Saved</a>
      <a href="/post"><SquarePlus />Sell</a>
      <a href="/inbox"><MessageSquareText />Messages</a>
      <a href={user ? user.buyer_only ? "/profile" : "/dashboard" : "/login"}><UserRound />Profile</a>
    </div>
  </>;
}
