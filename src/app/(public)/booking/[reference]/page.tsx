import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CancelRequest, HoldTimer, PayButtons, TrackConfirmed } from "@/components/booking/checkout";
import { PriceTable } from "@/components/booking/price-table";
import { packageHref } from "@/components/packages/package-card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ActionForm } from "@/components/ui/action-form";
import { buttonVariants } from "@/components/ui/button";
import { HOTEL_CATEGORIES } from "@/config/site";
import { findBooking } from "@/features/bookings/access";
import { BOOKING_STATUS, bookingDetails, isSample } from "@/features/bookings/labels";
import type { PriceLine } from "@/features/bookings/pricing";
import { expireHolds, payable } from "@/features/bookings/service";
import { claimBooking } from "@/features/customers/actions";
import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { addDays, formatDay, formatStamp, inr } from "@/lib/utils";

export const metadata: Metadata = { title: "Your Booking", robots: { index: false, follow: false } };
type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ token?: string }> };

export default async function BookingPage({ params, searchParams }: Props) {
  const [{ reference }, { token }] = await Promise.all([params, searchParams]);
  if (token) redirect(`/api/access?ref=${encodeURIComponent(reference)}&token=${encodeURIComponent(String(token))}`);
  await expireHolds();
  const found = await findBooking(reference);
  if (!found) notFound();
  const [b, s, user] = await Promise.all([
    db.booking.findUniqueOrThrow({ where: { id: found.id }, include: { package: { include: { state: true } }, departure: true, travellers: { orderBy: { createdAt: "asc" } }, payments: { where: { status: { in: ["CAPTURED", "REVIEW"] } }, orderBy: { createdAt: "asc" } }, refunds: true, quotations: { where: { status: "SENT" } } } }),
    getSettings(), getUser(),
  ]);
  const st = BOOKING_STATUS[b.status];
  const pay = paymentProvider() ? payable(b) : null;
  const review = b.payments.some((p) => p.status === "REVIEW");
  const options = pay && !review ? pay.kinds.map((kind) => ({ kind, amount: kind === "ADVANCE" ? b.advanceInr : pay.due, label: kind === "ADVANCE" ? "Pay advance" : kind === "BALANCE" ? "Pay balance" : "Pay in full" })) : [];
  const due = b.totalInr - b.paidInr;
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Booking", href: "/booking" }, { label: b.reference, href: `/booking/${b.reference}` }]} />
      <div className="mt-3 rounded-card border border-line bg-white p-6 sm:p-8">
        <p className="text-muted">Booking {b.reference}</p>
        <h1 className="mt-1 text-3xl">{st.title}</h1>
        <p className="mt-2 max-w-prose text-lg">{b.status === "EXPIRED" && review ? "Your payment arrived after the hold ended. Our team is checking it and will contact you. Please do not pay again." : st.text}</p>
        {review && <p role="status" className="mt-4 rounded-control bg-[#fff8e6] p-3 font-medium text-[#5c3d00]">One payment needs a manual check. We will contact you. Please do not pay again.</p>}
        {b.status === "REQUESTED" && b.quotations.map((q) => <Link key={q.id} href={`/quotation/${q.reference}`} className={`${buttonVariants()} mt-5`}>View your quotation</Link>)}
        {options.length > 0 && <div className="mt-6 space-y-4">{b.status === "AWAITING_PAYMENT" && b.holdExpiresAt && <HoldTimer until={b.holdExpiresAt.toISOString()} />}<PayButtons reference={b.reference} brand={s.name} options={options} /></div>}
        {b.status === "AWAITING_PAYMENT" && !paymentProvider() && <p className="mt-4">Online payment is not available yet. Our team will contact you with payment details.</p>}
        {b.status === "CONFIRMED" && due > 0 && <p className="mt-4">The balance of <strong>{inr(due)}</strong> is due {b.package ? `by ${formatDay(addDays(b.travelDate, -s.balanceDays))}` : `before ${formatDay(b.travelDate)}`}.</p>}
        {b.status === "EXPIRED" && !review && b.package && <Link href={`/booking?package=${b.package.slug}`} className={`${buttonVariants()} mt-5`}>Book again</Link>}
      </div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <section><h2 className="text-2xl">{b.package ? "Trip details" : "Booking details"}</h2><dl className="mt-3">{[...(b.package ? [["Tour", <Link key="t" href={packageHref(b.package)} className="link">{b.package.title}</Link>], ["Start date", formatDay(b.travelDate)], ["Travellers", b.travellers.map((t) => `${t.fullName} (${t.age})`).join(", ")], ["Rooms and hotels", b.hotelCategory && `${b.rooms} ${b.rooms === 1 ? "room" : "rooms"}, ${HOTEL_CATEGORIES[b.hotelCategory]}`]] : bookingDetails(b.details)), ["Contact", `${b.contactName}, ${b.contactPhone}, ${b.contactEmail}`], ["Special requests", b.specialRequest]].map(([k, v]) => v && <div key={String(k)} className="border-t border-line py-3 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4"><dt className="text-muted">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>)}</dl></section>
          <section><h2 className="text-2xl">Payments</h2>{b.payments.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{b.payments.map((p) => <li key={p.id} className="flex flex-wrap justify-between gap-2 py-3"><span>{formatStamp(p.capturedAt ?? p.createdAt)}<span className="block text-sm text-muted">{p.status === "REVIEW" ? "Being checked" : "Received"}{p.provider === "mock" && " · Test payment"} · {p.providerPaymentId}</span></span><strong>{inr(p.amountInr)}</strong></li>)}</ul> : <p className="mt-2 text-muted">No payments yet.</p>}
            {b.refunds.length > 0 && <><h3 className="mt-5">Refunds</h3><ul className="mt-2">{b.refunds.map((r) => <li key={r.id} className="flex justify-between border-t border-line py-2"><span>{r.status === "PROCESSED" ? "Refunded" : r.status === "REQUESTED" ? "In progress" : "Not approved"}</span><strong>{inr(r.amountInr)}</strong></li>)}</ul></>}</section>
        </div>
        <aside className="space-y-5">
          <div className="card p-5"><h2 className="text-lg">{b.mode === "REQUEST" && b.status === "REQUESTED" ? "Estimate" : "Price"}</h2>{isSample(b) && <p className="text-sm text-[#5c3d00]">Sample prices. Not a real charge.</p>}<div className="mt-3"><PriceTable price={{ lines: b.priceBreakdown as PriceLine[], discountInr: b.discountInr, taxInr: b.taxInr, totalInr: b.totalInr }} estimate={b.status === "REQUESTED"} /></div>{!b.package && b.status === "REQUESTED" && <p className="mt-2 text-sm text-muted">GST{b.kind === "VEHICLE" && ", tolls, parking and state taxes"} not included. Your quotation shows the full amount.</p>}{b.paidInr > 0 && <p className="mt-3 flex justify-between font-semibold"><span>Paid</span><span>{inr(b.paidInr)}</span></p>}</div>
          <div className="flex flex-wrap gap-3"><a href={`/api/bookings/${b.reference}/statement`} className={buttonVariants({ variant: "outline" })}>Download statement (PDF)</a>{b.package && <a href={`/api/packages/${b.package.slug}/itinerary`} className={buttonVariants({ variant: "outline" })}>Download itinerary (PDF)</a>}</div>
          {b.status === "CONFIRMED" && <CancelRequest reference={b.reference} />}
          {!b.customerId && (user?.customer ? <ActionForm action={claimBooking.bind(null, b.reference)} submit="Add to my account" variant="navy" />
            : <p className="text-sm text-muted">You can open this page on this device for 60 days. <Link href={`/register?next=/booking/${b.reference}`} className="link">Create an account</Link> to keep it with your other trips.</p>)}
        </aside>
      </div>
      {b.status === "CONFIRMED" && <TrackConfirmed reference={b.reference} value={b.totalInr} />}
    </div>
  );
}
