import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/components/account/lists";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { QUOTE_STATUS } from "@/features/admin/labels";
import type { QuotationStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, inr } from "@/lib/utils";

export const metadata: Metadata = { title: "Quotations" };
const TAKE = 30;
export default async function Quotations({ searchParams }: ListProps) {
  await requireStaff("quotes.manage");
  const raw = await searchParams, { q, status, page } = listParams(raw, QUOTE_STATUS);
  const has = { contains: q, mode: "insensitive" as const };
  const where = { ...(status && { status: status as QuotationStatus }), ...(q && { OR: [{ title: has }, { reference: has }, { enquiry: { name: has } }, { booking: { contactName: has } }] }) };
  const [rows, total] = await Promise.all([db.quotation.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: { enquiry: { select: { name: true } }, booking: { select: { contactName: true } } } }), db.quotation.count({ where })]);
  return (
    <><Heading title="Quotations" text="Start a quotation from an enquiry or a booking request." /><Toolbar q={q} status={status} statuses={QUOTE_STATUS} placeholder="Customer, title or reference" />
      <Table label="Quotations" empty={q || status ? "Nothing matches this search." : "No quotations yet."} head={["Quotation", "Customer", "Total", "Valid until", "Status"]} rows={rows.map((x) => ({ key: x.id, cells: [<span key="t"><Link href={`/admin/quotations/${x.id}`} className="link">{x.title}</Link><br /><span className="text-sm text-muted">{x.reference}</span></span>, x.booking?.contactName ?? x.enquiry?.name ?? "", inr(x.totalInr), formatDay(x.validUntil), <Status key="s" tone={x.status === "ACCEPTED" ? "good" : x.status === "DECLINED" ? "warn" : "plain"}>{QUOTE_STATUS[x.status]}</Status>] }))} />
      <Pagination path="/admin/quotations" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
