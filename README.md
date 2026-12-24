# Fiskalis

Full-stack Next.js app (frontend + API) backed by PostgreSQL and S3-compatible object storage, deployed on Railway.

Fiskalis collects documents; it doesn't prepare tax returns. Clients log in with a code sent by e-mail, answer the registration questions, photograph the documents on their checklist and send them to an advisor, who prepares the return in their own software.

**Stack:** Next.js 16 (App Router, TypeScript, Tailwind) · Drizzle ORM + drizzle-kit (schema & migrations) · `pg` · Zod (validation) · AWS SDK v3 (S3-compatible storage)

## Project structure

```
src/
├── app/                         # Next.js App Router (UI + HTTP layer)
│   ├── page.tsx
│   └── api/                     # Route handlers = "routes/controllers"
│       ├── health/route.ts
│       └── files/
│           ├── route.ts         # GET list, POST upload
│           └── [id]/route.ts    # GET one, DELETE
└── server/                      # Backend — never imported by client components
    ├── config/env.ts            # Zod-validated env vars (lazy, typed)
    ├── db/
    │   ├── client.ts            # pg Pool + Drizzle instance, transactions
    │   ├── migrate.ts           # Applies migrations (Railway pre-deploy)
    │   └── schema/              # Table definitions (source of truth for migrations)
    │       ├── _columns.ts      # Shared id / created_at / updated_at
    │       ├── files.ts
    │       └── index.ts         # Re-export every table here
    ├── lib/
    │   ├── errors.ts            # AppError, NotFoundError, ValidationError, ...
    │   └── http.ts              # route() wrapper, ok/created/noContent, parseJson/Query/Params
    ├── storage/storage.ts       # Storage interface + S3 implementation
    └── modules/                 # One folder per domain feature
        └── files/
            ├── files.validation.ts   # Zod request schemas
            ├── files.dto.ts          # Response shapes + mappers
            ├── files.repository.ts   # DB queries only
            ├── files.service.ts      # Business logic
            └── index.ts              # Wires dependencies, public API of the module
drizzle/                         # Generated SQL migrations (commit these)
```

### Request flow

```
route.ts  →  service  →  repository  →  Postgres
   │            └──────→  storage     →  Bucket
   └── validates input (Zod), returns JSON via ok()/created()
```

- **Route** (`app/api/**/route.ts`): thin. Parse and validate input, call one service method, return a response. Wrap every handler in `route()`, which converts thrown `AppError`s into `{ error: { code, message, details } }` with the right status code. It also opts the handler out of build-time prerendering.
- **Service**: business rules and orchestration. Throws domain errors (`NotFoundError`, ...). Has no knowledge of HTTP or `Request`.
- **Repository**: Drizzle queries only. Accepts a `DbExecutor`, so it works with the root db or inside a transaction (`withTransaction(tx => repo.withExecutor(tx)...)`).
- **Schema**: Drizzle tables in `server/db/schema`. drizzle-kit diffs these to generate SQL migrations.
- **DTO**: maps DB rows to API responses, so internal columns don't leak.

Successful responses use the shape `{ "data": ... }`.

### CRUD building blocks (`src/server/lib/crud/`)

- `BaseRepository<typeof table>`: `findById`, `list({ filters, limit, offset })`, `create`, `update`, `delete`. Override `orderBy()` for a different default sort, or add custom query methods.
- `CrudService<typeof table>`: the same operations plus 404 handling and pagination. Override `create` / `update` / `delete` (and call `super`) to add business rules, or override `toDto` to hide fields.
- `collectionRoutes(module)` / `itemRoutes(module)`: generate the route handlers. Input is validated before the service is built.
- `lib/db-errors.ts`: Postgres constraint violations become client errors. Unique violations return 409, missing references 400, deleting something still referenced 409, and failed checks 400.

### Adding a new module (e.g. `invoices`)

