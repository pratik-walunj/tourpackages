import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuotationForm } from "@/components/admin/quotation-form";
import { Heading } from "@/components/admin/ui";
import { saveQuotation } from "@/features/admin/operations";
import { bookingDetails } from "@/features/bookings/labels";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { addDays, formatDay, isoDay, todayInIndia } from "@/lib/utils";

export const metadata: Metadata = { title: "New quotation" };
export default async function NewQuotation({ searchParams }: { searchParams: Promise<{ enquiry?: string; booking?: string }> }) {
  await requireStaff("quotes.manage");
  const p = await searchParams, s = await getSettings();
  const e = typeof p.enquiry === "string" ? await db.enquiry.findUnique({ where: { id: p.enquiry }, include: { package: true } }) : null;
  const b = typeof p.booking === "string" ? await db.booking.findUnique({ where: { id: p.booking }, include: { package: true } }) : null;
  if (!e && !b) notFound();
  const pkg = b?.package ?? e?.package;
  const section = (t: string, items?: string[]) => (items?.length ? `## ${t}\n\n${items.map((x) => `- ${x}`).join("\n")}` : "");
  const service = b && b.kind !== "PACKAGE" ? b : null;
  const details = [service ? bookingDetails(service.details).map(([k, v]) => `- **${k}:** ${v}`).join("\n") : (pkg?.summary ?? `Trip plan for ${e?.destination}.`), section("Included", pkg?.inclusions), section("Not included", pkg?.exclusions), pkg?.cancellation && `## Cancellation\n\n${pkg.cancellation}`].filter(Boolean).join("\n\n");
  return (
    <><Heading title="New quotation" text={b ? `For ${b.contactName}, travelling ${formatDay(b.travelDate)}. ${service ? `The amounts below are the estimate, without GST${service.kind === "VEHICLE" ? ", tolls, parking or state taxes" : ""}. Add them before you send this, because the customer pays the total you enter.` : `The estimate shown to them was based on ${b.adults} adults and ${b.children} children.`}` : `For ${e!.name}, ${e!.destination}, ${e!.travellers} travellers.`} back={b ? ["Back to booking", `/admin/bookings/${b.id}`] : ["Back to enquiry", `/admin/enquiries/${e!.id}`]} />
      <QuotationForm action={saveQuotation.bind(null, null, { enquiryId: e?.id, bookingId: b?.id })} submit="Save draft" advancePercent={s.advancePercent}
        initial={{ title: service?.title.slice(0, 160) ?? pkg?.title ?? `${e!.destination} trip`, details, totalInr: b ? String(b.totalInr) : "", advanceInr: b ? String(b.advanceInr) : "", validUntil: isoDay(addDays(todayInIndia(), 7)) }} /></>
  );
}
