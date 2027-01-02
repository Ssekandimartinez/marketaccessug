# Deployment runbook
## Cloudinary photo storage

Use wrangler.free.jsonc with the Worker secret CLOUDINARY_URL set to the
Cloudinary API environment variable value (cloudinary://API_KEY:API_SECRET@CLOUD_NAME).
Use the default global API endpoint. Never include the value in public assets,
source control or logs. The ChatGPT connection is separate from this credential.

New upload tickets use the cld- prefix when configured. The Worker signs
authenticated WebP uploads and proxies delivery after the normal permission
check. Older keys keep their original storage path. Verify with a controlled
seller upload, signed-out access before and after publication, and deletion.
Keep the secret configured for as long as any Cloudinary photos remain.
Monitor credits including bandwidth in Cloudinary. Switching providers does
not reclaim Neon storage or clean up abandoned uploads.

## Photo capacity

Apply db/014.sql once as migration owner after db/004.sql during low traffic.
It initializes the byte counter from existing photos and serializes quota
updates, including cascading deletes. Use ordinary inserts and deletes for
maintenance. TRUNCATE bypasses the counter. Check usage as the owner with
`select used_bytes, 200000000-used_bytes as remaining_bytes from photo_usage`.
Plan the storage switch before 160 MB or sooner if total database space is low.
The counter excludes database overhead, other tables and bucket objects.

Keep using wrangler.free.jsonc until R2 billing is approved and the private
bucket is provisioned. Then deploy wrangler.jsonc and verify both an old photo
and a new upload. New uploads go to R2 and missing keys fall back to Neon after
authorization. Existing photos stay in Neon. Keep the binding on rollback once
bucket uploads exist or those photos will become inaccessible.

## Current hosted site

For EgoSMS, complete identity verification under Settings → API Settings at https://comms.egosms.co/. Store the API username and API password as Cloudflare Worker secrets `EGOSMS_USERNAME` and `EGOSMS_PASSWORD`. Optionally set `EGOSMS_SENDER_ID` to an approved sender. Otherwise the provider uses its default. When both providers are configured, EgoSMS takes precedence. A failed request is never retried through another gateway. Check SMS credit and verify receipt on a phone you control before announcing availability.

For SMS recovery, use a live Africa’s Talking application enabled for Uganda. Set `AT_USERNAME` to the application username and `AT_API_KEY` to its production key in Cloudflare Worker secrets. Configure `AT_SENDER_ID` if required by your provider route, using an approved sender. Set spending limits with the provider and test with a registered phone account you control. Check the delivery report and open the link on the phone. Provider acceptance alone does not confirm delivery. Remove `AT_API_KEY` to disable this integration. Without any configured phone gateway, phone users are directed to support.

For Gmail recovery, configure the Worker secrets `GMAIL_USER` (full Gmail address) and `GMAIL_APP_PASSWORD` (dedicated Google app password). Keep 2-Step Verification enabled. The Worker uses TLS on smtp.gmail.com port 465. Gmail takes precedence over Resend when both Gmail secrets are present. Remove the app password secret to disable this delivery method. Use a controlled account to verify delivery and one-time reset before announcing availability. Without an SMS gateway, phone users should contact support.

https://market-access-ug.marketaccessug.workers.dev runs on the market-access-ug Worker with Neon project summer-water-23020168. For this site use `wrangler.free.jsonc`. The default configuration below targets a separate R2 setup. Do not use the default configuration when updating the live site.

The hosted database uses migrations 001 through 004 and the market_runtime role with docs/runtime-grants.sql. DATABASE_URL is a Worker secret. Hosted passwords use salted SHA-256 pre-hashing and pgcrypto bcrypt. Local tests use PBKDF2. Keep pgcrypto installed. Private images use media_files with a 200 MB application threshold. Monitor Neon storage and transfer, including unattached uploads. The assistant uses the Workers AI binding AI with public guides as a fallback. Verify that POST /api/assistant returns generated=true after deployment.

Run `node_modules/.bin/wrangler deploy --config wrangler.free.jsonc --dry-run` to check a release. For an authorized update, authenticate to the correct account and omit --dry-run. Verify HTTPS, registration, login and private image access after propagation.

For the hosted catalog, apply migrations 005 through 011 in order after provisioning the preview data and runtime role. Skip migrations already applied. Migrations 008 and 009 store public reviews and private testing feedback. Migration 010 keeps demo reviews separate. Migration 011 stores simulated promotions. Deploy the Worker after the tables and grants are in place.

New accounts require an eight-digit code sent to the login address or number. Gmail or Resend enables email signup. Phone signup requires a configured SMS provider. Password reset webhooks are excluded from signup. Test delivery using an account you control. Existing accounts keep their sign-in method. Local development uses a test code displayed on the registration form.

With demo mode on, the Promotions dashboard offers test checkout for active ads. No payments are accepted. Turning demo mode off hides trial placements and closes checkout. Confirm the owner's user ID independently before granting administrator privileges.

### Demo catalog

The hosted database already contains the demo catalog. For a fresh database only, after migrations 001 through 004, pass the JSON array returned by `select slug,subs from categories where enabled order by pos,name` to `node --import tsx db/catalog.ts` on stdin. Apply the generated SQL, then db/005.sql with the market_runtime role present. Keep CATALOG enabled in the Worker. Use Admin > Platform Settings to show or hide the catalog. Admin > Demo listings supports search and individual visibility. The demo records are separate from ads and seller metrics.

Run `node --import tsx tests/catalog-counts.ts` for isolated catalog and permissions tests. Set CATALOG_URL to the site origin before running `node --import tsx tests/catalog.ts` for live browser checks.

## Alternative configuration with R2
No deployment, provider resource creation, quota alert, custom domain, GitHub publish or paid upgrade is implied by build success. Use an isolated staging environment first. All commands should run from D: with the paths used by market.ps1. Keep secrets out of command lines, source, Git and chat.

1. Confirm account ownership, free quotas and approval for any overage risk. See architecture.md. Do not activate R2 billing, a domain, paid compute or outbound messaging without owner approval. Configure provider usage alerts where offered. Review requests, CPU, Neon compute, storage, egress and R2 operation classes daily. At 80 percent suspend new uploads or close staging, investigate spikes and wait for quota reset. Do not rely on alerts as a spending cap.
2. In [Neon Console](https://console.neon.tech/) select a dedicated free project and isolated development branch. Use SQL Editor as the migration owner to apply db/001.sql, db/002.sql and db/003.sql in order, skipping migrations already applied. Messaging requires SELECT and INSERT on listing_messages, UPDATE on its read_at column and USAGE on listing_messages_id_seq. Create a separate runtime role with schema usage, SELECT and needed inserts and updates, delete only for tokens and favorites, no schema changes, no audit modification or truncation. Use Connect to obtain the runtime role connection string with TLS. Store as DATABASE_URL through the Cloudflare secret prompt. The Worker uses Neon HTTP.
3. In [Cloudflare Dashboard](https://dash.cloudflare.com/) select Workers & Pages and R2. After cost approval provision a private Standard bucket and match the MEDIA binding in wrangler.jsonc. Leave public access off. No S3 API key is needed. Set up a workers.dev subdomain. Obtain scoped Wrangler access via login, or a narrowly scoped Cloudflare API token from My Profile for CI. Never use the global API key.
4. For email recovery, set Worker secrets `RESEND_API_KEY` (sending only, restricted to the verified domain) and `RECOVERY_FROM` (bare sender address). Disable click tracking so the link fragment reaches the browser unchanged. Test with an account you control. For phone recovery, optionally configure an authorized HTTPS gateway using `RECOVERY_URL` and `RECOVERY_TOKEN`. It receives POST JSON with login and link plus bearer authorization. It also handles email when Resend is absent. Redact tokens from logs. Without a configured channel the recovery page directs users to support.
5. Run the checks in README. In a protected staging account, run the local Wrangler CLI from node_modules/.bin with login, then secret put DATABASE_URL, secret put RECOVERY_URL and secret put RECOVERY_TOKEN. Enter values only when prompted. Confirm the target Worker and branch. Use wrangler deploy only after authorization. Restrict staging access until launch gates pass.
6. Visit the returned workers.dev URL and verify category seeds from Neon, register isolated test accounts and confirm the exact UUID of the intended administrator by trusted means. In SQL Editor use UPDATE users SET role='super' WHERE id = 'confirmed-uuid' RETURNING id and require a single matching row. Check login, role gates, upload round trip, draft, approval, search, profile privacy, recovery, expiry and server logs. Measure request CPU and database egress. Stop rollout on errors or excessive cost. Rehearse restore before using real data.
7. Keep versioned, encrypted PostgreSQL dumps and private bucket backups under approved access and retention rules. Restore to a separate branch and bucket, verify media references and compare counts. Roll back Worker versions only with compatible schemas. Use a reviewed forward migration for incompatible changes.
8. Supply official business email, phone, optional address, genuine social links, domain if desired and approved ownership details. Obtain Ugandan legal review of privacy and terms, verification procedures, processor locations, complaints and retention. Resolve security.md gates. Supply a private GitHub target and authorized access before pushing. Never publish the data or .work folders.

Apply db/013.sql in a single transaction after migration 012 and before releasing seller account deletion. It grants market_runtime access to the deletion function without granting general table deletion privileges.

Apply db/015.sql as the table owner in one transaction to remove automatic expiry for new approvals and currently active ads. Previously expired ads stay offline.
