import type { Metadata } from "next";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp, titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };
const TAKE = 50;
export default async function Audit({ searchParams }: ListProps) {
  await requireStaff("audit.view");
  const raw = await searchParams, { q, page } = listParams(raw);
  const has = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ summary: has }, { action: has }, { entity: has }, { user: { name: has } }] } : {};
  const [rows, total] = await Promise.all([db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: TAKE, skip: (page - 1) * TAKE, include: { user: { select: { name: true } } } }), db.auditLog.count({ where })]);
  return (
    <><Heading title="Audit log" text="Every change made in this admin area, newest first." /><Toolbar q={q} placeholder="Person, record or action" />
      <Table label="Audit log" empty="No entries." head={["When", "Who", "Action", "Details"]} rows={rows.map((l) => ({ key: l.id, cells: [<span key="t" className="whitespace-nowrap">{formatStamp(l.createdAt)}</span>, l.user?.name ?? "System", titleCase(l.action.replace(/[._]/g, " ")), l.summary] }))} />
      <Pagination path="/admin/audit" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
