# Deployment

The site needs Node.js 22 or newer, PostgreSQL 15 or newer, HTTPS, and a persistent folder for uploads. A server or container with a disk suits it best. A serverless host needs a cloud storage driver first, because uploads are saved to local disk.

## First release

1. Create an empty database and set the environment variables below.
2. `npm ci`
3. `npm run db:deploy`
4. `npm run db:seed` with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` set. Remove both values afterwards.
5. `npm run build`. The build reads the database, and public settings are fixed at this point.
6. `npm start` behind a reverse proxy.
7. Call the cron route every five minutes:
   `curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain/api/cron/jobs`
8. In Razorpay, add the webhook `https://your-domain/api/webhooks/razorpay` for `payment.captured`, `payment.failed` and `refund.processed`. Turn on automatic capture.

For later releases, run steps 2, 3, 5 and 6.

## Vercel, website only

With no `DATABASE_URL`, a production build runs in preview mode. No settings are needed: push the code and deploy.

- Pages, search, filters and PDFs work from `prisma/preview.tar.gz`, a read-only copy of the starting content. It holds no accounts, customers or bookings.
- Enquiries, bookings, sign-in and Admin are closed. Forms say that nothing was sent or saved.
- Search engines are blocked unless `SITE_INDEXABLE` is `true`. Leave it unset.
- After changing the starting content or the database schema, run `npm run preview:data` and commit the file.

To switch to the full site, follow the next section. Adding `DATABASE_URL` and redeploying turns preview mode off.

## Vercel, full site

The build reads the database, so the database must hold the tables before `DATABASE_URL` is added and the site is redeployed.

1. In the Vercel project, open **Storage**, create a Postgres database (for example Neon) and connect it to the project. Check that `DATABASE_URL` now appears under **Settings > Environment Variables**.
2. Add the other variables below. Set `PAYMENTS_PROVIDER` to `none` until Razorpay is ready. Leave out `UPLOAD_DIR`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
3. On your computer, in PowerShell, load the tables and starting content. Use the database's direct (not pooled) address:
   ```powershell
   $env:DATABASE_URL="paste-the-direct-address-here"
   npm run db:deploy
   npm run db:seed
   Remove-Item Env:DATABASE_URL
   ```
   The first staff account uses `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from your `.env`. Choose a strong password first.
4. Redeploy. After later schema changes, run `npm run db:deploy` the same way before deploying.

Limits on Vercel:

- **Uploads in Admin > Media do not work**, because Vercel has no permanent disk. A cloud storage driver is needed in `src/lib/storage.ts`. Images in `public/` work.
- The cron route needs a call every five minutes. Vercel's free plan runs cron jobs only once a day, so use an outside scheduler or a paid plan.
- Put the database and the Vercel functions in the same region, close to your customers.

## Environment

| Variable | Production value |
| --- | --- |
| `DATABASE_URL` | Connection string, with TLS when the database is on another machine |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain`, with no final slash |
| `SITE_INDEXABLE` | `false` until launch, then `true`. Rebuild after changing it |
| `AUTH_SECRET`, `CRON_SECRET` | Different random values from `openssl rand -hex 32` |
| `UPLOAD_DIR` | A folder that survives releases |
| `PAYMENTS_PROVIDER` | `razorpay` or `none`. Never `mock` |
| `ALLOW_MOCK_PAYMENTS` | `false` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | From Razorpay |
| `CRM_PROVIDER`, `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_SECRET` | `webhook` and its details, or `none` |
| `NEXT_PUBLIC_GTM_ID` and other tag IDs | Optional. Rebuild after changing them |

Keep secrets in the host's secret store. Only names that begin with `NEXT_PUBLIC_` reach the browser.

## Reverse proxy

The proxy must **overwrite** `X-Forwarded-For` with the visitor's address and not add to it. Rate limits rely on that header. It must also pass the original host name.

## Backups

- Run `pg_dump --format=custom` at least daily, keep 30 days, and store copies away from the server.
- Use point-in-time recovery if the database host offers it, because the database holds bookings and payments.
- Back up `UPLOAD_DIR` on the same schedule.
- Test a restore into an empty database before launch and every quarter after that.

## Monitoring

- `/api/health` checks the app and the database.
- Errors go to the server log. No monitoring service is connected yet.
- Watch Admin for payments that need checking and for failed CRM events.

## Launch checklist

- [ ] Business details and policies approved
- [ ] Sample packages, hotels, add-ons and departures removed or replaced
- [ ] A small real payment and refund completed
- [ ] Sample-data notice switched off in Website settings
- [ ] `SITE_INDEXABLE="true"`, site rebuilt, sitemap submitted to Google and Bing
