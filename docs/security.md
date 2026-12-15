# Controls and review
Passwords use Web Crypto PBKDF2-SHA256 with per-password random salts and 600,000 iterations. Session identifiers use 256 random bits, SHA-256 storage, seven-day expiry and HttpOnly SameSite=Lax cookies, Secure outside local mode. Sign-out revokes all sessions. Recovery uses a one-use hashed token with a 15-minute lifetime and fragment-only link. The development console is sensitive.

Writes require same-origin Origin. Rate counters use the Cloudflare connecting IP and action group. Local requests share a quota. Do not expose the local adapter. Queries use Drizzle parameters, whitelisted columns and explicit role gates. React escapes seller text. Private data uses no-store. Review CSP, approved hostnames, logs and connected providers before production.

Upload tickets are owner-bound, limited to 80 per day per account and expire in ten minutes. The Worker limits bodies and checks WebP container, frame signature and dimensions. Browser conversion reduces dimensions and strips metadata. Header validation does not fully decode adversarial uploads. Media stays private behind a permission-checked route. Replacing photos removes public access to unused keys. Physical deletion is a separate retention task.

## Before public signup
- Verify mailbox or phone ownership and protect account recovery from unverified identifier claims. Current registration accepts a syntactically valid login without proving possession. Staff verification is a separate manual process.
- Review custom authentication, staff MFA, brute-force resistance, concurrency, account recovery delivery and actual Worker CPU limits. Never lower password cost to pass a free-tier limit.
- Confirm abuse response, backups, orphan cleanup, data minimization, identity checks, retention and legal obligations. Rate limits and contact honeypot alone do not defeat distributed abuse.
- Keep R2 private and review a full server-side image decode or independent inspection before opening unrestricted uploads. Review first-party JS, upload authorization, webhook security and least privilege. Run dependency and independent security reviews before launch.

