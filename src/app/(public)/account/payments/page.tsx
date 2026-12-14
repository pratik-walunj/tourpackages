import { Empty, Status } from "@/components/account/lists";
import { bookingTitle } from "@/features/bookings/labels";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp, inr, titleCase } from "@/lib/utils";

export default async function Payments() {
  const { customer } = await requireCustomer("/account/payments");
  const where = { booking: { customerId: customer.id } };
  const [items, refunds] = await Promise.all([db.payment.findMany({ where: { ...where, status: { in: ["CAPTURED", "REVIEW", "FAILED"] } }, orderBy: { createdAt: "desc" }, take: 200, include: { booking: { select: { reference: true, title: true, package: { select: { title: true } } } } } }), db.refund.findMany({ where, orderBy: { createdAt: "desc" }, include: { booking: { select: { reference: true } } } })]);
  return (
    <><h1 className="mb-6 text-3xl">Payments and statements</h1>
      {items.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Payments"><table><thead><tr><th scope="col">Date</th><th scope="col">Booking</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Statement</th></tr></thead><tbody>{items.map((p) => <tr key={p.id}><td>{formatStamp(p.capturedAt ?? p.createdAt)}</td><td>{bookingTitle(p.booking)}<br /><span className="text-sm text-muted">{p.booking.reference}</span></td><td>{inr(p.amountInr)}</td><td><Status tone={p.status === "CAPTURED" ? "good" : p.status === "REVIEW" ? "warn" : "bad"}>{p.status === "CAPTURED" ? "Received" : p.status === "REVIEW" ? "Being checked" : "Failed"}</Status></td><td><a href={`/api/bookings/${p.booking.reference}/statement`} className="link">Download</a></td></tr>)}</tbody></table></div> : <Empty title="No payments yet" text="Payments and statements for your bookings appear here." />}
      {refunds.length > 0 && <><h2 className="mb-3 mt-8 text-2xl">Refunds</h2><ul className="divide-y divide-line border-y border-line">{refunds.map((r) => <li key={r.id} className="flex justify-between gap-4 py-3"><span>{r.booking.reference} · {formatStamp(r.createdAt)}</span><span className="font-semibold">{inr(r.amountInr)} · {titleCase(r.status)}</span></li>)}</ul></>}</>
  );
}
