import { demoImages, demoTitle } from "./demo-images";
import { platforms, socialLink } from "./social";
import { Eye, EyeOff, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import {
  Heart,
  Tag,
  UserRound,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  PawPrint,
  Baby,
  Ticket,
  Gift,
  BookOpen,
  GraduationCap,
  Volleyball,
  X,
  Laptop,
  Shirt,
  Car,
  House,
  Sofa,
  Wheat,
  HardHat,
  Sparkles,
  Dumbbell,
  BriefcaseBusiness,
  Wrench,
  LayoutGrid,
  List,
  MapPin,
  ArrowUpRight,
  Plus,
  Search,
  BadgeCheck,
} from "lucide-react";
import type { Row } from "./core";
export type Child = ReactNode;
export type Result = {
  title: string;
  body: Child;
  description?: string;
  image?: string;
};
export const date = (x: any) =>
  x
    ? new Date(x).toLocaleDateString("en-GB", {
        timeZone: "Africa/Kampala",
        dateStyle: "medium",
      })
    : "Unpublished";
export const money = (x: any) => "UGX " + Number(x).toLocaleString("en");
export const profile = (r: Row) =>
  "/" +
  (r.kind === "Business" ? "business" : "seller") +
  "/" +
  (r.owner || r.id);
export function Post() {
  return (
    <a className="btn orange" href="/post">
      <Plus size={19} />
      Post an Ad
    </a>
  );
}
export function Form({
  a,
  id,
  children,
  cls = "",
}: {
  a: string;
  id?: string;
  children: Child;
  cls?: string;
}) {
  return (
    <form className={cls} method="post" action={"/api/" + a}>
      {id && <input type="hidden" name="id" value={id} />}
      {children}
    </form>
  );
}
export function Field({
  k,
  label = k,
  type = "text",
  value = "",
  optional = false,
  max = 160,
}: {
  k: string;
  label?: string;
  type?: string;
  value?: any;
  optional?: boolean;
  max?: number;
}) {
  const props = {
    name: k,
    defaultValue: value,
    required: !optional,
    maxLength: max,
  };
  if (type === "password") {
    return (
      <div className="password-field">
        <label>
          {label}
          <input {...props} type="password" minLength={k === "current" ? undefined : 12} />
        </label>
        <button type="button" className="password-toggle" aria-label="Show password">
          <Eye size={20} aria-hidden="true" />
          <EyeOff size={20} aria-hidden="true" />
        </button>
      </div>
    );
  }
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea {...props} rows={5} />
      ) : (
        <input
          {...props}
          type={type}
          min={type === "number" ? 0 : undefined}
        />
      )}
    </label>
  );
}
export function Select({
  k,
  label = k,
  items,
  value = "",
  empty,
}: {
  k: string;
  label?: string;
  items: (string | Row)[];
  value?: string;
  empty?: string;
}) {
  return (
    <label>
      {label}
      <select name={k} defaultValue={value} required={!empty}>
        {empty && <option value="">{empty}</option>}
        {items.map((x) =>
          typeof x === "string" ? (
            <option key={x}>{x}</option>
          ) : (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ),
        )}
      </select>
    </label>
  );
}
export function Tick({
  k,
  label,
  on = false,
}: {
  k: string;
  label: Child;
  on?: boolean;
}) {
  return (
    <label className="tick">
      <input type="checkbox" name={k} defaultChecked={on} />
      {label}
    </label>
  );
}

