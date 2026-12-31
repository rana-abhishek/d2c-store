# Kairi Lane store: agent rules

Public demo of an online store for one fictional food brand. Next.js 16 (App Router), React 19, strict TypeScript, Tailwind CSS 4, Postgres (Supabase) via the `postgres` driver, Vitest.

Read first: `docs/decisions.md` (what was decided, why, and who decides) and the design brief in `docs/superpowers/specs/`.

## Working rules
- Run every repo command on Node 22: `source ~/.nvm/nvm.sh && nvm use` (`.nvmrc`).
- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js 16 API you are unsure of.
- Follow `.editorconfig`. Do the smallest change that solves the task; no unrelated refactors.
- The repo is public. Never commit secrets, `.env*` (only `.env.example`, empty values), real personal data or private notes.
- Before handoff run all of: `npx next typegen`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`. Fix root causes; never disable rules or skip tests to pass.

## Invariants
1. **Server-only database access**, always through `src/server/db.ts`. No browser or Supabase-client access.
2. **Row level security on, no policies, no grants to `anon` or `authenticated`.** Every new table does this in its own migration. `tests/migrate.integration.test.ts` checks it.
3. **The app's database login is limited** to its own tables in `public`. It cannot create extensions or roles.
4. **Money and stock are decided on the server.** Placing an order reduces stock in one transaction, so the last jar cannot be sold twice. Never trust a price, discount, total or role from the browser.
5. **Passwords** use a salted slow hash. Login, order lookup and password changes are rate limited.
6. **Admin:** every admin page and action checks the role in the database. Removing an admin takes effect at once. The last owner cannot be removed. The first owner comes from a script, never a page. The only way in from the store is the "View the admin (demo)" button on the login pages: a `viewer` that sees only the seeded `SM-` orders, and every admin write action calls `refuseViewer()`.
7. **Uploads:** admins only, checked by file content, images only, size limited, no SVG.
8. **Payment is simulated.** No provider's name or logo. Card details are never stored or logged.
9. **No messages are ever sent.** No email, SMS or WhatsApp.
10. **Analytics never receives** names, emails, phones, addresses or order numbers.
11. **One top banner is the only demo wording** once the store is built, apart from the payment test values. Search engines stay blocked.

## Database and deploys
- Migrations are plain SQL in `db/migrations/`, applied in name order, once each. Never edit one that is on `main`.
- Merging to `main` runs migrations, then deploys to https://store.abhishekrana.dev.
- **Previews use the live demo database and do not run migrations.** Merge a migration in its own PR before the PR that needs it, and keep it compatible with the code already live.

## Testing
- Vitest. Database behaviour is tested against real Postgres (`TEST_DATABASE_URL` in CI; `embedded-postgres` starts by itself locally). A missing `TEST_DATABASE_URL` in CI must fail, never skip.
- Authorization changes need a test showing the wrong role is rejected.

## Review and merge
- Builders never merge and never approve their own work.
- Code Reviewer merges only when CI is green, Visual QA is PASS and the review verdict is APPROVE_FOR_MERGE, all on the same head SHA. A new push resets all three. At most 3 fix rounds.
- The CEO agent decides everything about look, design and whether a page matches Figma.
- If the CEO and a reviewer still disagree after the CEO has replied once, assign the task to Abhishek with both views and a recommendation.
- Visual QA is N/A when a pull request changes only tests or documents (including SQL migrations with no app code). The Code Reviewer confirms that from the diff.
- **Protected files** need Abhishek's approval to change: `.github/workflows/*`, `vercel.json`, `.env*`. Already approved: one daily scheduled job in `vercel.json` that keeps the free database awake.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
