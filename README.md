# India tour booking platform

A tour website with destination guides, packages, hotel and vehicle booking, enquiries, quotations, online booking, customer accounts and an admin panel. Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7 and PostgreSQL.

The brand name, packages, prices, hotels and departure dates are **samples**. They are labelled on the site, hidden from search engines, and cannot be booked instantly through a real payment gateway. Vehicle rates are samples too.

## Run it locally

You need Node.js 22 or newer. You do not need to install PostgreSQL: the project runs its own copy on port 54329.

1. `npm install`
2. Copy `.env.example` to `.env`. Set `AUTH_SECRET`, `CRON_SECRET` and `SEED_ADMIN_PASSWORD` (12 characters or more). To try payments, set `PAYMENTS_PROVIDER="mock"`, `ALLOW_MOCK_PAYMENTS="true"` and any value for `RAZORPAY_KEY_SECRET`.
3. `npm run db:dev` and leave it running for step 4
4. In a second terminal: `npm run db:deploy`, then `npm run db:seed`
5. `npm run dev`, then open <http://localhost:3000>

After the first setup, `npm run dev` is enough. It starts the local database in the background if it is not running, for example after a computer restart. Its messages go to `db-dev.log`.

Sign in at `/login`. Staff go to `/admin` and customers go to `/account`. The first staff account uses `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev`, `npm run build`, `npm start` | Develop, build, serve |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm test` | Unit tests |
| `npm run test:integration` | Seat and payment tests on a separate `_test` database |
| `npm run test:e2e` | Browser tests on a production build. Run `npx playwright install chromium` once first |
| `npm run db:migrate` | Create a migration after a schema change |
| `npm run db:seed` | Load starting content. It keeps existing records |
| `npm run docs:destinations` | Rebuild the destination plan from the database |

Tests need `npm run db:dev` running. They recreate a separate database and never touch development data.

## Documents

- [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md): how the code is organised, and why
- [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) and [TASK_TRACKER.md](TASK_TRACKER.md): phases and status
- [DESTINATION_MASTER_PLAN.md](DESTINATION_MASTER_PLAN.md): every place covered
- [QA_REPORT.md](QA_REPORT.md): what was tested and the results
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [docs/API.md](docs/API.md), [docs/PENDING_INTEGRATIONS.md](docs/PENDING_INTEGRATIONS.md)
