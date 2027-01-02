import { sql, type SQL } from "drizzle-orm";
import { photoStore } from "./cloudinary";
import { socialLink } from "./social";
import { recoverySender } from "./recovery";
import { audiences, tasks, outcomes } from "./survey";
import { plans } from "./promotions";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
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
  // Workers restrict PBKDF2 iterations. Use pgcrypto on hosted Postgres.
  // Salt before pre-hashing to keep long UTF-8 passwords within bcrypt's limit.
  const hostedHash = async (value: string, stored?: string) => {
    const [salt, hash] = stored?.split(":") ?? [random()];
    const input = await digest(salt + ":" + value);
    const [row] = await q(sql`select crypt(${input},coalesce(${hash ?? null}::text,gen_salt('bf',12))) as result`);
    return salt + ":" + row.result;
  };
  const verify = async (value: string, hash?: string) => {
    if (c.env.LOCAL || (hash && !hash.includes(":$2")))
      return matches(value, hash || random() + ":" + random());
    return (await hostedHash(value, hash)) === hash;
  };
  const pass = () => {
    const x = String(b.get("password") || "");
    check(
      x.length >= 12 && x.length <= 128 && (a === "buyer" || x === b.get("confirm")),
      "Use 12–128 characters and matching passwords.",
    );
    return c.env.LOCAL ? password(x) : hostedHash(x);
  };
  const log = async (owner: string, msg: string) =>
    q(sql`insert into notices(owner,message) values(${owner},${msg})`);
  if (a === "signup-code" || a === "seller-code") {
    const buyer = a === "seller-code" ? loginRequired(s) : null;
    if (buyer) check(buyer.buyer_only, "You can already post ads.");
    const login = buyer ? buyer.login : normalize(field("login", 254));
    check(email(login) || (buyer && phone(login)), "Enter a valid email address.");
    const [rate] = await q(sql`insert into limits values(${await digest("signup:" + login)},1,now()+interval '10 minutes')
      on conflict(key) do update set n=case when limits.expires<=now() then 1 else limits.n+1 end,
      expires=case when limits.expires<=now() then now()+interval '10 minutes' else limits.expires end returning n`);
    check(rate.n <= 3, "Please wait ten minutes before requesting another code.", 429);
    const nonce = random();
    const code = c.env.LOCAL ? "12345678" : String(crypto.getRandomValues(new Uint32Array(1))[0] % 100000000).padStart(8, "0");
    if (!c.env.LOCAL) {
      const send = recoverySender(c.env, login, undefined, true);
      check(await send(code), "Could not send a signup code. Please try again later.", 503);
    }
    await q(sql`with expired as (delete from tokens where purpose in ('signup','seller','survey') and expires<=now())
      insert into tokens(key,purpose,expires,owner) values(${await digest(JSON.stringify([nonce, login, code]))},${buyer ? "seller" : "signup"},now()+interval '10 minutes',${buyer?.id ?? null})`);
    setCookie(c, "signup", JSON.stringify([nonce, login]), { path: "/", httpOnly: true,
      secure: !c.env.LOCAL, sameSite: "Lax", maxAge: 600 });
    return buyer ? "/post?verify=1" : "/register?verify=1&next=" + encodeURIComponent(opt("next", 1500));
  }
  if (a === "verify-seller") {
    const buyer = loginRequired(s);
    const nonce = getCookie(c, "signup")?.match(/^\["([a-f0-9]{64})",/)?.[1];
    check(nonce && buyer.buyer_only, "Request a new seller code first.");
    const key = await digest(JSON.stringify([nonce, buyer.login, field("code", 8)]));
    const kind = field("kind");
    check(["Individual","Business"].includes(kind));
    const [verified] = await q(sql`with used as (delete from tokens where key=${key} and owner=${buyer.id} and purpose='seller' and expires>now() returning owner)
      update users set buyer_only=false,kind=${kind} from used where users.id=used.owner and buyer_only returning users.id`);
    check(verified, "Incorrect or expired seller code. Try again or request another code.");
    deleteCookie(c, "signup", { path: "/" });
    return "/post";
  }
  if (a === "register" || a === "login" || a === "forgot" || a === "buyer") {
    const login = normalize(field("login", 254));
    if (a === "register" || a === "buyer") {
      check(email(login), "Enter a valid email address.");
    } else {
      check(email(login) || phone(login), "Enter an email or Ugandan phone number.");
    }
    if (a === "register") {
      const kind = field("kind");
      check(
        ["Individual", "Business"].includes(kind) && on("consent"),
        "Choose an account type and accept the terms.",
      );
      const nonce = getCookie(c, "signup")?.match(/^\["([a-f0-9]{64})",/)?.[1];
      check(nonce, "Request a new signup code first.");
      const key = await digest(JSON.stringify([nonce, login, field("code", 8)]));
      const [valid] = await q(sql`select 1 from tokens where key=${key} and purpose='signup' and expires>now()`);
      check(valid, "Incorrect or expired code. Go back to try again or request another code.");
      const [r] = await q(sql`with verified as (delete from tokens where key=${key} and purpose='signup' and expires>now() returning key)
        insert into users(login,hash,name,kind) select ${login},${await pass()},${field("name", 80)},${kind} from verified
        on conflict do nothing returning id`);
      deleteCookie(c, "signup", { path: "/" });
      check(r, "Unable to register. Try signing in or recovering access.");
      await log(r.id, "Account created");
      const next = opt("next", 1500);
      return "/login?registered=1" + (next ? "&next=" + encodeURIComponent(next) : "");
    }
    if (a === "buyer") {
      check(on("consent"), "Accept the terms to register.");
      // Check that the contact supports future verification without sending a code.
      if (!c.env.LOCAL) recoverySender(c.env, login, undefined, true);
      const [created] = await q(sql`insert into users(login,hash,name,kind,buyer_only)
        values(${login},${await pass()},${field("name",80)},'Individual',true) on conflict do nothing returning id`);
      check(created, "Unable to register. Try signing in or recovering access.");
      return signIn(created.id, true);
    }
    const [r] = await q(
      sql`select id,hash,buyer_only from users where login=${login} and not blocked`,
    );
    if (a === "forgot") {
      const deliver = c.env.LOCAL ? null : recoverySender(c.env, login);
      // Keep the full 256 bits while shortening the reset URL for SMS.
      const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
        .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
      if (r) {
        const key = await digest(token);
        const [issued] = await q(
          sql`insert into tokens select ${key},${r.id}::uuid,'reset',now()+interval '15 minutes'
              where not exists (select 1 from tokens where owner=${r.id} and purpose='reset'
                and expires>now()+interval '14 minutes') returning owner`,
        );
        if (!issued) return "/forgot?sent=1";
        const link = url.origin + "/reset#" + token;
        if (c.env.LOCAL) console.log("Local reset link", link);
        else c.executionCtx.waitUntil(deliver!(link).then(async (accepted) => {
          if (accepted) {
            await log(r.id, "A password reset link was sent. If you did not request it, ignore the link.");
          } else {
            await q(sql`delete from tokens where key=${key} and owner=${r.id} and purpose='reset'`);
          }
        }));
      }
      return "/forgot?sent=1";
    }
    const ok = await verify(
      fieldRaw("password"),
      r?.hash,
    );
    check(ok && r, "Invalid sign-in details.", 401);
    return signIn(r.id, r.buyer_only);
  }
  async function signIn(userId: string, buyerOnly = false) {
    const token = random();
    await q(
      sql`insert into tokens values(${await digest(token)},${userId},'session',now()+interval '7 days')`,
    );
    setCookie(c, "session", token, {
      httpOnly: true,
      secure: !c.env.LOCAL,
      sameSite: "Lax",
      path: "/",
      maxAge: 604800,
    });
    await log(userId, "Signed in");
    const next = opt("next", 1500);
    if (/^\/(seller|business)\/[0-9a-f-]{36}#reviews$/.test(next) || /^\/demo-seller\/\d{1,3}#reviews$/.test(next)) return next;
    return /^\/inbox(?:\/[0-9a-f-]{36})?$/.test(next) || next === "/post" || next?.startsWith("/post?") ? next : buyerOnly ? "/" : "/dashboard";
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
  if (a === "survey") {
    const audience = field("audience"), task = field("task"), outcome = field("outcome"), ease = field("ease", 1);
    check(audiences.includes(audience) && tasks.includes(task) && outcomes.includes(outcome) && /^[1-5]$/.test(ease),
      "Choose a valid answer for each survey question.");
    const receipt = random();
    await q(sql`with expired as (delete from tokens where purpose='survey' and expires<=now()),
      response as (insert into survey_responses(audience, task, outcome, ease, feedback)
      values(${audience}, ${task}, ${outcome}, ${Number(ease)}, ${opt("feedback", 1500)}) returning id)
      insert into tokens(key,purpose,expires) select ${await digest(receipt)},'survey',now()+interval '2 minutes' from response`);
    setCookie(c, "survey-receipt", receipt, { path: "/survey", httpOnly: true,
      secure: !c.env.LOCAL, sameSite: "Lax", maxAge: 120 });
    return "/survey";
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
  if (u.buyer_only && (a === "save" || a === "status" || (a === "profile" && (on("visible") || on("verify")))))
    throw new Problem("Verify your seller contact before selling.", 403);
  if (a === "demo-message" && c.env.CATALOG) {
    check(uuid(id));
    const [pair] = await q(sql`select buyer,account from demo_access where seller=demo_owner(${id}::uuid) and (account=${owner} or buyer=${owner})`);
    const buyer=pair?.buyer || owner;
    const reply = pair ? pair.account===owner : on("reply");
    const [sent] = await q(sql`insert into demo_messages(buyer,ad,seller,reply,body)
      select ${buyer},id,demo_owner(id),${reply},${field("message",2000)} from preview_listings
      where demo and id=${id} and (not ${reply} or exists(select 1 from demo_messages where buyer=${buyer} and ad=${id})) returning id`);
    check(sent,"Demo unavailable.",404);
    return "/inbox/"+id+(reply?"?seller=1":"");
  }
  if (a === "send-message" || a === "read-messages") {
    const buyer = field("buyer");
    check(uuid(id) && uuid(buyer));
    if (a === "read-messages") {
      const through = field("through", 18);
      check(/^\d+$/.test(through));
      await q(sql`update listing_messages set read_at=now()
        where ad=${id} and buyer=${buyer} and recipient=${owner}
        and id<=${through} and read_at is null`);
      return "";
    }
    const [sent] = await q(sql`insert into listing_messages(ad,buyer,sender,recipient,body)
      select l.id,b.id,${owner}::uuid,case when b.id=${owner} then l.owner else b.id end,${field("message",2000)}
      from live l join users b on b.id=${buyer} and not b.blocked
      where l.id=${id} and l.owner<>b.id and (b.id=${owner} or
        (l.owner=${owner} and exists(select 1 from listing_messages m
          where m.ad=l.id and m.buyer=b.id and m.sender=b.id)))
      returning id`);
    check(sent, "Conversation unavailable.", 404);
    return "/inbox/" + id + "/" + buyer;
  }
  if (a === "logout") {
    await q(sql`delete from tokens where owner=${owner} and purpose='session'`);
    deleteCookie(c, "session", { path: "/" });
    return "/";
  }
  if (a === "delete-account") {
    check(!u.buyer_only && u.role === "member", "Only sellers without staff access can delete their account.", 403);
    check(on("permanent"), "Confirm permanent account deletion.");
    check(await verify(fieldRaw("current"), u.hash), "Incorrect current password.");
    const [result] = await q(sql`select delete_seller(${owner},${u.hash}) as uploads`);
    check(result.uploads, "Account changed. Sign in again.", 403);
    deleteCookie(c, "session", { path: "/" });
    for (const key of result.uploads) {
      try {
        await photoStore(c.env, key)?.delete(key);
      } catch {
        console.error("Failed to remove seller upload", key);
      }
    }
    return "/";
  }
  if (a === "settings") {
    check(
      await verify(fieldRaw("current"), u.hash),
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
    return u.buyer_only ? "/profile?saved=1" : "/dashboard/profile?saved=1";
  }
  const demoReview = c.env.CATALOG && /^(0|[1-9]\d{0,2})$/.test(id) && (a === "review" || a === "delete-review");
  if (a === "trial-promotion") {
    const plan = plans.find(p => p.name === field("plan"));
    check(plan && on("confirm") && uuid(id), "Choose a promotion and confirm public placement.");
    const [trial] = await q(sql`insert into trial_promotions(owner,ad,plan,price,ends)
      select l.owner,l.id,${plan.name},${plan.price},least(l.expires,now()+${plan.days}::int*interval '1 day')
      from live l join users u on u.id=l.owner where l.id=${id} and l.owner=${owner}
      and (select demo from settings where id=1)
      and (${plan.name} <> 'Business Plus' or (u.kind='Business' and u.visible))
      on conflict(owner,ad) do update set plan=excluded.plan,price=excluded.price,started=now(),ends=excluded.ends
      where trial_promotions.ends<=now() returning ad`);
    check(trial, "This listing or package is unavailable or already promoted.");
    return "/dashboard/promotions";
  }
  if (a === "stop-promotion") {
    check(uuid(id));
    const [ended] = await q(sql`update trial_promotions set ends=now() where ad=${id} and ends>now()
      and (owner=${owner} or ${u.role === "super"}) returning ad`);
    check(ended, "No matching promotion.", 403);
    return u.role === "super" && on("admin") ? "/admin/promotions" : "/dashboard/promotions";
  }
  check(uuid(id) || demoReview || a === "category" || a === "demo", "Invalid reference.");
  if (a === "review" || a === "delete-review") {
    const table = demoReview ? sql`demo_reviews` : sql`seller_reviews`;
    const [seller] = await q(demoReview ? sql`select kind from demo_sellers where id=${id}
      and (select demo from settings where id=1)` : sql`select kind from users where id=${id} and visible and not blocked`);
    check(seller, "Seller unavailable.", 404);
    if (a === "delete-review") {
      const author = field("author");
      check(uuid(author) && (author === owner || mod(u)), "Cannot remove this review.", 403);
      await q(sql`delete from ${table} where seller=${id} and author=${author}`);
    } else {
      check(id.toLowerCase() !== owner, "You cannot review yourself.", 403);
      const rating = field("rating", 1);
      check(/^[1-5]$/.test(rating), "Choose a rating from 1 to 5.");
      if (demoReview) check(!(await q(sql`select 1 from demo_access where seller=${id} and account=${owner}`)).length, "You cannot review yourself.", 403);
      await q(sql`insert into ${table}(seller,author,rating,feedback)
        values(${id},${owner},${Number(rating)},${field("feedback", 1000)})
        on conflict(seller,author) do update set rating=excluded.rating,
          feedback=excluded.feedback, updated=now()`);
    }
    if (demoReview) return "/demo-seller/" + id + "#reviews";
    return (seller.kind === "Business" ? "/business/" : "/seller/") + id.toLowerCase() + "#reviews";
  }
  if (a === "demo-favorite" && c.env.CATALOG) {
    if (on("remove")) await q(sql`delete from demo_favorites where owner=${owner} and ad=${id}`);
    else await q(sql`insert into demo_favorites select ${owner},id from preview_listings where demo and id=${id} on conflict do nothing`);
    return u.buyer_only ? "/favorites" : "/dashboard/favorites";
  }
  if (a === "favorite") {
    if (on("remove"))
      await q(sql`delete from favorites where owner=${owner} and ad=${id}`);
    else
      await q(
        sql`insert into favorites select ${owner},id from live where id=${id} on conflict do nothing`,
      );
    return u.buyer_only ? "/favorites" : "/dashboard/favorites";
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
    const alternate = on("noWhatsApp") ? "" : opt("whatsapp");
    check(!alternate || phone(alternate), "Enter a valid Ugandan WhatsApp number.");
    const ig = opt("instagram", 2048), fb = opt("facebook", 2048);
    const instagram = socialLink("instagram", ig);
    const facebook = socialLink("facebook", fb);
    check(!ig || instagram, "Enter an Instagram profile link or username.");
    check(!fb || facebook, "Enter a Facebook profile or page link, or a username.");
    const specs = JSON.stringify({
      ...Object.fromEntries(cat.attrs.map((k: string) => [k, opt("spec." + k)])),
      _contact: {
        whatsapp: on("noWhatsApp") ? false : normalize(alternate || tel),
        alternate: alternate && normalize(alternate), instagram, facebook,
      },
    });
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
  if (a === "demo-visibility" && c.env.CATALOG) {
    const filters = new URLSearchParams(opt("filters",2000));
    await change(sql`update preview_samples set hidden=${on("hide")} where id=${id}`,on("hide")?"Hidden":"Restored");
    return "/admin/demos?" + filters.toString();
  }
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
