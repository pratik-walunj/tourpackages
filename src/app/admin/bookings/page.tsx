import type { Metadata } from "next";
import Link from "next/link";
import { bookingTone, Status } from "@/components/account/lists";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { PAYMENT_STATE } from "@/features/admin/labels";
import { BOOKING_KIND, BOOKING_STATUS, bookingTitle, isSample } from "@/features/bookings/labels";
import type { BookingStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, inr } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookings" };
const TAKE = 30;
const STATUSES = Object.fromEntries(Object.entries(BOOKING_STATUS).map(([k, v]) => [k, v.short]));
export default async function Bookings({ searchParams }: ListProps) {
  await requireStaff("bookings.manage");
  const raw = await searchParams, { q, status, page } = listParams(raw, STATUSES);
  const has = { contains: q, mode: "insensitive" as const };
  const where = { ...(status && { status: status as BookingStatus }), ...(q && { OR: [{ contactName: has }, { contactPhone: { contains: q } }, { contactEmail: has }, { reference: has }, { title: has }, { package: { title: has } }] }) };
  const [rows, total] = await Promise.all([db.booking.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: { package: { select: { title: true, isDemo: true } } } }), db.booking.count({ where })]);
  return (
    <><Heading title="Bookings" /><Toolbar q={q} status={status} statuses={STATUSES} placeholder="Customer, tour, hotel, vehicle or reference" />
      <Table label="Bookings" empty={q || status ? "Nothing matches this search." : "No bookings yet."} head={["Booking", "Booked", "Travel date", "Travellers", "Total", "Payment", "Status"]}
        rows={rows.map((b) => ({ key: b.id, cells: [<span key="n"><Link href={`/admin/bookings/${b.id}`} className="link">{b.contactName}</Link><br /><span className="whitespace-nowrap text-sm text-muted">{b.reference}</span></span>, <span key="t">{bookingTitle(b)}{isSample(b) && " (sample)"}<br /><span className="text-sm text-muted">{BOOKING_KIND[b.kind]}</span></span>, formatDay(b.travelDate), b.adults + b.children, inr(b.totalInr), PAYMENT_STATE[b.paymentState], <Status key="s" tone={bookingTone(b.status)}>{BOOKING_STATUS[b.status].short}</Status>] }))} />
      <Pagination path="/admin/bookings" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
