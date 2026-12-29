# Market Access UG
A server-rendered classifieds marketplace. No checkout, real seller seeds, paid promotions or production credentials are included. The local installation is for development. Read [deployment gates](docs/deployment.md) before inviting sellers.

## Windows on D:
From PowerShell in D:\MARKET ACCESS UG use Node 22.22 or compatible supported LTS and npm. The workspace already has dependencies. On a fresh clone run the install task first. The helper redirects temporary data, browser downloads, Wrangler configuration and npm cache to .work on D:. Installed system tools can still reside elsewhere.

```powershell
.\market.ps1 install
.\market.ps1 dev
```

Open http://127.0.0.1:4173 and register. To test moderation, create a separate local admin account and stop the server before running the admin task. Enter that account's normalized login, restart dev and open /admin. Never run two processes against the same local database.

```powershell
.\market.ps1 admin
.\market.ps1 check
.\market.ps1 lint
.\market.ps1 test
.\market.ps1 browser
.\market.ps1 runtime
.\market.ps1 build
```

The build is a Wrangler dry run. Console recovery links are restricted to the local server. Local data persists under data, tests use isolated .work folders. Both are excluded from Git. No remote is configured.

## Guide
- [Architecture and service limits](docs/architecture.md)
- [Homepage](docs/homepage-design.md) and [routes](docs/public-pages.md)
- [Seller](docs/seller-dashboard.md) and [admin](docs/admin-dashboard.md)
- [PostgreSQL](docs/database.md), [HTTP interface](docs/api.md), [security](docs/security.md)
- [Image register](docs/image-licensing.md)
- [QA](docs/testing.md) and [deployment](docs/deployment.md)

# marketaccessug