const icons: Record<string, typeof Laptop> = {
  jobs: BriefcaseBusiness,
  pets: PawPrint,
  family: Baby,
  tickets: Ticket,
  swap: Gift,
  media: BookOpen,
  lessons: GraduationCap,
  leisure: Volleyball,
  electronics: Laptop,
  fashion: Shirt,
  vehicles: Car,
  property: House,
  "home-living": Sofa,
  agriculture: Wheat,
  construction: HardHat,
  "beauty-care": Sparkles,
  sports: Dumbbell,
  "office-business": BriefcaseBusiness,
  services: Wrench,
};
export function Categories({
  cats,
  strip = false,
  phone = false,
}: {
  cats: Row[];
  strip?: boolean;
  phone?: boolean;
}) {
  return (
    <div className={phone ? "phone-cats" : "categories"}>
      {cats.map((r) => {
        const Icon = icons[r.slug] || LayoutGrid;
        const photo = phone && (categoryPhotos[r.slug] ?? categoryPhotos.other);
        return (
          <a
            key={r.slug}
            data-dept={strip ? r.slug : undefined}
            aria-expanded={strip ? false : undefined}
            href={"/discover/" + r.slug}
          >
            <i>
              {photo ? (
                <img src={"/catalog/" + photo + ".webp"} alt="" loading="lazy" />
              ) : (
                <Icon size={28} strokeWidth={1.85} />
              )}
            </i>
            {r.name}
          </a>
        );
      })}
    </div>
  );
}
export function Hero({
  buyer,
  cats,
  signedIn,
  params,
}: {
  cats: Row[];
  buyer: boolean;
  signedIn: boolean;
  params: URLSearchParams;
}) {
  return (
    <section id="market-search" className="market-search">
      <div className="wrap">
        <form action="/listings" className="finder">
          <label>
            <Search />
            <input
              name="q"
              defaultValue={params.get("q") || ""}
              aria-label="Keyword"
              data-sellers="" autoComplete="off" placeholder="Search ads, sellers or businesses"
            />
          </label>
          <Picker cats={cats} params={params} />
          <label>
            <MapPin />
            <input
              name="location"
              defaultValue={
                params.get("location") ||
                params.get("district") ||
                params.get("town") ||
                ""
              }
              aria-label="District or town"
              placeholder="District or town"
            />
          </label>

          <label>
            <select
              id="scope"
              defaultValue={
                params.get("location")
                  ? "location"
                  : params.get("district")
                    ? "district"
                    : params.get("town")
                      ? "town"
                      : "location"
              }
              disabled={
                !params.get("location") &&
                !params.get("district") &&
                !params.get("town")
              }
              aria-label="Location filter"
            >
              <option value="location">All areas</option>
              <option value="district">District</option>
              <option value="town">Town</option>
            </select>
          </label>
          <button type="submit">Find</button>
        </form>
        <a className="quick" href="/post">
          <Tag size={22} />
          Advertise
        </a>
        <details className="mine">
          <summary className="quick">
            <UserRound size={22} />
            Mine
          </summary>
          <div>
            {signedIn && !buyer && <a href="/dashboard">Dashboard</a>}
            <a href="/inbox">Inbox</a>
            <a href={signedIn ? buyer ? "/favorites" : "/dashboard/favorites" : "/login"}>Favorites</a>
            {signedIn && !buyer && <a href="/dashboard/listings">My listings</a>}
            {buyer && <>
              <a href="/profile">Profile</a>
              <a href="/settings">Settings</a>
              <Form a="logout"><button>Log out</button></Form>
            </>}
          </div>
        </details>
        <a className="quick" href="/post" style={{ width: "max-content", flexShrink: 0 }}>
          <Plus size={22} />
          Post an Ad
        </a>
      </div>
      <div className="departments">
        <div className="wrap">
          <button hidden className="cat-prev" aria-label="Previous categories">
            <ChevronLeft />
          </button>
          <Categories cats={cats} strip />
          <button className="cat-next" aria-label="More categories">
            <ChevronRight />
          </button>
          {cats.map((c) => (
            <Mega key={c.slug} cat={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
export function Head({
  children,
  href,
  label = "View all",
}: {
  children: Child;
  href?: string;
  label?: string;
}) {
  return (
    <div className="row spread">
      <h2>{children}</h2>
      {href && <a href={href}>{label} →</a>}
    </div>
  );
}
export function Verified({ r }: { r: Row }) {
  return r.verification === "Verified" ? (
    <span className="blue">
      <BadgeCheck size={16} /> Verified
    </span>
  ) : null;
}
export function listingAge(value: string) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  const [count, unit] = minutes < 60 ? [minutes, "minute"] :
    minutes < 1440 ? [Math.floor(minutes / 60), "hour"] :
    [Math.floor(minutes / 1440), "day"];
  return count + " " + unit + (count === 1 ? "" : "s") + " ago";
}

// Keep the same fictional contact on every surface, without storing phone data.
export function demoSeller(r: Row) {
  const seed = parseInt(r.id.slice(0, 8), 16);
  const first = ["Aisha","Brian","Grace","Denis","Joan","Isaac","Sarah","Moses","Ruth","Emmanuel","Esther","Peter"][seed % 12];
  const last = ["Kato","Nabirye","Okello","Mugisha","Nsubuga","Achieng","Ssemanda","Akello","Namuli","Opio","Kizza"][Math.floor(seed / 12) % 11];
  const digits = String(100000 + (seed % 132) * 6031);
  return { first, last, phone: "+256 7XX " + digits.slice(0,3) + " " + digits.slice(3), seed };
}

export function demoDescription(r: Row) {
  const {first, seed} = demoSeller(r);
  const item = r.title.split(" - " + r.town)[0];
  const lead: Record<string,string> = {
    jobs: "We're hiring in " + r.town + ". Tell me about your experience and when you can start.",
    property: "I'm based in " + r.town + ". Let me know when you'd like to meet and I'll share directions.",
    services: "I work around " + r.town + ". Send me a few details about the work so I can confirm the cost.",
    lessons: "I teach in " + r.town + ". Let me know your current level so I can plan our first lesson.",
    pets: "I'm in " + r.town + ". I'm happy to answer questions and arrange a visit.",
    tickets: "I'm in " + r.town + ". Ask me about availability before we meet.",
  };
  const pickup = [
    "I can meet you in " + r.town + " after work. Please give me an hour's notice.",
    "I'm near the main road in " + r.town + ". You're welcome to have a look before deciding.",
    "I'm available in " + r.town + " on Saturday morning if you'd like to see it.",
    "I can send more photos before you come to " + r.town + ". Just tell me which details you want to see.",
  ][seed % 4];
  return "Hi, I'm " + first + ". " + (lead[r.category] || pickup) + " " +
    (r.pricing === "Negotiable" ? "I'm open to reasonable offers. " : "") +
    "Please mention “" + item + "” when you get in touch.";
}

export function ContactLinks({r, storefront = false}: {r: Row; storefront?: boolean}) {
  const contact = storefront ? r.social : r.specs?._contact || {};
  const number = storefront ? contact.whatsapp : contact.whatsapp ?? r.phone;
  const message = storefront ? "Hi, I saw your profile on Market Access UG." : "Hi, I saw your listing for " + r.title + " on Market Access UG. Is it still available?";
  return (
    <div className="seller-links">
      {number && <a className="chat-link" data-click={storefront ? undefined : "WhatsApp"} data-ad={storefront ? undefined : r.id}
        href={"https://wa.me/" + number + "?text=" + encodeURIComponent(message)}
        target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/> WhatsApp</a>}
      {platforms.map(([key, label]) => {
        const href = socialLink(key, contact[key]);
        return href && <a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
      })}
    </div>
  );
}

export function DemoContact({r}: {r: Row}) {
  const {first, last, phone, seed} = demoSeller(r);
  return (
    <aside className="demo-contact">
      <section>
        <b className={"portrait tone-" + seed % 4}>{first[0]}{last[0]}</b>
        <div><a href={"/demo-seller/"+seed%132}>{first} {last}</a><small>{seed % 3 === 0 ? "Business" : "Private"} · Demo</small></div>
      </section>
      <details>
        <summary><Phone size={15}/> <span>Show number</span><span>Hide number</span></summary>
        <output>{phone}</output>
        <small>Fictional number · Demo only</small>
      </details>
      <a href={"/inbox/"+r.id}><MessageCircle size={16}/> Message seller</a>
    </aside>
  );
}

export function Cards({
  signedIn = true,
  rows,
  empty = "No active listings here yet. Try another category or broaden your search.",
}: {
  signedIn?: boolean;
  rows: Row[];
  empty?: string;
}) {
  return rows.length ? (
    <div className="grid listing-grid">
      {rows.map((r) => (
        <div className="ad-wrap" key={r.id}>
          <a className="card" href={r.demoCategory ? "/categories/" + r.demoCategory : (r.demo ? "/sample/" : "/listing/") + r.id}>
            <img
              loading="lazy"
              alt={demoTitle(r)}
              src={r.demo ? demoImages(r)[0] : "/media/" + r.images[0]}
            />
            <div>
              {r.trial ? <mark>{"Test · " + r.trial}</mark> : r.demo ? <mark>{r.sponsored ? "Demo · Spotlight" : "Demo"}</mark> : r.sponsored && <mark>Spotlight</mark>}
              <h3>{r.demo && r.town ? demoTitle(r).split(" - " + r.town)[0] : r.title}</h3>
              <strong>{money(r.price)}</strong>
              {r.demo && !r.demoCategory && <em>{[r.condition !== "Not applicable" && r.condition, r.pricing].filter(Boolean).join(" · ")}</em>}
              <span><MapPin size={15} />{Array.from(new Set([r.town, r.district].filter(Boolean))).join(", ")}</span>
              <small>{r.published && listingAge(r.published)}{r.demoCategory && " - Demo"}</small>
              {r.demoCategory && r.delivery && <em>{r.delivery}</em>}
              {!r.demo && <p>{r.name} <Verified r={r} /></p>}
            </div>
          </a>
          {r.trial === "Business Plus" && r.visible && r.kind === "Business" &&
            <a className="trial-business" href={profile(r)}>Visit {r.name} →</a>}
          {!r.demo && <ContactLinks r={r} />}
          {r.demo && !r.demoCategory && <DemoContact r={r} />}
          {r.demo && signedIn && !r.demoCategory ? (
            <Form cls="save-ad" a="demo-favorite" id={r.id}>
              <button name="remove" value={r.saved?"on":"off"} aria-label={(r.saved?"Remove demo ":"Save demo ")+r.title} aria-pressed={!!r.saved}>
                <Heart size={18} fill={r.saved?"currentColor":"none"}/>
              </button>
            </Form>
          ) : r.demo ? (
            <button type="button" className="demo-heart" data-demo={r.id} aria-pressed="false" aria-label={"Save demo " + r.title}>
              <Heart size={18} />
            </button>
          ) : signedIn ? (
            <Form cls="save-ad" a="favorite" id={r.id}>
              <button aria-label={"Save " + r.title}>
                <Heart size={18} />
              </button>
            </Form>
          ) : (
            <a
              className="save-login"
              href="/login"
              aria-label={"Log in to save " + r.title}
            >
              <Heart size={18} />
            </a>
          )}
        </div>
      ))}
    </div>
  ) : (
    <p className="empty">{empty}</p>
  );
}
export function Sellers({ rows }: { rows: Row[] }) {
  return rows.length ? (
    <div className="grid">
      {rows.map((r) => (
        <a key={r.id} className="panel" href={profile(r)}>
          <Avatar r={r} />
          <h3>
            {r.name} <ArrowUpRight size={16} />
          </h3>
          {r.kind} · {r.location || "Uganda"} <Verified r={r} />
        </a>
      ))}
    </div>
  ) : (
    <p className="empty">
      No public profiles yet. Sellers can opt in from My Profile.
    </p>
  );
}
export function Avatar({ r }: { r: Row }) {
  return r.avatar ? (
    <img className="avatar" src={"/media/" + r.avatar} alt={r.name} />
  ) : (
    <i>{r.name.slice(0, 2).toUpperCase()}</i>
  );
}

export function ArrivalsHeading({ total }: { total?: number }) {
  return (
    <>
      <p className="home-tagline">Discover great deals across Uganda.</p>
      <div className="row spread" id="phone-feed">
        <h2>Just arrived</h2>
        {total !== undefined && (
          <a href="/listings?sort=new">{total ? "Browse all " + total.toLocaleString("en") + " listings" : "View all"} →</a>
        )}
        <button className="phone-home" aria-label="List view" aria-pressed="false"><List size={20} /></button>
      </div>
    </>
  );
}

export function Demo({ signedIn }: { signedIn: boolean }) {
  const examples = [
    ["Automatic car, petrol", 32500000, "vehicles", "hatchback"],
    ["Laptop with 256 GB SSD and charger", 1450000, "electronics", "notebook"],
    ["Upholstered lounge sofa", 780000, "home-living", "sofa"],
    ["Smartphone, 256 GB", 890000, "electronics", "handsets"],
    ["Adult bicycle", 480000, "vehicles", "roadbike"],
    ["Trainers, size 40", 165000, "fashion", "trainers"],
    ["Over-ear headphones with Bluetooth", 155000, "electronics", "headset"],
    ["Acoustic guitar, full size", 420000, "media", "demo-acoustic-guitar"],
    ["Three-bedroom house for rent", 1800000, "property", "house3"],
    ["Furnished flat for rent", 850000, "property", "apartment"],
    ["Digital camera body", 950000, "electronics", "camera"],
    ["Quilted shoulder bag with chain strap", 130000, "fashion", "bag"],
    ["Compact Bluetooth speaker", 210000, "electronics", "speaker"],
    ["Office chair", 185000, "home-living", "seat"],
    ["Family home for sale", 245000000, "property", "boxes"],
    ["Headphones with padded ear cups", 125000, "electronics", "headphones"],
    ["Analogue wristwatch with leather strap", 85000, "fashion", "watch"],
  ] as const;
  return (
    <>
      {["In the spotlight", "Just arrived"].map((title, j) => (
        <section key={title} className={j ? "" : "showcase"}>
          {j ? <ArrivalsHeading /> : <Head href="/post" label="Place your ad here">{title}</Head>}
          <Cards signedIn={signedIn} rows={examples.map(([title, price, demoCategory, photo], i) => ({
            id: "example-" + i, title, price, demoCategory, demo: true,
            images: ["/catalog/" + photo + ".webp"],
            town: ["Kampala", "Entebbe", "Jinja", "Wakiso", "Mukono"][i % 5],
            sponsored: i === 0 || i === 6,
            published: new Date(Date.now() - (i + 1) * 3600000),
            delivery: demoCategory === "property" ? null : i % 2 ? "Delivery or collection" : "Collection only",
          })).slice(j ? 4 : 0, j ? undefined : 4)} />
        </section>
      ))}
      <p className="demo-note">DEMO — NOT A REAL LISTING</p>
    </>
  );
}
export function Pager({ p, more }: { p: URLSearchParams; more: boolean }) {
  const n = Math.max(1, parseInt(p.get("page") || "1") || 1),
    link = (v: number) => {
      const copy = new URLSearchParams(p);
      copy.set("page", String(v));
      return "?" + copy;
    };
  return (
    <div className="row">
      {n > 1 && <a href={link(n - 1)}>← Previous</a>}
      {(n > 1 || more) && "Page " + n}
      {more && <a href={link(n + 1)}>Next →</a>}
    </div>
  );
}

const categoryPhotos: Record<string, string> = {
  property: "home",
  "home-living": "living",
  vehicles: "suv",
  fashion: "clothes",
  jobs: "meeting",
  electronics: "laptop2",
  family: "toys",
  pets: "dog",
  leisure: "camp",
  media: "books",
  tickets: "concert",
  services: "tools",
  swap: "gift",
  lessons: "study",
  agriculture: "produce",
  construction: "build",
  "beauty-care": "beauty",
  sports: "football",
  "office-business": "office",
  other: "boxes",
};
function Artwork({ slug }: { slug: string }) {
  const photo = categoryPhotos[slug];
  const Icon = icons[slug] || LayoutGrid;
  return (
    <div className="dept-art" aria-hidden="true">
      {photo ? <img src={"/catalog/" + photo + ".webp"} alt="" /> : <Icon size={65} />}
    </div>
  );
}
function Picker({ cats, params }: { cats: Row[]; params: URLSearchParams }) {
  const current = cats.find((c) => c.slug === params.get("category"));
  const selected = current?.subs.includes(params.get("sub"))
    ? params.get("sub")
    : "";
  return (
    <div className="picker">
      <input type="hidden" name="category" value={current?.slug || ""} />
      <input type="hidden" name="sub" value={selected || ""} />
      <button type="button" className="pick-toggle" aria-expanded="false">
        <span>{selected || current?.name || "All categories"}</span>
        <ChevronDown />
      </button>
      <div className="pick-menu" hidden>
        <div className="pick-list">
          <button type="button" data-choice="">
            <LayoutGrid />
            All categories
          </button>
          {cats.map((c) => {
            const Icon = icons[c.slug] || LayoutGrid;
            return (
              <button key={c.slug} type="button" data-choice={c.slug}>
                <Icon />
                {c.name}
                <ChevronRight size={16} />
              </button>
            );
          })}
        </div>
        {cats.map((c) => (
          <div className="pick-subs" hidden key={c.slug} data-options={c.slug}>
            {[...c.subs].sort().map((x) => (
              <button key={x} type="button" data-choice={c.slug} data-sub={x}>
                {x}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
const subLink = (c: Row, x: string) =>
  "/categories/" + c.slug + "/" + encodeURIComponent(x);
function Mega({ cat }: { cat: Row }) {
  const size = Math.ceil(cat.subs.length / 3);
  return (
    <div hidden className="mega" data-menu={cat.slug}>
      <div className="intro">
        <h3>{cat.name}</h3>
        <Artwork slug={cat.slug} />
        <a href={"/discover/" + cat.slug}>Discover category</a>
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="sub-links">
          {cat.subs.slice(i * size, (i + 1) * size).map((x: string) => (
            <a key={x} href={subLink(cat, x)}>
              {x}
            </a>
          ))}
          {i === 2 && (
            <a className="all" href={"/categories/" + cat.slug}>
              All in {cat.name}
            </a>
          )}
        </div>
      ))}
      <button aria-label="Close categories">
        <X />
      </button>
    </div>
  );
}
export function Discovery({
  cat,
  rows,
  signedIn,
}: {
  cat: Row;
  rows: Row[];
  signedIn: boolean;
}) {
  return (
    <main className="discover">
      <section className="dept-banner">
        <div>
          <h1>{cat.name}</h1>
          <Artwork slug={cat.slug} />
        </div>
        <div className="chips">
          {cat.subs.map((x: string) => (
            <a key={x} href={subLink(cat, x)}>
              {x}
            </a>
          ))}
        </div>
      </section>
      <Head href={"/categories/" + cat.slug}>Just arrived</Head>
      <Cards
        rows={rows}
        signedIn={signedIn}
        empty={"No live ads in " + cat.name + " yet."}
      />
    </main>
  );
}
