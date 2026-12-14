# inventory-web: Product Requirements

| | |
|---|---|
| Status | Implemented (sessions 1–3); coverage matrix audited |
| Date | 2026-12-14 |
| Backend baseline | `Rizz404/inventory-api` `main` @ `2bf6c2f` (same revision as the live `inventory-api.nexlabs.cloud` container) |
| Companion docs | [`roadmap.md`](./roadmap.md), [`../PRODUCT.md`](../PRODUCT.md) (product context, users, principles), `.impeccable/surfaces/src.md` (visual direction) |

## 1. Problem

The production web client at `https://inventory.nexlabs.cloud` only implements the dashboard, the asset list and the asset detail page. The other ten routes (`categories`, `locations`, `users`, `issues`, `maintenance`, `movements`, `notifications`, `profile`, `scan`, `scan-logs`) render the `Pending` placeholder from `src/components/Pending.tsx`. That placeholder prints the "Loading…" string and never changes, so visitors think the app hangs.

The backend exposes 154 routes under `/api/v1`. The web currently calls 8 of them.

## 2. Goal

Every capability of `inventory-api` that makes sense for a human in a browser is usable from the web, for every role it is allowed for. The data it returns is presented in a way a portfolio visitor understands within a few minutes.

### Success criteria

1. No route renders a placeholder. Loading, empty, error and forbidden states are distinct and honest.
2. Every endpoint in the [coverage matrix](#7-api-coverage-matrix) is marked either **Used** (with the screen that uses it) or **Excluded** (with a reason).
3. Each role (Admin, Staff, Employee) can complete its core jobs end to end on the live site with demo accounts (§4).
4. UI and data switch between `en-US`, `id-ID` and `ja-JP`. Multilingual master data can be created and edited in all three languages.
5. WCAG 2.2 AA on every screen; camera scanning always has a manual alternative.
6. `npm run lint`, `npm test` and `npm run build` pass in CI for every pull request.

### Non-goals

- Public self-registration (`POST /auth/register`). Visitors use demo accounts and Admins create users.
- Web push notifications. The backend only pushes through FCM to mobile tokens, so the web polls.
- Offline mode, geofencing and a heatmap. These are mobile ideas in the backend docs that the API does not support.
- Fixing backend gaps inside this repo. They are listed in §8 as dependencies on `inventory-api`.
- Dark mode (already deferred in the surface brief).

## 3. Constraints from the backend

These shape the design and are verified in the backend source at the baseline revision.

| Constraint | Consequence for the web |
|---|---|
| Every `/api/v1` route needs `X-API-Key`. Production runs with `ENVIRONMENT=production`. | The key stays server-side. The Vite dev proxy and the nginx `location /api/` block in `nginx/default.conf.template` already inject it. No change needed. |
| Access token lives 7 days, refresh token 30 days; no logout or revoke endpoint. | Keep the current in-memory access token and the refresh token in `localStorage`. Logout is client-side only and the UI says so nowhere misleading. |
| Auth endpoints allow 20 failed requests per minute per IP, then 429. | Show a specific "too many attempts" message on login and password reset. |
| `limit` max 100, default 10. Offset lists return `pagination`; cursor lists return `cursor` with `nextCursor`. | Desk tables use offset paging with page numbers. Phone feeds and the notification panel use cursor paging (load more). |
| Unknown `sortBy` values are silently ignored. Sort fields are camelCase. | Each table declares only the sort fields the backend whitelists (see the backend `mapper` files). |
| Validation errors return `error[].field` as the Go struct field name (`AssetTag`), not the JSON key. | A per-form map from Go field to form field, so server errors land on the right input. |
| Create responses for movements, issues, schedules, records and notifications are mapped in `id-ID` regardless of `Accept-Language`. | After create, refetch or invalidate the list instead of rendering the create response directly. |
| Missing translations are auto-filled by the backend a few seconds after create or update (except movement notes). | Forms require only the current UI language; the other two are optional. Show a hint that missing languages are filled automatically. |
| No CORS `ExposeHeaders`. | Same-origin proxy means `Content-Disposition` is readable, but the web still builds its own filename as a fallback. |
| Request body limit 10 MB, including multipart. | Upload batches are split client-side so each request stays under 10 MB. The single Data Matrix upload is capped at 2 MB by Cloudinary. |
| No endpoint generates a Data Matrix image. | The web encodes Data Matrix PNGs itself (bwip-js) and uploads them. |
| No realtime channel. | The unread badge polls `GET /notifications/count?isRead=false`. Pausing on a hidden tab avoids waste. |
| Reset codes are held in memory on the API and SMTP is enabled in production. | Forgot, verify and reset password work, but a code dies if the API restarts. The copy should not promise more. |
| `GET /assets/export/statistics` returns 501. | Excluded until the backend implements it. |

## 4. Users and core jobs

Roles come from the backend. Navigation and actions mirror the backend `AuthorizeRole` matrix (§7), so a role never sees a button the API will reject.

### Admin (desk)

- Maintain master data: hierarchical categories with images, locations with coordinates, users with roles and avatars. All in three languages where the data is translated.
- Register assets one at a time, duplicate an asset ×N, import many from a spreadsheet, attach photos, generate and print Data Matrix labels.
- Watch statistics for every resource and export lists to PDF or Excel.
- Plan maintenance (recurring schedules, pause, stop, auto-complete) and review records and costs.
- Send manual notifications to users. Audit scan logs.

### Staff (phone and desk)

- Run a stock-opname: scan Data Matrix stickers with the camera or type the tag, see the asset label, and log each scan with GPS when allowed.
- Move an asset to a location and/or a person, with notes. Correct or undo a movement.
- Record maintenance work, triage and resolve issue reports with resolution notes.
- Same asset registration and export rights as Admin. No user, category, location or notification administration.

### Employee (phone)

- See the assets assigned to them, their condition and open issues (from `/users/profile/statistics`).
- Report a problem with an asset and follow its status.
- Read and mark notifications. Scan a sticker to look an asset up.
- Edit their own profile, avatar, language and password.

### Portfolio visitor

Logs in with demo accounts for each role. The login screen lists the demo accounts and labels the data as synthetic.

## 5. Functional requirements

IDs are referenced from the roadmap. "Admin/Staff" means the action is visible only to those roles.

### 5.1 Foundations (FND)

- **FND-1 Data layer.** Extend `src/api/resources.ts` and `src/api/types.ts` to cover every **Used** endpoint in §7, including cursor lists, `check/*`, `code/*`, bulk create, uploads (multipart) and exports. Types stay hand-written from the Go `domain/` structs.
- **FND-2 Multipart client.** `request()` accepts `FormData` and does not set `Content-Type` for it. Category multipart sends `translations` as a JSON string field.
- **FND-3 List toolkit.** A reusable data table with server-side search, filters, sort (whitelisted fields only), offset pagination, row selection and a bulk action bar. Filters live in the URL search params like `/assets` already does. A cursor "load more" list for phone feeds.
- **FND-4 Form toolkit.** react-hook-form + zod schemas mirroring backend validation tags. A server-error mapper from Go field names. Entity pickers (asset, user, category, location) backed by search endpoints. Date inputs send `YYYY-MM-DD`.
- **FND-5 Translation editor.** A tabbed `en-US / id-ID / ja-JP` field group used by every multilingual form. Only the current UI language is required. On edit it upserts per `langCode`.
- **FND-6 Downloads.** One helper for export endpoints: POST the body, check `Content-Type` (a JSON error comes back instead of a file on failure), take the filename from `Content-Disposition` or build `<prefix>_<timestamp>.<ext>`, and save the blob.
- **FND-7 Uploads.** Image picker with preview, type and size checks (5 MB avatar, 10 MB others, 2 MB single Data Matrix) and batching so each request stays under 10 MB.
- **FND-8 Confirmations and bulk delete.** Destructive actions confirm with the item count. Bulk delete reports `deletedIds` versus `requestedIds`.
- **FND-9 States.** Replace `Pending` with real screens. Distinct loading (skeleton), empty (with the next action), error (with retry) and forbidden states. 429 and 403 get specific copy.
- **FND-10 Charts.** One lightweight chart library (Recharts) wrapped in themed components: trend line, breakdown bar, donut. Every chart has a text or table equivalent for screen readers.
- **FND-11 Maps.** Leaflet with OpenStreetMap tiles, lazy-loaded only on screens that need it. Read-only pins and a click-to-set coordinate picker.
- **FND-12 Data Matrix.** bwip-js encoder for PNGs and zxing-wasm decoder for the camera, both lazy-loaded. Manual tag input is always available.
- **FND-13 Spreadsheet import.** Parse CSV and XLSX (SheetJS), map columns to payload fields, validate every row against the zod schema, preview errors, then send in chunks of 100 to the `/bulk` endpoint. Offer a downloadable template per resource.

### 5.2 Authentication and profile (AUTH, PROF)

- **AUTH-1** Login by email and password (exists). Add 429 handling and a demo account panel. The panel reads its accounts from build-time config (`VITE_DEMO_ACCOUNTS`, emails only, no passwords in the bundle unless the accounts are intentionally public) and stays hidden while the config is empty, so it can ship before the backend seeds the Staff and Employee demo users.
- **AUTH-2** Forgot password flow: email → 6-digit code (`verify-reset-code`) → new password (min 8). Linked from login.
- **AUTH-3** Session restore and refresh (exists). Logout clears tokens.
- **PROF-1** View and edit own profile, including avatar upload and preferred language. `role` and `isActive` are read-only.
- **PROF-2** Change own password (old + new).
- **PROF-3** Personal statistics: my assets (count, value, condition, list), my issue reports (by status and priority, recent, average resolution days), account summary.

### 5.3 Dashboard (DASH)

- **DASH-1** Admin/Staff: keep the current tiles and lists. Add links into filtered lists and the "needs attention" data from schedule `overdueSchedule` and `upcomingSchedule`.
- **DASH-2** Employee: dashboard built from personal statistics and own notifications instead of global statistics.
- **DASH-3** Notification unread badge in the top bar, polled.

### 5.4 Assets (AST)

- **AST-1** List (exists). Add filters for category, location, assignee, brand and model; whitelisted sort; row selection; bulk delete; export (PDF/Excel, optional Data Matrix images in PDF); print Data Matrix label sheet (`/assets/export/datamatrix`) for the current filter.
- **AST-2** Create and edit form. Suggest a tag via `generate-tag`, check tag and serial uniqueness live (`check/tag`, `check/serial`), pick category, location and assignee, set status and condition. Generate the Data Matrix PNG client-side and upload it with the asset. On category change the form requires a new tag and a new Data Matrix image (backend rule).
- **AST-3** Photos. Choose from the template image gallery (`GET /assets/images`, cursor) or upload new template images. Add photos to existing assets (`upload/bulk-images`) and remove them (`delete/bulk-images`).
- **AST-4** Duplicate ×N. Pick a source asset and a quantity (1–100): `generate-bulk-tags` → encode and `upload/bulk-datamatrix` → `POST /assets/bulk`. Partial failures are reported per tag.
- **AST-5** Spreadsheet import via FND-13 to `POST /assets/bulk`.
- **AST-6** Detail page (exists). Add edit, delete, scan history (`/scan-logs/asset/:id`), maintenance schedules and records for the asset, issue reports for the asset, and actions: move, report issue, schedule maintenance, record maintenance.
- **AST-7** Asset statistics page: status, condition, category, location, assignment, value, warranty and creation trend.
- **AST-8** Employee view: "My assets" filtered by `assignedTo=<me>`. This is a UI filter, not a security boundary (§8).

### 5.5 Scan and scan logs (SCAN, LOG)

- **SCAN-1** Camera scanner (FND-12) and manual input. Look up with `GET /assets/tag/:tag`. Result states: found, not found, invalid value.
- **SCAN-2** Log every scan with `POST /scan-logs`: method, result derived from the lookup, and GPS coordinates if the user allowed location.
- **SCAN-3** Result card renders the asset as a thermal label with quick actions per role (open, move, report issue, record maintenance).
- **SCAN-4** Stock-opname session: a running list of the tags scanned in the current session, with found and missing counts. Scans are queued and sent in batches with `POST /scan-logs/bulk`, so a weak connection does not lose them.
- **LOG-1** Admin: scan log list with filters (method, result, scanner, asset, date range, has coordinates), sort, bulk delete, export.
- **LOG-2** Scan statistics: by method, by result, trend, top scanners, success rate. A map of scans that have coordinates.

### 5.6 Movements (MOV)

- **MOV-1** List with filters (asset, from/to location, from/to user, mover, date range), export, bulk delete. Rows render as waybill routing strips (FROM → TO).
- **MOV-2** Create movement: asset, destination location and/or user, notes in up to three languages. Validation: at least one destination, not the same as the current one.
- **MOV-3** Edit the latest movement of an asset (destination and notes). Delete explains that the asset's location and holder are reverted.
- **MOV-4** Movement statistics: by type, by location (in/out/net), most active asset, location and user, trend.

### 5.7 Maintenance (MNT)

- **MNT-1** Schedules list with filters (asset, type, state, creator, date range), export and bulk delete. Upcoming and overdue views.
- **MNT-2** Schedule form: asset, type, one-off or recurring (interval value and unit), next date, time, auto-complete, estimated cost, title and description in three languages.
- **MNT-3** Schedule state controls: pause, resume, stop, complete (`PATCH state`).
- **MNT-4** Records list with filters (asset, schedule, performer, vendor, date range), export and bulk delete.
- **MNT-5** Record form: optional schedule (must belong to the same asset), dates, duration, performer user or vendor, result, actual cost, title and notes in three languages. The UI states that saving a record does not complete or advance the schedule.
- **MNT-6** Maintenance statistics: schedules by type and state, upcoming and overdue; records cost totals, monthly trend, by vendor and performer.

### 5.8 Issue reports (ISS)

- **ISS-1** List for everyone, with filters (asset, reporter, resolver, type, priority, status, resolved, date range). Employees default to "reported by me".
- **ISS-2** Report an issue (all roles): asset, free-text type with suggestions from existing types, priority, title and description.
- **ISS-3** Admin/Staff triage: change status and priority, add resolution notes. Resolver and resolved date come from the backend.
- **ISS-4** Export and bulk delete (Admin/Staff).
- **ISS-5** Issue statistics: by priority, status and type, average resolution time, critical unresolved count.

### 5.9 Notifications (NTF)

- **NTF-1** Notification center (cursor list) for the current user, with filters for type, priority and read state. Mark selected as read or unread. "Mark all read" sends every unread ID in batches.
- **NTF-2** Deep links from `relatedEntityType` / `relatedEntityId` to the asset, movement, issue, schedule, record, category or location.
- **NTF-3** Admin: send a notification to a user (type, priority, expiry, translated title and message), edit, delete, bulk delete, and view notifications of a chosen user.
- **NTF-4** Admin/Staff: global notification statistics.

### 5.10 Master data (CAT, LOC, USR)

- **CAT-1** Category tree and list with search, filters (`parentId`, `hasParent`), sort, bulk delete.
- **CAT-2** Category form: parent, code (uniqueness check), image upload or removal, name and description in three languages.
- **CAT-3** Category statistics: hierarchy, creation trend.
- **CAT-4** Spreadsheet import to `POST /categories/bulk`.
- **LOC-1** Location list with search, sort and bulk delete, plus a map of locations with coordinates.
- **LOC-2** Location form: code (uniqueness check), building, floor, coordinates via map picker, name in three languages.
- **LOC-3** Location statistics: by building and floor, geographic coverage, trend.
- **LOC-4** Spreadsheet import to `POST /locations/bulk`.
- **USR-1** User list with search, filters (role, active, employee ID), sort, bulk delete, export (Admin/Staff can export).
- **USR-2** User form (Admin): name, email, full name, role, employee ID, language, active, phone, avatar. Live checks for name and email (`check/name`, `check/email`).
- **USR-3** Admin password reset for a user. The backend still requires an `oldPassword` field it ignores; the client sends a placeholder until the backend fix lands (§8).
- **USR-4** User statistics: by role and status, registration trend.
- **USR-5** Spreadsheet import to `POST /users/bulk`.
- **USR-6** User detail page (Admin/Staff): profile summary plus activity tabs: scans (`/scan-logs/user/:userId`), movements moved by or to the user (`/asset-movements?movedBy=` / `toUserId=`), issues reported (`/issue-reports?reportedBy=`) and assets held (`/assets?assignedTo=`).

### 5.11 Shared

- **I18N-1** Every new string lives in `src/i18n/{en,id,ja}.ts`. Enum values (status, condition, priority, type…) are translated in the UI.
- **A11Y-1** Keyboard-operable tables, dialogs and pickers; visible focus; labelled charts; reduced motion respected.
- **RESP-1** Desk screens collapse to cards on phones. Scan, issue report and notifications are designed phone-first.

## 6. Technical decisions

| Area | Decision |
|---|---|
| Stack | Unchanged: Vite, React 19, TypeScript, TanStack Router and Query, react-hook-form, zod, i18next, Tailwind 4. |
| New dependencies | `bwip-js` 4 (Data Matrix encode, MIT), `zxing-wasm` 3 reader build with the `.wasm` self-hosted (MIT), `leaflet` 1.9 with a small in-house wrapper (BSD-2; `react-leaflet` was dropped because its Hippocratic licence is not OSI-approved), `recharts` 3 (MIT), SheetJS `xlsx` 0.20.3 vendored in `vendor/` and installed with `file:` (Apache-2.0; the npm registry stops at 0.18.5 and npm 12 refuses remote tarballs). All lazy-loaded; see [`bundle.md`](./bundle.md). |
| API key | Stays in the nginx proxy and Vite dev proxy. Never `VITE_`-prefixed. |
| Query keys | `[resource, kind, params]`, e.g. `['assets', 'list', search]`. Mutations invalidate the resource and any related statistics. |
| Role gating | `requireRole` in `beforeLoad` and `can()` for actions, both driven by one permission table that mirrors §7. |
| Tests | Vitest unit tests for the API client, payload mappers, server-error mapping, spreadsheet row validation and permission table. End-to-end tests only with explicit approval. |

## 7. API coverage matrix

Legend: **Roles** follow the backend middleware (`any` = any signed-in user). **Req** = requirement ID that uses the endpoint. **Status**: ✅ used, ⬜ planned, ❌ excluded. Updated in the pull request that ships each endpoint.

### Auth

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `POST /auth/login` | public | AUTH-1 | ✅ |
| `POST /auth/refresh` | public | AUTH-3 | ✅ |
| `POST /auth/forgot-password` | public | AUTH-2 | ✅ |
| `POST /auth/verify-reset-code` | public | AUTH-2 | ✅ |
| `POST /auth/reset-password` | public | AUTH-2 | ✅ |
| `POST /auth/register` | public | — | ❌ product decision: demo accounts only |

### Users

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /users/profile` | any | AUTH-3, PROF-1 | ✅ |
| `PATCH /users/profile` (JSON) | any | PROF-1 | ✅ |
| `PATCH /users/profile` (multipart `avatar`) | any | PROF-1 | ✅ |
| `PATCH /users/profile/password` | any | PROF-2 | ✅ |
| `GET /users/profile/statistics` | any | PROF-3, DASH-2, AST-8 | ✅ |
| `GET /users` | any | USR-1, pickers | ✅ |
| `GET /users/cursor` | any | user picker (infinite) | ❌ the user picker searches `GET /users` (20 matches), which covers it |
| `GET /users/count` | any | USR-1 tab counts | ✅ |
| `GET /users/statistics` | any | USR-4 | ✅ |
| `GET /users/:id` | any | USR-2, USR-6 | ✅ |
| `GET /users/name/:name`, `GET /users/email/:email` | any | USR-2 (duplicate hint) | ❌ redundant: `check/name` and `check/email` give the duplicate hint |
| `GET /users/check/name/:name`, `/check/email/:email`, `/check/:id` | any | USR-2 | ✅ |
| `POST /users` (JSON or multipart) | Admin | USR-2 | ✅ |
| `POST /users/bulk` | Admin | USR-5 | ✅ |
| `PATCH /users/:id` | Admin | USR-2 | ✅ |
| `PATCH /users/:id/password` | Admin | USR-3 | ✅ |
| `DELETE /users/:id`, `POST /users/bulk-delete` | Admin | USR-1 | ✅ |
| `POST /users/export/list` | Admin, Staff | USR-1 | ✅ |

### Categories and locations

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /categories` | any | CAT-1, filter options | ✅ |
| `GET /categories/:id` | any | pickers | ✅ |
| `GET /categories/cursor`, `/count` | any | — | ❌ no phone feed for categories; offset list and statistics give totals |
| `GET /categories/statistics` | any | CAT-3 | ✅ |
| `GET /categories/check/code/:code` | any | CAT-2 | ✅ |
| `GET /categories/code/:code`, `/check/:id` | any | — | ❌ redundant with `check/code` and `GET /categories/:id` |
| `POST /categories` (JSON or multipart `image`), `PATCH /categories/:id` | Admin | CAT-2 | ✅ |
| `POST /categories/bulk` | Admin | CAT-4 | ✅ |
| `DELETE /categories/:id`, `POST /categories/bulk-delete` | Admin | CAT-1 | ✅ |
| `GET /locations` | any | LOC-1, filter options | ✅ |
| `GET /locations/:id` | any | pickers | ✅ |
| `GET /locations/cursor`, `/count` | any | — | ❌ no phone feed for locations; offset list and statistics give totals |
| `GET /locations/statistics` | any | LOC-3 | ✅ |
| `GET /locations/check/code/:code` | any | LOC-2 | ✅ |
| `GET /locations/code/:code`, `/check/:id` | any | — | ❌ redundant with `check/code` and `GET /locations/:id` |
| `POST /locations`, `PATCH /locations/:id` | Admin | LOC-2 | ✅ |
| `POST /locations/bulk` | Admin | LOC-4 | ✅ |
| `DELETE /locations/:id`, `POST /locations/bulk-delete` | Admin | LOC-1 | ✅ |

### Assets

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /assets` | any | AST-1 | ✅ |
| `GET /assets/:id` | any | AST-6 | ✅ |
| `GET /assets/statistics` | any | DASH-1, AST-7 | ✅ |
| `GET /assets/cursor` | any | asset picker, phone list | ❌ the asset picker searches `GET /assets`; phone lists use offset paging with cards |
| `GET /assets/count` | any | AST-1 tab counts | ✅ |
| `GET /assets/tag/:tag` | any | SCAN-1 | ✅ |
| `GET /assets/check/tag/:tag`, `/check/serial/:serial`, `/check/:id` | any | AST-2 | ✅ |
| `POST /assets/generate-tag` | any | AST-2 | ✅ |
| `POST /assets/generate-bulk-tags` | any | AST-4 | ✅ |
| `GET /assets/images` | any | AST-3 | ✅ |
| `POST /assets`, `PATCH /assets/:id` (JSON) | Admin, Staff | AST-2 | ✅ |
| `POST /assets`, `PATCH /assets/:id` (multipart `dataMatrixImage`) | Admin, Staff | AST-2, category change | ✅ |
| `POST /assets/bulk` | Admin, Staff | AST-4, AST-5 | ✅ |
| `DELETE /assets/:id`, `POST /assets/bulk-delete` | Admin, Staff | AST-1, AST-6 | ✅ |
| `POST /assets/upload/template-images` | Admin, Staff | AST-3 | ✅ |
| `POST /assets/upload/bulk-images`, `POST /assets/delete/bulk-images` | Admin, Staff | AST-3 | ✅ |
| `POST /assets/upload/bulk-datamatrix`, `POST /assets/delete/bulk-datamatrix` | Admin, Staff | AST-4 | ✅ / ❌ upload used by the duplicate wizard; delete excluded because deleting an asset already removes its image |
| `POST /assets/export/list` | Admin, Staff | AST-1 | ✅ |
| `POST /assets/export/datamatrix` | Admin, Staff | AST-1 | ✅ |
| `GET /assets/export/statistics` | Admin, Staff | — | ❌ backend returns 501 |

### Scan logs

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `POST /scan-logs` | any | SCAN-2 | ✅ |
| `POST /scan-logs/bulk` | any | SCAN-4 | ✅ |
| `GET /scan-logs` | any | LOG-1 | ✅ |
| `GET /scan-logs/cursor`, `/count`, `/:id`, `/check/:id` | any | LOG-1 | ❌ the scan log is an Admin desk table (offset); a single log has no detail beyond its row |
| `GET /scan-logs/statistics` | any | LOG-2 | ✅ |
| `GET /scan-logs/asset/:assetId` | any | AST-6 | ✅ |
| `GET /scan-logs/user/:userId` | any | USR-6 | ✅ |
| `DELETE /scan-logs/:id`, `POST /scan-logs/bulk-delete` | Admin | LOG-1 | ✅ |
| `POST /scan-logs/export/list` | Admin, Staff | LOG-1 | ✅ |

### Asset movements

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /asset-movements/asset/:assetId` | any | AST-6 | ✅ |
| `GET /asset-movements/statistics` | any | DASH-1, MOV-4 | ✅ |
| `GET /asset-movements` | any | MOV-1 | ✅ |
| `GET /asset-movements/cursor`, `/count`, `/:id`, `/check/:id` | any | MOV-1, MOV-3 | ✅ / ❌ `/:id` loads the edit form (MOV-3); cursor, count and check add nothing to the offset list |
| `POST /asset-movements` | Admin, Staff | MOV-2 | ✅ |
| `POST /asset-movements/bulk` | Admin, Staff | MOV-2 (move many assets to one place) | ✅ |
| `PATCH /asset-movements/:id` | Admin, Staff | MOV-3 | ✅ |
| `DELETE /asset-movements/:id`, `POST /asset-movements/bulk-delete` | Admin, Staff | MOV-3, MOV-1 | ✅ |
| `POST /asset-movements/export/list` | Admin, Staff | MOV-1 | ✅ |

### Maintenance

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /maintenance/schedules/statistics` | any | DASH-1, MNT-6 | ✅ |
| `GET /maintenance/schedules`, `/count` | any | MNT-1 | ✅ |
| `GET /maintenance/schedules/cursor`, `/:id`, `/check/:id` | any | MNT-1, MNT-2 | ✅ / ❌ `/:id` loads the edit form; cursor and check unused |
| `POST /maintenance/schedules`, `PATCH /maintenance/schedules/:id` | Admin, Staff | MNT-2, MNT-3 | ✅ |
| `POST /maintenance/schedules/bulk` | Admin, Staff | MNT-2 (same plan for many assets) | ✅ |
| `DELETE /maintenance/schedules/:id`, `POST /maintenance/schedules/bulk-delete` | Admin, Staff | MNT-1 | ✅ |
| `POST /maintenance/schedules/export/list` | Admin, Staff | MNT-1 | ✅ |
| `GET /maintenance/records`, `/count` | any | MNT-4 | ✅ |
| `GET /maintenance/records/cursor`, `/:id`, `/check/:id` | any | MNT-4, MNT-5 | ✅ / ❌ `/:id` loads the edit form; cursor and check unused |
| `GET /maintenance/records/statistics` | any | MNT-6 | ✅ |
| `POST /maintenance/records`, `PATCH /maintenance/records/:id` | Admin, Staff | MNT-5 | ✅ |
| `POST /maintenance/records/bulk` | Admin, Staff | MNT-5 (spreadsheet import) | ✅ |
| `DELETE /maintenance/records/:id`, `POST /maintenance/records/bulk-delete` | Admin, Staff | MNT-4 | ✅ |
| `POST /maintenance/records/export/list` | Admin, Staff | MNT-4 | ✅ |

### Issue reports

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /issue-reports` | any | DASH-1, ISS-1 | ✅ |
| `GET /issue-reports/statistics` | any | DASH-1, ISS-5 | ✅ |
| `GET /issue-reports/count`, `/:id` | any | ISS-1 (facet counts, issue detail) | ✅ |
| `GET /issue-reports/cursor`, `/check/:id` | any | ISS-1 | ❌ issues use the offset list; the detail page uses `/:id` |
| `POST /issue-reports` | any | ISS-2 | ✅ |
| `POST /issue-reports/bulk` | any | ISS-2 (spreadsheet import, Admin/Staff UI only) | ✅ |
| `PATCH /issue-reports/:id` | Admin, Staff | ISS-3 | ✅ |
| `DELETE /issue-reports/:id`, `POST /issue-reports/bulk-delete` | Admin, Staff | ISS-4 | ✅ |
| `POST /issue-reports/export/list` | Admin, Staff | ISS-4 | ✅ |

### Notifications

| Endpoint | Roles | Req | Status |
|---|---|---|---|
| `GET /notifications/cursor` | any (scoped to caller) | NTF-1 | ✅ |
| `GET /notifications`, `/:id`, `/check/:id` | any (scoped to caller; Admin may pass `userId`) | NTF-3 | ✅ / ❌ `/:id` loads the edit form; the notification centre uses the cursor list, so the offset list and check are unused |
| `GET /notifications/count` | any | DASH-3 | ✅ |
| `PATCH /notifications/mark-read`, `/mark-unread` | any | NTF-1 | ✅ |
| `GET /notifications/statistics` | Admin, Staff | NTF-4 | ✅ |
| `POST /notifications`, `POST /notifications/bulk` | Admin | NTF-3 | ✅ |
| `PATCH /notifications/:id`, `DELETE /notifications/:id`, `POST /notifications/bulk-delete` | Admin | NTF-3 | ✅ |

### Outside `/api/v1`

`/livez`, `/readyz`, `/metrics`, `/docs/*`, `/`, `/api`, `GET /api/v1/` are operational endpoints. ❌ Excluded from the UI.

## 8. Backend dependencies

These are gaps in `inventory-api` found at the baseline revision. The web works around them where it can; the fixes belong in the backend repo. None of the web workarounds is a security boundary.

| # | Gap | Web workaround until fixed | Severity |
|---|---|---|---|
| B1 | Employees can read every asset, issue, movement, scan log, schedule, record, user and statistic. Ownership is enforced only for notifications. | Employee screens filter by `assignedTo=<me>` / `reportedBy=<me>` and hide global statistics. | High |
| B2 | User responses expose `fcmToken`, `email` and `phoneNumber` to every role. | Never render `fcmToken`. Hide contact fields from Employees. | High |
| B3 | Demo data can be changed or deleted by any visitor, and only an Admin demo account is seeded. | Out of scope for the web. The backend owner adds Staff and Employee demo users to the seeder and owns any reseed job and its cadence. The web only labels the data as synthetic. | Medium |
| B4 | `PATCH /users/:id/password` requires `oldPassword` but ignores it. | Send a placeholder value. | Low |
| B5 | Create responses are localized in `id-ID` regardless of `Accept-Language`. | Refetch after create. | Low |
| B6 | No logout or token revocation. | Client-side logout. | Medium |
| B7 | `CreateNotificationPayload` has no validation tags; bad input returns 500 or 409. | Strict client-side zod validation. | Low |
| B8 | `GET /assets/export/statistics` returns 501. | Excluded. | Low |
| B9 | Scan-log and movement sub-lists by asset or user return no pagination metadata. | "Load more" while a page comes back full. | Low |
| B10 | Saving a maintenance record does not complete or advance its schedule; only the daily cron does. | UI copy explains it; offer "also complete schedule" as a second explicit `PATCH`. | Low |
| B11 | Employees cannot update their own issue reports (close, reopen, add details). | Employees can only create and follow. | Low |
| B12 | Validation error `field` is the Go struct name, not the JSON key. | Field map per form. | Low |
| B13 | `documentation/api_filtering_sorting_guide.md` is out of date (envelope, sort names, endpoints that do not exist). | Use the code as the source of truth. | Low |
| B14 | `PATCH /users/profile` and `PATCH /users/:id` accept `phoneNumber` but `ToModelUserUpdateMap` never writes it, so phone numbers can only be set on create. | Phone is read-only on edit forms. | Low |
| B15 | Offset and cursor lists omit `data` entirely when empty (`omitempty`), and nil slices inside statistics serialise as `null`. | Treat a missing or null list as empty. | Low |
| B16 | `dateTo` on scan logs, issues and movements compares `<= dateTo 00:00`, so the chosen end day is excluded. | Send the following day. | Low |
| B17 | `generate-tag` and `generate-bulk-tags` derive the next number from the chosen category only, while asset tags are unique globally, so a suggestion can already be taken. | The single form steps forward with `check/tag` until a free tag is found; the duplicate wizard checks every generated tag before uploading. | Low |
| B18 | Clearing optional values on update is inconsistent: empty `purchaseDate`/`warrantyEnd` fail `datetime` validation before the mapper's "clear" branch, and prices/costs (`gt=0`) can never be removed. | Edit forms clear text fields, location, holder, parent, schedule link and performer; dates and amounts can only be changed, not removed. | Low |

## 9. Risks

| Risk | Mitigation |
|---|---|
| Bundle size grows with maps, charts, scanner and spreadsheet libraries. | Route-level code splitting (already on) plus dynamic `import()` for each heavy library. Track build output per session. |
| Camera scanning differs across browsers and needs HTTPS. | zxing-wasm instead of `BarcodeDetector`; manual input always visible; production is already HTTPS. |
| Visitors change demo data mid-demo. | Backend-owned reseed (B3) and clear labelling in the web. |
| Backend drift while the web is built. | The baseline revision is recorded here; re-check the coverage matrix at the start of each session. |
| Cloudinary 2 MB limit for a single Data Matrix image. | Generated PNGs are small; enforce the limit client-side. |

## 10. Decisions on earlier open questions

1. **Demo accounts.** The backend owner will add Staff and Employee demo users to the seeder. The web ships the demo panel behind config (AUTH-1) and fills it in once the accounts exist.
2. **Reseed cadence.** Out of scope: a backend and server concern (B3).
3. **User detail activity.** Yes (USR-6). It reuses list screens that already exist by then, so it costs little and shows how scans, movements and issues tie back to a person.