1. Create `src/server/db/schema/invoices.ts` (spread `...baseColumns`) and export it from `schema/index.ts`.
2. Run `npm run db:generate -- --name add_invoices`, review the SQL in `drizzle/`, then run `npm run db:migrate`.
3. Create `src/server/modules/invoices/`, copying a simple module such as `cantons`:
   - `invoices.validation.ts`: `createInsertSchema(invoices, {...overrides}).omit(systemColumns)`, plus update and list schemas
   - `invoices.repository.ts`: `class InvoicesRepository extends BaseRepository<typeof invoices>`
   - `invoices.service.ts`: `class InvoicesService extends CrudService<typeof invoices>`
   - `index.ts`: `export const invoicesModule = { service, schemas } satisfies CrudModule`
4. Add `src/app/api/invoices/route.ts` with `export const { GET, POST } = collectionRoutes(invoicesModule)`, and `[id]/route.ts` with `export const { GET, PATCH, DELETE } = itemRoutes(invoicesModule)`.

## Languages (i18n)

The site is available in English, French, German and Italian:

| URL | Language |
| --- | --- |
| `/` | English (default, no prefix) |
| `/fr` | French |
| `/de` | German |
| `/it` | Italian |

- Pages live under `src/app/[lang]/`. [src/proxy.ts](src/proxy.ts) rewrites unprefixed URLs to English internally (the browser keeps `/`) and redirects `/en/...` to the unprefixed URL, so each page has a single address. API routes are not affected.
- Texts are in [src/i18n/dictionaries/](src/i18n/dictionaries/) (`en.ts`, `fr.ts`, `de.ts`, `it.ts`). They all follow the `Dictionary` type in [src/i18n/types.ts](src/i18n/types.ts), so a missing or extra key is a compile error. Values that are the same in every language (prices, links, section anchors) are in [src/components/home/links.ts](src/components/home/links.ts).
- Locale list and URL helpers (`localizedPath`, `parsePathname`): [src/i18n/config.ts](src/i18n/config.ts). To add a language: add it to `LOCALES`, `HTML_LANG` and `LOCALE_NAMES`, create its dictionary, and register it in `get-dictionary.ts`.
- Each page sets `canonical` and `hreflang` links. Set `SITE_URL` (e.g. `https://fiskalis.ch`) in production so these are absolute URLs on the right domain; it defaults to `http://localhost:3000`.

## Web app (signed-in area)

Clients can do everything on the web as well as in the mobile app — same account, same API.

| URL | Page |
| --- | --- |
| `/login` | Sign in or sign up: e-mail address → 6-digit code by e-mail (sent with Resend). No password. |
| `/onboarding` | 4 steps: Dossier (client type, canton, address) → Household (you, civil status, spouse, children) → Situations (work, commute, housing, finances) → Consent. The live "checklist so far" count comes from the checklist rules. |
| `/dossier` | The checklist, grouped by person. Upload per item, or drag files from the computer and pick the item. Several files = the pages of one document. Submit to the advisor once everything is in. |
| `/files` | Everything sent, by tax year: view, download, delete or replace. |
| `/messages` | Conversation with the advisor (refreshes every 20 s). |
| `/sign` | Signature requests and payment (card or TWINT, through Payrexx). |
| `/account` | Sign-in e-mail, optional mobile number, language, household, consents, signed-in devices, data export. |

All pages exist in the four languages (`/fr/dossier`, …). Texts: [src/i18n/app/](src/i18n/app/).

**How it fits together**
- Sign-in rules (brief §5, applied to e-mail): code valid 10 min, single use, stored as an HMAC hash; 5 wrong codes lock the address for 15 min; resend after 30 s; max 5 codes/hour per address and 20/hour per IP. The response never reveals whether an address has an account. The e-mail ([src/server/auth/mailer.ts](src/server/auth/mailer.ts)) is sent in the page's language.
- Sessions: random token, only its SHA-256 hash in `user_sessions`. Web = httpOnly `fiskalis_session` cookie (30 days); mobile app = `Authorization: Bearer` (send `X-Fiskalis-Client: app` to `/api/auth/verify`).
- Server code: [src/server/auth/](src/server/auth/) (codes, sessions, e-mail) and [src/server/modules/me/](src/server/modules/me/) (onboarding, checklist engine, uploads, messages, account). Every query there is scoped to the signed-in user.
- The old resource and file endpoints (`/api/users`, `/api/files`, …) are **admin only**, and only on the admin host with a staff session (see below).

