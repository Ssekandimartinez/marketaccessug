import { MetricIcon } from "./metric-icon";
﻿import {
  LayoutDashboard,
  MessagesSquare,
  Layers,
  ClipboardCheck,
  Flag,
  Users,
  Store,
  Shapes,
  Megaphone,
  BadgeCheck,
  ChartColumn,
  History,
  Settings,
  ShieldCheck,
  Headphones,
  ArrowUpRight,
  LogOut,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { Form, type Child } from "./ui";
import type { Row } from "./core";
import { ThemePicker, Spotlight } from "./dashboard-theme";

const icons: Record<string, LucideIcon> = {
  "": LayoutDashboard,
  listings: Layers,
  queue: ClipboardCheck,
  reports: Flag,
  users: Users,
  sellers: Store,
  categories: Shapes,
  promotions: Megaphone,
  verification: BadgeCheck,
  analytics: ChartColumn,
  activity: MessagesSquare,
  audit: History,
  settings: Settings,
  admins: ShieldCheck,
  demos: Layers,
  support: Headphones,
};
const href = (key: string) => (key ? "/admin/" + key : "/admin");
export function ConsoleLayout({
  links,
  tab,
  user,
  children,
}: {
  links: Record<string, string>;
  tab: string;
  user: Row;
  children: Child;
}) {
  return (
    <main className="console">
      <div className="rail">
        <a className="identity" href="/admin">
          <img src="/brand/favicon-512.png" alt="" width="36" height="36" />
          Market Access UG
        </a>
        <div
          className="rail-links"
          role="navigation"
          aria-label="Administration"
        >
          {Object.entries(links).map(([k, label]) => {
            const Icon = icons[k] ?? Layers;
            return (
              <a
                key={k}
                href={href(k)}
                aria-current={tab === k ? "page" : undefined}
              >
                <Icon size={18} />
                {label}
              </a>
            );
          })}
        </div>
        <Form a="logout">
          <button>
            <LogOut size={17} /> Logout
          </button>
        </Form>
      </div>
      <div className="workspace">
        <div className="console-bar">
          <a href="/">
            View marketplace <ArrowUpRight size={16} />
          </a>
          <a href="/dashboard">
            <b>{user.name.slice(0, 1).toUpperCase()}</b>
            <span>
              {user.name}
              <small>{user.role === "super" ? "Super admin" : user.role}</small>
            </span>
          </a>
        </div>
        <div className="desk">
          <div className="desk-heading"><h1>{links[tab]}</h1><ThemePicker /></div>
          {children}
        </div>
      </div>
    </main>
  );
}
const format = (n: number) => Number(n).toLocaleString("en-UG");
export function Overview({
  r,
  days,
  categories,
  period,
}: {
  r: Row;
  days: Row[];
  categories: Row[];
  period: number;
}) {
  const metrics = [
    ["users", "Registered users"],
    ["sellers", "Active sellers"],
    ["listings", "Total listings"],
    ["promotions", "Sponsored"],
  ] as const;
  const tasks = [
    ["queue", "Pending listings"],
    ["verification", "Verification requests"],
    ["reports", "Open reports"],
    ["support", "Open tickets"],
  ];
  const max = Math.max(4, ...days.flatMap((d) => [+d.ads, +d.members]));
  const step = Math.ceil(max / 4);
  const total = categories.reduce((sum, c) => sum + Number(c.n), 0);
  const top = categories.slice(0, 5);
  if (categories.length > 5)
    top.push({
      label: "Other",
      n: categories.slice(5).reduce((a, c) => a + Number(c.n), 0),
    });
  let offset = 0;
  return (
    <>
      <div className="dashboard-summary">
        <Spotlight title="New listings" caption={"Last " + period + " days"}
          total={days.reduce((sum, d) => sum + Number(d.ads), 0)}
          points={days.map(d => ({ label: d.label, count: Number(d.ads) }))} />
        <div className="totals">
        {metrics.map(([key, label]) => {
          return (
            <a href={href(key)} key={key}>
              <MetricIcon name={key} />
              <span>{label}</span>
              <strong>{format(r[label])}</strong>
            </a>
          );
        })}
      </div>
      </div>
      <a className="activity-link" href="/admin/activity">
        <MessagesSquare size={19} /> Buyer inquiries, conversations and reported sales <ArrowUpRight size={16} />
      </a>
      <div className="overview-grid">
        <section className="sheet">
          <div className="sheet-title">
            <h2>Marketplace activity</h2>
            <div>
              {[7, 30].map((n) => (
                <a
                  key={n}
                  aria-current={period === n ? "true" : undefined}
                  href={"?days=" + n}
                >
                  {n}D
                </a>
              ))}
            </div>
          </div>
          <div className="legend">
            <span>New listings</span>
            <span>Registrations</span>
          </div>
          <div className="plot">
            {[4, 3, 2, 1, 0].map((n) => (
              <div key={n}>
                <small>{format(n * step)}</small>
              </div>
            ))}
            <section>
              {days.map((d, i) => (
                <div
                  key={d.label}
                  title={
                    d.label +
                    " · " +
                    d.ads +
                    " listings, " +
                    d.members +
                    " registrations"
                  }
                >
                  {["ads", "members"].map((k) => (
                    <svg
                      key={k}
                      viewBox="0 0 10 100"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <rect
                        width="10"
                        y={100 - (d[k] * 25) / step}
                        height={(d[k] * 25) / step}
                      />
                    </svg>
                  ))}
                  {(period === 7 || i % 6 === 0 || i === 29) && (
                    <small>{d.label}</small>
                  )}
                </div>
              ))}
            </section>
          </div>
          <details>
            <summary>Daily breakdown</summary>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Listings</th>
                  <th>Registrations</th>
                  <th>Reports</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.label}>
                    <td>{d.label}</td>
                    <td>{d.ads}</td>
                    <td>{d.members}</td>
                    <td>{d.reports}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="sheet">
          <h2>Needs attention</h2>
          {tasks.map(([key, label]) => {
            const Icon = icons[key];
            return (
              <a className="task" key={key} href={href(key)}>
                <Icon size={18} />
                {label}
                <b>{format(r[label])}</b>
                <ChevronRight size={16} />
              </a>
            );
          })}
        </section>
        <section className="sheet mix">
          <h2>Live listings by category</h2>
          <div className="ring">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="43" stroke="#edf1f7" />
              {top.map((c) => {
                const start = offset;
                offset += (100 * c.n) / total;
                return (
                  <circle
                    key={c.label}
                    cx="50"
                    cy="50"
                    r="43"
                    pathLength="100"
                    strokeDasharray={offset - start + " 100"}
                    strokeDashoffset={-start}
                  />
                );
              })}
            </svg>
            <strong>{format(total)}</strong>Live listings
          </div>
          <div className="distribution">
            {top.length
              ? top.map((c) => (
                  <span key={c.label}>
                    {c.label}
                    <b>{format(c.n)}</b>
                  </span>
                ))
              : "No live listings yet."}
          </div>
        </section>
      </div>
    </>
  );
}
