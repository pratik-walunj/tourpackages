# Development plan

| Phase | Scope | Check before moving on |
| --- | --- | --- |
| 1. Foundation | Design system, schema, homepage, navigation | Lint, types, build |
| 2. Destinations and packages | States, places, categories, packages, search, filters | Route check, screenshots |
| 3. Enquiries and content | Forms, lead sources, guides, policies, PDF itineraries | Validation and spam tests |
| 4. Booking and payments | Request to book, instant booking, quotations, refunds | Seat and settlement tests |
| 5. Accounts and admin | Customer area, staff roles, editing, audit log | Permission tests for each role |
| 6. Search and analytics | Metadata, structured data, sitemaps, consent | Crawl of every indexed page |
| 7. Quality and launch | Browser tests, accessibility, speed, documents | [QA_REPORT.md](QA_REPORT.md) |

All seven phases are built. Current status is in [TASK_TRACKER.md](TASK_TRACKER.md). What remains depends on real business information and live accounts: see [docs/PENDING_INTEGRATIONS.md](docs/PENDING_INTEGRATIONS.md).

## Suggested order after this build

1. Enter business details and replace the sample packages.
2. Have policies and travel content checked by qualified people.
3. Connect Razorpay in test mode, then live mode.
4. Connect email, then the CRM.
5. Launch with indexing off, check everything, then set `SITE_INDEXABLE="true"`.
