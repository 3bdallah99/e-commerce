# Decisions

## Stack (December 2026)

| Part | Choice | Why |
| --- | --- | --- |
| Language | TypeScript 5 | One language everywhere. Next.js does not yet use TypeScript 7 by default. |
| App | Next.js 16, React 19 | Storefront, admin and server code in one project, with good search visibility. |
| Styling | Tailwind CSS 4 | Styles sit beside the markup, which is easy for agents to change and people to review. |
| Database | PostgreSQL 18 | Reliable transactions for orders, stock and payments. |
| Database access | Drizzle | Typed, close to SQL, and migrations are plain SQL that people can review. |
| Authentication | Better Auth | Self-hosted email/password sessions in PostgreSQL via Drizzle for customer order history and role-gated admins. |
| Tests | Vitest | Fast enough to run on every change. |
| Formatting and lint | Biome | One tool and one style, so agents don't create formatting noise. |
| Checks | GitHub Actions | Every pull request gets the same checks, whichever agent wrote it. |

## Payments and currency

- **Provider:** XPay Egypt ([docs](https://xpayeg.github.io/docs/api-payments)). It charges in EGP, USD, EUR, SAR, AED and GBP.
- **Prices:** entered in SAR and converted at the daily exchange rate.
- **Currency shown:** Saudi Arabia SAR, Egypt EGP, UAE AED, UK GBP, euro countries EUR, everywhere else USD. If the country is unknown, SAR.
- **Rates:** [ExchangeRate-API](https://www.exchangerate-api.com/docs/free) open access, free and without a key. It requires a link on pages that use its rates. Rates are kept in our database and refreshed after 12 hours. If the service is down we use the saved rates for up to 3 days, then show SAR.

## Products

- **No sizes or colours.** Each product has one price and one stock count.
- **Fields:** the admin chooses what each product asks the customer for, such as a player ID: short text, long text, a number, or a choice from a list, required or optional.
- **Filled in at checkout,** once per product in the cart, whatever the quantity. Every product has its own answers, so one order can top up two different games.
- **Saved on the order line with the field's label,** so changing a product's fields does not alter old orders.
- **Postponed:** answers that change the price, and uploading images or files.

## Protection

- **Nothing is delivered before payment is confirmed.** The server refuses it, not only the admin page.
- **Attempts are limited** for sign-in, sign-up and order lookup, and counted in our database because hosting may run several copies of the app. Limits by IP address need Cloudflare or Vercel in front.
- **No default admin password.** `npm run setup` generates one in `.env`; the seed creates an admin only when both values are set.

## Language

Arabic only, right to left, with the Cairo font and 0-9 digits. Texts are written directly in the components. If we add a second language later, we will need a translation library and will have to move them out.

## Add when a feature needs it

- **Zod** for validating forms and callbacks
- **Playwright** for a full browser test of checkout, before taking real payments

## Still open

- **Hosting:** any host that runs Node.js and PostgreSQL will work, but it must sit behind Vercel or Cloudflare. They tell us the visitor's country; without them everyone sees SAR.

## Known issue

`npm audit` reports a moderate esbuild warning through `drizzle-kit`. It concerns esbuild's development server, which we don't use, and `drizzle-kit` is not part of the running store. Do not run `npm audit fix --force`: it installs a very old version.
