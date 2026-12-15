# Public routes
/ includes the search form. /listings accepts q, location, district, town, category slug, sub, min, max, condition, kind, verified, spec.FIELD, sort (relevant, new, low, high) and page. Category links use /categories/slug/subcategory. Prices are whole UGX. Location matches either field exactly ignoring case. Full-text and title search run in PostgreSQL. Twelve results per page.

/listing/UUID exposes approved, unexpired inventory with its own images. Contact clicks are best-effort browser events. /businesses lists public profiles. /business/UUID and /seller/UUID respect opt-in. /login, /register, /forgot and /reset manage access.

/about, /contact, /safety, /terms and /privacy use src/info.tsx. Contact enters the restricted support inbox. Policy drafts need review. The sitemap lists public ads and categories. No invented address, social URLs or customer reviews.

