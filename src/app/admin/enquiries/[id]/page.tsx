import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Details, Heading, Panel, type IdProps } from "@/components/admin/ui";
import { ActionForm, FSelect, FTextarea } from "@/components/ui/action-form";
import { buttonVariants } from "@/components/ui/button";
import { ENQUIRY_STATUS, ENQUIRY_TYPE } from "@/features/admin/labels";
import { addNote, updateEnquiry } from "@/features/admin/operations";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, formatStamp, inr, titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "Enquiry" };
export default async function Enquiry({ params }: IdProps) {
  const user = await requireStaff("leads.manage");
  const { id } = await params;
  const [e, staff] = await Promise.all([
    db.enquiry.findUnique({ where: { id }, include: { package: { select: { title: true } }, notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } }, quotations: { orderBy: { createdAt: "desc" } } } }),
    db.user.findMany({ where: { isActive: true, roleId: { not: null } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!e) notFound();
  const digits = e.phone.replace(/\D/g, "");
  const source = Object.entries((e.attribution ?? {}) as Record<string, string>).filter(([, v]) => v);
  return (
    <><Heading title={e.name} text={`${e.reference}, received ${formatStamp(e.createdAt)}`} back={["All enquiries", "/admin/enquiries"]}>
        <div className="flex flex-wrap gap-2"><a href={`tel:${e.phone}`} className={buttonVariants({ variant: "outline" })}>Call</a><a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>WhatsApp</a>{user.permissions.has("quotes.manage") && <Link href={`/admin/quotations/new?enquiry=${e.id}`} className={buttonVariants({ variant: "navy" })}>Create quotation</Link>}</div></Heading>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Trip request"><Details items={[["Phone", e.phone], ["Email", e.email], ["Destination", e.destination], ["Type", ENQUIRY_TYPE[e.type]], ["Package", e.package?.title], ["From", e.departureCity], ["Travel date", e.travelDate && formatDay(e.travelDate)], ["Return", e.returnDate && formatDay(e.returnDate)], ["Travellers", `${e.travellers}${e.children ? `, including ${e.children} children` : ""}`], ["Budget", e.budget], ["Hotels", e.hotelPreference], ["Transport", e.transport], ["Times submitted", e.submissions > 1 ? e.submissions : null]]} />
            {e.message && <div className="mt-4 border-t border-line pt-4"><p className="text-sm text-muted">Message</p><p className="whitespace-pre-line break-words">{e.message}</p></div>}</Panel>
          <Panel title="Notes"><ActionForm action={addNote.bind(null, e.id)} submit="Add note" variant="navy" resetOnSuccess><FTextarea name="body" label="New note" hint="Only staff can see notes" rows={3} /></ActionForm>
            {e.notes.length > 0 && <ul className="mt-5 divide-y divide-line border-t border-line">{e.notes.map((n) => <li key={n.id} className="py-3"><p className="whitespace-pre-line break-words">{n.body}</p><p className="mt-1 text-sm text-muted">{n.author?.name ?? "Former staff"}, {formatStamp(n.createdAt)}</p></li>)}</ul>}</Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Progress"><ActionForm action={updateEnquiry.bind(null, e.id)} submit="Save" variant="navy"><FSelect name="status" label="Status" defaultValue={e.status}>{Object.entries(ENQUIRY_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</FSelect><FSelect name="ownerId" label="Owner" defaultValue={e.ownerId ?? ""}><option value="">Not assigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</FSelect></ActionForm></Panel>
          {e.quotations.length > 0 && <Panel title="Quotations"><ul className="space-y-2">{e.quotations.map((x) => <li key={x.id}><Link href={`/admin/quotations/${x.id}`} className="link">{x.reference}</Link>, {inr(x.totalInr)}, {titleCase(x.status)}</li>)}</ul></Panel>}
          <Panel title="Lead source"><Details items={[["Channel", e.source], ...source.map(([k, v]): [string, string] => [titleCase(k.replace(/([A-Z])/g, " $1")), v])]} /></Panel>
        </div>
      </div></>
  );
}
