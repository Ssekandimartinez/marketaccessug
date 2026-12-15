import type { ReactNode } from "react";
import {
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
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea {...props} rows={5} />
      ) : (
        <input
          {...props}
          type={type}
          minLength={type === "password" && k !== "current" ? 12 : undefined}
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
export function Categories({ cats }: { cats: Row[] }) {
  const icons: Record<string, typeof Laptop> = {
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
  return (
    <div className="categories">
      {cats.map((r) => {
        const Icon = icons[r.slug] || LayoutGrid;
        return (
          <a key={r.slug} href={"/categories/" + r.slug}>
            <i>
              <Icon size={28} strokeWidth={1.85} />
            </i>
            {r.name}
          </a>
        );
      })}
    </div>
  );
}
export function Hero({ cats }: { cats: Row[] }) {
  return (
    <section className="hero">
      <div className="wrap">
        <small>
          <span className="flag" /> Uganda’s local marketplace
        </small>
        <h1>
          Find What You Need.
          <br />
          <em>Sell What You Have.</em>
        </h1>
        <p>Discover products, services and businesses across Uganda.</p>
        <form action="/listings" className="finder">
          <label>
            <Search />
            <input
              name="q"
              aria-label="Keyword"
              placeholder="What are you looking for?"
            />
          </label>
          <label>
            <LayoutGrid />
            <select name="category" aria-label="Category">
              <option value="">All categories</option>
              {cats.map((x) => (
                <option key={x.slug} value={x.slug}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <MapPin />
            <input
              name="location"
              aria-label="District or town"
              placeholder="All Uganda"
            />
          </label>
          <button>
            <Search size={19} />
            Search
          </button>
        </form>
        <div className="row">
          <Post /> <span>Free to list · No checkout fees</span>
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
export function Cards({
  rows,
  empty = "No active listings here yet. Try another category or broaden your search.",
}: {
  rows: Row[];
  empty?: string;
}) {
  return rows.length ? (
    <div className="grid">
      {rows.map((r) => (
        <a className="card" key={r.id} href={"/listing/" + r.id}>
          <img loading="lazy" alt={r.title} src={"/media/" + r.images[0]} />
          <div>
            {r.sponsored && <mark>Sponsored</mark>}
            <strong>{money(r.price)}</strong>
            <h3>{r.title}</h3>
            <span>
              <MapPin size={15} /> {r.town}, {r.district}
            </span>
            <p>
              {r.name} <Verified r={r} />
            </p>
          </div>
        </a>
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
export function Demo() {
  return (
    <section className="panel">
      <h3>Sample Business — Demo Profile</h3>
      <div className="grid">
        {["Laptop", "Mountain bike", "Dining chairs"].map((x, i) => (
          <div key={x}>
            <mark>DEMO — NOT A REAL LISTING</mark>
            <h3>{x}</h3>
            {money([950000, 240000, 120000][i])} · Example only
          </div>
        ))}
      </div>
    </section>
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
