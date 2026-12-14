# Architecture

## Layout

| Folder | Contents |
| --- | --- |
| `src/app/(public)` | Public site, booking, sign-in and customer account |
| `src/app/admin` | Staff area |
| `src/app/api` | Route handlers: payments, webhooks, PDFs, cron |
| `src/components` | Interface, grouped by feature. `ui` holds the base controls |
| `src/features` | Business rules: catalogue, enquiries, bookings, customers, admin |
| `src/lib` | Shared services: auth, database, payments, CRM, SEO, storage, validation |
| `prisma` | Schema, migrations and starting content |
| `tests` | Unit, integration and browser tests |

## Main decisions

**Rendering.** Pages are Server Components. Public detail pages are static and refresh hourly, or at once when staff save a change. Cache Components is off on purpose: it sends a page shell before the content is known, and that would stop unknown addresses returning a real 404 or 308. For the same reason there is no `loading.tsx` on public pages.

**Money.** Amounts are whole rupees stored as integers. Paise appear only when calling the payment gateway.

**Seats.** `Availability` keeps total, held and booked counts. Seats are taken by one guarded SQL update, so two people cannot take the last seat. A hold ends after the time in settings, and the cron job returns the seats.

**Payments.** The browser passes identifiers only. The server checks the signature, asks the gateway for the amount and status, and then calls `settlePayment`. That function is the only code that confirms a booking. The webhook uses it too, and a repeated call has no effect. Money that cannot be matched is marked for review and is never dropped. Staff cannot confirm a booking by hand.

**Hotel and vehicle bookings.** These share the `Booking` table with tours, so quotations, payments, refunds, accounts and statements work the same way. `kind` says what was booked, and a database check makes sure only the matching link is set. `title` and `details` keep a copy of the request, so later edits to a hotel do not change old bookings. Every one starts as a request: there is no live room or vehicle stock, and staff check availability before quoting. Estimates leave out GST because the rate depends on the supplier and tariff. The rules are in `src/features/services`.

**Sample data.** A package marked as a sample is labelled, hidden from search engines, left out of price markup, and cannot be booked instantly through a real gateway.

**Private links.** Guests open bookings and quotations with a secret link. The secret moves straight into an HttpOnly cookie, so it does not stay in the address bar, analytics or referrers.

**Admin.** Most screens come from one registry, `src/features/admin/resources.ts`. It lists the fields, rules and permission for each record type. To add a field, change the schema, create a migration and add one line there. Permissions are checked on the server for each page and each save, and fields a person may not edit are ignored even if submitted.

**CRM.** Events are saved in the same transaction as the change they describe, then delivered with retries and a stable idempotency key. No CRM contract is assumed. The current adapter posts signed JSON to a URL. To support a specific CRM, add an adapter in `src/lib/crm`.

**Analytics.** Tags load only after consent and only when an ID is set. Events are de-duplicated before sending.

**Search.** Titles, canonicals and index rules come from `src/lib/seo/metadata.ts`. Sitemaps apply the same rules, so they never list a hidden page. Filtered lists are not indexed. Departure-city pages exist only when an editor creates one.

## Security

- Passwords use scrypt. Session tokens are random and stored only as hashes. Staff sessions last 12 hours.
- Server Actions check the request origin, and the JSON endpoints do the same.
- All input is validated on the server. Database access uses Prisma or parameterised SQL.
- Sign-in, registration, enquiries, coupons and bookings are rate limited.
- Uploads are decoded and re-encoded, which removes location data.
- The site does not ask for identity document numbers.
- The content security policy allows inline scripts, because static pages cannot carry a per-request nonce.
