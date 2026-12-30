import { sql } from "drizzle-orm";
import { mod, type State } from "./core";
import { date, Form } from "./ui";

export async function reviews({ q, url, user }: State, seller: string, demo = false) {
  const table = demo ? sql`demo_reviews` : sql`seller_reviews`;
  const own = demo && user ? (await q(sql`select 1 from demo_access where seller=${seller} and account=${user.id}`)).length > 0 : user?.id === seller;
  const page = Math.max(1, Math.min(100000, Math.floor(Number(url.searchParams.get("reviews"))) || 1));
  const visible = sql`from ${table} r join users u on u.id=r.author
    where r.seller=${seller} and not u.blocked`;
  const [[stats], rows, [mine]] = await Promise.all([
    q(sql`select count(*)::int as total, round(avg(rating),1) as average ${visible}`),
    q(sql`select r.*, u.name ${visible} order by r.updated desc, r.author limit 10 offset ${(page-1)*10}`),
    user ? q(sql`select rating,feedback from ${table} where seller=${seller} and author=${user.id}`) : [],
  ]);
  const remove = (author: string) => (
    <Form a="delete-review" id={seller}>
      <input type="hidden" name="author" value={author} />
      <button type="submit">Remove review</button>
    </Form>
  );
  return (
    <section id="reviews">
      <h2>{demo ? "Demo seller reviews" : "Seller reviews"}</h2>
      <strong>{stats.total ? <><span aria-hidden="true">★</span> {stats.average} / 5 · {stats.total} {stats.total === 1 ? "review" : "reviews"}</> : "No reviews yet"}</strong>
      <p>Community feedback. Purchases are not verified.</p>
      {!user ? <a href={"/login?next=" + encodeURIComponent(url.pathname + "#reviews")}>Log in to review this seller</a>
        : !own && (
          <details>
            <summary>{mine ? "Edit your review" : "Write a review"}</summary>
            <Form a="review" id={seller}>
              <label>Rating
                <select name="rating" required defaultValue={mine?.rating ?? ""}>
                  <option value="" disabled>Choose a rating</option>
                  {[5,4,3,2,1].map(n => <option key={n} value={n}>{n} {n === 1 ? "star" : "stars"}</option>)}
                </select>
              </label>
              <label>Your experience
                <textarea name="feedback" required maxLength={1000} rows={4} defaultValue={mine?.feedback} />
              </label>
              <small>Your account name will appear publicly. Leave out contact details.</small>
              <button>{mine ? "Save changes" : "Publish review"}</button>
            </Form>
            {mine && remove(user.id)}
          </details>
        )}
      {rows.map(r => (
        <article key={r.author}>
          <b>{r.name}</b> · <span aria-hidden="true">{"★".repeat(r.rating)}</span> {r.rating}/5 · {date(r.updated)}
          <p>{r.feedback}</p>
          {mod(user) && user?.id !== r.author && remove(r.author)}
        </article>
      ))}
      {page > 1 && <a href={"?reviews="+(page-1)+"#reviews"}>Newer reviews </a>}
      {page*10 < stats.total && <a href={"?reviews="+(page+1)+"#reviews"}>Older reviews</a>}
    </section>
  );
}
