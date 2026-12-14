import type { Metadata } from "next";
import { Status } from "@/components/account/lists";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { ActionForm } from "@/components/ui/action-form";
import { EVENT_STATUS } from "@/features/admin/labels";
import { retryEvent } from "@/features/admin/operations";
import type { IntegrationStatus } from "@/generated/prisma/enums";
import { requireStaff } from "@/lib/auth/session";
import { crmAdapter } from "@/lib/crm";
import { db } from "@/lib/db";
import { formatStamp } from "@/lib/utils";

export const metadata: Metadata = { title: "CRM and webhooks" };
const TAKE = 40;
export default async function Integrations({ searchParams }: ListProps) {
  await requireStaff("audit.view");
  const raw = await searchParams, { q, status, page } = listParams(raw, EVENT_STATUS);
  const where = { ...(status && { status: status as IntegrationStatus }), ...(q && { OR: [{ type: { contains: q } }, { idempotencyKey: { contains: q } }] }) };
  const [rows, total] = await Promise.all([db.integrationEvent.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, omit: { payload: true } }), db.integrationEvent.count({ where })]);
  const crm = crmAdapter();
  return (
    <><Heading title="CRM and webhooks" text={crm ? `Events are sent to your CRM through the ${crm.name} connection and retried if they fail.` : "No CRM is connected. Events are stored here and can be sent after you set CRM_PROVIDER on the server."} /><Toolbar q={q} status={status} statuses={EVENT_STATUS} placeholder="Event type or reference" />
      <Table label="Integration events" empty={q || status ? "Nothing matches this search." : "No events yet."} head={["Event", "Direction", "Created", "Attempts", "Status", "Error", "Action"]} rows={rows.map((e) => ({ key: e.id, cells: [<span key="t">{e.type}<br /><span className="break-all text-sm text-muted">{e.idempotencyKey}</span></span>, e.direction === "in" ? "Received" : "Sent out", formatStamp(e.createdAt), e.attempts, <Status key="s" tone={e.status === "SENT" ? "good" : e.status === "DEAD" ? "bad" : "plain"}>{e.direction === "in" && e.status === "SENT" ? "Handled" : EVENT_STATUS[e.status]}</Status>, e.lastError ?? "", crm && e.direction === "out" && ["FAILED", "DEAD", "SKIPPED"].includes(e.status) ? <ActionForm key="r" action={retryEvent.bind(null, e.id)} submit="Send again" variant="outline" inline /> : ""] }))} />
      <Pagination path="/admin/integrations" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
