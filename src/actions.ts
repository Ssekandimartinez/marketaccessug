import { sql, type SQL } from "drizzle-orm";
import { setCookie, deleteCookie } from "hono/cookie";
import {
  type State,
  check,
  uuid,
  phone,
  email,
  normalize,
  conditions,
  reasons,
  roles,
  mod,
  loginRequired,
  arr,
  digest,
  random,
  password,
  matches,
  Problem,
} from "./core";

export async function action(s: State, a: string) {
  const { c, q, url } = s;
  const b = await c.req.formData();
  const field = (k: string, max = 160, optional = false) => {
    const x = String(b.get(k) ?? "").trim();
    check(
      (optional || x) && x.length <= max,
      "Check " + k + " (maximum " + max + " characters).",
    );
    return x;
  };
  const opt = (k: string, n = 160) => field(k, n, true);
  const id = opt("id"),
    on = (k: string) => b.get(k) === "on";
  const pass = () => {
    const x = String(b.get("password") || "");
    check(
      x.length >= 12 && x.length <= 128 && x === b.get("confirm"),
      "Use 12–128 characters and matching passwords.",
    );
    return password(x);
  };
  const log = async (owner: string, msg: string) =>
    q(sql`insert into notices(owner,message) values(${owner},${msg})`);
  if (a === "register" || a === "login" || a === "forgot") {
    const login = normalize(field("login", 254));
    check(
      email(login) || phone(login),
      "Enter an email or Ugandan phone number.",
    );
    if (a === "register") {
      const kind = field("kind");
      check(
        ["Individual", "Business"].includes(kind) && on("consent"),
        "Choose an account type and accept the terms.",
      );
      const [r] = await q(
        sql`insert into users(login,hash,name,kind) values(${login},${await pass()},${field("name", 80)},${kind}) on conflict do nothing returning id`,
      );
      check(r, "Unable to register. Try signing in or recovering access.");
      await log(r.id, "Account created");
      return "/login?registered=1";
    }
    const [r] = await q(
      sql`select id,hash from users where login=${login} and not blocked`,
    );
    if (a === "forgot") {
      check(
        c.env.LOCAL ||
          (c.env.RECOVERY_URL?.startsWith("https://") && c.env.RECOVERY_TOKEN),
        "Recovery delivery is unavailable. Contact support.",
        503,
      );
      const token = random();
      if (r) {
        await q(
          sql`insert into tokens values(${await digest(token)},${r.id},'reset',now()+interval '15 minutes')`,
        );
        const link = url.origin + "/reset#" + token;
        if (c.env.LOCAL) console.log("Local reset link", link);
        else
          c.executionCtx.waitUntil(
            fetch(c.env.RECOVERY_URL!, {
              method: "POST",
              redirect: "error",
              headers: {
                Authorization: "Bearer " + c.env.RECOVERY_TOKEN,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ login, link }),
            }).then((r) => {
              if (!r.ok) console.error("Recovery delivery failed");
            }),
          );
      }
      return "/forgot?sent=1";
    }
    const ok = await matches(
      fieldRaw("password"),
      r?.hash || random() + ":" + random(),
    );
    check(ok && r, "Invalid sign-in details.", 401);
    const token = random();
    await q(
      sql`insert into tokens values(${await digest(token)},${r.id},'session',now()+interval '7 days')`,
    );
    setCookie(c, "session", token, {
      httpOnly: true,
      secure: !c.env.LOCAL,
      sameSite: "Lax",
      path: "/",
      maxAge: 604800,
    });
    await log(r.id, "Signed in");
    return opt("next") === "/post" ? "/post" : "/dashboard";
  }
  function fieldRaw(k: string) {
    return String(b.get(k) || "").slice(0, 129);
  }
  if (a === "reset") {
    const [r] = await q(
      sql`with token as (delete from tokens where key=${await digest(field("token"))} and purpose='reset' and expires>now() returning owner), changed as (update users set hash=${await pass()} from token where id=owner returning id), cleared as (delete from tokens where owner in(select id from changed)) select * from changed`,
    );
    check(r, "Invalid or expired link.");
    return "/login";
  }
  if (a === "support") {
    check(
      !opt("website") && email(field("email", 254)),
      "Check the email address.",
    );
    await q(
      sql`insert into messages(name,email,subject,message) values(${field("name")},${field("email", 254)},${field("subject")},${field("message", 3000)})`,
    );
    return "/contact?sent=1";
  }
  if (a === "report" || a === "event") {
    check(uuid(id));
    const kind = field("kind");
    check(
      (a === "report" ? reasons : ["View", "Telephone", "WhatsApp"]).includes(
        kind,
      ),
    );
    const [r] = await q(
      a === "report"
        ? sql`insert into reports(ad,reason) select id,${kind} from live where id=${id} returning id`
        : sql`insert into events(ad,kind) select id,${kind} from live where id=${id} returning ad`,
    );
    check(r, "Listing unavailable.", 404);
    return a === "report" ? "/listing/" + id + "?sent=1" : "";
  }
  const u = loginRequired(s),
    owner = u.id;
  if (a === "logout") {
    await q(sql`delete from tokens where owner=${owner} and purpose='session'`);
    deleteCookie(c, "session", { path: "/" });
    return "/";
  }
  if (a === "settings") {
    check(
      await matches(fieldRaw("current"), u.hash),
      "Incorrect current password.",
    );
    const hash = b.get("password") ? await pass() : u.hash;
    check(
      !on("deactivate") || u.role !== "super",
      "Transfer administrator access first.",
    );
    await q(
      sql`with changed as (update users set hash=${hash},alerts=${on("alerts")},blocked=${on("deactivate")},updated=now() where id=${owner}) delete from tokens where owner=${owner}`,
    );
    return "/login";
  }
  const images = async (key: string, ad: string | null) => {
    const keys = b.getAll(key).map(String);
    check(
      keys.length <= (ad ? 8 : 1) && new Set(keys).size === keys.length,
      "Too many or duplicate images.",
    );
    if (keys.length)
      check(
        (
          await q(
            sql`select id from media where ready and owner=${owner} and ad is not distinct from ${ad}::uuid and id=any(${arr(keys)})`,
          )
        ).length === keys.length,
        "Invalid image.",
        403,
      );
    return keys;
  };
  if (a === "profile") {
    const tel = opt("phone");
    check(!tel || phone(tel), "Invalid phone.");
    const name = field("name", 80),
      avatar = (await images("avatar", null))[0] || "";
    await q(
      sql`update users set name=${name},bio=${opt("bio", 1200)},location=${opt("location")},phone=${normalize(tel)},visible=${on("visible")},avatar=${avatar},verification=case when ${on("verify")} then 'Requested' when bio<>${opt("bio", 1200)} or location<>${opt("location")} or name<>${name} or phone<>${normalize(tel)} or avatar<>${avatar} then 'None' else verification end,updated=now() where id=${owner}`,
    );
    return "/dashboard/profile?saved=1";
  }
  check(uuid(id) || a === "category" || a === "demo", "Invalid reference.");
  if (a === "favorite") {
    if (on("remove"))
      await q(sql`delete from favorites where owner=${owner} and ad=${id}`);
    else
      await q(
        sql`insert into favorites select ${owner},id from live where id=${id} on conflict do nothing`,
      );
    return "/dashboard/favorites";
  }
  if (a === "save") {
    const category = field("category"),
      sub = field("sub"),
      condition = field("condition"),
      pricing = field("pricing"),
      price = Number(field("price")),
      tel = field("phone");
    const [cat] = await q(
      sql`select * from categories where slug=${category} and enabled`,
    );
    check(
      cat?.subs.includes(sub) &&
        conditions.includes(condition) &&
        ["Fixed", "Negotiable"].includes(pricing),
      "Invalid category or condition.",
    );
    check(
      phone(tel) && Number.isSafeInteger(price) && price >= 0,
      "Check phone and whole UGX price.",
    );
    const specs = JSON.stringify(
      Object.fromEntries(cat.attrs.map((k: string) => [k, opt("spec." + k)])),
    );
    const keys = await images("images", id);
    const status = b.get("intent") === "draft" ? "Draft" : "Pending";
    check(status === "Draft" || keys.length, "Add a photo before submitting.");
    const [r] =
      await q(sql`insert into ads(id,owner,category,sub,title,description,price,pricing,condition,district,town,phone,specs,images,status)
 values(${id},${owner},${category},${sub},${field("title", 110)},${field("description", 4000)},${price},${pricing},${condition},${field("district", 60)},${field("town", 60)},${normalize(tel)},${specs}::jsonb,${arr(keys)},${status})
 on conflict(id) do update set category=excluded.category,sub=excluded.sub,title=excluded.title,description=excluded.description,price=excluded.price,pricing=excluded.pricing,condition=excluded.condition,district=excluded.district,town=excluded.town,phone=excluded.phone,specs=excluded.specs,images=excluded.images,status=excluded.status,reason='',sponsored=false where ads.owner=${owner} and ads.status!='Removed' returning id`);
    check(r, "Cannot edit this listing.", 403);
    return "/dashboard/listings";
  }
  if (a === "status") {
    const status = field("status");
    check(["Paused", "Sold", "Pending", "Removed"].includes(status));
    const [r] = await q(
      sql`update ads set status=${status},sponsored=false where id=${id} and owner=${owner} and status!='Removed' and (${status}::text='Removed' or (${status}::text='Pending' and (status='Paused' or (status='Active' and expires<=now()))) or (${status}::text in ('Paused','Sold') and status='Active' and expires>now())) returning id`,
    );
    check(r, "Action unavailable.", 403);
    return "/dashboard/listings";
  }
  const change = async (query: SQL, detail: string) => {
    const [r] = await q(
      sql`with changed as (${query} returning 1) insert into audit(actor,action,target,detail) select ${owner},${a},${id},${detail} from changed returning id`,
    );
    check(r, "No matching record or status changed.");
  };
  if (a === "close" && ["support", "super"].includes(u.role)) {
    await change(sql`update messages set closed=true where id=${id}`, "Closed");
    return "/admin/support";
  }
  check(mod(u), "Access denied.", 403);
  if (a === "moderate") {
    const status = field("status"),
      reason = opt("reason", 500);
    check(
      ["Active", "Rejected", "Removed"].includes(status) &&
        (status !== "Rejected" || reason),
      "Provide a rejection or changes reason.",
    );
    await change(
      sql`update ads set status=${status},reason=${reason} where id=${id} and updated=${field("version")}::timestamptz and (status='Pending' or (${status}::text='Removed' and status!='Removed'))`,
      status + " " + reason,
    );
    return "/admin/queue";
  }
  if (a === "report-status") {
    const status = field("status");
    check(["Under Review", "Action Taken", "Dismissed"].includes(status));
    await change(
      sql`update reports set status=${status} where id=${id} and status=${status === "Under Review" ? "New" : "Under Review"}`,
      status,
    );
    return "/admin/reports";
  }
  check(u.role === "super", "Super administrator required.", 403);
  if (a === "category") {
    const list = (k: string) => [
      ...new Set(
        opt(k, 600)
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ];
    const subs = list("subs"),
      attrs = list("attrs"),
      slug = field("slug", 60),
      pos = Number(field("pos"));
    check(
      /^[a-z0-9-]+$/.test(slug) &&
        subs.length &&
        Number.isInteger(pos) &&
        attrs.length <= 24,
    );
    await change(
      sql`insert into categories values(${slug},${field("name", 60)},${arr(subs)},${arr(attrs)},${pos},${on("enabled")}) on conflict(slug) do update set name=excluded.name,subs=excluded.subs,attrs=excluded.attrs,pos=excluded.pos,enabled=excluded.enabled`,
      slug,
    );
    return "/admin/categories";
  }
  if (a === "demo") {
    await change(
      sql`update settings set demo=${on("demo")} where id=1`,
      String(on("demo")),
    );
    return "/admin/settings";
  }
  check(owner !== id, "Cannot change yourself.");
  if (a === "role") {
    const role = field("role");
    check(roles.includes(role));
    await change(sql`update users set role=${role} where id=${id}`, role);
  } else if (a === "block") {
    await change(
      sql`update users set blocked=${on("block")} where id=${id} and role!='super'`,
      String(on("block")),
    );
    await q(sql`delete from tokens where owner=${id}`);
  } else if (a === "verify") {
    const status = field("status");
    check(["Verified", "Declined", "None"].includes(status));
    await change(
      sql`update users set verification=${status} where id=${id} and verification in ('Requested','Verified') and updated=${field("version")}::timestamptz`,
      status,
    );
    await log(id, "Verification • " + status);
  } else throw new Problem("Unknown action.", 404);
  return (
    "/admin/" +
    (a === "role" ? "admins" : a === "verify" ? "verification" : "users")
  );
}
