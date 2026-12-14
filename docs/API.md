# API

Forms use Next.js Server Actions, which are internal and not a public API. These are the HTTP endpoints. Browser endpoints refuse requests from other sites.

| Endpoint | Access | Purpose |
| --- | --- | --- |
| `GET /api/health` | Public | App and database check |
| `GET /api/packages/[slug]/itinerary` | Public | Itinerary PDF |
| `GET /api/packages/cards` | Public | Card data for saved and recently viewed tours |
| `POST /api/wishlist` | Same site | Saves a tour to the signed-in account |
| `GET /api/access?ref&token` | Private link | Swaps a link token for a cookie and redirects |
| `GET /api/bookings/[reference]/statement` | Owner | Payment statement PDF |
| `POST /api/payments/verify` | Same site | Checks a payment after checkout |
| `POST /api/payments/mock` | Local testing | Plays the part of the gateway |
| `POST /api/webhooks/razorpay` | Signed | Payment and refund events |
| `GET /api/cron/jobs` | `CRON_SECRET` | Ends seat holds, sends CRM events, removes old rows |

## Payment check

Request: `{ "orderId", "paymentId", "signature" }`. Response: `{ "result" }`, with one of these values.

| Result | Meaning |
| --- | --- |
| `confirmed` | Payment verified and booking updated |
| `already` | Already processed |
| `pending` | The gateway has not captured the payment. The webhook will finish it |
| `review` | Money arrived but could not be matched. Staff must check it |

A wrong signature returns 400.

## Events sent to a CRM

With `CRM_PROVIDER="webhook"`, each event is posted as JSON:

```json
{ "id": "enquiry.created:ENQ-XXXXXXXX:1", "type": "enquiry.created", "createdAt": "…", "data": { } }
```

- `Idempotency-Key` repeats the `id`. It stays the same on every retry, so use it to ignore duplicates.
- `X-Signature-SHA256` is the HMAC-SHA256 of the raw body, made with `CRM_WEBHOOK_SECRET`. Check it before trusting the request.
- Any 2xx reply means received. Anything else is retried up to eight times with growing gaps.

`booking.requested` for a hotel or vehicle carries `kind`, `title` and `details` in place of `packageCode`.

Types sent today: `enquiry.created`, `enquiry.repeated`, `customer.registered`, `quotation.sent`, `quotation.accepted`, `booking.requested`, `booking.status_changed`, `payment.captured`, `payment.refunded`.
