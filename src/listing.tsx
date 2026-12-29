import { demoImages } from "./demo-images";
﻿import { Bookmark, Camera, ChevronLeft, ChevronRight, Eye, MapPin, Phone, ShieldCheck } from "lucide-react";
import { reasons, type Row } from "./core";
import { Avatar, Cards, ContactLinks, Form, Head, Select, Verified, date, demoDescription, demoSeller, listingAge, money, profile } from "./ui";

type Props = {
  r: Row;
  related: Row[];
  signedIn: boolean;
  url: URL;
  category: string;
  own?: boolean;
  saved?: boolean;
  reported?: boolean;
};

function Photos({r, saved, signedIn}: Props) {
  const images = demoImages(r).map((x:string) => r.demo ? x : "/media/" + x);
  const zoom = r.demo && images.length === 1;
  const slides = zoom ? [images[0],images[0],images[0]] : images;
  return <div className="photo-viewer" tabIndex={0} aria-label="Listing photos">
    <div className="photo-stage">
      <a className="photo-full" href={images[0]} target="_blank" rel="noopener">
        <img itemProp="image" src={images[0]} alt={r.title} />
      </a>
      {(r.sponsored || r.demo) && <b className="photo-tag">{r.sponsored ? "Spotlight" : "Demo"}</b>}
      <div className="photo-save">
        {r.demo && signedIn ? <Form a="demo-favorite" id={r.id}><button name="remove" value={saved?"on":"off"} aria-pressed={!!saved} aria-label={saved?"Remove demo favorite":"Save demo listing"}><Bookmark/></button></Form>
        : r.demo ? <button className="demo-heart" data-demo={r.id} aria-label="Save demo listing"><Bookmark/></button>
        : signedIn ? <Form a="favorite" id={r.id}><button name="remove" value={saved?"on":"off"} aria-label={saved?"Remove favorite":"Save favorite"} aria-pressed={saved}><Bookmark/></button></Form>
        : <a href="/login" aria-label="Log in to save"><Bookmark/></a>}
      </div>
      {slides.length>1 && <>
        <button data-step="-1" aria-label="Previous photo"><ChevronLeft/></button>
        <button data-step="1" aria-label="Next photo"><ChevronRight/></button>
      </>}
      <output aria-live="polite"><Camera size={16}/><span>1 / {images.length}</span></output>
    </div>
    {slides.length>1 && <div className="photo-strip">
      {slides.map((src:string,i:number)=><button key={i} aria-pressed={i===0} data-crop={zoom?i:0} aria-label={zoom && i ? "Close-up "+i : "Photo "+(i+1)}>
        <img src={src} alt="" />{zoom && i>0 && <small>Close-up</small>}
      </button>)}
    </div>}
  </div>
}

function Contact({r}: {r:Row}) {
  return <details className="reveal-phone">
    <summary><Phone size={17}/>Show contact</summary>
    {r.demo ? <p>{demoSeller(r).phone} · Demo only</p> :
      <a data-click="Telephone" href={"tel:+"+r.phone}>Call +{r.phone}</a>}
  </details>
}

function Message({r, action}: {r:Row; action:string}) {
  const number = r.specs?._contact?.whatsapp ?? r.phone;
  const text = action === "Make an offer" ? "I'd like to make an offer on " + r.title + ". My offer is UGX " :
    action === "Request a call back" ? "Could you call me back about " + r.title + "?" : "Is " + r.title + " still available?";
  const message = "Hi, I saw your ad on Market Access UG. " + text;
  if(r.demo) return <details className="demo-action"><summary>{action}</summary>
    <p>{message}{action === "Make an offer" && "…"}</p><small>WhatsApp preview · Demo seller only</small></details>;
  if(!number) return null;
  return <a className="detail-link" data-click="WhatsApp" target="_blank" rel="noopener noreferrer" href={"https://wa.me/"+number+"?text="+encodeURIComponent(message)}>{action}</a>
}

function Facts({r}:{r:Row}) {
  const facts:Record<string,unknown> = {Category:r.sub, Condition:r.condition, ...r.specs};
  if(r.demo) {
    const storage = r.title.match(/\b\d+GB\b(?! RAM)/);
    const ram = r.title.match(/\b(\d+GB) RAM/);
    if(storage) facts.Storage = storage[0];
    if(ram) facts.RAM = ram[1];
    if(r.sub==="Cars") {
      facts.Year = r.title.match(/\b20\d\d\b/)?.[0];
      facts.Transmission = r.title.match(/manual|automatic/i)?.[0];
    }
    facts["Seller type"] = r.kind;
    facts.District = r.district;
    facts.Town = r.town;
    facts.Pricing = r.pricing;
  }
  const entries = Object.entries(facts).filter(([k,v])=>k!=="_contact" && v && v!=="Not applicable");
  const grid = (rows:typeof entries)=><dl>{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}</dl>;
  return <div className="ad-facts">{grid(entries.slice(0,6))}
    {entries.length>6 && <details><summary>More specifications</summary>{grid(entries.slice(6))}</details>}
  </div>
}

