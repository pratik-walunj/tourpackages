import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Status } from "@/components/account/lists";
import { QuotationForm } from "@/components/admin/quotation-form";
import { ShareLink } from "@/components/admin/share-link";
import { Details, Heading, Panel, type IdProps } from "@/components/admin/ui";
import { Markdown } from "@/components/shared/markdown";
import { ActionForm } from "@/components/ui/action-form";
import { SITE_URL } from "@/config/site";
import { QUOTE_STATUS } from "@/features/admin/labels";
import { saveQuotation, sendQuotation, withdrawQuotation } from "@/features/admin/operations";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatDay, inr, isoDay } from "@/lib/utils";

export const metadata: Metadata = { title: "Quotation" };
export default async function Quotation({ params }: IdProps) {
  await requireStaff("quotes.manage");
  const [q, s] = await Promise.all([db.quotation.findUnique({ where: { id: (await params).id }, include: { enquiry: true, booking: true } }), getSettings()]);
  if (!q) notFound();
  const draft = q.status === "DRAFT", name = q.booking?.contactName ?? q.enquiry?.name ?? "";
  return (
    <><Heading title={q.title} text={`${q.reference}${name && ` for ${name}`}`} back={["All quotations", "/admin/quotations"]}><Status tone={q.status === "ACCEPTED" ? "good" : "plain"}>{QUOTE_STATUS[q.status]}</Status></Heading>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {draft ? <QuotationForm action={saveQuotation.bind(null, q.id, {})} submit="Save draft" advancePercent={s.advancePercent} initial={{ title: q.title, details: q.details, totalInr: String(q.totalInr), advanceInr: String(q.advanceInr), validUntil: isoDay(q.validUntil) }} />
          : <Panel title="Trip details"><Markdown source={q.details} /></Panel>}
        <div className="space-y-6">
          <Panel title={draft ? "Send" : "Customer link"}>
            {draft && <><p className="mb-4 text-muted">Save your changes first. Sending locks the quotation and activates the customer link.</p><ActionForm action={sendQuotation.bind(null, q.id)} submit="Activate customer link" confirm="Activate the link? The quotation cannot be edited afterwards." /></>}
            {q.status === "SENT" && <><ShareLink url={`${SITE_URL}/quotation/${q.reference}?token=${q.accessToken}`} phone={q.booking?.contactPhone ?? q.enquiry?.phone} email={q.booking?.contactEmail ?? q.enquiry?.email} subject={`Your quotation ${q.reference}`} message={`Hello ${name}, your quotation for ${q.title} is ready. It is valid until ${formatDay(q.validUntil)}.`} /><div className="mt-5 border-t border-line pt-4"><ActionForm action={withdrawQuotation.bind(null, q.id)} submit="Withdraw quotation" variant="danger" confirm="Withdraw this quotation? The customer will no longer be able to accept it." /></div></>}
            {!draft && q.status !== "SENT" && <p>{QUOTE_STATUS[q.status]}. Create a new quotation to make another offer.</p>}
          </Panel>
          <Panel title="Summary"><Details items={[["Total", inr(q.totalInr)], ["Advance", inr(q.advanceInr)], ["Valid until", formatDay(q.validUntil)], ["Enquiry", q.enquiry && <Link href={`/admin/enquiries/${q.enquiry.id}`} className="link">{q.enquiry.reference}</Link>], ["Booking", q.booking && <Link href={`/admin/bookings/${q.booking.id}`} className="link">{q.booking.reference}</Link>]]} /></Panel>
        </div>
      </div></>
  );
}
