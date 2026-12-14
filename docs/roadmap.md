# inventory-web: Roadmap

Delivery plan for [`prd.md`](./prd.md). Requirement IDs (`AST-2`, `FND-5`…) refer to the PRD. Backend gaps (`B1`…) refer to PRD §8.

The work is split into **three sessions, ordered from quickest and easiest to slowest and hardest**. Each session is worth shipping on its own, and inside a session the steps are also ordered easiest first.

| Session | Theme | Why it comes here | New dependencies |
|---|---|---|---|
| 1 | Every page shows real data | Read-only lists, deletes, exports and small JSON forms. They copy the pattern `/assets` already uses and fix the "loading forever" problem everywhere. | None |
| 2 | Create and edit everything | Forms, translations and uploads. More code per screen, but still plain React Hook Form and the existing API client. | None |
| 3 | Scanner, labels, charts, maps and imports | Browser hardware, third-party libraries and multi-step flows. Most risk and the most testing. | bwip-js, zxing-wasm, Recharts, Leaflet, SheetJS |

## Working rules

- Each numbered step becomes one pull request (or a few small ones). Every pull request passes CI (`lint`, `test`, `build`) and leaves no screen worse than before.
- Shared building blocks are introduced by the first step that needs them, not built up front.
- Heavy libraries are lazy-loaded on the routes that use them.
- At the start of each session, re-check the API baseline (`inventory-api@2bf6c2f`) and update the PRD coverage matrix if the backend moved.
- Flip ⬜ to ✅ in the PRD coverage matrix in the same pull request that ships the endpoint.

---

## Session 1: Every page shows real data

**Goal:** no route shows a placeholder. Every resource can be browsed, filtered, exported and deleted, and every user can manage their own account.

| # | Step | PRD | Notes |
|---|---|---|---|
| 1.1 | Honest placeholder: `Pending` says "not available yet" and links to the dashboard | FND-9 | A few lines and three strings. Ships first to fix production immediately. |
| 1.2 | Permission table mirroring the backend middleware; `requireRole` and `can()` read from it | §6, §7 | Small, and every later step uses it. |
| 1.3 | Extract a generic data table from `AssetTable` (URL search, filters, whitelisted sort, offset paging, row selection) plus a cursor "load more" list and the skeleton, empty, error and forbidden states | FND-3, FND-9 | `/assets` moves onto it with no visible change. |
| 1.4 | Read-only list pages: locations, categories (flat list with parent column), users | LOC-1, CAT-1, USR-1 | Simple shapes, few filters. |
| 1.5 | Read-only list pages: issues, movements (as routing strips), maintenance schedules and records (two tabs), scan logs | ISS-1, MOV-1, MNT-1, MNT-4, LOG-1 | Employee issue list defaults to "reported by me". |
| 1.6 | Notification center: cursor list, filters, mark read/unread, mark all read; polled unread badge in the top bar | NTF-1, DASH-3 | Only two small write endpoints. |
| 1.7 | Confirm dialog; single delete and bulk delete on every list, gated by role | FND-8 | One component, then wiring. |
| 1.8 | Download helper; export button on assets, users, scan logs, issues, movements, schedules and records; Data Matrix label sheet on assets | FND-6, AST-1 | One helper, then one button per list. |
| 1.9 | Profile: view, edit text fields (JSON), change password, personal statistics; Employee dashboard from personal statistics | PROF-1, PROF-2, PROF-3, DASH-2 | Avatar upload waits for Session 2. |
| 1.10 | Forgot password → verify code → reset password; 429 copy on login; demo account panel behind config | AUTH-1, AUTH-2 | Three small forms. The panel stays hidden until the backend seeds the demo accounts. |
| 1.11 | Asset list: remaining filters (category, location, assignee, brand, model), sort; Employee "My assets" view | AST-1, AST-8 | Filter pickers use plain selects fed by the list endpoints. |

**Exit criteria**

- No route renders the placeholder. The honest placeholder from step 1.1 is live in production before the rest of the session lands.
- Every list, cursor, count, export, delete and bulk-delete endpoint in the coverage matrix is ✅.
- An Employee can log in, see their assets and issues, read and clear notifications, edit their profile, change their password and reset a forgotten password.

## Session 2: Create and edit everything

**Goal:** every create and update endpoint has a form, including multilingual data and image uploads.