export function ListingDetail(props:Props) {
  const {r,related,signedIn,category,url,reported}=props;
  const seller = r.demo ? demoSeller(r) : null;
  const title = r.demo ? r.title.split(" - "+r.town)[0] : r.title;
  const link = encodeURIComponent(url.origin+url.pathname);
  const query = new URLSearchParams({category:r.category,sub:r.sub}).toString();
  return <main className="ad-page" data-view={r.demo?undefined:r.id} itemScope itemType="https://schema.org/Product">
    <div className="ad-path"><a href="/">Home</a> / <a href={"/discover/"+r.category}>{category}</a> / <a href={"/listings?"+query}>{r.sub}</a></div>
    <div className="ad-layout">
      <Photos {...props}/>
      <div className="ad-panel ad-copy">
        <h1 itemProp="name">{title}</h1>
        <div className="ad-meta"><MapPin size={16}/>{[...new Set([r.town,r.district])].join(", ")} · {listingAge(r.published)}
          {r.demo ? " · Demo listing" : <span><Eye size={15}/> {r.views} views</span>}</div>
        <Facts r={r}/>
        <p className="pre" itemProp="description">{r.demo ? demoDescription(r)+"\n\n"+r.description : r.description}</p>
        <div className="ad-actions"><Contact r={r}/><Message r={r} action="Make an offer"/></div>
        <div className="ad-share">Share
          <a href={"https://www.facebook.com/sharer/sharer.php?u="+link}>Facebook</a>
          <a href={"mailto:?subject="+encodeURIComponent(title)+"&body="+link}>Email</a>
          <a href={"https://wa.me/?text="+link}>WhatsApp</a>
        </div>
      </div>
      <div className="ad-side">
        <div className="ad-panel ad-cost"><strong>{money(r.price)}</strong><span>{r.pricing}</span>
          <Message r={r} action="Request a call back"/>
        </div>
        <div className="ad-panel ad-seller">
          <div className="seller-id">
            {seller ? <i>{seller.first[0]}{seller.last[0]}</i> : <Avatar r={r}/>}
            <div><b>{seller ? seller.first+" "+seller.last : r.visible ? <a href={profile(r)}>{r.name}</a> : r.name}</b>
              <Verified r={r}/><small>{r.kind} · {seller ? "Demo seller" : "Member since "+date(r.joined)}</small></div>
          </div>
          {seller && <details className="sample-inbox">
            <summary>Message seller</summary>
            <p>Demo only. Try writing a message here. It stays on this page and is never sent.</p>
            <div className="thread" role="log" aria-label="Message preview" hidden />
            <textarea aria-label="Demo message" maxLength={2000} placeholder="Write a message…" />
            <button type="button">Preview message</button>
          </details>}
          {!seller && <a className="detail-link platform-chat" href={props.own ? "/inbox" : "/inbox/"+r.id}>{props.own ? "Open inbox" : "Message seller"}</a>}
          <Contact r={r}/>
          {seller ? <Message r={r} action="Start WhatsApp chat"/> : <ContactLinks r={r}/>}
          {seller && <small>Illustrative photo and fictional seller. Messages are previews only.</small>}
        </div>
      </div>
      <div className="ad-extra">
        {!seller && <div className="ad-panel">{reported ? "Report received." :
          <details><summary>Report listing</summary><Form a="report" id={r.id}>
            <Select k="kind" label="Reason" items={reasons}/><button>Submit report</button>
          </Form></details>}</div>}
        <div className="ad-panel tips"><h2><ShieldCheck/>Safety tips</h2>
          <ul><li>Meet in a busy public place.</li><li>Inspect the item before paying.</li><li>Avoid advance payments and deposits.</li></ul>
          <a href="/safety">Read all safety tips</a>
        </div>
        <div className="ad-panel"><a className="detail-link" href={"/post?"+query}>Post an ad like this</a></div>
      </div>
    </div>
    <Head href={"/listings?"+query}>Similar adverts</Head>
    <Cards rows={related} signedIn={signedIn}/>
  </main>
}