**Not connected yet** (see the brief's "À décider"): the **e-signature** provider, merging pages into one PDF and virus scanning (`scan_status` stays `pending`), and account deletion by the client (an admin can delete accounts in the admin panel).

> **E-mail sending:** without `RESEND_API_KEY`, development prints the code in the server console and production answers 503. `RESEND_FROM` defaults to Resend's test sender `onboarding@resend.dev`, which only delivers to the e-mail of your Resend account — verify your domain in Resend and set `RESEND_FROM` before going live.

## Admin panel (staff)

Advisors and admins work on a **separate host name**, e.g. `https://adminpanel.fiskalis.ch` (env `ADMIN_HOST`). The public site answers 404 for `/admin` and `/api/admin`; the admin host only serves the panel and its API (client pages and `/api/me`, `/api/auth` answer 404 there). Pages live in [src/app/admin/](src/app/admin/) — the proxy maps `/x` on the admin host to `app/admin/x`.

| URL (on the admin host) | Page | Who |
| --- | --- | --- |
| `/login` | Staff sign-in | — |
| `/` | Dashboard: dossiers by status, documents to review, unread messages, signatures, advisor workload (+ assign unassigned) | advisors, admins |
| `/dossiers`, `/dossiers/{id}` | Dossier list (filters, CSV export) and the dossier: checklist review (validate / ask to redo / not needed this year / request a document), document viewer, tax return upload for signature, messages, household, signatures, payments, activity log | advisors (own dossiers only), admins |
| `/dossiers/new` | Open a dossier for an existing client | admins |
| `/clients` | Clients, advisors, admins: role, consents, sessions, export data, delete account, reset 2FA, add an advisor | admins |
| `/rules` | Document types and the rules that put them on checklists; test on a dossier; apply to open dossiers | admins |
| `/pricing` | Price plans and payments | admins |
| `/audit` | Access log (filters, export) and sign-in security | admins |

**Security**
- **Two factors for every staff sign-in:** an e-mailed code, then a code from an authenticator app (TOTP, set up with a QR code on the first sign-in; secret stored AES-256-GCM-encrypted with a key derived from `AUTH_SECRET`; codes can't be replayed). Codes are only e-mailed to existing advisor/admin accounts, and the answer is the same for any address. Lost phone → an admin uses *Reset 2FA*.
- **Separate staff sessions** (`user_sessions.scope = staff`): own cookie `__Host-fiskalis_staff` (httpOnly, Secure, SameSite=Strict, host-only), 12 h at most, signed out after 30 min of inactivity. Client tokens don't work in the panel and staff tokens don't work in the client app; staff tokens are never accepted as `Bearer`. Changing someone's role or resetting their 2FA signs them out.
- **CSRF:** every state-changing admin request must come from the admin origin (`Origin` header, HTTPS in production) on top of SameSite=Strict.
- **Least privilege:** advisors only reach dossiers assigned to them — enforced in every query of [admin.repository.ts](src/server/modules/admin/admin.repository.ts), including file links. Admin-only pages and API routes check the role on the server.
- **Files:** never public. Each view/download goes through `/api/admin/files/{id}`, which checks access, refuses quarantined files (`scan_status` infected/failed) and redirects to a 60-second signed link.
- **Audit:** every view, download and change is written to `access_logs` (who, what, dossier, IP). A database trigger makes the table append-only (no UPDATE / DELETE / TRUNCATE).
- **Headers on the admin host:** no framing, `noindex`, `no-referrer`, `no-store`, HSTS in production. Optional `ADMIN_IP_ALLOWLIST` (comma-separated) restricts the panel to office IPs.

**First admin** (staff can't sign up by themselves):

```bash
npm run admin:create -- nora@fiskalis.ch "Nora Keller"
```

Then open the admin host, sign in with that e-mail, scan the QR code with an authenticator app. Add the other advisors and admins from *Clients & staff*. Locally the panel is at http://adminpanel.localhost:3000 (Chrome/Edge/Firefox resolve `*.localhost` automatically).

## Local development

```bash
cp .env.example .env.local
docker compose up -d          # Postgres on :5432, MinIO (S3) on :9000, console on :9001
npm install
npm run db:migrate
npm run dev                   # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm run db:generate` | Generate a SQL migration from schema changes |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:push` | Push schema directly without a migration (local prototyping only) |
| `npm run db:studio` | Drizzle Studio DB browser |
| `npm run admin:create -- <email> "<name>"` | Create (or promote) an admin account |

## Deploying to Railway

1. **App service:** create a project → *Deploy from GitHub repo* → select this repo. `railway.json` configures the build, runs `npm run db:migrate` as the pre-deploy command, and sets the healthcheck to `/api/health`.
2. **Database:** *+ New → Database → PostgreSQL*.
3. **Storage:** *+ New → Bucket*.
4. **Variables** on the app service (use Railway variable references so the values stay in sync; adjust `Postgres` / `Bucket` to your service names):

   ```
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   ENDPOINT=${{Bucket.ENDPOINT}}
   REGION=${{Bucket.REGION}}
   BUCKET=${{Bucket.BUCKET}}
   ACCESS_KEY_ID=${{Bucket.ACCESS_KEY_ID}}
   SECRET_ACCESS_KEY=${{Bucket.SECRET_ACCESS_KEY}}
   AUTH_SECRET=<at least 32 random characters, e.g. openssl rand -base64 48>
   RESEND_API_KEY=<from resend.com>
   RESEND_FROM=Fiskalis <login@fiskalis.ch>   # domain must be verified in Resend
   SITE_URL=https://fiskalis.ch
   ADMIN_HOST=adminpanel.fiskalis.ch          # without it the admin panel is off in production
   # ADMIN_IP_ALLOWLIST=203.0.113.10,203.0.113.11   # optional
   ```

   The bucket's *Credentials* tab lists the exact variable names it exposes. Use `DATABASE_URL` (private network), not `DATABASE_PUBLIC_URL`.
5. Generate a public domain for the app service under *Settings → Networking*.
6. **Admin panel domain:** on the same service, *Settings → Networking → + Custom Domain* → `adminpanel.fiskalis.ch`. Railway shows a CNAME record: add it at your DNS provider (`adminpanel` → the target Railway gives you). Railway issues the HTTPS certificate automatically. Then create the first admin (`npm run admin:create`, e.g. from the service's shell, or locally against `DATABASE_PUBLIC_URL`).

## Data model

| Area | Tables |
| --- | --- |
| Login | `users` (e-mail = login, no password; optional phone; roles client / advisor / admin), `otp_codes` (hashed e-mail codes), `user_sessions` (hashed refresh tokens), `consents` (nLPD) |
| Household | `persons` (self, spouse, children with school and custody). No AVS/AHV number is stored anywhere. |
| Yearly file | `dossiers` (one per client per tax year: canton, civil status, address, advisor, status, price), `situations` (one row per answer: work, commute, housing, finance) |
| Checklist | `document_types` (labels may contain `{firstName}`), `document_rules` (when a type is required, JSON condition, optionally per canton), `checklist_items` (what a dossier needs and its status) |
| Uploads | `documents` (one per checklist item, merged PDF + virus-scan status), `document_pages`, `files` (every stored object) |
| Advisor | `messages`, `access_logs` (kept when the user or dossier is deleted) |
| Billing & signing | `price_plans` (not seeded: prices still to be decided), `payments`, `signature_requests` |
| Reference | `cantons` (26, French and English names) |

Seeds (in migrations): cantons, plus 43 document types and rules from section 7 of the registration brief ("Liste des documents selon la situation"). The condition format is documented on `ChecklistCondition` in [src/server/db/schema/checklist.ts](src/server/db/schema/checklist.ts).

> Requires Postgres 15+ (`checklist_items` uses `UNIQUE NULLS NOT DISTINCT`). drizzle-kit's introspection doesn't detect that option, so `npm run db:push` will keep offering to recreate that constraint; use migrations (`db:generate` + `db:migrate`), which are unaffected.

## API

**Swagger UI:** [/api/docs](http://localhost:3000/api/docs) · **OpenAPI 3.1 spec:** `/api/openapi.json`

The spec is generated from the same Zod schemas the routes use for validation ([src/server/openapi/spec.ts](src/server/openapi/spec.ts)), so it stays in sync. To document a new CRUD module, give it a `response` schema (`createSelectSchema(table)`) and add one entry to `crudResources` in that file. The docs are on by default in development and off in production; set `API_DOCS_ENABLED=true` to enable them there.


Client endpoints (web and app): `/api/auth/otp`, `/api/auth/verify`, `/api/auth/logout` and `/api/me/*` (onboarding steps, checklist, documents, files, messages, submit, profile, sessions, export) — all listed in Swagger.

The **admin-only** resource endpoints below are left over from the first scaffold:

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/<resource>?page=1&pageSize=20&<filter>=…` | `{ data: { items, page, pageSize, total } }` |
| POST | `/api/<resource>` | JSON body → `201 { data }` |
| GET | `/api/<resource>/:id` | `{ data }` |
| PATCH | `/api/<resource>/:id` | Partial JSON body → `{ data }` |
| DELETE | `/api/<resource>/:id` | `204` |

| Resource | Filters |
| --- | --- |
| `users` | phone, email, role |
| `persons` | userId, relationship |
| `cantons` | code |
| `documents` | userId, checklistItemId, scanStatus |

Plus `GET /api/health` and the file upload endpoints: `GET/POST /api/files` (multipart `file`) and `GET/DELETE /api/files/:id` (GET returns a presigned download URL).

## Mobile notifications (backend)

**Database prerequisite:** Review [the standalone SQL script](scripts/sql/fiskalis-notifications.sql)
separately. It is intentionally outside `drizzle/`, so the normal deployment migration
command will not run it. Do not deploy code from this branch to a database where
that script has not been applied: the admin message and completion flows require
these tables.

The client API uses the existing session. Mobile registers its Expo push token with
`PUT /api/me/push-device` (Bearer authentication, JSON `{ token, platform }` with
`android` or `ios`). There is one token per session. Use `DELETE` on the same
endpoint to opt out while signed in; a revoked or expired session cannot receive
new sends from the worker. Re-register on sign-in and token change. Never log tokens.

Read the inbox with `GET /api/me/notifications`, optionally passing
`?before=<nextCursor>` for older results, and mark a notice read with
`PATCH /api/me/notifications/{id}/read`. Responses use the standard `data` envelope.
Use `kind` and `taxYear` from the signed-in feed to open the relevant screen,
and the existing message/dossier API to fetch and authorize the actual content.
Push itself contains only generic localized text and an opaque notification ID.

Advisor messages and transitions to `completed` add the inbox entry and per-device
outbox jobs in the same transaction as the admin action. No push is sent from the web
process. After applying migrations, run `npm run notifications:worker` in a
**separate** process with the same `DATABASE_URL`; do not change the web process's
start command. If Expo push security is enabled, assign `EXPO_PUSH_ACCESS_TOKEN` to
the worker's secret environment. Store neither Firebase nor APNs keys in this
repo or database. Start one worker initially. Retryable provider failures back off;
a provider receipt is not proof a person saw a notification, and a worker crash
after a provider accepts a request can lead to a duplicate push. Monitor failed
outbox jobs without logging device tokens or payloads.

`npm run test:notifications` runs the fake-provider test without any credentials.
For the integration test, use a **fresh, disposable local PostgreSQL database**
with the existing migrations and standalone notification SQL applied, plus a development server on `127.0.0.1` with
`ADMIN_HOST=admin.fiskalis.test`. Set the test-only
`NOTIFICATION_TEST_DATABASE_URL` and `NOTIFICATION_TEST_HTTP_URL` to these local
services. It creates fixture rows and uses a fake provider; never point it at a
shared or production database. This backend does not include the mobile UI or a
physical-device test.
