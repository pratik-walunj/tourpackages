import type { Metadata } from "next";
import { Heading, listParams, Panel, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { ActionForm, FSelect, FTextarea } from "@/components/ui/action-form";
import { SUPPORT_STATUS } from "@/features/admin/labels";
import { answerSupport } from "@/features/admin/operations";
import type { SupportStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp } from "@/lib/utils";

export const metadata: Metadata = { title: "Support" };
const TAKE = 15;
export default async function Support({ searchParams }: ListProps) {
  await requireStaff("leads.manage");
  const raw = await searchParams, { q, status, page } = listParams(raw, SUPPORT_STATUS);
  const has = { contains: q, mode: "insensitive" as const };
  const where = { ...(status && { status: status as SupportStatus }), ...(q && { OR: [{ subject: has }, { customer: { name: has } }] }) };
  const [rows, total] = await Promise.all([db.supportRequest.findMany({ where, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: TAKE, skip: (page - 1) * TAKE, include: { customer: true } }), db.supportRequest.count({ where })]);
  return (
    <><Heading title="Support" /><Toolbar q={q} status={status} statuses={SUPPORT_STATUS} placeholder="Subject or customer" />
      {!rows.length && <p className="card p-6 text-muted">{q || status ? "Nothing matches this search." : "No support requests yet."}</p>}
      <div className="space-y-6">{rows.map((s) => <Panel key={s.id} title={s.subject}><p className="text-sm text-muted">{s.customer.name}, {s.customer.phone ?? s.customer.email}, {formatStamp(s.createdAt)}</p><p className="my-4 whitespace-pre-line break-words">{s.message}</p>
        <ActionForm action={answerSupport.bind(null, s.id)} submit="Save reply" variant="navy"><FTextarea name="response" label="Reply to customer" defaultValue={s.response ?? ""} rows={3} /><FSelect name="status" label="Status" defaultValue={s.status} className="max-w-60">{Object.entries(SUPPORT_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</FSelect></ActionForm></Panel>)}</div>
      <Pagination path="/admin/support" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
