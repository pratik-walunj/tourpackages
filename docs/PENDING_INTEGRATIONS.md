# Pending items

## Needed from the business

- [ ] Final brand name, logo, registered name, address, phone, WhatsApp and email. Call and WhatsApp buttons stay hidden until numbers are entered
- [ ] Registrations and memberships that can be proved
- [ ] Real packages, hotels, prices, departures and seats. All 39 packages are samples
- [ ] Real hotels with rooms, rates and photos, and real vehicle rates. The 18 bookable hotels and 4 vehicles are samples
- [ ] Live hotel availability from a supplier or channel manager, if you want instant hotel booking
- [ ] Legal review of the policy pages. Each one shows a draft notice and stays out of search until approved
- [ ] GST rate and invoice rules, confirmed by an accountant. The 5% rate is an assumption
- [ ] Review of travel content by someone who knows each place. No reviewer is named yet. Check permits, opening seasons and temple rules against official sources
- [ ] Real customer reviews, with evidence. None are shown today

## Accounts and services

| Item | Built | Still needed |
| --- | --- | --- |
| Razorpay | Orders, signature checks, webhook, settlement | Keys, then a test in Razorpay's own test mode. Only the local sandbox has been used |
| Travel CRM | Event queue, retries, signed webhook, log | The CRM's API details, and an adapter if it cannot accept the webhook |
| GA4, Tag Manager, Google Ads, Meta Pixel, Clarity | Consent and events | IDs, then a check in each tool |
| Google and Bing verification | Tags | Codes |
| Email and SMS | Not built | A provider. Then booking, quotation and password emails |
| Meta Conversions API | Not built | Access token and server events |
| Cloud images | Interface only | An S3, R2 or Cloudinary driver in `src/lib/storage.ts` |
| Error monitoring | Server logs only | A service such as Sentry |

## Technical notes

- `npm audit` reports three high-severity findings inside the Prisma command-line tool. It is used for builds and migrations, not in requests to the site. The suggested fix installs an older major version, so wait for a Prisma update.
- Photos come from Wikimedia Commons. Licences and authors are stored, and shown at `/image-credits`.

## Hotel and vehicle photos

Sample hotels and vehicles use real, freely licensed photos from Wikimedia Commons, captioned as examples. The list is in `src/config/example-photos.ts`, and credits appear on `/image-credits`. Before launch, upload photos of your contracted hotels and vehicles in Admin > Media, then paste each photo address into the Image field in Admin > Hotels or Admin > Vehicles. The example caption disappears when a photo is replaced.
