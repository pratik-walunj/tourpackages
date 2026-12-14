# QA report

Final run: 13 December 2026, on a production build with a newly created test database. Browser tests used Chromium only.

## Summary

| Check | Result |
| --- | --- |
| Lint and type check | Passed |
| Production build | Passed |
| Unit tests | 67 of 67 passed |
| Database tests for seats and payments | 7 of 7 passed |
| Browser tests | 47 of 47 passed |
| Desktop Lighthouse performance | 89 to 100 |
| Mobile Lighthouse performance | **Target of 90 not met on the homepage and package list** |

## Passed

| Area | What was checked |
| --- | --- |
| Navigation | Mega menu by mouse and keyboard, mobile menu |
| Search | Homepage search, filters, sorting, Back button, malformed addresses, empty results |
| Packages | Itinerary, sample labels, PDF download, no price or rating markup on samples |
| Enquiries | Validation, source tracking, duplicate handling, spam trap, custom trip and contact forms |
| Booking | Instant booking, failed payment, forged success message refused, advance and balance, seat counts, private links, statement PDF |
| Payments | Signature checks, repeated webhook, simultaneous callback and webhook, wrong amount, late payment, expired holds |
| Hotels and vehicles | Search with dates, request, staff quotation, acceptance, paid booking. Server-side vehicle pricing, one-way transfers, switching a hotel off, samples hidden from search engines |
| Jyotirlinga tours | All 12 shrines have at least one tour |
| Request to book | Request, quotation, acceptance, payment, cancellation, refund |
| Accounts | Registration, sign-in limits, saved tours carried over, travellers, preferences, support, one-time reset link |
| Admin | All 32 screens open. Records in 15 sections open and save. Website updates after an edit. Old addresses redirect |
| Permissions | A content editor was refused 12 sections and could not change prices with a tampered form. Deactivation signs a person out. The last staff manager cannot be removed |
| Uploads | Images re-encoded, hidden data removed, other files refused |
| Search engines | 122 sitemap pages crawled: status, title, description, canonical, single main heading, structured data. 440 links and 221 images, none broken. Real 404 and 308 responses |
| Screen sizes | No sideways scrolling on 24 pages at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels |
| Accessibility | No WCAG A or AA violations found by axe on 24 public pages (desktop and phone) and 32 admin screens |

## Lighthouse

Measured on a local computer with other work running. Mobile results changed a lot between runs, so ranges are shown. Accessibility and best practices scored 100 on all five pages. Search scored 100, except for the sample package at 69, which is hidden from search engines on purpose.

| Page | Mobile performance | Mobile LCP | Mobile blocking time | Desktop performance |
| --- | --- | --- | --- | --- |
| Homepage | 86 to 89 | 1.5 to 2.8 s | 380 to 530 ms | 100 |
| Package list | 68 to 90 | 2.6 to 2.8 s | 290 to 1,850 ms | 100 |
| Package page | 93 to 96 | 1.4 s | 220 to 300 ms | 95 |
| Destination page | 95 (one run) | 1.5 s | 260 ms | 100 |
| Travel guide | 93 to 96 | 1.6 s | 230 to 310 ms | 89 |

Layout shift was 0 on every page. INP needs real visitors, so it has not been measured. Desktop figures, and the destination page, were measured once, before the last speed changes. Measure again on the real server.

## Problems found and fixed during testing

- Some filter addresses, such as `?sort=constructor`, were accepted as valid
- A comparison guide scrolled sideways at 320 pixels
- The menu did not fit at 1024 pixels
- Some button names read by screen readers did not match their visible text
- Two database timestamps used local time instead of UTC
- Guests could not open the quotation for their own booking from the booking page
- The build failed when Google Fonts could not be reached. The font is now part of the project

## Pending

- Razorpay in its own test mode, and live
- Delivery to a real CRM
- Analytics tags with real IDs
- Safari, Firefox and real phones
- A manual screen reader check. Automated tools find only part of the problems
- Load testing and an independent security test
- Fact-checking of travel content by people
- A backup restore
