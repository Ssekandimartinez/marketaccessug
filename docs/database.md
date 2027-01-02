# Database
db/001.sql creates a fresh schema and seeds twelve categories in one transaction. Run once per empty database. Local PGlite uses data/db on first boot. Add numbered migrations for changes to existing installations. Back up and test on a separate branch before applying.

users holds private credentials plus optional public fields. tokens stores session and recovery digests. limits tracks temporary quotas. categories holds typed arrays of subcategories and attribute names. ads stores ordered image keys and JSONB values. media records upload ownership. favorites is unique per buyer and ad. events holds contact and view metrics. notices, audit, reports, settings and messages support operations.

inventory derives Expired without a cron. live excludes disabled categories and suspended owners. Approval claims one of five unique owner slots with no automatic expiry. A conflicting concurrent approval must be retried. Expired slots are reclaimed as paused when another ad is approved. Sponsored defaults off. Examples are static and gated by settings.demo.

For maintenance, remove expired tokens and limits periodically. Review unattached uploads older than a day against both users.avatar and ads.images. During a write freeze remove only confirmed unreferenced objects, then remove their media records. Soft-deleted ads and audit retention require an approved retention policy. Do not purge evidence from an open report.

