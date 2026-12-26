# Kairi Lane

A demo online store for a fictional Indian food brand: pickles, chutneys, spices and snacks. Shoppers browse, build a gift box and place orders; the brand's team runs the store from a private admin dashboard. Payments are simulated and no goods are sold.

Status: foundation in place, store being built. Address: https://store.abhishekrana.dev

- [Decisions, reasons and links](docs/decisions.md)
- [Design brief](docs/superpowers/specs/2026-12-26-kairi-lane-store-design.md)
- [Rules for agents](AGENTS.md)

## Local setup
```bash
source ~/.nvm/nvm.sh && nvm use   # Node 22.17.0
npm ci
npm run dev
npm test                          # starts its own throwaway Postgres
```
Copy `.env.example` to `.env.local` when a page needs the database. `npm run db:migrate` applies `db/migrations/*.sql` once each.

## CI and deploys
GitHub Actions runs typegen, `tsc`, lint, tests against Postgres 17, and build. A pull request gets a Vercel preview, linked in a comment. A merge to `main` migrates the database and deploys to production. Deploys are skipped with a notice until `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` and, for production, `MIGRATION_DATABASE_URL` are set as GitHub secrets.
