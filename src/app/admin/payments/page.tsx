import type { Metadata } from "next";
import Link from "next/link";
import { Status } from "@/components/account/lists";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { PAYMENT_STATUS } from "@/features/admin/labels";
import type { PaymentStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp, inr, titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "Payments and refunds" };
const TAKE = 30;
export default async function Payments({ searchParams }: ListProps) {
  await requireStaff("payments.manage");
  const raw = await searchParams, { q, status, page } = listParams(raw, PAYMENT_STATUS);
  const has = { contains: q, mode: "insensitive" as const };
  const where = { ...(status && { status: status as PaymentStatus }), ...(q && { OR: [{ providerPaymentId: has }, { providerOrderId: has }, { booking: { reference: has } }, { booking: { contactName: has } }] }) };
  const pick = { booking: { select: { id: true, reference: true, contactName: true } } };
  const [rows, total, refunds] = await Promise.all([db.payment.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: pick }), db.payment.count({ where }), db.refund.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 30, include: pick })]);
  const link = (b: { id: string; contactName: string; reference: string }) => <span key="b"><Link href={`/admin/bookings/${b.id}`} className="link">{b.contactName}</Link><br /><span className="whitespace-nowrap text-sm text-muted">{b.reference}</span></span>;
  return (
    <><Heading title="Payments and refunds" text="A payment marked “Needs checking” arrived but could not confirm its booking. Offer another date or record a refund." />
      <Toolbar q={q} status={status} statuses={PAYMENT_STATUS} placeholder="Customer or reference" />
      <Table label="Payments" empty={q || status ? "Nothing matches this search." : "No payments yet."} head={["Booking", "Amount", "Type", "Gateway", "Date", "Status", "Note"]} rows={rows.map((p) => ({ key: p.id, cells: [link(p.booking), inr(p.amountInr), titleCase(p.kind), p.provider === "mock" ? "Test gateway" : titleCase(p.provider), formatStamp(p.capturedAt ?? p.createdAt), <Status key="s" tone={p.status === "CAPTURED" ? "good" : p.status === "REVIEW" ? "warn" : "plain"}>{PAYMENT_STATUS[p.status]}</Status>, p.failureReason ?? ""] }))} />
      <Pagination path="/admin/payments" raw={raw} page={page} pages={Math.ceil(total / TAKE)} />
      <h2 className="mb-3 mt-10 text-xl">Latest refunds</h2><Table label="Refunds" empty="No refunds yet." head={["Booking", "Amount", "Reason", "Requested", "Status"]} rows={refunds.map((r) => ({ key: r.id, cells: [link(r.booking), inr(r.amountInr), r.reason, formatStamp(r.createdAt), titleCase(r.status)] }))} /></>
  );
}
