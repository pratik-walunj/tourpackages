import { Document, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";
import { HOTEL_CATEGORIES } from "@/config/site";
import { findBooking } from "@/features/bookings/access";
import { BOOKING_STATUS, bookingDetails, bookingTitle, isSample } from "@/features/bookings/labels";
import type { PriceLine } from "@/features/bookings/pricing";
import { db } from "@/lib/db";
import { latin as t, pdfStyles as c, rs } from "@/lib/pdf";
import { getSettings } from "@/lib/settings";
import { formatDay, formatStamp } from "@/lib/utils";

/** A booking statement, not a tax invoice. GST invoices need the company's registration details. */
export async function GET(_: Request, { params }: { params: Promise<{ reference: string }> }) {
  const found = await findBooking((await params).reference);
  if (!found) return new Response("Not found", { status: 404 });
  const [b, s] = await Promise.all([db.booking.findUniqueOrThrow({ where: { id: found.id }, include: { package: true, travellers: true, payments: { where: { status: "CAPTURED" } }, refunds: { where: { status: "PROCESSED" } } } }), getSettings()]);
  const line = (k: string, v: string, bold?: boolean) => <View key={k} style={c.line}><Text style={bold ? c.bold : {}}>{t(k)}</Text><Text style={bold ? c.bold : {}}>{t(v)}</Text></View>;
  const refunded = b.refunds.reduce((n, r) => n + r.amountInr, 0);
  const pdf = await renderToBuffer(
    <Document title={`Statement ${b.reference}`} author={s.name}>
      <Page size="A4" style={c.page}>
        <Text style={c.brand}>{t(s.legalName || s.name)}</Text><Text style={c.h1}>Booking statement</Text><Text style={{ marginTop: 4 }}>{b.reference}  |  {BOOKING_STATUS[b.status].short}</Text>
        <View style={c.notice}><Text>This statement is not a tax invoice.{isSample(b) ? " It contains sample prices and test payments only." : ""}</Text></View>
        <Text style={c.h2}>{b.kind === "PACKAGE" ? "Trip" : "Booking"}</Text>{b.kind === "PACKAGE" ? <>{line("Tour", bookingTitle(b))}{line("Start date", formatDay(b.travelDate))}{b.hotelCategory && line("Hotels", `${HOTEL_CATEGORIES[b.hotelCategory]}, ${b.rooms} room(s)`)}{line("Travellers", b.travellers.map((x) => x.fullName).join(", "))}</> : bookingDetails(b.details).map(([k, v]) => line(k, v))}{line("Booked by", `${b.contactName}, ${b.contactPhone}`)}
        <Text style={c.h2}>{b.status === "REQUESTED" ? "Estimate" : "Price"}</Text>{(b.priceBreakdown as PriceLine[]).map((l) => line(`${l.label} x ${l.quantity}`, rs(l.amountInr)))}{b.discountInr > 0 && line("Discount", `- ${rs(b.discountInr)}`)}{b.taxInr > 0 && line("GST", rs(b.taxInr))}{line("Total", rs(b.totalInr), true)}
        <Text style={c.h2}>Payments</Text>{b.payments.length ? b.payments.map((p) => line(`${formatStamp(p.capturedAt ?? p.createdAt)}  ${p.providerPaymentId}`, rs(p.amountInr))) : <Text>No payments received.</Text>}{refunded > 0 && line("Refunded", `- ${rs(refunded)}`)}{line("Balance due", rs(["CANCELLED", "EXPIRED"].includes(b.status) ? 0 : b.totalInr - b.paidInr), true)}
        <View style={c.foot} fixed><Text>{t([s.phone, s.email].filter(Boolean).join("  |  "))}</Text><Text>Generated {t(formatStamp(new Date()))}</Text></View>
      </Page>
    </Document>,
  );
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${b.reference}.pdf"`, "Cache-Control": "private, no-store" } });
}
