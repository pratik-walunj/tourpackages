import type { Metadata } from "next";
import { Heading, Panel } from "@/components/admin/ui";
import { ActionForm, FCheck, FInput, FSelect } from "@/components/ui/action-form";
import { createResetLink, createStaff, saveRole, updateStaff } from "@/features/admin/operations";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatStamp } from "@/lib/utils";

export const metadata: Metadata = { title: "Staff and roles" };
export default async function Staff() {
  await requireStaff("staff.manage");
  const [staff, roles] = await Promise.all([db.user.findMany({ where: { roleId: { not: null } }, orderBy: [{ isActive: "desc" }, { name: "asc" }] }), db.role.findMany({ orderBy: { name: "asc" }, include: { permissions: true } })]);
  const options = roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>);
  return (
    <><Heading title="Staff and roles" text="Changes apply the next time a person opens a page. Deactivating someone signs them out immediately." />
      <ul className="card divide-y divide-line">{staff.map((u) => <li key={u.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_1.6fr_auto] lg:items-start"><div className="min-w-0"><p className="font-bold text-navy">{u.name}</p><p className="break-words text-sm text-muted">{u.email}</p><p className="text-sm text-muted">{u.lastLoginAt ? `Last signed in ${formatStamp(u.lastLoginAt)}` : "Has not signed in"}</p></div>
        <ActionForm action={updateStaff.bind(null, u.id)} submit="Save" variant="navy" className="flex flex-wrap items-end gap-x-5 gap-y-2"><FSelect name="roleId" label={`Role for ${u.name}`} defaultValue={u.roleId ?? ""}>{options}</FSelect><FCheck name="isActive" label="Active" defaultChecked={u.isActive} /></ActionForm>
        <ActionForm action={createResetLink.bind(null, u.id)} submit="Create password link" variant="ghost" className="max-w-60 break-all" /></li>)}</ul>
      <div className="mt-8 grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Add a staff member"><ActionForm action={createStaff} submit="Create account" variant="navy" resetOnSuccess><FInput name="name" label="Full name" autoComplete="off" /><FInput name="email" label="Work email" type="email" autoComplete="off" /><FSelect name="roleId" label="Role" defaultValue=""><option value="">Choose…</option>{options}</FSelect><FInput name="password" label="Temporary password" type="password" autoComplete="new-password" hint="At least 12 characters" /></ActionForm></Panel>
        <Panel title="Role permissions"><div className="divide-y divide-line">{roles.map((r) => <details key={r.id} className="py-1"><summary className="flex min-h-11 items-center justify-between font-bold text-navy">{r.name}<span className="text-sm font-normal text-muted">{r.permissions.length} of {Object.keys(PERMISSIONS).length}</span></summary>
          {r.key === "owner" ? <p className="pb-4 text-muted">The owner role always has every permission.</p> : <div className="pb-4"><ActionForm action={saveRole.bind(null, r.id)} submit="Save permissions" variant="navy" className="grid gap-1">{Object.entries(PERMISSIONS).map(([k, l]) => <label key={k} className="flex min-h-9 cursor-pointer items-center gap-3"><input type="checkbox" name="permissions" value={k} defaultChecked={r.permissions.some((p) => p.key === k)} className="size-5 shrink-0 accent-navy" />{l}</label>)}</ActionForm></div>}</details>)}</div></Panel>
      </div></>
  );
}
