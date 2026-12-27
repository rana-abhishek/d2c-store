# Kairi Lane

A demo online store for a fictional Indian food brand: pickles, chutneys, spices and snacks. The finished store will let shoppers browse, build a gift box and place orders, while the brand's team runs it from a private admin dashboard. It is a portfolio piece that shows a D2C brand founder what their own shop could look like.

> **This is a demo.** All brands, products and data are fictional. Payments will be simulated (no provider, no real money), nothing is ever sent (no email, SMS or WhatsApp), and no goods are sold. Search engines are blocked. The demo login, when it is built, is **not safe for production**. Do not enter real details or a password you use elsewhere.

**Status:** the foundation, database schema, sample catalogue and the page shell are built. Shopper accounts, the cart and checkout are built; admin is not built yet. See [Features](#features).

## Links
| | |
|---|---|
| Live | https://store.abhishekrana.dev (shell, home, shop and product pages) |
| Figma | https://www.figma.com/design/AImj4stFJeBMQpL4HrzJx3 |
| Repository | https://github.com/rana-abhishek/d2c-store |
| Decisions and reasons | [docs/decisions.md](docs/decisions.md) |
| Design brief | [docs/superpowers/specs/2026-12-26-kairi-lane-store-design.md](docs/superpowers/specs/2026-12-26-kairi-lane-store-design.md) |
| Design system | [DESIGN.md](DESIGN.md) |
| Rules for agents | [AGENTS.md](AGENTS.md) |

## Contents
- [Tech stack](#tech-stack)
- [Features](#features)
- [Project structure](#project-structure)
- [Diagrams](#diagrams)
- [CI/CD and deployment](#cicd-and-deployment)
- [Secrets and variables](#secrets-and-variables)
- [Local setup and scripts](#local-setup-and-scripts)
- [Database, migrations and seeding](#database-migrations-and-seeding)
- [Accessibility, security and privacy](#accessibility-security-and-privacy)
- [How the agents work on this repo](#how-the-agents-work-on-this-repo)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [Contact](#contact)

## Tech stack
- Next.js 16 (App Router), React 19, strict TypeScript
- Tailwind CSS 4, with design tokens in `src/app/globals.css`
- Postgres (Supabase) through the `postgres` driver, server-side only
- Vitest for tests; `embedded-postgres` gives a throwaway database locally
- GitHub Actions for CI, Vercel for previews and production (region `bom1`)
- Node 22.17.0 (`.nvmrc`)

## Features

### Built
- **Page shell:** demo banner, header with category links, phone menu, footer, skip link, 44px tap targets. Fonts: Tiro Devanagari Hindi and Hind.
- **Information pages** (static): our kitchen, ingredients, delivery, returns, storage guide, contact, privacy, terms, plus the not-found and error pages. Photos on our kitchen and ingredients are CC0, credited on the pages and in `public/info/credits.json`.
- **Home page** (`/`): dark hero with the header over it, category tiles with Hindi names, a featured product row (same product card as the shop), a gift box band linking to `/gift-box`  and a story band linking to `/our-kitchen`. Hero photo is a free-licence image with credits in `public/home/credits.json`.
- **Gift box builder** (`/gift-box`): box sizes come from the `gift_boxes` setting. Pickles and chutneys only; each jar is the product's smallest in-stock size. The draft lives in the URL (`?box=box-4&jar=12&jar=15&note=...`), so it works without JavaScript (GET form buttons redirect to the clean URL) and updates in place with JavaScript. Finishing needs a login (logged out, the button goes to `/login?next=…` with the selection kept), re-checks the box on the server and writes the box, its jars and one cart line in one transaction, then goes to `/cart`.
- **Product page** (`/shop/[category]/[product]`): photo or drawn pack art, short line, spice level in text, size picker (`?size=`, works without JavaScript; each size shows its own price and an out-of-stock size is disabled and labelled), description, ingredients, allergens, shelf life, storage and Product JSON-LD. A quantity stepper (1 to 10, held to the stock) and a working "Add to cart". An unknown or hidden product, or one under the wrong category, gives a 404.
- **`robots.txt`** disallows everything, and pages carry `noindex`.
- **Database schema** for the whole store (16 tables, see [diagrams](#data-model)).
- **Sample catalogue:** 4 categories, 10 products with sizes and prices in paise, settings (delivery fee, free delivery limit, gift box sizes, PIN-code delivery zones) and 3 discount codes.
- **Shop pages** (server-rendered, read the catalogue):
  - `/shop`: every product, 4 columns on laptop and 2 on phone.
  - `/shop/[category]`: one category, with its Hindi name. An unknown or hidden category gives a 404.
  - `/search?q=`: search results, or a "nothing found" page with links to the categories.
  - Filters: category (not on category pages), spice level 0 to 3, and a price range in whole rupees. They live in the URL (`?category=&spice=&min=&max=`) as a plain GET form, so they work without JavaScript and links can be shared. On phones they open in a sheet. Every value is validated and clamped on the server (`src/lib/filters.ts`).
- **PIN-code delivery dates:** a delivery note on each product page and a "When will it arrive?" band on the home page. The date counts working days (no Sundays) in India time from the zone in the `pin_zones` setting, and the PIN is remembered in a `kl_pin` cookie for 90 days. Settings readers are in `src/server/settings.ts` (read on every request, bad data falls back to the seed values). Gift box rules are in `src/lib/gift-box.ts`.
  - Product cards show the lowest in-stock "from" price, spice level as icons and text, and a sold-out state. "Add to cart" adds the default size (the first one in stock). Product links go to `/shop/[category]/[product]`.
- **Catalogue read module** (`src/server/catalog.ts`): list categories, list products with filters (category, spice level, price range, search) and get a product by slug. It only returns published products in visible categories.

- **Shopper accounts** (server actions, work without JavaScript):
  - `/login` and `/create-account`. Emails are stored trimmed and lower-case, passwords are 10 to 200 characters. A wrong password and an unknown email give the same message and take the same time. The `next` parameter only accepts a relative path starting with a single `/`.
  - `/orders` (login): order history, newest first. `/orders/KL-001042`: status timeline (Placed, Packed, Shipped, Delivered, or Cancelled / Payment failed), items, gift boxes with their jars, address, payment method and the money lines as stored on the order. Only the owner, or a visitor who passed find-an-order, can open an order.
  - `/find-order`: order number + phone (last 10 digits). A wrong match gives one generic message. Rate limited to 5 tries per 15 minutes per IP and per order number. On a match a signed, httpOnly cookie (`kl_order`, signed with `SESSION_SECRET`) allows viewing that one order for 30 minutes.
  - `/orders/KL-001042/cancel`: confirm step (works without JavaScript). Cancel is allowed only while the order is `placed`; one transaction locks the order, restores stock and gives the discount code its use back. Once packed: "This order has been packed, so it can no longer be cancelled."
  - `/account` (needs a login): greeting, your three latest orders with a link to `/orders` (or an empty state), saved addresses (add, edit, delete, set default; PIN code is 6 digits), change password (`/account/password`), log out, and delete account (`/account/delete`, asks for the password; the database cascades addresses and sessions).
  - Passwords: `crypto.scrypt` with a random salt, parameters stored in the hash (`src/server/auth/password.ts`). Sessions: random 32-byte token in an httpOnly, SameSite=Lax cookie (`kl_session`, 30 days, Secure in production); only an HMAC-SHA256 of it is stored. Production fails closed if `SESSION_SECRET` is missing or under 32 characters. Rate limits: fixed window on `rate_limits` (`rateLimit(key, limit, windowSeconds)`), about 10 per 15 minutes for login by IP and by email, and for create account by IP.
  - The header and phone menu say "Log in" or "Account" from a small readable `kl_in` hint cookie (no secret), so catalogue pages stay static. The real check happens on every protected page.

- **Cart** (`/cart`, needs a login; works without JavaScript):
  - Lines with quantity change and remove, gift boxes (read from the database; removing one removes the whole box), the free delivery bar (accessible progress bar, "Add ₹299 more for free delivery"), discount code apply and remove, order summary, delivery date from the default address PIN or else the `kl_pin` cookie, and an empty state. "Go to checkout" links to `/checkout`.
  - **Add to cart** sends only a size id and a quantity. One SQL statement inserts or raises the line (`cart_lines_shopper_size_key`) and holds it to `min(10, stock)`, for a published product in a visible category with an active size in stock. Two taps at once cannot pass the stock.
  - **Login panel** at "Add to cart" for logged-out visitors (modal dialog, bottom sheet on phones): Log in and Create account tabs, one server action logs in or signs up and then adds the item. It uses the same checks and rate limits as the pages (`src/server/auth/credentials.ts`). Without JavaScript the button is a form that sends the visitor to `/login?next=<this page>`.
  - **Discount codes:** the code is trimmed and upper-cased. It must be active, inside `starts_at` and `ends_at`, the subtotal at least `min_subtotal_paise`, and `used_count < max_uses` when limited. Percent rounds down to whole paise; flat is capped at the subtotal. The code is saved on `shoppers.cart_discount_code` and checked again on every render; if it stops working the cart says why and leaves it out of the totals. `used_count` goes up when an order is placed.
  - **Totals** come only from `src/server/cart.ts`: `priceCart` (pure: subtotal, then discount, then delivery, which is free when the discounted subtotal reaches `free_delivery_min_paise`) and `getCart`. Lines whose product or category is no longer visible, or whose size is inactive or sold out, show "No longer available" and are not counted; a quantity above the stock is counted at the stock, with a note. Checkout reuses these.
  - **Header cart count:** read in the browser from `/api/cart/count` (no cache) so catalogue pages stay static.

- **Checkout** (`/checkout`, needs a login, an empty cart goes back to `/cart`; works without JavaScript):
  - Address: a saved one (default preselected, with its delivery date) or a new one (same checks as the account pages, optional "save to my account"). An unserviceable PIN code blocks payment with a clear message. Payment: UPI, card, netbanking, cash on delivery, one "Demo payment" banner above the methods lists the test values with "Fill in" buttons (shown only when scripts run). UPI `success@demo` goes through, `fail@demo` is declined; card `4000 0000 0000 0001` goes through, `4000 0000 0000 0002` is declined (any future expiry, any 3 digit CVV); netbanking "Demo Bank (succeeds)" or "(declines)"; cash on delivery always succeeds. Anything else is refused with a field error.
  - **Payment module** `src/server/payment/index.ts`: pure `simulatePayment(method, input)` returns `success` (with a fake `SIM-CARD-7Q3K` style reference), `declined` or `invalid`. A real provider can replace it without touching checkout. Card number, expiry, CVV and UPI ID are never stored, logged or sent back; only `payment_method` and `payment_ref` are saved. A 1.5 s delay on the server shows the "Confirming your payment" screen (`useFormStatus`, announced with a live region, the button is disabled meanwhile).
  - **Placing an order** (`src/server/orders/place.ts`) is one transaction: lock the shopper, then the size rows in id order, reprice the cart from the database (browser prices are never read), check every line including gift box jars against the locked stock, insert the order (`placed`, `placed_at`, `KL-` and 6 random digits, retried on a clash) and item snapshots, take stock, count the discount code (respecting `max_uses`), clear the cart, gift boxes and saved code. A short line fails the whole order and names the item; the cart is kept. A saved code that stopped working also stops the order, so the total never rises silently.
  - **Declined** payments are recorded as `payment_failed` (no stock change, cart kept, never reserved) and checkout shows the red "Payment declined" box and "Try again, pay ₹…". The form carries a `checkout_token` (uuid); the same token returns the first order, and a declined token cannot later place an order (a new one is issued).
  - **Order placed** (`/checkout/placed/KL-123456`, only for the owning shopper) shows the order number, items, total, delivery date and a "Track this order" link to `/orders/<number>`.

- **Admin** (private, no link from the store, blocked from search engines, never cached):
  - **Login** `/admin/login`: email and password, rate limited to 8 tries per 15 minutes per IP and per email. A wrong email, a wrong password and a deactivated admin get the same message.
  - **Sessions** (`src/server/admin/session.ts`): own cookie `kl_admin` (httpOnly, SameSite=Lax, Secure in production, path `/admin`, 12 hours) and own table `admin_sessions`; only an HMAC of the token is stored. Every request joins `admins` and requires `active = true`, so a deactivated or deleted admin is locked out at once. A shopper session cannot open the admin.
  - **Guards** (`src/server/admin/guard.ts`): `requireAdmin()` (not logged in goes to `/admin/login`) and `requireOwner()` (an admin gets "not found"). Call one at the top of every admin page and server action.
  - **Layout**: sidebar (a Menu button on phones) with Overview, Orders, Products, Categories, Discount codes, and, for the owner only, Team and Settings; log out. The shop's header and footer are hidden on `/admin`.
  - **Overview** `/admin`: sales today and in the last 7 days (placed or later, India time), order counts by status, orders to pack, sizes with 10 or fewer left. Read only.
  - **Create the first owner** (never from a page). With `DATABASE_URL` pointing at the live database:
    1. `source ~/.nvm/nvm.sh && nvm use && npm ci`
    2. `DATABASE_URL='<database url>' npm run create-owner`
    3. Type the email and name; type the password twice (it is not shown and never logged; at least 10 characters).
    4. Log in at `/admin/login`. The script refuses when an owner exists; add `-- --force-add` (`npm run create-owner -- --force-add`) to add another owner.

### Planned
Not built yet. Links in the header and footer to pages not listed under Built do not work yet.

**Shopper**
- Account: orders and cancel until packed
- Find an order by order number and phone

**Admin** (private, invite-only, no link from the store)
- Products, photos, categories, discount codes and orders (the sidebar links to these 404 until they are built)
- Owner manages admins and can restore the original store

The full list and the reasons are in [docs/decisions.md](docs/decisions.md) and the design brief.

## Project structure
```text
.github/workflows/ci.yml   CI, preview and production deploy
db/migrations/             Plain SQL migrations, applied in name order
design/                    Drawings as code for the Figma designs, and photo credits
docs/                      decisions.md and the design brief
scripts/
  migrate.mts              Applies migrations (npm run db:migrate)
  create-owner.mts         Creates the first admin owner (npm run create-owner)
  gen-seed-sql.mts         Regenerates 003_seed_catalog.sql from the seed data
src/app/                   Pages: layout, home, robots, shop, shop/[category], shop/[category]/[product], search
src/components/site/       Shell: banner, header, mobile menu, footer, logo, nav links
src/components/home/       Home hero, category tiles, featured row, gift and story bands
src/components/product/    Product card, size picker, JSON-LD, drawn pack art, nothing-found state
src/components/account/    Account form fields, address card, forms
src/components/filters/    Filter form, phone filter sheet, search box
src/lib/                   money.ts (paise as ₹) and filters.ts (query-parameter parser)
src/server/
  auth/                    Passwords, sessions, rate limits, shoppers and addresses
  db.ts                    The only database access (server-only)
  catalog.ts               Catalogue read module
  migrate.ts               Migration runner
  seed/                    Sample catalogue data, SQL writer and apply function
tests/                     Vitest tests, most against real Postgres
vercel.json                Region and a switch that turns off Vercel's own Git deploys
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
The first step (cart, with the discount and delivery worked out on the server) is built; the rest arrives in stage 4. Stock is decided on the server in one transaction.

```mermaid
flowchart TD
  L[Login panel if logged out] --> A
  A[Shopper adds to cart] --> CT[Cart: server prices, code, free delivery bar]
  CT --> B[Checkout, stage 4]
  B --> C[Server works out prices, discount and delivery]
  C --> D[Simulated payment]
  D -->|success| E[One transaction: reduce stock and place order]
  D -->|failure| F[payment_failed]
  E --> G[placed]
  G --> H[packed]
  H --> I[shipped]
  I --> J[delivered]
  G --> K[cancelled]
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

## CI/CD and deployment
`.github/workflows/ci.yml` runs on pull requests and on pushes to `main`.

1. **verify** (Node 22.17.0, Postgres 17 service): `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
2. **secrets** checks which deploy secrets exist. If they are missing it prints a notice and skips deploys.
3. **deploy-preview** (pull requests from this repository): builds and deploys a Vercel preview and comments the URL on the PR.
4. **deploy-production** (push to `main`): runs `npm run db:migrate`, then deploys to https://store.abhishekrana.dev.

Vercel's own Git deploys are off (`vercel.json`); only this workflow deploys. A daily scheduled job in `vercel.json` to keep the free database awake is approved in AGENTS.md but is not present in the file today.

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

## Scheduled job
`/api/cron/keep-awake` runs `select 1` once a day at 03:00 UTC (set in `vercel.json`) so Supabase's free plan does not pause the database. It needs `Authorization: Bearer <CRON_SECRET>` and returns `{ "ok": true }`; without it the answer is 401. To call it by hand:

```bash
curl -H "Authorization: Bearer <your-cron-secret>" https://store.abhishekrana.dev/api/cron/keep-awake
```

## Local setup and scripts
```bash
source ~/.nvm/nvm.sh && nvm use   # Node 22.17.0
npm ci
cp .env.example .env.local        # fill in DATABASE_URL when a page needs the database
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run typegen` | `next typegen` |
| `npm test` | Vitest. Starts its own throwaway Postgres if `TEST_DATABASE_URL` is empty |
| `npm run db:migrate` | Applies new migrations |
| `npx tsx scripts/gen-seed-sql.mts` | Rewrites `db/migrations/003_seed_catalog.sql` from `src/server/seed/catalog.ts` |

Before handing off a change, run `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build`.

## Database, migrations and seeding
- Migrations are plain SQL in `db/migrations/`, applied in name order, once each, and recorded in `schema_migrations`. Never edit a migration that is on `main`.
  - `001_lockdown_defaults.sql`: stops Supabase granting new tables to `anon` and `authenticated`.
  - `002_store_schema.sql`: all store tables, with row level security on and no grants.
  - `003_seed_catalog.sql`: the sample catalogue.
  - `004_gift_box_note_cart_code.sql`: gift box note and the shopper's saved cart discount code.
  - `005_order_note_checkout_token.sql`: order gift box note, checkout token (one order per token) and simulated payment reference.
- The sample catalogue lives in `src/server/seed/catalog.ts`. The SQL migration is generated from it, and `applyCatalogSeed` (`src/server/seed/apply.ts`) can write it again and reset seeded rows. Rows that are not part of the seed are left alone.
- A merge to `main` runs migrations, then deploys.
- **Previews use the live demo database and do not run migrations.** Merge a migration in its own PR before the PR that needs it, and keep it compatible with the code already live.
- Every new table must turn on row level security with no policies, in its own migration. `tests/migrate.integration.test.ts` checks this.
- All database access goes through `src/server/db.ts`. It recycles idle pools because frozen serverless instances keep dead sockets; the reason is in the file's comments.

## Admin: products, photos and categories
- **Products** (`/admin/products`): search and filter by status; add and edit every field and the sizes (price is typed in rupees and stored as paise; negative prices or stock are refused on the server). A new product is a draft. **Publish** puts it on the store, **Hide** takes it off, **Delete** removes it, or archives it when it appears in any order so orders stay readable. Slugs are made on the server and are unique; they do not change when a name is edited.
- **Photos:** admins only, uploaded to Vercel Blob (`@vercel/blob`, `BLOB_READ_WRITE_TOKEN`). The file is checked by its first bytes, not its name or claimed type: JPEG, PNG or WebP only (no SVG), up to 4 MB, stored under a random name. Without the token the form shows "upload not set up" and nothing crashes. If the save fails after an upload, the new file is deleted. "Remove this photo" only detaches it; the old file stays in the Blob store (fine for the demo).
- **Categories** (`/admin/categories`): add, rename, reorder, turn off (hides its products from the store at once; the confirm says how many) and archive.
- **Live without a deploy:** every write calls `revalidatePath("/", "layout")`, and the store reads the catalogue from the database on each request, so changes show straight away.
- Every page and action calls `requireAdmin()` on the server.

## Accessibility, security and privacy
- **Accessibility:** semantic landmarks, a skip link, visible focus, 44px tap targets, colour pairs that pass WCAG AA (table in [DESIGN.md](DESIGN.md)). Hindi text carries `lang="hi"`.
- **Security rules** (full list in [AGENTS.md](AGENTS.md)): server-only database access, row level security with no grants to `anon` or `authenticated`, a limited app database login, and money and stock decided on the server. Rules for passwords, rate limits, admin roles and uploads apply once those features exist.
- **Privacy:** the repo is public and holds no secrets, `.env*` files (except `.env.example`) or real personal data. All sample data is fictional. Analytics will never receive names, emails, phones, addresses or order numbers.
- **Demo limits:** payment is simulated, nothing is sent, and the site is hidden from search engines.

## How the agents work on this repo
Work is done by AI agents under Abhishek's direction; see [AGENTS.md](AGENTS.md) for the full rules.
- **Builders** work on a branch and open one PR to `main`. They never merge or approve their own work.
- **CEO agent** decides look, design and whether a page matches Figma.
- **Visual QA** checks that a page works and looks right (not needed for docs-only or test-only PRs).
- **Code Reviewer** decides whether code is safe and merges only when CI is green, Visual QA is PASS and the review verdict is APPROVE_FOR_MERGE, all on the same head commit. A new push resets all three. At most 3 fix rounds.
- If the CEO and a reviewer still disagree, the task goes to Abhishek with both views and a recommendation.
- **Protected files** need Abhishek's approval to change: `.github/workflows/*`, `vercel.json`, `.env*`.

## Contributing
1. Read [AGENTS.md](AGENTS.md) and [docs/decisions.md](docs/decisions.md).
2. Branch from `main`; keep the change small.
3. Run the checks listed under [Local setup and scripts](#local-setup-and-scripts).
4. Open one PR to `main`. When a decision changes, edit `docs/decisions.md` in the same PR.

## Admin: orders and discount codes
- `/admin/orders`: filter by status, search by order number or phone, 20 per page. An order page shows items (gift boxes grouped, with their note), address, payment method and reference, totals and a timeline.
- Status moves forward only: placed, packed, shipped, delivered, each stamping its time. Cancel is allowed while placed or packed and reuses `cancelOrder` (stock back, code use back). `pending_payment` and `payment_failed` orders cannot be moved. The update only applies if the status is still the one the admin saw, so two admins cannot double-apply.
- `/admin/codes`: list with uses, add, edit, turn on/off. Codes are upper-cased; percent 1 to 100 or a flat rupee amount; optional minimum, dates (India days) and max uses. `used_count` is never editable. Every page and action calls `requireAdmin()` and checks input on the server.

## Troubleshooting
- **`DATABASE_URL is not set`:** copy `.env.example` to `.env.local` and fill it in.
- **Wrong Node version:** run `source ~/.nvm/nvm.sh && nvm use`.
- **`npm test` fails in CI with no database:** CI must provide `TEST_DATABASE_URL`; a missing value fails on purpose and never skips.
- **Database pages hang after a quiet spell:** the free Supabase project pauses after a week without activity. Resume it from the Supabase dashboard.
- **A preview shows missing tables or columns:** previews do not run migrations. Merge the migration first.
- **Deploys were skipped:** the Vercel secrets (and, for production, `MIGRATION_DATABASE_URL`) are not set in GitHub.

## Contact
hello@abhishekrana.dev

## Team, settings and Restore original store (owner only)

Every page and action here calls `requireOwner()` on the server; a plain admin gets "not found".

- **Team** (`/admin/team`): the owner adds an admin or owner with a starting password they type and hand over themselves (nothing is emailed), resets a password (that person is logged out everywhere), changes a role, or removes a person (the row is kept with `active = false` and their sessions are deleted, so they are locked out at once). Adding a removed person's email again brings them back. The last active owner can never be removed or demoted: the check locks the owner rows inside one transaction, so two owners removing each other at the same moment cannot leave none.
- **Settings** (`/admin/settings`): free delivery threshold, delivery fee, gift box names, jar counts and prices, and delivery days per PIN zone. Validated on the server with the same parsers the store reads with, then the store pages are revalidated, so changes show without a deploy. Box keys and PIN digits are not editable.
- **Restore original store**: on Settings, behind typing `RESTORE`, limited to 3 per hour per owner. In one transaction it resets catalogue, prices, stock, categories, codes and settings to `src/server/seed/` (anything not in the seed is removed) and deletes all orders, carts, gift boxes, shoppers and their sessions. Admin accounts and sessions are kept.
