# Project rules for AI agents and people

Custom online store. These rules apply to every contributor and every agent.
`CLAUDE.md` only imports this file, and Antigravity reads it directly, so edit
rules **here only**. Antigravity ignores `AGENTS.md` files in subfolders.

## Commands

- `npm run setup` – create `.env`, start Postgres in Docker, migrate, add sample data
- `npm run dev` – run the store on http://localhost:3000
- `npm run check` – lint, types and tests; must pass before you say work is done
- `npm run format` – fix formatting and import order
- `npm run db:generate -- --name <what_changed>` – create a migration after a schema change

## Where code goes

- `src/app/` – routes and layouts only; keep them thin. Store pages live in `(store)/`, which adds the store's header and footer; the folder name is not part of the URL
- `src/features/<area>/` – queries, actions and components for one area (`catalog`, `pricing`, `cart`, `checkout`, `orders`, `accounts`, `admin`, and `appearance` for the name, colours and texts the admin sets)
- `src/db/schema/<area>.ts` – tables for one area, exported from `index.ts`
- `src/lib/` – small helpers used by several areas

Stay inside the area your task is about. If you must change another area, say so in the pull request.

## Rules that protect money and customers

- Store money as whole minor units (`priceMinor`), never floats. Display it with `formatMoney`.
- Product prices are in SAR. Get the visitor's currency and rate from `getVisitorPricing`, and convert with `convertFromBase`. Never hard-code a rate.
- Save the currency, the exchange rate and the converted amounts on each order. Charge and refund those saved amounts, never a newly converted one.
- Calculate prices, discounts, shipping and totals on the server from the database. Never trust an amount sent by the browser.
- Copy the product name and price onto each order line, so later price changes do not alter old orders.
- Reduce stock and create the order in one database transaction.
- Never mark an order paid because the customer was redirected back. Confirm the transaction with the payment provider from the server, checking amount, currency and order.
- The one exception is a bank or wallet transfer: an admin confirms it by hand in the dashboard after seeing the money, and the order records the reference, who confirmed it and when (`confirmTransferAdminAction`). Nothing else may set an order to paid without a provider.
- Payment callbacks can arrive twice or out of order. Handling one twice must have no extra effect.
- Never store or log card numbers. Use the provider's hosted payment page or fields.
- Check permission inside every server action and route handler, not only in the page or layout.
- Validate all outside input on the server.
- Never commit secrets. Add new variables to `.env.example` with a harmless value.

## Language and layout

- The store is in Arabic only, right to left. Every text a customer can see is in clear Modern Standard Arabic, including errors, emails and page titles.
- Code, comments, commits and docs are in English. Slugs in URLs use English letters.
- Use Tailwind's direction-aware classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), not left and right ones. Mirror arrows and other directional icons.
- Show digits as 0-9. Put `dir="ltr"` on phone numbers, codes and English text inside Arabic.

## Working together

- One task per branch and pull request, branched from an up-to-date `main`: `feat/cart-quantity`, `fix/price-format`. Never push to `main`.
- Two agents on one computer need separate git worktrees. They share one local database, so take turns on schema changes.
- Never edit or delete a migration that is already on `main`; add a new one. If your unmerged migration conflicts with one from `main`, delete yours, update from `main`, and generate it again.
- Ask the team before adding a dependency or changing the stack, and record it in `docs/decisions.md`.
- Add a test for behaviour that could break silently, above all prices, stock, orders and payments.
- Do not weaken or delete a test to make it pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
