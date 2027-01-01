# HTTP contract
GET requests for pages render HTML. GET /media/KEY serves a gated WebP. Form writes use POST /api/ACTION with application/x-www-form-urlencoded fields and the same Origin. Successful writes redirect with 303. Event and upload success returns 204. Validation and access errors return HTML with 400, 401, 403, 404, 429 or 503. Use browser credentials. No bearer admin routes.

| Action | Inputs |
|---|---|
| register | login, name, kind, password, confirm, consent=on |
| login, logout | login and password for login, empty logout |
| forgot, reset | login for forgot, token and matching password and confirm for reset |
| profile | name, bio, location, phone, avatar key, visible and verify checkboxes |
| settings | current, optional password and confirm, alerts and deactivate checkboxes |
| delete-account | Seller members only. Requires current password in current and permanent=on. Deletes the signed-in account and signs out all devices. |
| save | UUID id, title, category, sub, description, price, pricing, condition, district, town, phone, repeated images keys, spec.FIELD, optional intent=draft |
| status | id, status Paused, Pending, Sold or Removed |
| favorite | id and optional remove=on |
| report, event | id and kind from src/core.ts or View, WhatsApp, Telephone |
| support | name, email, subject, message, empty website trap |
| moderate | id, version from updated::text, status, reason |
| report-status, close | report id and status or ticket id |
| role, block, verify | account id with role, block checkbox, or verification status and version |
| category, demo | slug, name, subs, attrs, pos and enabled or demo checkbox |

POST /api/presign?ad=UUID returns JSON with key. Omit ad for an avatar. PUT /api/upload?key=KEY with image/webp bytes, same account, within ten minutes. Upload through the Worker avoids signing untrusted public objects. Browser uploads do not require R2 credentials.

