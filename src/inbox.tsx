import { sql } from "drizzle-orm";
import { check, loginRequired, uuid, type State } from "./core";
import { Form, Pager, type Result } from "./ui";

function stamp(value: string) {
  return new Date(value).toLocaleString("en-GB", {
    timeZone: "Africa/Kampala", dateStyle: "medium", timeStyle: "short",
  });
}

export async function inbox(s: State, ad?: string, participant?: string): Promise<Result> {
  const { q, url } = s;
  const me = loginRequired(s).id;
  const p = url.searchParams;
  const page = Math.max(1, Math.min(100000, parseInt(p.get("page") || "1") || 1));
  if (!ad) {
    const rows = await q(sql`
      with recent as (
        select distinct on (ad,buyer) ad,buyer,id,created,body,sender,recipient,
          count(*) filter(where recipient=${me} and read_at is null) over(partition by ad,buyer) as unread
        from listing_messages where sender=${me} or recipient=${me}
        order by ad,buyer,id desc
      )
      select m.*,u.name,a.title from recent m join ads a on a.id=m.ad
      join users u on u.id=case when m.sender=${me} then m.recipient else m.sender end
      order by m.id desc limit 31 offset ${(page-1)*30}`);
    return {title:"Inbox",body:(
      <main className="mailbox">
        <h1>Inbox</h1>
        <div className="mail-list" data-inbox={me}>
          {!rows.length && <p>No messages yet. Open a live listing and choose <b>Message seller</b> to start a conversation. <a href="/listings">Browse listings</a></p>}
          {rows.slice(0,30).map(r=><a key={r.id} href={"/inbox/"+r.ad+"/"+r.buyer}>
            <b>{r.name}</b><time>{stamp(r.created)}</time>
            <span>{r.title}</span>
            {Number(r.unread)>0 && <em>{r.unread} unread</em>}
            <p>{r.sender===me && "You: "}{r.body}</p>
          </a>)}
          <Pager p={p} more={rows.length>30}/>
        </div>
      </main>
    )};
  }
  const buyer = participant || me;
  check(uuid(ad) && uuid(buyer), "Conversation unavailable.",404);
  const [thread] = await q(sql`
    select a.title,u.name,a.owner,(l.id is not null and not u.blocked) as active
    from ads a left join live l on l.id=a.id
    join users u on u.id=case when a.owner=${me} then ${buyer}::uuid else a.owner end
    where a.id=${ad} and a.owner<>${buyer}
      and (a.owner=${me} or ${buyer}::uuid=${me}::uuid)
      and ((l.id is not null and ${buyer}::uuid=${me}::uuid) or exists(
        select 1 from listing_messages where ad=a.id and buyer=${buyer}
          and (sender=${me} or recipient=${me})))`);
  check(thread,"Conversation unavailable.",404);
  const rows = await q(sql`
    select id,sender,body,created from listing_messages
    where ad=${ad} and buyer=${buyer} and (sender=${me} or recipient=${me})
    order by id desc limit 51 offset ${(page-1)*50}`);
  const messages = rows.slice(0,50).reverse();
  return {title:"Conversation with "+thread.name,body:(
    <main className="mailbox">
      <a href="/inbox">← All messages</a>
      <h1>{thread.name}</h1>
      {thread.active ? <a href={"/listing/"+ad}>{thread.title}</a> : <b>{thread.title}</b>}
      <div className="thread" data-inbox={me} data-ad={ad} data-buyer={buyer}
        data-last={rows[0]?.id || ""} data-page={page} data-active={String(thread.active)} role="log" aria-label="Conversation">
        {page>1 && <a href="?page=1">Latest messages</a>}
        {rows.length>50 && <a href={"?page="+(page+1)}>Older messages</a>}
        {!messages.length && <p>Ask about availability, price or collection. Your name will be visible to the seller.</p>}
        {messages.map(m=><article key={m.id} className={m.sender===me?"outgoing":"incoming"}>
          <p>{m.body}</p><time>{stamp(m.created)}</time>
        </article>)}
        {page>1 && <a href={"?page="+(page-1)}>Newer messages</a>}
      </div>
      {thread.active ? <Form cls="compose" a="send-message" id={ad}>
        <input type="hidden" name="buyer" value={buyer}/>
        <textarea required name="message" maxLength={2000} rows={2} aria-label="Message" placeholder="Write a message…" />
        <button>Send</button>
      </Form> : <p>This conversation is read-only because the listing or account is unavailable.</p>}
      <small>Only you and the other participant can open this conversation. Never share passwords or payment codes.</small>
    </main>
  )};
}
