import type { Metadata } from "next";
import Link from "next/link";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };
const TAKE = 30;
export default async function Customers({ searchParams }: ListProps) {
  await requireStaff("customers.view");
  const raw = await searchParams, { q, page } = listParams(raw);
  const has = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ name: has }, { email: has }, { phone: { contains: q } }] } : {};
  const [rows, total] = await Promise.all([db.customer.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: { _count: { select: { enquiries: true, bookings: true } } } }), db.customer.count({ where })]);
  return (
    <><Heading title="Customers" text="People with an account. Guest enquiries and bookings are listed under Enquiries and Bookings." /><Toolbar q={q} placeholder="Name, email or phone" />
      <Table label="Customers" empty={q ? "Nothing matches this search." : "No customer accounts yet."} head={["Name", "Phone", "Email", "City", "Enquiries", "Bookings", "Joined"]} rows={rows.map((c) => ({ key: c.id, cells: [<Link key="n" href={`/admin/customers/${c.id}`} className="link">{c.name}</Link>, c.phone ?? "", c.email ?? "", c.city ?? "", c._count.enquiries, c._count.bookings, formatStamp(c.createdAt)] }))} />
      <Pagination path="/admin/customers" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
