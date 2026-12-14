import { Document, Page, renderToBuffer, Text, View } from "@react-pdf/renderer";
import { HOTEL_CATEGORIES, SITE_URL } from "@/config/site";
import { getPackage } from "@/features/catalogue/queries";
import { latin as t, pdfStyles as c } from "@/lib/pdf";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { duration, formatStamp, monthRanges } from "@/lib/utils";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await rateLimit("pdf", await clientIp(), 30, 600))) return new Response("Too many downloads. Please try again shortly.", { status: 429 });
  const [p, s] = await Promise.all([getPackage((await params).slug), getSettings()]);
  if (!p) return new Response("Not found", { status: 404 });
  const list = (items: string[]) => items.map((x) => <Text key={x}>-  {t(x)}</Text>);
  const pdf = await renderToBuffer(
    <Document title={p.title} author={s.name} language="en-IN">
      <Page size="A4" style={c.page}>
        <Text style={c.brand}>{t(s.name)}</Text>
        <Text style={c.h1}>{t(p.title)}</Text>
        <Text style={{ marginTop: 4 }}>{duration(p.nights)}  |  {t(p.destinations.map((d) => d.destination.name).join(" - "))}</Text>
        {p.isDemo && <View style={c.notice}><Text><Text style={c.bold}>Sample itinerary. </Text>Prices, hotels and dates are demonstration data and not an offer.</Text></View>}
        <Text style={{ marginTop: 10 }}>{t(p.summary)}</Text>
        <Text style={{ marginTop: 6 }}><Text style={c.bold}>Hotels: </Text>{HOTEL_CATEGORIES[p.hotelCategory]}   <Text style={c.bold}>Meals: </Text>{t(p.meals)}   <Text style={c.bold}>Transport: </Text>{t(p.transport)}</Text>
        <Text><Text style={c.bold}>Best months: </Text>{monthRanges(p.bestMonths)}</Text>
        {p.fromPriceInr && <Text><Text style={c.bold}>{p.priceVerified ? "From" : "Sample price from"}: </Text>Rs {p.fromPriceInr.toLocaleString("en-IN")} per adult, twin sharing, before taxes</Text>}
        <Text style={c.h2}>Day-wise itinerary</Text>
        {p.days.map((d) => (
          <View key={d.id} style={c.row} wrap={false}>
            <Text style={c.bold}>Day {d.dayNumber}: {t(d.title)}</Text>
            <Text>{t(d.description)}</Text>
            <Text style={c.muted}>{t([d.meals && `Meals: ${d.meals}`, d.overnight && `Overnight: ${d.overnight}`].filter(Boolean).join("   "))}</Text>
          </View>
        ))}
        <Text style={c.h2}>Included</Text>{list(p.inclusions)}
        <Text style={c.h2}>Not included</Text>{list(p.exclusions)}
        <Text style={c.h2}>What you need</Text>{list(p.requirements)}
        <Text style={c.h2}>Please note</Text>
        <Text>The plan may change because of weather, road conditions, permits or official rules. Darshan, safari permits and wildlife sightings are not guaranteed.</Text>
        <View style={c.foot} fixed>
          <Text>{t([s.phone, s.email, SITE_URL.replace(/^https?:\/\//, "")].filter(Boolean).join("  |  "))}</Text>
          <Text render={({ pageNumber, totalPages }) => `Generated ${t(formatStamp(new Date()))}  |  ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>,
  );
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${p.slug}-itinerary.pdf"`, "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" } });
}
