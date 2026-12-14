import Link from "next/link";
import { BookingList, Empty } from "@/components/account/lists";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { todayInIndia } from "@/lib/utils";

export default async function Overview() {
  const { customer, id } = await requireCustomer();
  const mine = { customerId: customer.id };
  const [upcoming, enquiries, quotes, bookings, saved] = await Promise.all([
    db.booking.findMany({ where: { ...mine, travelDate: { gte: todayInIndia() }, status: { in: ["REQUESTED", "AWAITING_PAYMENT", "CONFIRMED", "CANCELLATION_REQUESTED"] } }, orderBy: { travelDate: "asc" }, take: 5, include: { package: { select: { title: true } } } }),
    db.enquiry.count({ where: mine }), db.quotation.count({ where: { ...mine, status: "SENT", validUntil: { gte: todayInIndia() } } }), db.booking.count({ where: mine }), db.wishlist.count({ where: { userId: id } }),
  ]);
  return (
    <>
      <h1 className="text-3xl">Hello, {customer.name.split(" ")[0]}</h1>
      <ul className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{[["Quotations to answer", quotes, "/account/quotations"], ["Bookings", bookings, "/account/bookings"], ["Enquiries", enquiries, "/account/enquiries"], ["Saved tours", saved, "/account/saved"]].map(([l, n, h]) => <li key={String(h)} className="border-t-2 border-navy pt-3"><Link href={String(h)} className="group block"><span className="block text-3xl font-extrabold text-navy">{n}</span><span className="text-muted group-hover:underline">{l}</span></Link></li>)}</ul>
      <h2 className="mb-4 mt-10 text-2xl">Upcoming trips</h2>
      {upcoming.length ? <BookingList items={upcoming} /> : <Empty title="No trips planned yet" text="When you request or book a tour, it appears here." href="/tour-packages" label="Browse tour packages" />}
    </>
  );
}
