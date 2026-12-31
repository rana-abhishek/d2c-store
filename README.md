# Kairi Lane

A public demo online store for a fictional Indian food brand, Kairi Lane: pickles, chutneys, spices and snacks. Shoppers browse, build a gift box and place orders; the brand's team runs the shop from a private admin site. It is a portfolio piece that shows a D2C brand founder what their own shop could look like.

> **This is a demo.** All brands, products and data are fictional. Payment is simulated, nothing is ever sent, nothing is sold, and search engines are blocked. Do not enter real details or a password you use elsewhere. See [Demo limits](#demo-limits).

## Links
| | |
|---|---|
| Live | https://store.abhishekrana.dev |
| Figma | https://www.figma.com/design/AImj4stFJeBMQpL4HrzJx3 |
| Repository | https://github.com/rana-abhishek/d2c-store |
| Decisions and reasons | [docs/decisions.md](docs/decisions.md) |
| Design brief | [docs/superpowers/specs/2026-12-26-kairi-lane-store-design.md](docs/superpowers/specs/2026-12-26-kairi-lane-store-design.md) |
| Design system | [DESIGN.md](DESIGN.md) |
| Rules for agents | [AGENTS.md](AGENTS.md) |

## Contents
- [Tech stack](#tech-stack)
- [Features](#features)
- [Demo limits](#demo-limits)
- [Local setup and scripts](#local-setup-and-scripts)
- [Create the first owner](#create-the-first-owner)
- [Project structure](#project-structure)
- [Diagrams](#diagrams)
- [Database, migrations and seeding](#database-migrations-and-seeding)
- [CI/CD and deployment](#cicd-and-deployment)
- [Secrets and variables](#secrets-and-variables)
- [Analytics and privacy](#analytics-and-privacy)
- [Checks and merge gate](#checks-and-merge-gate)
- [Troubleshooting](#troubleshooting)
- [Contact](#contact)

## Tech stack
- Next.js 16 (App Router), React 19, strict TypeScript
- Tailwind CSS 4, with design tokens in `src/app/globals.css`
- Postgres (Supabase) through the `postgres` driver, server-side only
- Vitest for tests; `embedded-postgres` gives a throwaway database locally
- `@vercel/blob` for product photos, PostHog for analytics
- GitHub Actions for CI, Vercel for previews and production (region `bom1`)
- Node 22.17.0 (`.nvmrc`)

## Features
Everything below is built and live on `main`. Money is stored as integer paise and every price, total and stock check is decided on the server.

### Shopper
| Feature | Route | Notes |
|---|---|---|
| Home | `/` | Hero, category tiles with Hindi names, featured products, gift box band, story band, "When will it arrive?" PIN-code band |
| Shop | `/shop`, `/shop/[category]` | Every product, or one category. Unknown or hidden categories give a 404 |
| Product | `/shop/[category]/[product]` | Size picker (`?size=`), price per size, spice level, ingredients, allergens, shelf life, storage, delivery date, quantity stepper (1 to 10, held to stock), Add to cart, Product JSON-LD |
| Search | `/search?q=` | Results, or a "nothing found" page with category links |
| Filters | on `/shop`, `/shop/[category]`, `/search` | Category, spice level 0 to 3 and price range, kept in the URL as a plain GET form; validated and clamped on the server (`src/lib/filters.ts`) |
| Gift box builder | `/gift-box` | Box sizes from the `gift_boxes` setting, pickles and chutneys only. The draft lives in the URL, so it works without JavaScript. Finishing needs a login and writes the box, its jars and one cart line in one transaction |
| Log in, create account | `/login`, `/create-account` | Server actions; a login panel at "Add to cart" for logged-out visitors |
| Cart | `/cart` (login) | Quantity change and remove, gift boxes, free delivery bar, discount code apply and remove, order summary, delivery date |
| Checkout | `/checkout` (login) | Saved or new address, PIN-code serviceability check, four payment methods (simulated), one transaction places the order |
| Order placed | `/checkout/placed/[orderNumber]` | Owner only: order number, items, total, delivery date, track link |
| Orders | `/orders`, `/orders/[orderNumber]` (login) | History and a status timeline (Placed, Packed, Shipped, Delivered, or Cancelled / Payment failed) |
| Cancel an order | `/orders/[orderNumber]/cancel` | Only while `placed`; restores stock and the discount code use |
| Find an order | `/find-order` | Order number + phone (last 10 digits); rate limited; a signed 30-minute `kl_order` cookie opens that one order |
| Account | `/account` | Latest orders, saved addresses (`/account/addresses/new`, `/account/addresses/[id]`), change password (`/account/password`), delete account (`/account/delete`) |
| Information pages | `/our-kitchen`, `/ingredients`, `/delivery`, `/returns`, `/storage-guide`, `/contact`, `/privacy`, `/terms` | Static; photos are CC0 with credits in `public/info/credits.json` and `public/home/credits.json` |
| Not found, errors | `not-found.tsx`, `error.tsx`, `global-error.tsx` | |
| `robots.txt` | `/robots.txt` | Disallows everything; pages carry `noindex` |

Behind these:
- **Passwords** use `crypto.scrypt` with a random salt (`src/server/auth/password.ts`). **Sessions** are a random 32-byte token in an httpOnly, SameSite=Lax cookie (`kl_session`, 30 days, Secure in production); only an HMAC-SHA256 of it is stored. Production fails closed if `SESSION_SECRET` is missing or under 32 characters. Login and create account are rate limited (`rate_limits` table).
- **Cart totals** come only from `src/server/cart.ts` (`priceCart`, `getCart`): subtotal, then discount, then delivery (free when the discounted subtotal reaches `free_delivery_min_paise`). Add to cart sends only a size id and a quantity.
- **Discount codes** must be active, inside their dates, above the minimum subtotal and under `max_uses`. Percent rounds down; flat is capped at the subtotal.
- **Placing an order** (`src/server/orders/place.ts`) locks the shopper and size rows, reprices from the database, checks stock, inserts the order and item snapshots, takes stock, counts the discount code and clears the cart, all in one transaction. A short line fails the whole order.
- **PIN-code delivery dates** count working days (no Sundays) in India time, from the `pin_zones` setting. The PIN is remembered in a `kl_pin` cookie for 90 days.
- **Header** shows "Log in" or "Account" from a readable `kl_in` hint cookie (no secret) and the cart count from `/api/cart/count`, so catalogue pages stay static. The real check runs on every protected page.

### Admin
Editing is private. The login pages have a "View the admin (demo)" button for a view-only account that sees only the seeded sample orders. Blocked from search engines, never cached. Every page and action calls `requireAdmin()` or `requireOwner()` (`src/server/admin/guard.ts`) on the server.

| Feature | Route | Who |
|---|---|---|
| Login | `/admin/login` | Rate limited (8 tries per 15 minutes per IP and per email); wrong email, wrong password and a deactivated admin give the same message |
| Overview | `/admin` | Admin. Sales today and last 7 days, orders by status, orders to pack, low stock |
| Orders | `/admin/orders`, `/admin/orders/[number]` | Admin. Filter, search, page; status moves forward only (placed, packed, shipped, delivered); cancel while placed or packed |
| Products | `/admin/products`, `/admin/products/new`, `/admin/products/[id]` | Admin. Add, edit, sizes and prices, publish, hide, delete or archive, photo upload (JPEG, PNG or WebP by content, up to 4 MB, stored in Vercel Blob) |
| Categories | `/admin/categories`, `/admin/categories/new`, `/admin/categories/[id]` | Admin. Add, rename, reorder, turn off, archive |
| Discount codes | `/admin/codes`, `/admin/codes/new`, `/admin/codes/[code]` | Admin. Percent or flat, minimum, dates, max uses, on/off |
| Team | `/admin/team` | Owner only. Add an admin or owner with a password they type and hand over themselves (nothing is emailed), reset a password, change a role, remove. The last active owner can never be removed or demoted |
| Settings | `/admin/settings` | Owner only. Delivery fee, free delivery threshold, gift boxes, PIN zones. Also **Restore original store** (see below) |

Admin sessions use their own `kl_admin` cookie (path `/admin`, 12 hours) and `admin_sessions` table; every request joins `admins` and requires `active = true`, so a removed admin is locked out at once. A shopper session cannot open the admin. Changes show without a deploy because writes revalidate the store and the store reads the database on each request.

### Scheduled job
`/api/cron/keep-awake` runs `select 1` daily at 03:00 UTC (`vercel.json`) so Supabase's free plan does not pause the database. It needs `Authorization: Bearer <CRON_SECRET>`; without it the answer is 401.

## Demo limits
- **Payment is simulated.** There is no payment provider and no real money. The checkout "Demo payment" banner lists the test values:
  - UPI: `success@demo` goes through, `fail@demo` is declined.
  - Card: `4000 0000 0000 0001` goes through, `4000 0000 0000 0002` is declined (any future expiry, any 3 digit CVV).
  - Netbanking: "Demo Bank (succeeds)" or "Demo Bank (declines)".
  - Cash on delivery always succeeds.
  - Anything else is refused. Card numbers, expiry, CVV and UPI IDs are never stored or logged; only the method and a fake reference are saved.
- **No messages are ever sent.** No email, SMS or WhatsApp. Owners hand passwords over themselves.
- **Search engines are blocked** (`robots.txt` disallows everything, pages carry `noindex`).
- **The data is fictional**: brand, products, prices, addresses and orders.
- **"Restore original store"** (Admin, Settings, owner only, type `RESTORE`, 3 per hour per owner) resets the catalogue, prices, stock, categories, discount codes and settings to the seed in `src/server/seed/`, replaces all orders and shoppers with the sample ones, and deletes all carts, gift boxes and shopper sessions. Admin accounts and sessions are kept.
- **The free database is kept awake** by the daily keep-awake job above.
- **Analytics sends no personal data** (see [Analytics and privacy](#analytics-and-privacy)).

## Local setup and scripts
```bash
source ~/.nvm/nvm.sh && nvm use   # Node 22.17.0
npm ci
cp .env.example .env.local        # fill in DATABASE_URL and the other names listed below
npm run db:migrate                # reads .env.local, applies db/migrations/ to MIGRATION_DATABASE_URL
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run typegen` | `next typegen` |
| `npm test` | Vitest. Starts its own throwaway embedded Postgres if `TEST_DATABASE_URL` is empty |
| `npm run db:migrate` | Applies new migrations |
| `npm run create-owner` | Creates the first admin owner |
| `npx tsx scripts/gen-seed-sql.mts` | Rewrites `db/migrations/003_seed_catalog.sql` from `src/server/seed/catalog.ts` |

## Create the first owner
The first owner is made from a script, never from a page. With `DATABASE_URL` (or `MIGRATION_DATABASE_URL`) set in `.env.local`, or exported in your shell:
1. `source ~/.nvm/nvm.sh && nvm use && npm ci`
2. `npm run create-owner` (both scripts read `.env.local` when it exists; a variable already exported in your shell wins)
3. Type the email and name, then type the password twice at the prompt. It is not shown, never logged, needs at least 10 characters, and must never be put in a file, task, PR or log.
4. Log in at `/admin/login`.

The script refuses when an owner already exists; `npm run create-owner -- --force-add` adds another owner.

## Project structure
```text
.github/workflows/ci.yml   CI, preview and production deploy
db/migrations/             Plain SQL migrations, applied in name order
design/                    Drawings as code for the Figma designs, and photo credits
docs/                      decisions.md and the design brief
public/                    Photos and their credits
scripts/
  migrate.mts              Applies migrations (npm run db:migrate)
  create-owner.mts         Creates the first admin owner (npm run create-owner)
  gen-seed-sql.mts         Regenerates 003_seed_catalog.sql from the seed data
src/app/                   Routes (see Features): shop, search, gift-box, login, create-account,
                           cart, checkout, orders, find-order, account, admin, info pages,
                           api/cart/count, api/cron/keep-awake, robots.ts
src/components/            account, admin, analytics, cart, checkout, filters, gift-box,
                           home, info, orders, product, site (shell)
src/lib/                   Shared pure code: money, filters, delivery, gift-box,
                           gift-selection, cart, orders, site-url, analytics/
src/server/                Server-only code
  db.ts                    The only database access
  auth/                    Passwords, sessions, rate limits, shoppers, addresses
  admin/                   Admin sessions, guards and one module per admin area
  orders/                  Place, cancel, read and access rules for orders
  payment/                 Simulated payment
  seed/                    Sample catalogue data, SQL writer and apply function
  cart.ts, catalog.ts, discount.ts, gift-box.ts, gift-box-write.ts, settings.ts, migrate.ts
tests/                     Vitest tests, most against real Postgres
vercel.json                Region, cron job, and a switch that turns off Vercel's own Git deploys
```

## Diagrams

### Data model
From `db/migrations/002_store_schema.sql`. Money is integer paise. Row level security is on for every table, with no policies.

```mermaid
erDiagram
  categories ||--o{ products : has
  products ||--o{ product_sizes : has
  shoppers ||--o{ shopper_sessions : has
  shoppers ||--o{ addresses : has
  shoppers ||--o{ cart_lines : has
  shoppers ||--o{ gift_boxes : has
  shoppers |o--o{ orders : places
  gift_boxes ||--o{ gift_box_items : holds
  product_sizes ||--o{ gift_box_items : in
  product_sizes |o--o{ cart_lines : in
  gift_boxes |o--o| cart_lines : in
  orders ||--o{ order_items : has
  product_sizes ||--o{ order_items : sold_as
  admins ||--o{ admin_sessions : has
```

`discount_codes`, `rate_limits` and `settings` stand alone and have no links to other tables.

### Order flow
Stock is decided on the server in one transaction.

```mermaid
flowchart TD
  L[Login panel if logged out] --> A
  A[Shopper adds to cart] --> CT[Cart: server prices, code, free delivery bar]
  CT --> B[Checkout]
  B --> C[Server works out prices, discount and delivery]
  C --> D[Simulated payment]
  D -->|success| E[One transaction: reduce stock and place order]
  D -->|declined| F[payment_failed]
  E --> G[placed]
  G --> H[packed]
  H --> I[shipped]
  I --> J[delivered]
  G --> K[cancelled]
  H --> K
```

### CI and deploy
```mermaid
flowchart LR
  PR[Pull request] --> V[verify: typegen, tsc, lint, test, build]
  V --> S{Deploy secrets set?}
  S -->|no| N[Skip deploys with a notice]
  S -->|yes| P[Vercel preview and PR comment]
  M[Push to main] --> V
  V --> S2{Production secrets set?}
  S2 -->|no| N
  S2 -->|yes| DB[Migrate database] --> D[Deploy to production]
```

## Database, migrations and seeding
- Migrations are plain SQL in `db/migrations/`, applied in name order, once each, and recorded in `schema_migrations`. Never edit a migration that is on `main`.
  - `001_lockdown_defaults.sql`: stops Supabase granting new tables to `anon` and `authenticated`.
  - `002_store_schema.sql`: all store tables, with row level security on and no grants.
  - `003_seed_catalog.sql`: the sample catalogue (4 categories, 10 products, settings, 3 discount codes).
  - `004_gift_box_note_cart_code.sql`: gift box note and the shopper's saved cart discount code.
  - `005_order_note_checkout_token.sql`: order note, checkout token (one order per token) and simulated payment reference.
- The catalogue lives in `src/server/seed/catalog.ts`. The SQL migration is generated from it, and `applyCatalogSeed` (`src/server/seed/apply.ts`) writes it again; Restore original store uses it.
- A merge to `main` runs migrations, then deploys.
- **Previews use the live demo database and do not run migrations.** Merge a migration in its own PR before the PR that needs it, and keep it compatible with the code already live.
- Every new table must turn on row level security with no policies, in its own migration. `tests/migrate.integration.test.ts` checks this.
- All database access goes through `src/server/db.ts`.

## CI/CD and deployment
`.github/workflows/ci.yml` runs on pull requests and on pushes to `main`.

1. **verify** (Node 22.17.0, Postgres 17 service): `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
2. **secrets** checks which deploy secrets exist. If they are missing it prints a notice and skips deploys.
3. **deploy-preview** (pull requests from this repository): builds and deploys a Vercel preview and comments the URL on the PR.
4. **deploy-production** (push to `main`): runs `npm run db:migrate`, then deploys to https://store.abhishekrana.dev.

Vercel's own Git deploys are off (`vercel.json`); only this workflow deploys. The keep-awake cron lives in `vercel.json`.

## Secrets and variables
Names only. Never put values in the repo.

**GitHub secrets** (used by the workflow): `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `MIGRATION_DATABASE_URL`.

**Runtime variables** (set in Vercel and in `.env.local`; see `.env.example`):

| Name | Used for | Used by code today |
|---|---|---|
| `DATABASE_URL` | App database login (use the Supabase transaction pooler URL) | Yes |
| `MIGRATION_DATABASE_URL` | `npm run db:migrate` only (direct or session pooler URL) | Yes |
| `TEST_DATABASE_URL` | Throwaway Postgres for tests. CI provides it; when empty locally, `embedded-postgres` starts | Yes |
| `SESSION_SECRET` | Keys the session token hash (32 or more characters; required in production) | Yes |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | "Continue with Google" (Supabase Auth, server side only). Both must be set, or the button is hidden everywhere | Optional |
| `CRON_SECRET` | Protecting scheduled jobs (Vercel Cron sends it as a bearer token) | Yes |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store for product photos (admin upload). Without it the product form says upload is not set up | Optional locally |
| `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Analytics (PostHog). Both must be set, or nothing loads | Yes |

## Analytics and privacy
PostHog loads in the browser only, after the page is shown, and only when both `NEXT_PUBLIC_POSTHOG_*` variables are set. It stores nothing in the browser (no cookie, no local storage), never identifies anyone, records no sessions, and sends nothing on `/admin`. Page views carry the route pattern (for example `/shop/[category]/[product]`), never the real URL, query string or referrer. A safety net also strips order numbers (`KL-` and six digits), emails and phone-like digit runs from every property.

The only events sent, with their only properties:

| Event | Properties |
|---|---|
| `$pageview` | route pattern |
| `product_viewed` | `category`, `product` (slugs) |
| `added_to_cart` | `product`, `size`, `quantity` |
| `gift_box_added` | `jars` |
| `discount_applied` | `valid` (true or false, never the code) |
| `checkout_started` | `items` |
| `payment_succeeded` / `payment_declined` | `method` |
| `order_cancelled` | none |

The code is in `src/lib/analytics/`.

## Checks and merge gate
Before handing off, run `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` with the Node version in `.nvmrc`. CI `verify` runs the same.

Builders work on a branch and open one PR to `main`; they never merge or approve their own work. Code Reviewer merges only when CI is green, Visual QA is PASS (not needed for docs-only PRs) and the review verdict is APPROVE_FOR_MERGE, all on the same head commit. Protected files (`.github/workflows/*`, `vercel.json`, `.env*`) need Abhishek's approval. The full rules, security invariants and review process are in [AGENTS.md](AGENTS.md); reasons are in [docs/decisions.md](docs/decisions.md).

## Troubleshooting
- **`DATABASE_URL is not set`:** copy `.env.example` to `.env.local` and fill it in.
- **Wrong Node version:** run `source ~/.nvm/nvm.sh && nvm use`.
- **`npm test` fails in CI with no database:** CI must provide `TEST_DATABASE_URL`; a missing value fails on purpose and never skips.
- **Database pages hang after a quiet spell:** the free Supabase project may be paused. Resume it from the Supabase dashboard; the keep-awake job exists to prevent this.
- **A preview shows missing tables or columns:** previews do not run migrations. Merge the migration first.
- **Deploys were skipped:** the Vercel secrets (and, for production, `MIGRATION_DATABASE_URL`) are not set in GitHub.

## Contact
hello@abhishekrana.dev
