import { sql, type SQL } from "drizzle-orm";
import type { Context } from "hono";
export type Row = Record<string, any>;
export type Query = (q: SQL) => Promise<Row[]>;
export type Bucket = {
  put: (key: string, data: ArrayBuffer) => Promise<unknown>;
  get: (key: string) => Promise<{ body: BodyInit } | null>;
  delete: (key: string) => Promise<unknown>;
};
export type Env = {
  Bindings: {
    AI?: { run(model: string, input: {messages: {role:string; content:string}[]; max_tokens:number; temperature:number}): Promise<{response?:string}> };
    DATABASE_URL: string;
    MEDIA?: Bucket;
    CLOUDINARY_URL?: string;
    RECOVERY_URL?: string;
    RECOVERY_TOKEN?: string;
    RESEND_API_KEY?: string;
    RECOVERY_FROM?: string;
    GMAIL_USER?: string;
    GMAIL_APP_PASSWORD?: string;
    EGOSMS_USERNAME?: string;
    EGOSMS_PASSWORD?: string;
    EGOSMS_SENDER_ID?: string;
    AT_USERNAME?: string;
    AT_API_KEY?: string;
    AT_SENDER_ID?: string;
    LOCAL?: Query;
    CATALOG?: boolean;
  };
};
export type C = Context<Env>;
export type State = { c: C; q: Query; user?: Row; url: URL };
export class Problem extends Error {
  constructor(
    message: string,
    public code: 400 | 401 | 403 | 404 | 429 | 503 = 400,
  ) {
    super(message);
  }
}
export function check(
  value: unknown,
  msg = "Check your details and try again.",
  code?: Problem["code"],
): asserts value {
  if (!value) throw new Problem(msg, code);
}
export const uuid = (s: string) =>
  /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s);
export const phone = (s: string) => /^(?:0|\+?256)\d{9}$/.test(s);
export const email = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const normalize = (s: string) =>
  phone(s) ? s.replace(/^0|^\+?256/, "256") : s.toLowerCase();
export const reasons = [
  "Scam or fraud",
  "Misleading listing",
  "Prohibited item",
  "Duplicate advertisement",
  "Inappropriate content",
  "Other",
];
export const conditions = ["New", "Used", "Refurbished", "Not applicable"];
export const roles = ["member", "moderator", "support", "super"];
export const mod = (u?: Row) => ["super", "moderator"].includes(u?.role);
export const loginRequired = (s: State) => {
  check(s.user, "Please log in.", 401);
  return s.user;
};
export const arr = (v: string[]) =>
  sql`array[${sql.join(
    v.map((x) => sql`${x}`),
    sql.raw(","),
  )}]::text[]`;
export const hex = (buf: ArrayBuffer) => encodeHex(new Uint8Array(buf));
function encodeHex(b: Uint8Array) {
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
export const random = () =>
  encodeHex(crypto.getRandomValues(new Uint8Array(32)));
const bytes = (s: string) => new TextEncoder().encode(s);
export async function digest(s: string) {
  return hex(await crypto.subtle.digest("SHA-256", bytes(s)));
}
export async function password(value: string, salt = random()) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(value),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return (
    salt +
    ":" +
    hex(
      await crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          hash: "SHA-256",
          salt: bytes(salt),
          iterations: 600000,
        },
        key,
        256,
      ),
    )
  );
}
export async function matches(value: string, hash: string) {
  const test = await password(value, hash.split(":")[0]);
  let diff = test.length ^ hash.length;
  for (let i = 0; i < test.length; i++)
    diff |= test.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}
export async function findProfiles({q,c,url}: State, limit: number, offset = 0) {
  const term = url.searchParams.get("q")?.trim().slice(0,120) || "";
  const match = term ? sql`and strpos(lower(name),lower(${term})) > 0` : sql.raw("");
  const rank = term ? sql`strpos(lower(name),lower(${term})),length(name),` : sql.raw("");
  const rows = await q(sql`select id,name,verification,avatar,location,kind from users
    where visible and not blocked ${match} order by ${rank} created desc,id limit ${limit} offset ${offset}`);
  const demos = c.env.CATALOG ? await q(sql`select * from demo_sellers where
    (select demo from settings where id=1) ${match} order by ${rank} id limit ${limit} offset ${offset}`) : [];
  return {rows,demos};
}

export async function search(
  q: Query,
  p: URLSearchParams,
  scope: SQL = sql`true`,
  preview = false,
) {
  let where = scope;
  if (p.get("location"))
    where = sql`${where} and (lower(town)=lower(${p.get("location")!.trim()}) or lower(district)=lower(${p.get("location")!.trim()}))`;
  for (const k of ["category", "sub", "condition", "kind", "district", "town"])
    if (p.get(k))
      where = sql`${where} and lower(${sql.identifier(k)})=lower(${p.get(k)!.trim()})`;
  const keyword = p.get("q")?.trim().slice(0, 120);
  const vector = sql`to_tsvector('simple',title||' '||description)`;
  const term = sql`plainto_tsquery('simple',${keyword || ""})`;
  const seller = keyword ? sql`id in (select a.id from live a join users u on u.id=a.owner
    where u.visible and not u.blocked and strpos(lower(u.name),lower(${keyword}))>0)` : sql`false`;
  if (keyword && preview) {
    let words = sql`true`;
    for (const word of keyword.toLowerCase().split(/\s+/))
      words = sql`${words} and strpos(lower(title||' '||description),${word})>0`;
    where = sql`${where} and ((${words}) or ${seller} or (demo and demo_owner(id) in (select id from demo_sellers where strpos(lower(name),lower(${keyword}))>0)))`;
  } else if (keyword)
    where = sql`${where} and (${seller} or ${vector} @@ ${term} or strpos(lower(title),lower(${keyword}))>0)`;
  if (p.get("verified")) where = sql`${where} and verification='Verified'`;
  for (const k of ["min", "max"])
    if (p.get(k)) {
      const n = Number(p.get(k));
      check(Number.isSafeInteger(n) && n >= 0, "Enter a valid UGX amount.");
      where = sql`${where} and price ${k === "min" ? sql.raw(">=") : sql.raw("<=")} ${n}`;
    }
  for (const [k, v] of p)
    if (k.startsWith("spec.") && v)
      where = sql`${where} and lower(specs->>${k.slice(5)}::text)=lower(${v})`;
  const sort = p.get("sort"),
    order =
      sort === "low"
        ? sql`price asc,`
        : sort === "high"
          ? sql`price desc,`
          : !preview && keyword && sort !== "new"
            ? sql`ts_rank(${vector},${term}) desc,`
            : sql.raw("");
  const page = Math.max(
    1,
    Math.min(100000, parseInt(p.get("page") || "1") || 1),
  );
  return q(
    sql`select * from ${preview ? sql`preview_listings` : sql`live`} where ${where} order by ${order}published desc,id limit 13 offset ${(page - 1) * 12}`,
  );
}
