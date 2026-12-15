import { sql } from "drizzle-orm";
import {
  Menu,
  ShieldCheck,
  Search,
  MessagesSquare,
  Handshake,
} from "lucide-react";
import {
  type State,
  type Row,
  check,
  uuid,
  search,
  conditions,
  reasons,
  normalize,
} from "./core";
import {
  type Result,
  Categories,
  Hero,
  Head,
  Cards,
  Sellers,
  Demo,
  Post,
  Form,
  Select,
  Field,
  Tick,
  Pager,
  Avatar,
  Verified,
  date,
  money,
  profile,
} from "./ui";
import { info } from "./info";
import { dashboard } from "./dashboard";
import { admin } from "./admin";
const links = [
  ["/", "Home"],
  ["/listings", "Browse Listings"],
  ["/categories", "Categories"],
  ["/businesses", "Businesses"],
  ["/about", "About"],
  ["/contact", "Contact"],
];
const brand = (
  <img
    className="brand"
    src="/brand/market-access-header-logo.svg"
    alt="Market Access UG — Buy, Sell, Promote."
  />
);
export function Layout({
  state,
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
      <a href="/dashboard">Dashboard</a>
      {user.role !== "member" && <a href="/admin">Admin</a>}
    </>
  ) : (
    <>
      <a href="/login">Login</a>
      <a className="outline" href="/register">
        Register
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
          content={url.origin + (image || "/brand/favicon-512.png")}
        />
        <link rel="icon" href="/brand/favicon.ico" />
        <link rel="stylesheet" href="/style.css" />
        <script src="/app.js" defer />
        {/^\/(admin|dashboard|post|reset|login|forgot)/.test(path) && (
          <meta name="robots" content="noindex" />
        )}
      </head>
      <body>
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
              {links.map(([href, text]) => (
                <a
                  href={href}
                  key={href}
                  aria-current={path === href ? "page" : undefined}
                >
                  {text}
                </a>
              ))}
              {auth}
            </nav>
            <Post />
          </div>
        </header>
        {body}
        <footer>
          <div className="wrap grid">
            <div>
              <a href="/">{brand}</a>
              <p>Buy, Sell, Promote.</p>
            </div>
            {[
              ["Explore", ...links.slice(1, 4)],
              [
                "Sell",
                ["/post", "Post an Ad"],
                ["/dashboard", "Dashboard"],
                ["/register", "Register"],
              ],
              [
                "Support",
                ...links.slice(4),
                ["/safety", "Safety"],
                ["/terms", "Terms and Conditions"],
                ["/privacy", "Privacy Policy"],
              ],
            ].map(([heading, ...list]) => (
              <div key={String(heading)}>
                <h3>{heading}</h3>
                {list.map(([url, label]) => (
                  <a key={url} href={url}>
                    {label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </footer>
      </body>
    </html>
  );
}
export async function page(s: State, cats: Row[]): Promise<Result> {
  const { url, q, user } = s,
    path = url.pathname,
    p = url.searchParams,
    [, route, id, sub] = path.split("/");
  if (route === "admin") return admin(s, id);
  if (route === "dashboard" || route === "post") return dashboard(s, cats, id);
  const profiles = (limit: number, offset = 0) =>
    q(
      sql`select id,name,verification,avatar,location,kind from users where visible and not blocked order by created desc,id limit ${limit} offset ${offset}`,
    );
  if (!route) {
    const featured = await q(
        sql`select * from live where sponsored order by published desc limit 4`,
      ),
      recent = await q(sql`select * from live order by published desc limit 8`),
      people = await profiles(4),
      popular = cats
        .filter((x) => x.n)
        .sort((a, b) => b.n - a.n)
        .slice(0, 6);
    const [settings] = await q(sql`select * from settings`);
    return {
      title: "Buy, Sell, Promote in Uganda",
      body: (
        <>
          <Hero cats={cats} />
          <main>
            <Head href="/categories" label="All categories">
              Browse categories
            </Head>
            <Categories cats={cats} />
            <Head>Featured advertisements</Head>
            <Cards
              rows={featured}
              empty="No sponsored advertisements at the moment."
            />
            <Head href="/listings?sort=new">Recently added</Head>
            <Cards
              rows={recent}
              empty="No live listings yet. Post your first ad for free."
            />
            {settings.demo && <Demo />}
            <Head>Popular categories</Head>
            <div className="row">
              {popular.length
                ? popular.map((x) => (
                    <a
                      className="outline"
                      key={x.slug}
                      href={"/categories/" + x.slug}
                    >
                      {x.name} ({x.n})
                    </a>
                  ))
                : "Category rankings will appear as ads go live."}
            </div>
            <Head href="/businesses">Businesses and sellers</Head>
            <Sellers rows={people} />
            <section className="promo row spread">
              <h2>Reach buyers across Uganda</h2>
              <Post />
            </section>
            <Head>How Market Access works</Head>
            <div className="grid three">
              {[Search, MessagesSquare, Handshake].map((Icon, i) => (
                <div key={i} className="panel">
                  <i>
                    <Icon />
                  </i>
                  <h3>{["1. Discover", "2. Connect", "3. Make a Deal"][i]}</h3>
                  {
                    [
                      "Search by item, price or town.",
                      "Speak directly by phone or WhatsApp.",
                      "Inspect the item and agree on the price in person.",
                    ][i]
                  }
                </div>
              ))}
            </div>
            <section className="panel">
              <ShieldCheck /> Meet in public and inspect before paying.{" "}
              <a href="/safety">Read safety tips →</a>
            </section>
            <section className="row spread">
              <h2>Ready to sell?</h2>
              <a className="btn" href={user ? "/post" : "/register"}>
                {user ? "Post an Ad" : "Register to post for free"}
              </a>
            </section>
          </main>
        </>
      ),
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
    const rows = await search(q, p),
      title = cat?.name || "Browse listings";
    const featured = id ? await search(q, p, sql`sponsored`) : [];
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
        <main>
          <h1>{title}</h1>
          {cat && (
            <>
              <p>
                Browse {cat.name.toLowerCase()} advertised by individuals and
                businesses across Uganda.
              </p>
              <div className="row">
                {cat.subs.map((x: string) => (
                  <a
                    className="outline"
                    key={x}
                    href={
                      "/categories/" + cat.slug + "/" + encodeURIComponent(x)
                    }
                  >
                    {x}
                  </a>
                ))}
              </div>
            </>
          )}
          <form className="panel grid" action="/listings">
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
          {featured.length > 0 && (
            <>
              <Head>Featured advertisements</Head>
              <Cards rows={featured.slice(0, 4)} />
            </>
          )}
          <Head>{id ? "Recent listings" : "Search results"}</Head>
          <Cards rows={rows.slice(0, 12)} />
          <Pager p={p} more={rows.length > 12} />
          {id && (
            <>
              <Head>Related categories</Head>
              <Categories cats={cats.filter((x) => x !== cat).slice(0, 6)} />
            </>
          )}
        </main>
      ),
    };
  }
  const offset =
    Math.min(100000, Math.max(0, (parseInt(p.get("page") || "1") || 1) - 1)) *
    12;
  if (route === "businesses") {
    const rows = await profiles(13, offset);
    return {
      title: "Businesses and sellers",
      body: (
        <main>
          <h1>Businesses and sellers</h1>
          <Sellers rows={rows.slice(0, 12)} />
          <Pager p={p} more={rows.length > 12} />
        </main>
      ),
    };
  }
  if (["business", "seller"].includes(route) && uuid(id)) {
    const [r] = await q(
      sql`select id,name,avatar,location,verification,kind,created,bio,phone from users where id=${id} and visible and not blocked`,
    );
    check(r && profile(r) === path, "Profile is private or unavailable.", 404);
    return {
      title: r.name,
      body: (
        <main>
          <Avatar r={r} />
          <h1>{r.name}</h1>
          <Verified r={r} />
          <p>
            {r.location} · Member since {date(r.created)}
          </p>
          <p>{r.bio}</p>
          {r.phone && <a href={"tel:+" + r.phone}>+{r.phone}</a>}
          <Head>Active listings</Head>
          <Cards
            rows={await search(q, new URLSearchParams(), sql`owner=${id}`)}
          />
        </main>
      ),
    };
  }

  if (route === "listing" && uuid(id)) {
    const [r] = await q(
      sql`select l.*,u.visible from live l join users u on l.owner=u.id where l.id=${id}`,
    );
    check(r, "This listing is no longer available.", 404);
    const related = await q(
      sql`select * from live where category=${r.category} and id<>${id} order by published desc limit 4`,
    );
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
        <main data-view={id} itemScope itemType="https://schema.org/Product">
          <div className="grid two">
            <Gallery r={r} />
            <div>
              {r.sponsored && <mark>Sponsored</mark>}
              <h1 itemProp="name">{r.title}</h1>
              <strong>
                {money(r.price)} · {r.pricing}
              </strong>
              <p>
                {r.town}, {r.district} · {date(r.published)}
              </p>
              <Specs r={r} />
              <h3>
                {r.visible ? <a href={profile(r)}>{r.name}</a> : r.name}{" "}
                <Verified r={r} />
              </h3>
              <div className="row">
                <a
                  className="btn"
                  data-click="Telephone"
                  href={"tel:+" + r.phone}
                >
                  Call +{r.phone}
                </a>
                <a
                  className="btn green"
                  data-click="WhatsApp"
                  href={
                    "https://wa.me/" +
                    normalize(r.phone) +
                    "?text=" +
                    encodeURIComponent(
                      "Hello, I saw your advertisement on Market Access UG. Is this item still available?",
                    )
                  }
                >
                  WhatsApp
                </a>
                {user ? (
                  <Form a="favorite" id={id}>
                    <button name="remove" value={fav ? "on" : "off"}>
                      {fav ? "Remove favorite" : "Save favorite"}
                    </button>
                  </Form>
                ) : (
                  <a href="/login">Log in to save</a>
                )}
              </div>
              <p>
                <a href="/safety">
                  Inspect before paying. Read our safety tips.
                </a>
              </p>
              {p.has("sent") ? (
                "Report received."
              ) : (
                <details>
                  <summary>Report listing</summary>
                  <Form a="report" id={id}>
                    <Select k="kind" label="Reason" items={reasons} />
                    <button>Submit report</button>
                  </Form>
                </details>
              )}
            </div>
          </div>
          <Head>Related listings</Head>
          <Cards rows={related} />
        </main>
      ),
    };
  }
  return info(s);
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
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k}>
            {k} · {String(v)}
          </div>
        ))}
    </>
  );
}
