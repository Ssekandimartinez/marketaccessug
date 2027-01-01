import { photos } from "./photo-credits";
import { demoCredits } from "./demo-credits";

type Entry = { href: string; label: string; body?: string; action?: string[] };
const groups: Record<string, Entry[]> = {
  "About us": [
    { href: "/photo-credits", label: "Photo credits" },
    { href: "/careers", label: "We are hiring!" },
    {
      href: "/about",
      label: "About Market Access UG",
      body: "Find goods, services and local businesses across Uganda. Browse by district, compare ads and contact sellers directly to arrange a viewing.",
      action: ["/listings", "Browse listings"],
    },
    {
      href: "/careers",
      label: "Careers",
      body: "Ask support about open roles and how to apply. Include your area of interest and leave out identity documents and banking details.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/press",
      label: "Press",
      body: "For an interview or a request to use brand materials, include your publication, topic and deadline in your message.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/magazine",
      label: "Classifieds Magazine",
      body: "A clearer ad starts with the title. Lead with the item and model, then mention its condition. Photograph the front, back and any damage in daylight. End with the asking price in UGX and where buyers can inspect it.",
      action: ["/post", "Post an ad"],
    },
    {
      href: "/community",
      label: "Engagement",
      body: "Tell us which categories or districts need better coverage. Include an example of what you tried to find and how you searched.",
      action: ["/contact", "Contact support"],
    },
    { href: "/terms", label: "Terms & Conditions" },
    { href: "/terms", label: "Terms of Use" },
    { href: "/privacy", label: "Privacy Policy" },
    {
      href: "/billing",
      label: "Billing Policy",
      body: "Standard ads are free, with up to five active ads per seller. Buyers and sellers arrange payment directly. If you receive an unexpected payment request, contact support with the ad reference before paying.",
      action: ["/terms", "Read the terms"],
    },
    {
      href: "/candidate-privacy",
      label: "Candidate Privacy Policy",
      body: "For a recruitment enquiry, share only your contact details and the role you are interested in. Ask about retention and who will see your application before sending a CV. Use support to request correction or deletion.",
      action: ["/privacy", "Read the privacy policy"],
    },
    {
      href: "/cookies",
      label: "Cookie Policy",
      body: "A session cookie keeps you signed in for up to seven days. Sign out on shared devices. Clearing site cookies in your browser will also remove your local sign-in.",
      action: ["/privacy", "Read the privacy policy"],
    },
    {
      href: "/copyright",
      label: "Copyright Infringement Policy",
      body: "Report an ad that uses your work without permission. Include the listing URL, a link to the original work and details of your ownership or authority to represent the owner.",
      action: ["/contact", "Contact support"],
    },
  ],
  Support: [
    { href: "/help", label: "Help" },
    { href: "/contact", label: "Contact us" },
    {
      href: "/faq",
      label: "FAQ",
      body: "How do I contact a seller? Open an ad and use the contact options shown there.\nWhy is my ad missing? New and edited ads go through review. Check your dashboard for the current status.\nHow long does an ad run? Standard ads expire after 30 days.",
      action: ["/dashboard/listings", "Manage my listings"],
    },
    { href: "/safety", label: "Safety tips" },
    {
      href: "/security",
      label: "Report security vulnerabilities",
      body: "Describe the affected page, what happened and when. Remove passwords, session details and other people’s personal information before sending your report.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/cancellation",
      label: "Contract Cancellation",
      body: "To hide your listings and deactivate your account, select Deactivate in account settings and confirm with your password. For a separate agreement, contact support with its reference.",
      action: ["/settings", "Account settings"],
    },
    {
      href: "/youth",
      label: "Child and youth protection",
      body: "Keep school names, home addresses and children’s photos out of public ads. Ask a trusted adult for help with suspicious messages and report unsafe listings.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/accessibility",
      label: "Accessibility statement",
      body: "Use Tab to move through links and Enter to open one. If something prevents you from using the marketplace, send the page address, device and the step where you got stuck.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/privacy-settings",
      label: "Privacy settings",
      body: "Review your public profile visibility and remove private details from listing descriptions and photos. To request deletion of stored information, contact support.",
      action: ["/profile", "Edit profile"],
    },
    {
      href: "/imprint",
      label: "Imprint",
      body: "Market Access UG is a classifieds marketplace for Uganda. For site administration, ownership or publication enquiries, include the relevant page address when contacting support.",
      action: ["/contact", "Contact support"],
    },
  ],
  "For companies": [
    { href: "/post", label: "Post an Ad" },
    { href: "/businesses", label: "Overview of company pages" },
    { href: "/categories/property", label: "Real Estate Classifieds" },
    {
      href: "/pro",
      label: "PRO Infopoint",
      body: "Start with a business profile. Add a clear description of your services and location, then choose whether your profile should appear in the public directory.",
      action: ["/profile", "Manage profile"],
    },
    {
      href: "/packages",
      label: "PRO packages for businesses",
      body: "Standard accounts can run five active ads. For larger inventories, send your category, number of listings and preferred duration to support to ask about availability and pricing.",
      action: ["/contact", "Contact support"],
    },
    {
      href: "/advertising",
      label: "Advertising on classified ads",
      body: "For a featured placement enquiry, include your listing link, target district and preferred dates. Ask support to confirm the price and placement before committing.",
      action: ["/contact", "Contact support"],
    },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/register", label: "Register" },
  ],
  "Social media": [
    {
      href: "/share-facebook",
      label: "Facebook",
      body: "Open the listing you want to share and copy its address. Paste it into a Facebook post and check the preview before publishing.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-youtube",
      label: "YouTube",
      body: "Add the listing address to your video description and mention the item’s condition and price in the video.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-instagram",
      label: "Instagram",
      body: "Copy the ad address and add it to a story using the link sticker. Use a photo you have permission to share.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-threads",
      label: "Threads",
      body: "Paste the listing address into a new thread with a short description, price and district.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-pinterest",
      label: "Pinterest",
      body: "Create a Pin with your own product photo and use the listing address as its destination.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-tiktok",
      label: "TikTok",
      body: "Show the item in use and include the listing title and district in your caption so buyers can find it.",
      action: ["/listings", "Find an ad"],
    },
    {
      href: "/share-twitter",
      label: "X (Twitter)",
      body: "Copy the ad address into a post with the price and district. Check the link before posting.",
      action: ["/listings", "Find an ad"],
    },
  ],
  "Hot links": [
    { href: "/overview", label: "View overview" },
    { href: "/other-categories", label: "Other categories" },
    { href: "/listings", label: "Browse listings" },
    { href: "/listings?sort=new", label: "Latest ads" },
    { href: "/categories", label: "All categories" },
    { href: "/popular-searches", label: "Popular searches" },
    {
      href: "/valuation",
      label: "Car valuation",
      body: "Compare asking prices for the same make, model and year. Check mileage, service history and repair costs before agreeing on a price. An independent inspection can help you estimate those costs.",
      action: ["/categories/vehicles", "Compare vehicles"],
    },
    { href: "/car-makes", label: "Car makes and models" },
    {
      href: "/mobile",
      label: "Mobile Apps",
      body: "On iPhone, open the site in Safari and choose Share, then Add to Home Screen.\nOn Android, open the browser menu and choose Add to Home screen. The shortcut opens the marketplace in your browser.",
      action: ["/", "Open marketplace"],
    },
    {
      href: "/partners",
      label: "Partners",
      body: "For partnership enquiries, describe your organisation, the districts you serve and how you would like to work with Market Access UG.",
      action: ["/contact", "Contact support"],
    },
  ],
};
export const guides = new Map(
  Object.values(groups)
    .flat()
    .filter((item) => item.body)
    .map((item) => [item.href.slice(1), item]),
);
export function Footer({ seller }: { seller: boolean }) {
  return (
    <footer>
      <div className="wrap">
        <div role="navigation" aria-label="Footer" className="footer-columns">
          {Object.entries(groups).map(([name, items]) => (
            <div key={name}>
              <h3>{name}</h3>
              {items.filter(item => seller || item.href !== "/dashboard").map((item) => (
                <a key={item.label} href={item.href}>
                  {item.label}
                </a>
              ))}
              {name === "Hot links" && (
                <div className="mobile-links">
                  <h3>Our apps</h3>
                  {["iPhone", "Android"].map((os) => (
                    <a key={os} href={"/mobile#" + os}>
                      <small>Add to home screen</small>
                      {os}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div id="popular">
          <a href="/popular-searches">
            <strong>Popular searches</strong>
          </a>
          <a href="/other-categories">Other categories</a>
          <a href="/partners">Partners</a>
          {[
            "Apartments",
            "Cars",
            "Sofas",
            "Phones",
            "Laptops",
            "PS5",
            "Wardrobes",
          ].map((q) => (
            <a key={q} href={"/listings?q=" + q}>
              {q}
            </a>
          ))}
          <a href="#top">Back to top ↑</a>
        </div>
        <div className="copyright">
          © {new Date().getFullYear()} Market Access UG
        </div>
      </div>
    </footer>
  );
}

const directories: Record<string, [string, string[][]]> = {
  help: [
    "Help",
    [
      ["How do I post an ad?", "/post"],
      ["Manage my ads", "/dashboard/listings"],
      ["Recover my password", "/forgot"],
      ["Buying safely", "/safety"],
      ["Frequently asked questions", "/faq"],
      ["Contact support", "/contact"],
    ],
  ],
  overview: [
    "View overview",
    Object.values(groups)
      .flat()
      .filter((x) => x.href !== "/overview")
      .map((x) => [x.label, x.href]),
  ],
  "popular-searches": [
    "Popular searches",
    [
      "Apartment",
      "House",
      "Sofa",
      "Car",
      "Kitchen",
      "Dresser",
      "PS5",
      "Wardrobe",
      "Phones",
      "Laptops",
    ].map((q) => [q, "/listings?q=" + q]),
  ],
  "car-makes": [
    "Car makes and models",
    [
      "Toyota Corolla",
      "Toyota Premio",
      "Toyota Harrier",
      "Toyota Hiace",
      "Honda Fit",
      "Nissan X-Trail",
      "Subaru Forester",
      "Mazda Demio",
      "Mitsubishi Pajero",
      "Suzuki Swift",
    ].map((q) => [q, "/listings?category=vehicles&q=" + encodeURIComponent(q)]),
  ],
  "other-categories": ["Other categories", []],
};
export function directory(
  page: string,
  cats: { slug: string; name: string }[],
) {
  if (page === "photo-credits") return {
    title: "Photo credits",
    body: (
      <main className="narrow">
        <h1>Photo credits</h1>
        <p>Local scenes and product photographs come from Wikimedia Commons, Amazon Berkeley Objects and Unsplash. We resized them and converted them to WebP. Each image retains its listed license.</p>
        <p>Photos illustrate marketplace categories and sample ads. People pictured do not endorse the listings.</p>
        {[...photos, ...demoCredits].map(([key, title, author, source, license, terms]) => (
          <section className="panel" key={key}>
            <img loading="lazy" width="140" src={"/catalog/" + key + ".webp"} alt="" />
            <p><a href={source}>{title}</a> by {author} · <a href={terms}>{license}</a></p>
          </section>
        ))}
        <p>Additional product photography from <a href="https://unsplash.com/license">Unsplash</a>. <a href="/catalog/sources.json">Catalog image sources</a></p>
      </main>
    ),
  };
  if (!Object.hasOwn(directories, page)) return;
  const [title, items] = directories[page];
  const rows =
    page === "other-categories"
      ? cats.map((c) => [c.name, "/categories/" + c.slug])
      : items;
  return {
    title,
    body: (
      <main className="narrow">
        <section className="panel">
          <h1>{title}</h1>
          <ul>
            {rows.map(([label, href]) => (
              <li key={label}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
          {page === "car-makes" && (
            <a href="/categories/vehicles">All vehicles</a>
          )}
        </section>
      </main>
    ),
  };
}
