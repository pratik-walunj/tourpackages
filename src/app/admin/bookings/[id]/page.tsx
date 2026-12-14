import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookingTone, Status } from "@/components/account/lists";
import { ShareLink } from "@/components/admin/share-link";
import { Details, Heading, Panel, Table, type IdProps } from "@/components/admin/ui";
import { ActionForm, FInput, FSelect, FTextarea } from "@/components/ui/action-form";
import { buttonVariants } from "@/components/ui/button";
import { HOTEL_CATEGORIES, SITE_URL } from "@/config/site";
import { PAYMENT_STATE, PAYMENT_STATUS } from "@/features/admin/labels";
import { requestRefund, setBookingStatus, settleRefund } from "@/features/admin/operations";
import { BOOKING_KIND, BOOKING_STATUS, bookingDetails, bookingTitle, isSample } from "@/features/bookings/labels";
import { nextStatuses } from "@/features/bookings/service";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, formatStamp, inr, titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "Booking" };
export default async function Booking({ params }: IdProps) {
  const user = await requireStaff("bookings.manage");
  const { id } = await params;
  const b = await db.booking.findUnique({ where: { id }, include: { package: true, travellers: { orderBy: { createdAt: "asc" } }, addOns: { include: { addOn: true } }, payments: { orderBy: { createdAt: "desc" } }, refunds: { orderBy: { createdAt: "desc" } }, quotations: true, coupon: true } });
  if (!b) notFound();
  const log = await db.auditLog.findMany({ where: { entity: "Booking", entityId: id }, orderBy: { createdAt: "desc" }, take: 30, include: { user: { select: { name: true } } } });
  const lines = b.priceBreakdown as { label: string; quantity: number; unitInr: number; amountInr: number }[];
  const next = nextStatuses(b.status), money = user.permissions.has("payments.manage");
  const received = b.payments.filter((p) => p.status === "CAPTURED" || p.status === "REVIEW").reduce((n, p) => n + p.amountInr, 0) - b.refunds.filter((r) => r.status !== "REJECTED").reduce((n, r) => n + r.amountInr, 0);
  return (
    <><Heading title={b.contactName} text={`${b.reference}, requested ${formatStamp(b.createdAt)}`} back={["All bookings", "/admin/bookings"]}><Status tone={bookingTone(b.status)}>{BOOKING_STATUS[b.status].short}</Status></Heading>
      {isSample(b) && <p className="mb-5 rounded-control border border-[#e7c66b] bg-[#fff8e6] px-4 py-3 text-[#5c3d00]">This booking is for a sample {BOOKING_KIND[b.kind].toLowerCase()}, not a real offer.</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title={b.kind === "PACKAGE" ? "Trip" : BOOKING_KIND[b.kind]}><Details items={[...(b.kind === "PACKAGE" ? [["Package", bookingTitle(b)], ["Travel date", formatDay(b.travelDate)], ["Hotels", b.hotelCategory && HOTEL_CATEGORIES[b.hotelCategory]], ["Adults", b.adults], ["Children", b.children], ["Rooms", b.rooms]] as [string, string | number | null][] : bookingDetails(b.details)), ["Type", b.mode === "INSTANT" ? "Instant booking" : "Request to book"], ["Phone", <a key="p" className="link" href={`tel:${b.contactPhone}`}>{b.contactPhone}</a>], ["Email", <a key="e" className="link" href={`mailto:${b.contactEmail}`}>{b.contactEmail}</a>], ["Seats held until", b.holdExpiresAt && formatStamp(b.holdExpiresAt)], ["Cancellation reason", b.cancelReason]]} />
            {b.specialRequest && <div className="mt-4 border-t border-line pt-4"><p className="text-sm text-muted">Special request</p><p className="whitespace-pre-line break-words">{b.specialRequest}</p></div>}</Panel>
          {b.travellers.length > 0 && <Panel title="Travellers"><ul className="divide-y divide-line">{b.travellers.map((t) => <li key={t.id} className="py-2">{t.fullName}, {t.age}{t.isLead && <span className="text-muted"> (lead traveller)</span>}</li>)}</ul></Panel>}
          <Panel title="Price"><Table label="Price breakdown" head={["Item", "Quantity", "Amount"]} rows={[...lines.map((l, i) => ({ key: `l${i}`, cells: [l.label, l.quantity, inr(l.amountInr)] })), ...(b.discountInr ? [{ key: "d", cells: [`Discount${b.coupon ? ` (${b.coupon.code})` : ""}`, "", `−${inr(b.discountInr)}`] }] : []), ...(b.taxInr ? [{ key: "t", cells: ["Tax", "", inr(b.taxInr)] }] : []), { key: "total", cells: [<strong key="a">Total</strong>, "", <strong key="b">{inr(b.totalInr)}</strong>] }]} />{b.kind !== "PACKAGE" && b.status === "REQUESTED" && <p className="mt-3 text-muted">This estimate does not include GST{b.kind === "VEHICLE" && ", tolls, parking or state taxes"}. Add them to the quotation.</p>}</Panel>
          <Panel title="Payments"><Details items={[["State", PAYMENT_STATE[b.paymentState]], ["Received", inr(b.paidInr)], ["Balance", inr(Math.max(0, b.totalInr - b.paidInr))]]} />
            <div className="mt-4"><Table label="Payments" empty="No payment has been started." head={["Date", "Amount", "Status", "Gateway reference", "Note"]} rows={b.payments.map((p) => ({ key: p.id, cells: [formatStamp(p.capturedAt ?? p.createdAt), inr(p.amountInr), <Status key="s" tone={p.status === "CAPTURED" ? "good" : p.status === "REVIEW" ? "warn" : "plain"}>{PAYMENT_STATUS[p.status]}</Status>, <span key="r" className="break-all text-sm">{p.providerPaymentId ?? p.providerOrderId}</span>, p.failureReason ?? ""] }))} /></div></Panel>
          {money && (received > 0 || b.refunds.length > 0) && <Panel title="Refunds">
            {b.refunds.map((r) => <div key={r.id} className="border-b border-line pb-4 mb-4"><p className="font-semibold">{inr(r.amountInr)}, {titleCase(r.status)}</p><p className="text-sm text-muted">{formatStamp(r.createdAt)}. {r.reason}{r.providerRefundId && ` (${r.providerRefundId})`}</p>
              {r.status === "REQUESTED" && <div className="mt-3"><ActionForm action={settleRefund.bind(null, r.id)} submit="Update refund" variant="navy"><div className="grid gap-4 sm:grid-cols-2"><FSelect name="result" label="Result"><option value="PROCESSED">Paid to customer</option><option value="REJECTED">Not approved</option></FSelect><FInput name="providerRefundId" label="Refund reference" hint="From the gateway or bank" /></div></ActionForm></div>}</div>)}
            {received > 0 && <ActionForm action={requestRefund.bind(null, b.id)} submit="Record refund request" variant="outline" resetOnSuccess><div className="grid gap-4 sm:grid-cols-2"><FInput name="amountInr" label="Amount (₹)" inputMode="numeric" hint={`Up to ${inr(received)}`} /><FInput name="reason" label="Reason" /></div></ActionForm>}</Panel>}
        </div>
        <div className="space-y-6">
          <Panel title="Next step">
            {b.status === "REQUESTED" && user.permissions.has("quotes.manage") && <><p className="mb-3 text-muted">Check availability, then send a quotation. The customer can accept it and pay the advance.</p><Link href={`/admin/quotations/new?booking=${b.id}`} className={buttonVariants({ variant: "primary" })}>Create quotation</Link></>}
            {b.status === "AWAITING_PAYMENT" && <p className="text-muted">The booking confirms itself once the payment gateway verifies the payment.</p>}
            {next.length > 0 ? <div className="mt-5"><ActionForm action={setBookingStatus.bind(null, b.id)} submit="Change status" variant="navy" confirm="Change the status of this booking?"><FSelect name="status" label="Change status to" defaultValue=""><option value="">Choose…</option>{next.map((n) => <option key={n} value={n}>{BOOKING_STATUS[n].short}</option>)}</FSelect><FTextarea name="reason" label="Reason or note" rows={2} hint="Required for a cancellation" /></ActionForm></div> : <p className="text-muted">This booking is closed.</p>}
          </Panel>
          {b.quotations.length > 0 && <Panel title="Quotations"><ul className="space-y-2">{b.quotations.map((x) => <li key={x.id}><Link href={`/admin/quotations/${x.id}`} className="link">{x.reference}</Link>, {inr(x.totalInr)}, {titleCase(x.status)}</li>)}</ul></Panel>}
          <Panel title="Customer link"><ShareLink url={`${SITE_URL}/booking/${b.reference}?token=${b.accessToken}`} phone={b.contactPhone} email={b.contactEmail} subject={`Your booking ${b.reference}`} message={`Hello ${b.contactName}, here is your booking for ${bookingTitle(b)}.`} /></Panel>
          <Panel title="History">{log.length ? <ul className="space-y-3">{log.map((l) => <li key={l.id}><p>{l.summary}</p><p className="text-sm text-muted">{l.user?.name ?? "System"}, {formatStamp(l.createdAt)}</p></li>)}</ul> : <p className="text-muted">No changes yet.</p>}</Panel>
        </div>
      </div></>
  );
}