| # | Step | PRD | Notes |
|---|---|---|---|
| 2.1 | Form toolkit: zod schemas, Go-field to form-field error mapper, entity pickers (asset, user, category, location), translation editor (`en-US / id-ID / ja-JP` tabs) | FND-4, FND-5 | Built once, reused by every form below. |
| 2.2 | Location form: code check, building, floor, manual latitude and longitude, translated name | LOC-2 | Easiest form: JSON only, one translated field. The map picker comes in Session 3. |
| 2.3 | Issue reports: report form (from the list and asset detail) and the triage panel (status, priority, resolution notes) | ISS-2, ISS-3 | JSON, small. |
| 2.4 | Movements: create (single and many assets to one destination), edit the latest movement, delete with revert explanation | MOV-2, MOV-3 | JSON. Validation mirrors the backend rules. |
| 2.5 | Maintenance schedules: form (one-off and recurring), bulk schedule for many assets, state controls (pause, resume, stop, complete) | MNT-2, MNT-3 | JSON. |
| 2.6 | Maintenance records: form with optional schedule, performer user or vendor, result, cost; optional "also complete schedule" | MNT-5 | JSON. |
| 2.7 | Image upload field with size and type checks and multipart support in `request()` | FND-2, FND-7 | Needed from here on. |
| 2.8 | Category form: parent, code check, image upload or removal, translated name and description | CAT-2 | First multipart form (translations as a JSON string field). |
| 2.9 | Users: create and edit form with avatar and live name/email checks, admin password reset; own avatar on the profile | USR-2, USR-3, PROF-1 | Multipart. |
| 2.10 | Admin notifications: send, edit, delete; view another user's notifications | NTF-3 | JSON. |
| 2.11 | Asset form: tag suggestion, tag and serial checks, pickers, status and condition | AST-2 | Category stays locked on edit until Session 3 can generate the new Data Matrix image the backend requires. |
| 2.12 | Asset photos: template gallery, template upload, attach to and remove from assets | AST-3 | Several upload endpoints, batched under 10 MB. |
| 2.13 | Asset detail: edit, delete, related scan history, issues, schedules and records, action shortcuts (move, report, schedule, record) | AST-6 | Mostly wiring to Session 2 forms. |
| 2.14 | Manual scan: type a tag, look it up, show the result as a thermal label with role-based actions, log the scan | SCAN-1, SCAN-2, SCAN-3 | No camera yet, so no new library. |
| 2.15 | User detail page with activity tabs (scans, movements, issues, held assets) | USR-6 | Reuses Session 1 lists with a fixed filter. |

**Exit criteria**

- Every create, update, check, code-lookup and upload endpoint in the coverage matrix is ✅, except the ones listed in Session 3.
- An Admin can build categories, locations and users in three languages, register an asset with photos, and an Admin or Staff member can move it, schedule and record maintenance, and resolve an issue an Employee reported.

## Session 3: Scanner, labels, charts, maps and imports

**Goal:** the remaining endpoints that need browser hardware, client-side image generation, visualisation or file parsing, followed by the release polish.

| # | Step | PRD | Notes |
|---|---|---|---|
| 3.1 | Add Recharts: themed trend, bar and donut components with a table fallback | FND-10 | Smallest library risk; unlocks the statistics endpoints. |
| 3.2 | Statistics panels for assets, users, categories, locations, scan logs, movements, issues, maintenance and notifications; dashboard links into filtered lists | AST-7, USR-4, CAT-3, LOC-3, LOG-2, MOV-4, ISS-5, MNT-6, NTF-4, DASH-1 | Read-only, many screens but simple. |
| 3.3 | Add Leaflet: location map, coordinate picker in the location form, map of scans with coordinates | FND-11, LOC-1, LOC-2, LOG-2 | |
| 3.4 | Add bwip-js: generate Data Matrix PNGs; upload on asset create; unlock category change on edit (new tag and new image) | FND-12, AST-2 | |
| 3.5 | Duplicate asset ×N wizard: `generate-bulk-tags` → `upload/bulk-datamatrix` → `POST /assets/bulk`, with per-tag error reporting | AST-4 | Depends on 3.4. |
| 3.6 | Add zxing-wasm: camera scanner with torch and permission handling; GPS on scan logs | FND-12, SCAN-1, SCAN-2 | Needs real phones over HTTPS to test. |
| 3.7 | Stock-opname session: running list, found and missing counts, queued `scan-logs/bulk` | SCAN-4 | Depends on 3.6. |
| 3.8 | Add SheetJS: import wizard with templates, column mapping, row validation and chunked upload | FND-13 | |
| 3.9 | Imports for locations, categories, users, assets, maintenance records and issue reports | LOC-4, CAT-4, USR-5, AST-5, MNT-5, ISS-2 | Simplest schema first, assets last. |
| 3.10 | Hardening: WCAG 2.2 AA pass, i18n completeness (id, ja, enum labels, Japanese rendering), phone-width pass, bundle report per route | A11Y-1, I18N-1, RESP-1 | |
| 3.11 | Coverage audit (every row ✅ or ❌ with a reason), design finish review and `DESIGN.md` | §7 | Required by the surface brief. |

**Exit criteria**

- Every statistics, bulk-create and Data Matrix endpoint in the coverage matrix is ✅. The only ❌ rows are the ones the PRD excludes.
- Scanning a printed label on a phone opens the asset and logs the scan with GPS. A 150-row asset sheet imports in two chunks and reports bad rows before sending.
- CI is green, and production is verified with each demo role once the backend has seeded them.

---

## Backend track (inventory-api, outside this repo)

The web works around these until they are fixed (PRD §8). Listed in order of impact on the demo.

| Priority | Item | Unblocks |
|---|---|---|
| 1 | B3 Staff and Employee demo users in the seeder (owner: backend). Reseed cadence is a backend and server concern. | Demo account panel, Session 1 step 1.10 |
| 2 | B1 Employee read scoping for assets, issues, movements, scan logs, maintenance, users and statistics | Removing client-side filtering as the only guard |
| 3 | B2 Strip `fcmToken` (and contact fields for non-Admins) from user responses | Privacy |
| 4 | B6 Logout and refresh-token revocation | Real sign-out |
| 5 | B4, B5, B7, B12 Validation and localisation fixes | Removing web workarounds |
| 6 | B8 Asset statistics export | Re-including `GET /assets/export/statistics` |
| 7 | B10, B11 Maintenance record completes its schedule; reporters can close and reopen their issues | Simpler flows |
| 8 | B13 Refresh `documentation/api_filtering_sorting_guide.md` | Accurate docs |
