import Link from "next/link";
import { Heading, Table } from "@/components/admin/ui";
import { Status, bookingTone } from "@/components/account/lists";
import { BOOKING_STATUS, bookingTitle } from "@/features/bookings/labels";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { addDays, formatDay, formatStamp, inr, todayInIndia } from "@/lib/utils";

export default async function Dashboard() {
  const user = await requireStaff();
  const can = { leads: user.permissions.has("leads.manage"), bookings: user.permissions.has("bookings.manage"), money: user.permissions.has("payments.manage"), content: user.permissions.has("content.manage"), audit: user.permissions.has("audit.view") };
  const since = addDays(new Date(), -30), today = todayInIndia();
  const real = { createdAt: { gte: since }, status: { not: "SPAM" as const } };
  const [newLeads, leads, won, sources, places, requests, cancels, trips, captured, review, refunds, drafts, failed] = await Promise.all([
    db.enquiry.count({ where: { status: "NEW" } }), db.enquiry.count({ where: real }), db.enquiry.count({ where: { ...real, status: "WON" } }),
    db.enquiry.groupBy({ by: ["source"], where: real, _count: true, orderBy: { _count: { source: "desc" } }, take: 8 }),
    db.enquiry.groupBy({ by: ["destination"], where: real, _count: true, orderBy: { _count: { destination: "desc" } }, take: 8 }),
    db.booking.count({ where: { status: "REQUESTED" } }), db.booking.count({ where: { status: "CANCELLATION_REQUESTED" } }),
    db.booking.findMany({ where: { status: "CONFIRMED", travelDate: { gte: today } }, orderBy: { travelDate: "asc" }, take: 8, include: { package: { select: { title: true } } } }),
    db.payment.aggregate({ where: { status: "CAPTURED", capturedAt: { gte: since } }, _sum: { amountInr: true }, _count: true }),
    db.payment.count({ where: { status: "REVIEW" } }), db.refund.count({ where: { status: "REQUESTED" } }), db.contentPage.count({ where: { needsApproval: true } }), db.integrationEvent.count({ where: { status: "DEAD" } }),
  ]);
  const todo = ([
    [can.leads, newLeads, "new enquiries to contact", "/admin/enquiries?status=NEW"], [can.bookings, requests, "booking requests waiting for a quotation", "/admin/bookings?status=REQUESTED"], [can.bookings, cancels, "cancellation requests", "/admin/bookings?status=CANCELLATION_REQUESTED"],
    [can.money, review, "payments that need checking", "/admin/payments?status=REVIEW"], [can.money, refunds, "refunds to process", "/admin/payments"], [can.content, drafts, "policy pages waiting for approval", "/admin/pages"], [can.audit, failed, "CRM events that failed", "/admin/integrations?status=DEAD"],
  ] as const).filter(([ok, n]) => ok && n > 0);
  const stats = [...(can.leads ? [["Enquiries", leads], ["Enquiries won", won]] : []), ...(can.money ? [["Payments received", inr(captured._sum.amountInr ?? 0)], ["Successful payments", captured._count]] : [])];
  return (
    <>
      <Heading title="Dashboard" />
      <section aria-labelledby="todo"><h2 id="todo" className="mb-3 text-xl">Needs attention</h2>
        {todo.length ? <ul className="card divide-y divide-line">{todo.map(([, n, label, href]) => <li key={href + label}><Link href={href} className="flex min-h-12 items-center gap-3 px-5 py-2 hover:bg-canvas"><span className="min-w-9 text-xl font-extrabold text-navy">{n}</span><span className="underline-offset-4 hover:underline">{label}</span></Link></li>)}</ul> : <p className="card p-5 text-muted">Nothing is waiting for you.</p>}</section>
      {stats.length > 0 && <section aria-labelledby="stats" className="mt-9"><h2 id="stats" className="mb-3 text-xl">Last 30 days</h2><dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">{stats.map(([l, v]) => <div key={l} className="flex flex-col-reverse justify-end border-t-2 border-navy pt-2"><dt className="text-muted">{l}</dt><dd className="text-2xl font-extrabold text-navy">{v}</dd></div>)}</dl></section>}
      {can.leads && <div className="mt-9 grid gap-8 xl:grid-cols-2">
        <section><h2 className="mb-3 text-xl">Where enquiries came from</h2><Table label="Enquiry sources, last 30 days" head={["Source", "Enquiries"]} rows={sources.map((x) => ({ key: x.source, cells: [x.source, x._count] }))} /></section>
        <section><h2 className="mb-3 text-xl">Most requested places</h2><Table label="Requested places, last 30 days" head={["Destination", "Enquiries"]} rows={places.map((x) => ({ key: x.destination, cells: [x.destination, x._count] }))} /></section></div>}
      {can.bookings && <section className="mt-9"><h2 className="mb-3 text-xl">Next confirmed trips</h2><Table label="Next confirmed trips" head={["Travel date", "Customer", "Booked", "Status"]} empty="No confirmed trips are coming up." rows={trips.map((b) => ({ key: b.id, cells: [formatDay(b.travelDate), <Link key="l" href={`/admin/bookings/${b.id}`} className="link">{b.contactName}</Link>, bookingTitle(b), <Status key="s" tone={bookingTone(b.status)}>{BOOKING_STATUS[b.status].short}</Status>] }))} /></section>}
      <p className="mt-8 text-sm text-muted">Updated {formatStamp(new Date())}</p>
    </>
  );
}
