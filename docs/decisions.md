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

## Orders

- **What customers fill in** is set by the admin at `/admin/orders/details`: the phone is required, optional or left out, the notes can be left out, and there can be questions for the whole order. Name and email are always required, because a guest opens an order with its number and email. The order keeps the answers with their labels.
- **Phone numbers** are saved in full, such as `+966512345678`, from the country the customer picked (`src/lib/phone.ts`). Orders from before this may hold a number without its country code, and those get no WhatsApp button.
- **Transfers:** when the admin switches them on at `/admin/orders/transfer`, the order page of an unpaid order says where to send the money. An admin confirms that it arrived, and the order keeps the reference, who confirmed it and when. A reference that another order already has needs a second confirmation, because reusing a receipt is a common trick. References are compared by their letters and digits only, so `FT-123` and `ft 123` are the same transfer. An order in another currency also shows the SAR amount saved with it. A confirmation can be taken back only while nothing was sent to the customer.
- **Ready messages** (`delivery_messages`) are texts with names in braces. The store fills in the customer, order, product and answers; the admin types the rest, such as `{الكود}`. The server refuses to save an order's message while such a name is still in it. The order keeps the finished text, so changing a ready message changes no order. With several products, the least finished one decides the order's status. A rental can't be delivered without an end date.
- **Telling the customer:** the store sends no email yet. A button opens WhatsApp with a link to the order, and the admin sends it. The code itself is never put in that message.

## Products

- **No sizes or colours.** Each product has one price and one stock count.
- **Fields:** the admin chooses what each product asks the customer for, such as a player ID, and in what order: short text, long text, a number, a choice from a list, a date, or an agreement checkbox. Each one is required or optional and can have a help text.
- **Facts customers read** (`specs`): a name and a value that the admin makes up for each product, such as "المنطقة: السعودية".
- **Optional texts:** platform, delivery speed, warranty and game title may be empty, and the store then leaves them out. A product with no duration says "ملكية دائمة" if its category sells things for good. A product without delivery steps of its own shows the ones of its category.
- **Descriptions** are plain text with a few marks (`##`, `**`, `-`, `1.`), never HTML, so nothing an admin pastes can run in a customer's browser. See `src/features/catalog/rich-text.ts`.
- **Drafts and archive:** a hidden product can be opened only by an admin, at `/preview/<id>`. Archiving hides a product and keeps it for old orders; products are never deleted.
- **Filled in at checkout,** once per product in the cart, whatever the quantity. Every product has its own answers, so one order can top up two different games.
- **Saved on the order line with the field's label,** so changing a product's fields does not alter old orders.
- **Postponed:** answers that change the price, and customers uploading images or files.

## Categories

- **Made by the admin** at `/admin/categories`: name, the word stamped on product pictures, icon, colour, text of the buy button, delivery steps, fields that new products start with, and their order in the store. The first four came with the migration that added the table.
- **A product is in exactly one category,** kept in `products.service_type` as the category's slug. The slug is also in the store's links, so it can't be changed later.
- **Hiding a category takes its products off sale too.** Anything that shows or sells products must use `isOnSale` from `src/features/catalog/queries.ts`, not `products.active` alone.
- **Only an empty category can be deleted,** counting archived products.
- **Sale kind** (for good, subscription or rental) is what the code looks at, never the slug. A rental is what makes the end date appear in an order.
- **Colours and icons come from a fixed set,** so the text on them is always readable.
- **Orders keep their own copy** of the badge, colour and sale kind, so changing or deleting a category does not alter old orders.

## Look of the store

- **Set by the admin** at `/admin/appearance`: name, logo, colours, order and titles of the home page's parts, featured products, the strip at the top, game buttons, footer, contact details, and pages such as the refund policy. Never write the store's name or a game's name in a component; read them with `getStoreSettings`.
- **One row for each part** in `store_settings`. A part without a row looks the way `DEFAULT_SETTINGS` says, so a new store works before anything is set.
- **Cached and part of the pages built ahead of time,** so the name and colours never flash. A save shows straight away where it was made and within a minute on other copies of the app. A build without a database uses the usual look and catches up after the first visit.
- **Colours come from ready-made sets** (`src/features/appearance/palettes.ts`). A test checks that every text in them stays readable.
- **Game buttons and search words** share one list. A product belongs to a game when its name, game or platform has one of the game's names.
- **Policies are written by the owner.** The migration only adds empty drafts, and customers see a page once it is published.
- **Links in contact details** may only lead to the network they are for.

## Discover section (دوّر وشوف)

- **Two scenes for one section.** A mouse and at least 1024 px get the torch; everything else, tablets too, gets the card. They are drawn with WebGL 2 directly, without a library, and only the one that is needed is loaded, shortly before the customer scrolls to it.
- **The admin chooses the products** and their order at `/admin/appearance/home`, up to 10 (`home.carousel`). Without a choice it shows the first available ones. Sold-out and hidden products are left out until they are back.
- **It must work without the scene.** The server sends plain posters with links. They stay when the device has no WebGL 2, saves data, or keeps losing its graphics chip.
- **Depth in pictures** is guessed in the customer's browser (`depth.ts`), so any uploaded picture works. The pictures that came with the store have maps made by hand in `public/products/depth`, which look better.
- **Text on the card is drawn into a picture,** so the name, price and button are also on the page as real text and links.

## Product images

- **Stored in our PostgreSQL** (`uploaded_images`) and served from `/media/<id>` with a permanent cache, so there is no storage service to set up or pay for yet. If images start to make the database or its backups large, move them to an object store; only the upload route and `/media` need to change.
- **Made smaller in the admin's browser** to 1600 px WebP before upload. The server accepts PNG, JPEG and WebP up to 4 MB and checks the file's own bytes. SVG is refused because it can contain scripts.
- **Shown in the size the page needs** (`src/features/catalog/product-picture.ts`), made by Next.js on the first request. Never put a product's `imageUrl` straight into an `<img>` on a page with many of them.
- **Logos and share pictures** are saved as PNG or JPEG, because places outside the store may not show WebP. A logo is also saved as a small square for browser tabs.
- **Not removed yet:** an image taken off a product, or a logo that was replaced, stays in the database, because a copy of the product may still use it.

## Protection

- **Nothing is delivered before payment is confirmed.** The server refuses it, not only the admin page.
- **Attempts are limited** for sign-in, sign-up and order lookup, and counted in our database because hosting may run several copies of the app. Limits by IP address need Cloudflare or Vercel in front.
- **No default admin password.** `npm run setup` generates one in `.env`; the seed creates an admin only when both values are set.

## Language

Arabic only, right to left, with the Cairo font and 0-9 digits. Texts are written directly in the components, except those the admin sets. If we add a second language later, we will need a translation library and will have to move them out.

## Add when a feature needs it

- **Zod** for validating forms and callbacks
- **Playwright** for a full browser test of checkout, before taking real payments

## Still open

- **Hosting:** any host that runs Node.js and PostgreSQL will work, but it must sit behind Vercel or Cloudflare. They tell us the visitor's country; without them everyone sees SAR.

## Known issue

`npm audit` reports a moderate esbuild warning through `drizzle-kit`. It concerns esbuild's development server, which we don't use, and `drizzle-kit` is not part of the running store. Do not run `npm audit fix --force`: it installs a very old version.
