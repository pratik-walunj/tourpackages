import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Details, Heading, Panel, type IdProps } from "@/components/admin/ui";
import { ActionForm } from "@/components/ui/action-form";
import { INTERESTS } from "@/config/site";
import { ENQUIRY_STATUS } from "@/features/admin/labels";
import { createResetLink } from "@/features/admin/operations";
import { BOOKING_STATUS, bookingTitle } from "@/features/bookings/labels";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, formatStamp, inr } from "@/lib/utils";

export const metadata: Metadata = { title: "Customer" };
type Prefs = { interests?: string[]; hotel?: string; budget?: string; meal?: string; notes?: string };
export default async function Customer({ params }: IdProps) {
  const staff = await requireStaff("customers.view");
  const c = await db.customer.findUnique({ where: { id: (await params).id }, include: { user: { select: { id: true, lastLoginAt: true } }, enquiries: { orderBy: { createdAt: "desc" }, take: 20 }, bookings: { orderBy: { createdAt: "desc" }, take: 20, include: { package: { select: { title: true } } } } } });
  if (!c) notFound();
  const p = (c.preferences ?? {}) as Prefs;
  return (
    <><Heading title={c.name} back={["All customers", "/admin/customers"]} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Contact"><Details items={[["Phone", c.phone], ["Email", c.email], ["City", c.city], ["Joined", formatStamp(c.createdAt)], ["Last signed in", c.user?.lastLoginAt && formatStamp(c.user.lastLoginAt)]]} /></Panel>
        <Panel title="Travel preferences"><Details items={[["Interests", p.interests?.map((i) => INTERESTS[i] ?? i).join(", ")], ["Hotels", p.hotel], ["Budget", p.budget], ["Meals", p.meal], ["Notes", p.notes]]} />{!c.preferences && <p className="text-muted">None saved.</p>}</Panel>
        <Panel title="Bookings">{c.bookings.length ? <ul className="space-y-2">{c.bookings.map((b) => <li key={b.id}>{staff.permissions.has("bookings.manage") ? <Link href={`/admin/bookings/${b.id}`} className="link">{bookingTitle(b)}</Link> : bookingTitle(b)}, {formatDay(b.travelDate)}, {inr(b.totalInr)}, {BOOKING_STATUS[b.status].short}</li>)}</ul> : <p className="text-muted">None yet.</p>}</Panel>
        <Panel title="Enquiries">{c.enquiries.length ? <ul className="space-y-2">{c.enquiries.map((e) => <li key={e.id}>{staff.permissions.has("leads.manage") ? <Link href={`/admin/enquiries/${e.id}`} className="link">{e.destination}</Link> : e.destination}, {formatStamp(e.createdAt)}, {ENQUIRY_STATUS[e.status]}</li>)}</ul> : <p className="text-muted">None yet.</p>}</Panel>
        {c.user && staff.permissions.has("staff.manage") && <Panel title="Forgotten password"><p className="mb-3 text-muted">Check who is asking first. The link works once, for one hour.</p><ActionForm action={createResetLink.bind(null, c.user.id)} submit="Create reset link" variant="outline" className="grid gap-3 break-all" /></Panel>}
      </div></>
  );
}
