import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/components/account/lists";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { ENQUIRY_STATUS, ENQUIRY_TYPE } from "@/features/admin/labels";
import type { EnquiryStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiries" };
const TAKE = 30;
export default async function Enquiries({ searchParams }: ListProps) {
  await requireStaff("leads.manage");
  const raw = await searchParams, { q, status, page } = listParams(raw, ENQUIRY_STATUS);
  const has = { contains: q, mode: "insensitive" as const };
  const where = { ...(status && { status: status as EnquiryStatus }), ...(q && { OR: [{ name: has }, { phone: { contains: q } }, { email: has }, { reference: has }, { destination: has }] }) };
  const [rows, total] = await Promise.all([db.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: { owner: { select: { name: true } } } }), db.enquiry.count({ where })]);
  return (
    <><Heading title="Enquiries" /><Toolbar q={q} status={status} statuses={ENQUIRY_STATUS} placeholder="Name, phone, place or reference" />
      <Table label="Enquiries" empty={q || status ? "Nothing matches this search." : "No enquiries yet."} head={["Customer", "Looking for", "Type", "Source", "Received", "Owner", "Status"]}
        rows={rows.map((e) => ({ key: e.id, cells: [<span key="n"><Link href={`/admin/enquiries/${e.id}`} className="link">{e.name}</Link><br /><span className="whitespace-nowrap text-sm text-muted">{e.phone}</span></span>, e.destination, ENQUIRY_TYPE[e.type], e.source, formatStamp(e.createdAt), e.owner?.name ?? "Not assigned", <Status key="s" tone={e.status === "NEW" ? "warn" : e.status === "WON" ? "good" : "plain"}>{ENQUIRY_STATUS[e.status]}</Status>] }))} />
      <Pagination path="/admin/enquiries" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
