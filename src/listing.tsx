import { demoImages } from "./demo-images";
import {
  Heart,
  CalendarDays,
  MessageSquareText,
  Share,
  TriangleAlert,
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { reasons, type Row } from "./core";
import {
  Avatar,
  Cards,
  ContactLinks,
  Form,
  Head,
  Select,
  Verified,
  date,
  demoDescription,
  demoSeller,
  money,
  profile,
} from "./ui";

type Props = {
  r: Row;
  related: Row[];
  others?: Row[];
  signedIn: boolean;
  url: URL;
  category: string;
  own?: boolean;
  saved?: boolean;
  reported?: boolean;
};

function Photos({ r }: Props) {
  const images = demoImages(r).map((x: string) => (r.demo ? x : "/media/" + x));
  const zoom = r.demo && images.length === 1 && !images[0].startsWith("https://");
  if (r.demo) images[0] = images[0].replace("/images/small/", "/images/original/");
  const slides = zoom ? [images[0], images[0], images[0]] : images;
  return (
    <div className="photo-viewer" tabIndex={0} aria-label="Listing photos">
      <div className="photo-stage">
        <a
          className="photo-full"
          href={images[0]}
          target="_blank"
          rel="noopener"
        >
          <img fetchPriority="high" itemProp="image" src={images[0]} alt={r.title} />
        </a>
        {(r.sponsored || r.demo) && (
          <b className="photo-tag">{r.sponsored ? "Spotlight" : "Demo"}</b>
        )}

        {slides.length > 1 && (
          <>
            <button data-step="-1" aria-label="Previous photo">
              <ChevronLeft />
            </button>
            <button data-step="1" aria-label="Next photo">
              <ChevronRight />
            </button>
          </>
        )}
        <output aria-live="polite">
          <Camera size={16} />
          <span>1 / {images.length}</span>
        </output>
      </div>
      {slides.length > 1 && (
        <div className="photo-strip">
          {slides.map((src: string, i: number) => (
            <button
              key={i}
              aria-pressed={i === 0}
              data-crop={zoom ? i : 0}
              aria-label={zoom && i ? "Close-up " + i : "Photo " + (i + 1)}
            >
              <img loading="lazy" fetchPriority="low" src={src} alt="" />
              {zoom && i > 0 && <small>Close-up</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Contact({ r }: { r: Row }) {
  return (
    <details className="reveal-phone">
      <summary>
        <Phone size={17} />
        Call
      </summary>
      {r.demo ? (
        <p>{demoSeller(r).phone} · Demo only</p>
      ) : (
        <a data-click="Telephone" href={"tel:+" + r.phone}>
          Call +{r.phone}
        </a>
      )}
    </details>
  );
}

function Message({ r, action }: { r: Row; action: string }) {
  const number = r.specs?._contact?.whatsapp ?? r.phone;
  const text =
    action === "Make an offer"
      ? "I'd like to make an offer on " + r.title + ". My offer is UGX "
      : action === "Request a call back"
        ? "Could you call me back about " + r.title + "?"
        : "Is " + r.title + " still available?";
  const message = "Hi, I saw your ad on Market Access UG. " + text;
  if (r.demo && action !== "Start WhatsApp chat") return <a className="detail-link" href={"/inbox/"+r.id+(action==="Make an offer"?"?offer=1":"?callback=1")}>{action}</a>;
  if (r.demo)
    return (
      <details className="demo-action">
        <summary>{action}</summary>
        <p>
          {message}
          {action === "Make an offer" && "…"}
        </p>
        <small>WhatsApp preview · Demo seller only</small>
      </details>
    );
  if (!number) return null;
  return (
    <a
      className="detail-link"
      data-click="WhatsApp"
      target="_blank"
      rel="noopener noreferrer"
      href={"https://wa.me/" + number + "?text=" + encodeURIComponent(message)}
    >
      {action}
    </a>
  );
}

function Facts({ r }: { r: Row }) {
  const facts: Record<string, unknown> = {
    Category: r.sub,
    Condition: r.condition,
    ...r.specs,
  };
  if (r.demo) {
    const storage = r.title.match(/\b\d+GB\b(?! RAM)/);
    const ram = r.title.match(/\b(\d+GB) RAM/);
    if (storage) facts.Storage = storage[0];
    if (ram) facts.RAM = ram[1];
    if (r.sub === "Cars") {
      facts.Year = r.title.match(/\b20\d\d\b/)?.[0];
      facts.Transmission = r.title.match(/manual|automatic/i)?.[0];
    }
    facts["Seller type"] = r.kind;
    facts.District = r.district;
    facts.Town = r.town;
    facts.Pricing = r.pricing;
  }
  const entries = Object.entries(facts).filter(
    ([k, v]) => k !== "_contact" && v && v !== "Not applicable",
  );
  const grid = (rows: typeof entries) => (
    <dl>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{String(v)}</dd>
        </div>
      ))}
    </dl>
  );
  return <div className="ad-panel ad-facts">{grid(entries)}</div>;
}

function Watch({ r, saved, signedIn }: Props) {
  const label = (
    <>
      <Heart size={18} />
      <span className="unsaved">Add to watchlist</span>
      <span className="saved">Remove from watchlist</span>
    </>
  );
  if (!signedIn)
    return r.demo ? (
      <button
        type="button"
        className="demo-heart"
        data-demo={r.id}
        aria-pressed="false"
      >
        {label}
      </button>
    ) : (
      <a
        className="watch"
        href={"/login?next=" + encodeURIComponent("/listing/" + r.id)}
      >
        {label}
      </a>
    );
  return (
    <Form a={r.demo ? "demo-favorite" : "favorite"} id={r.id}>
      <button name="remove" value={saved ? "on" : "off"} aria-pressed={!!saved}>
        {label}
      </button>
    </Form>
  );
}

export function ListingDetail(props: Props) {
  const { r, related, signedIn, category, url, reported } = props;
  const seller = r.demo ? demoSeller(r) : null;
  const title = r.demo ? r.title.split(" - " + r.town)[0] : r.title;
  const productUrl = url.origin + url.pathname;
  const link = encodeURIComponent(productUrl);
  const caption = title + " - " + money(r.price);
  const message = encodeURIComponent(caption + "\n" + productUrl);
  const photo = new URL(r.demo ? demoImages(r)[0] : "/media/" + r.images[0], url.origin).href;
  const destinations = [
    ["WhatsApp", "https://wa.me/?text=" + message],
    ["Facebook", "https://www.facebook.com/sharer/sharer.php?u=" + link],
    ["Telegram", "https://t.me/share/url?url=" + link + "&text=" + encodeURIComponent(caption)],
    ["X (Twitter)", "https://twitter.com/intent/tweet?text=" + message],
    ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?url=" + link],
    ["Pinterest", "https://www.pinterest.com/pin/create/button/?url=" + link + "&media=" + encodeURIComponent(photo) + "&description=" + encodeURIComponent(caption)],
    ["SMS", "sms:?body=" + message],
    ["Email", "mailto:?subject=" + encodeURIComponent(title) + "&body=" + message],
  ];
  const query = new URLSearchParams({
    category: r.category,
    sub: r.sub,
  }).toString();
  return (
    <main
      className="ad-page"
      data-view={r.demo ? undefined : r.id}
      itemScope
      itemType="https://schema.org/Product"
    >
      <div className="ad-path">
        <a href="/">Classified ads</a> &rsaquo;{" "}
        <a href={"/discover/" + r.category}>{category}</a> &rsaquo;{" "}
        <a href={"/listings?" + query}>{r.sub}</a>
      </div>
      <div className="ad-layout">
        <div className="ad-main">
          <Photos {...props} />
          {r.demo && r.images[0].startsWith("https://") && <small>Product photos and shortened titles from <a href="https://amazon-berkeley-objects.s3.amazonaws.com/index.html">Amazon Berkeley Objects</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).</small>}
          <div className="ad-panel ad-copy">
            <h1 itemProp="name">{title}</h1>
            <strong>
              {money(r.price)} {r.pricing && <span>({r.pricing})</span>}
            </strong>
            <div className="ad-meta">
              <MapPin size={16} />
              {[...new Set([r.town, r.district].filter(Boolean))].join(", ")}
            </div>
            <div className="ad-meta">
              <CalendarDays size={16} />
              {date(r.published)}
              {r.demo ? (
                " · Demo listing"
              ) : (
                <>
                  <Eye size={16} />
                  {r.views} views
                </>
              )}
            </div>
          </div>
          <Facts r={r} />
          <section className="ad-panel description">
            <h2>Description</h2>
            <p className="pre" itemProp="description">
              {r.demo
                ? demoDescription(r) + "\n\n" + r.description
                : r.description}
            </p>
          </section>
          <section className="ad-panel write">
            <h2>Write a message</h2>
            <a
              className="send"
              href={
                props.own ? "/inbox" : "/inbox/" + r.id
              }
            >
              <MessageSquareText size={17} />
              {props.own ? "Open inbox" : "Send message"}
            </a>
            <Message r={r} action="Make an offer" />
            <Message r={r} action="Request a call back" />
          </section>
        </div>
        <div className="ad-side">
          <div className="ad-tools">
            {(
              <a
                className="detail-link platform-chat"
                href={props.own ? "/inbox" : "/inbox/" + r.id}
              >
                <MessageSquareText size={17} />
                {props.own ? "Open inbox" : "Write a message"}
              </a>
            )}
            <Watch {...props} />
            <details className="share-box">
              <summary>
                <Share size={18} />
                Share product
              </summary>
              <div className="ad-share" data-url={productUrl} data-caption={caption}>
                <button type="button" data-native hidden>More apps</button>
                <button type="button" data-copy="link" hidden>Copy link</button>
                {destinations.map(([label, href]) => (
                  <a key={label} href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">{label}</a>
                ))}
                <p>For Instagram, TikTok, Messenger or WhatsApp Business, choose the app if available or share manually.</p>
                <button type="button" data-copy="caption" hidden>Copy caption</button>
                <a href={photo} target="_blank" rel="noopener noreferrer">Open photo</a>
                <span role="status" />
                <textarea aria-label="Copy manually" readOnly hidden />
              </div>
            </details>
          </div>
          <div className="ad-panel ad-seller">
            <div className="seller-id">
              {seller ? (
                <i>
                  {seller.first[0]}
                  {seller.last[0]}
                </i>
              ) : (
                <Avatar r={r} />
              )}
              <div>
                <b>
                  {seller ? (
                    <a href={"/demo-seller/"+seller.seed%132}>{seller.first} {seller.last}</a>
                  ) : r.visible ? (
                    <a href={profile(r)}>{r.name}</a>
                  ) : (
                    r.name
                  )}
                </b>
                <Verified r={r} />
                <small>
                  {r.kind} ·{" "}
                  {seller ? "Demo seller" : "Member since " + date(r.joined)}
                </small>
              </div>
            </div>
            {(seller || r.phone) && <Contact r={r} />}
            {r.visible && !seller && <a href={profile(r) + "#reviews"}>Seller reviews</a>}
            {seller && <a href={"/demo-seller/" + seller.seed % 132 + "#reviews"}>Demo seller reviews</a>}
            {seller ? (
              <Message r={r} action="Start WhatsApp chat" />
            ) : (
              <ContactLinks r={r} />
            )}
            {r.visible && !seller && (
              <a className="seller-all" href={profile(r)}>
                View all ads from this seller <ChevronRight size={16} />
              </a>
            )}
            {seller && (
              <small>
                Private demo. You can switch roles to reply as the seller.
              </small>
            )}
          </div>
          <div className="ad-panel ad-number">
            Ad ID <span>{r.id}</span>
          </div>
          <div className="ad-extra">
            {!seller && (
              <div className="ad-panel">
                {reported ? (
                  "Report received."
                ) : (
                  <details>
                    <summary>
                      <TriangleAlert size={17} /> Report this ad
                    </summary>
                    <Form a="report" id={r.id}>
                      <Select k="kind" label="Reason" items={reasons} />
                      <button>Submit report</button>
                    </Form>
                  </details>
                )}
              </div>
            )}
            <div className="ad-panel tips">
              <h2>
                <ShieldCheck />
                Safety tips
              </h2>
              <ul>
                <li>Meet in a busy public place.</li>
                <li>Inspect the item before paying.</li>
                <li>Avoid advance payments and deposits.</li>
              </ul>
              <a href="/safety">Read all safety tips</a>
            </div>
            <div className="ad-panel">
              <a className="detail-link" href={"/post?" + query}>
                Post an ad like this
              </a>
            </div>
          </div>
        </div>
      </div>
      {props.others && props.others.length > 0 && (
        <section className="seller-more">
          <Head href={profile(r)} label="All ads from this seller">
            Other ads from this seller
          </Head>
          <Cards rows={props.others} signedIn={signedIn} />
        </section>
      )}
      <Head href={"/listings?" + query}>Similar adverts</Head>
      <Cards rows={related} signedIn={signedIn} />
    </main>
  );
}
