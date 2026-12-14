import { BookingList, Empty } from "@/components/account/lists";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function Bookings() {
  const { customer } = await requireCustomer("/account/bookings");
  const items = await db.booking.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 100, include: { package: { select: { title: true } } } });
  return <><h1 className="text-3xl">Bookings</h1><p className="mb-6 mt-2 text-muted">Open a booking to pay, download documents or request a cancellation.</p>{items.length ? <BookingList items={items} /> : <Empty title="No bookings yet" text="If you booked as a guest, open your private booking link and choose “Add to my account”." href="/tour-packages" label="Browse tour packages" />}</>;
}
