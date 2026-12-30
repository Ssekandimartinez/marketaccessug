import { Storefront } from "./seller";
import { reviews } from "./reviews";
import { sql } from "drizzle-orm";
import { check, loginRequired, uuid, type State } from "./core";
import { Cards, Form, Pager, type Result } from "./ui";

export async function demoProfile(s: State, key: string): Promise<Result> {
  check(/^\d{1,3}$/.test(key), "Seller unavailable.", 404);
  const [seller] = await s.q(
    sql`select * from demo_sellers where id=${Number(key)} and (select demo from settings where id=1)`,
  );
  check(seller, "Seller unavailable.", 404);
  const p = s.url.searchParams,
    page = Math.min(10000, Math.max(1, parseInt(p.get("page") || "1") || 1));
  const rows = await s.q(
    sql`select * from preview_listings where demo and demo_owner(id)=${seller.id} order by published desc,id limit 13 offset ${(page - 1) * 12}`,
  );
  return {
    title: seller.name,
    body: (
      <main className="seller-page">
        <Storefront r={seller} demo />
        <a href="#reviews">Review this demo seller</a>
        <h2>Demo listings</h2>
        <Cards rows={rows.slice(0, 12)} signedIn={!!s.user} />
        <Pager p={p} more={rows.length > 12} />
        {await reviews(s, String(seller.id), true)}
      </main>
    ),
  };
}
export async function demoThread(s: State, ad: string): Promise<Result> {
  const me = loginRequired(s).id;
  check(uuid(ad), "Conversation unavailable.", 404);
  const [r] = await s.q(
    sql`select p.title,d.id,d.name from preview_listings p join demo_sellers d on d.id=demo_owner(p.id) where p.id=${ad} and p.demo`,
  );
  check(r, "Demo unavailable.", 404);
  const [pair] = await s.q(
    sql`select buyer,account from demo_access where seller=${r.id} and (account=${me} or buyer=${me})`,
  );
  const asSeller = pair?.account === me;
  const buyer = pair?.buyer || me;
  const messages = await s.q(
    sql`select * from demo_messages where buyer=${buyer} and ad=${ad} order by id desc limit 100`,
  );
  const reply =
    asSeller ||
    (!pair && s.url.searchParams.has("seller") && messages.length > 0);
  return {
    title: "Demo chat with " + r.name,
    body: (
      <main className="mailbox">
        <a href="/inbox">All messages</a>
        <h1>
          <a href={"/demo-seller/" + r.id}>{r.name}</a>
        </h1>
        <a href={"/sample/" + ad}>{r.title}</a>
        <p>
          Private demo &middot; You are writing as{" "}
          <b>{reply ? r.name : "the buyer"}</b>.{" "}
          {pair
            ? "Only the paired demo accounts can see this conversation."
            : "Only you can see this test conversation."}
        </p>
        {!pair && !!messages.length && (
          <a
            className="detail-link"
            href={"/inbox/" + ad + (reply ? "" : "?seller=1")}
          >
            {reply ? "Switch to buyer" : "Switch to seller and reply"}
          </a>
        )}
        <div className="thread" role="log">
          {messages.reverse().map((m) => (
            <article
              key={m.id}
              className={m.reply === reply ? "outgoing" : "incoming"}
            >
              <b>{m.reply ? r.name : "Buyer"}</b>
              <p>{m.body}</p>
              <time>
                {new Date(m.created).toLocaleString("en-GB", {
                  timeZone: "Africa/Kampala",
                })}
              </time>
            </article>
          ))}
        </div>
        {asSeller && !messages.length ? (
          <p>Ask the demo buyer to start a conversation on this listing.</p>
        ) : (
          <Form cls="compose" a="demo-message" id={ad}>
            {reply && <input type="hidden" name="reply" value="on" />}
            <textarea
              required
              name="message"
              maxLength={2000}
              rows={3}
              aria-label="Message"
              placeholder="Write a message"
              defaultValue={
                reply
                  ? ""
                  : s.url.searchParams.get("offer")
                    ? "My offer is UGX "
                    : s.url.searchParams.has("callback")
                      ? "Could you call me back about this listing?"
                      : ""
              }
            />
            <button>{reply ? "Send reply" : "Send message"}</button>
          </Form>
        )}
      </main>
    ),
  };
}
