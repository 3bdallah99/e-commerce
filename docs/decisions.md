# Decisions

## Stack (December 2026)

| Part | Choice | Why |
| --- | --- | --- |
| Language | TypeScript 5 | One language everywhere. Next.js does not yet use TypeScript 7 by default. |
| App | Next.js 16, React 19 | Storefront, admin and server code in one project, with good search visibility. |
| Styling | Tailwind CSS 4 | Styles sit beside the markup, which is easy for agents to change and people to review. |
| Database | PostgreSQL 18 | Reliable transactions for orders, stock and payments. |
| Database access | Drizzle | Typed, close to SQL, and migrations are plain SQL that people can review. |
| Tests | Vitest | Fast enough to run on every change. |
| Formatting and lint | Biome | One tool and one style, so agents don't create formatting noise. |
| Checks | GitHub Actions | Every pull request gets the same checks, whichever agent wrote it. |

## Add when a feature needs it

- **Better Auth** for customer and admin accounts
- **Zod** for validating forms and callbacks
- **Playwright** for a full browser test of checkout, before taking real payments

## Still open

- **X-pay:** several unrelated providers use this name. Confirm which one we have an account with.
- **Currency and languages:** the currency is a `USD` placeholder in `src/lib/money.ts`. Arabic would need right-to-left layout, which is cheapest to add early.
- **Hosting:** any host that runs Node.js and PostgreSQL will work.

## Known issue

`npm audit` reports a moderate esbuild warning through `drizzle-kit`. It concerns esbuild's development server, which we don't use, and `drizzle-kit` is not part of the running store. Do not run `npm audit fix --force`: it installs a very old version.
