import { MetricIcon } from "./metric-icon";
﻿import {
  LayoutDashboard,
  Layers,
  Inbox,
  Heart,
  ChartColumn,
  Megaphone,
  UserRound,
  Bell,
  Settings,
  Plus,
  LogOut,
  MapPin,
  CalendarDays,
  Phone,
  Store,
  ExternalLink,
  LockKeyhole,
  Globe,
  type LucideIcon,
} from "lucide-react";
import type { Row } from "./core";
import { ThemePicker, Spotlight } from "./dashboard-theme";
import { Avatar, Verified, profile, date, Form, type Child } from "./ui";

const icons: Record<string, LucideIcon> = {
  "": LayoutDashboard,
  listings: Layers,
  inbox: Inbox,
  favorites: Heart,
  analytics: ChartColumn,
  promotions: Megaphone,
  profile: UserRound,
  notifications: Bell,
  settings: Settings,
  post: Plus,
};

export function SellerShell({
  u,
  seller,
  links,
  tab,
  children,
}: {
  u: Row;
  seller: boolean;
  links: Record<string, string>;
  tab: string;
  children: Child;
}) {
  return (
    <main className="seller-hub">
      <aside className="seller-menu">
        <div className="seller-identity">
          <Avatar r={u} />
          <div>
            <b>{u.name}</b>
            <span>{u.kind} account</span>
          </div>
        </div>
        <div role="navigation" aria-label={seller ? "Seller account" : "Buyer account"}>
          {Object.entries(links)
            .filter(([k]) => k !== "post")
            .map(([key, name]) => {
              const Icon = icons[key];
              return (
                <a
                  key={key}
                  aria-current={tab === key ? "page" : undefined}
                  href={
                    key === "inbox"
                      ? "/inbox"
                      : "/dashboard" + (key ? "/" + key : "")
                  }
                >
                  <Icon size={18} />
                  {name}
                  {key === "inbox" && u.unread > 0 && <b>{u.unread}</b>}
                </a>
              );
            })}
        </div>
        <Form a="logout">
          <button>
            <LogOut size={17} />
            Log out
          </button>
        </Form>
      </aside>
      <div className="seller-work">
        <div className="seller-heading">
          <div>
            <span>{seller ? "Seller account" : "Buyer account"}</span>
            <h1>{links[tab]}</h1>
          </div>
          <ThemePicker />
          <a className="seller-post" href={seller ? "/post" : "/listings"}>
            {seller ? <><Plus size={18} /> Post an ad</> : <><Store size={18} /> Browse listings</>}
          </a>
        </div>
        {((seller && !tab) || tab === "profile") && (
          <section className="seller-status">
            <div>
              <b>
                {u.visible ? <Globe size={17} /> : <LockKeyhole size={17} />}
                {u.visible ? "Public profile" : "Private profile"}
              </b>
              <Verified r={u} />
              {u.verification === "Requested" && (
                <span>Verification requested</span>
              )}
            </div>
            {u.visible ? (
              <a href={profile(u)}>
                View public profile <ExternalLink size={15} />
              </a>
            ) : tab !== "profile" ? (
              <a href="/dashboard/profile">Manage visibility</a>
            ) : (
              <span>Only you can see this profile.</span>
            )}
          </section>
        )}
        {children}
      </div>
    </main>
  );
}

export function Performance({ values, rows }: { values: number[]; rows: Row[] }) {
  const top = rows.filter(r => +r.views > 0).sort((a,b) => +b.views - +a.views).slice(0,4);
  return (
    <div className="dashboard-summary">
    <Spotlight title="Listing views" total={values[2]} ranked
      caption="All time · Most viewed listings"
      points={top.map(r => ({label: r.title, count: Number(r.views)}))} />
    <div className="seller-metrics">
      {([
        ["active", "Active listings", values[0]],
        ["pending", "Pending review", values[1]],
        ["listings", "Total listings", rows.length],
        ["contacts", "Contact clicks", values[3]],
      ] as const).map(([name, label, count]) => (
        <div key={name}>
          <MetricIcon name={name} />
          <strong>{count.toLocaleString("en")}</strong>
          <span>{label}</span>
        </div>
      ))}
    </div>
    </div>
  );
}

export function Storefront({
  r,
  demo = false,
  own = false,
}: {
  r: Row;
  demo?: boolean;
  own?: boolean;
}) {
  return (
    <section className="storefront">
      <div className="store-cover">
        <span>
          <Store size={17} />
          {demo
            ? "Demo seller"
            : r.kind === "Business"
              ? "Business profile"
              : "Seller profile"}
        </span>
      </div>
      <div className="store-body">
        <Avatar r={r} />
        <div className="store-title">
          <div>
            <h1>{r.name}</h1>
            <Verified r={r} />
          </div>
          {own ? (
            <a href="/dashboard/profile">Edit profile</a>
          ) : !demo && r.phone ? (
            <a href={"tel:+" + r.phone}>
              <Phone size={16} />
              Call +{r.phone}
            </a>
          ) : null}
        </div>
        <div className="store-meta">
          <span>
            <UserRound size={16} />
            {r.kind}
          </span>
          {(r.location || r.town) && (
            <span>
              <MapPin size={16} />
              {r.location || r.town}
            </span>
          )}
          {r.created && (
            <span>
              <CalendarDays size={16} />
              Member since {date(r.created)}
            </span>
          )}
        </div>
        {r.bio && <p>{r.bio}</p>}
        {demo && (
          <p>
            Open a listing to test a private conversation as buyer and seller.
          </p>
        )}
      </div>
    </section>
  );
}
