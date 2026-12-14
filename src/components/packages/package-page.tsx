import Link from "next/link";
import { CallButton, EnquireButton, WhatsAppButton } from "@/components/enquiry/buttons";
import { JsonLd } from "@/components/seo/json-ld";
import { Bullets, EnquiryBand, Facts } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { SeasonStrip } from "@/components/shared/season-strip";
import { buttonVariants } from "@/components/ui/button";
import { HOTEL_CATEGORIES, SITE_URL } from "@/config/site";
import { getPackages, seatsLeft, type PackageDetail } from "@/features/catalogue/queries";
import { faqSchema, tripSchema } from "@/lib/seo/schema";
import { getSettings } from "@/lib/settings";
import { duration, formatDay, inr, monthRanges } from "@/lib/utils";
import { Gallery } from "./gallery";
import { MobileBar } from "./mobile-bar";
import { PackageGrid, packageHref } from "./package-card";
import { DownloadItinerary, RecordView, ShareButton } from "./package-tools";
import { Price } from "./price";
import { SaveButton } from "./save-button";
import { RecentlyViewed } from "./saved-list";

const plain = (n: string) => n.replace(/ \(.*\)/, "");

export async function PackagePage({ p }: { p: PackageDetail }) {
  const path = packageHref(p);
  const [s, related] = await Promise.all([
    getSettings(),
    getPackages({ id: { not: p.id }, OR: [{ stateId: p.stateId }, { categories: { some: { id: { in: p.categories.map((c) => c.id) } } } }] }, 12),
  ]);
  const similar = [...related].sort((a, b) => Number(b.state.slug === p.state.slug) - Number(a.state.slug === p.state.slug)).slice(0, 3);
  const message = `Hello, I am interested in ${p.title} (${duration(p.nights)}, code ${p.code}). ${SITE_URL}${path}`;
  const context = { type: "PACKAGE" as const, destination: p.title, packageId: p.id, title: "Enquire about this tour" };
  const safari = p.wildlife as { types?: string; zones?: string; count?: string } | null;
  const gallery = p.destinations.filter((d, i, a) => d.destination.image && a.findIndex((x) => x.destination.image === d.destination.image) === i).map((d) => ({ src: d.destination.image!, alt: plain(d.destination.name) }));
  const bookHref = `/booking?package=${p.slug}`;
  const instant = p.bookingMode === "INSTANT";
  const nav = [["overview", "Overview"], ["itinerary", "Itinerary"], ["inclusions", "Inclusions"], ["prices", "Prices"], ...(p.fixedDeparture ? [["departures", "Dates"]] : []), ["policies", "Policies"], ...(p.faqs.length ? [["faqs", "FAQs"]] : [])];
  return (
    <>
      <RecordView id={p.id} title={p.title} />
      <div className="wrap pt-5">
        <Breadcrumbs items={[{ label: "Tour packages", href: "/tour-packages" }, { label: p.state.shortName, href: `/tour-packages/${p.state.slug}` }, { label: p.title, href: path }]} />
        <div className="mb-5 mt-3 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <div><h1 className="max-w-4xl">{p.title}</h1><p className="mt-2 text-lg font-semibold text-teal-dark">{duration(p.nights)} · {p.destinations.map((d) => `${plain(d.destination.name)}${d.nights ? ` (${d.nights}N)` : ""}`).join(" – ")}</p></div>
          <div className="flex gap-5"><SaveButton id={p.id} title={p.title} withLabel /><ShareButton title={p.title} /></div>
        </div>
        {p.isDemo && <p className="mb-5 rounded-control border border-[#e7c66b] bg-[#fff8e6] px-4 py-3 text-[#5c3d00]"><strong>Sample package.</strong> The itinerary shows how the tour would run. Its price, hotels and dates are demonstration data and not an offer.</p>}
        <Gallery images={gallery} />
      </div>

      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:gap-12">
        <div className="min-w-0 space-y-12">
          <nav aria-label="On this page" className="-mx-4 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"><ul className="flex gap-6">{nav.map(([id, l]) => <li key={id}><a href={`#${id}`} className="inline-flex min-h-12 items-center whitespace-nowrap font-bold text-navy hover:text-teal-dark">{l}</a></li>)}</ul></nav>

          <section id="overview">
            <h2>Tour overview</h2>
            <div className="mt-3 max-w-prose space-y-3">{p.overview.map((t) => <p key={t}>{t}</p>)}</div>
            {p.highlights.length > 0 && <><h3 className="mt-7 text-xl">Highlights</h3><Bullets className="mt-3 sm:columns-2 sm:gap-10 [&>li]:break-inside-avoid" items={p.highlights} /></>}
            <div className="mt-8"><Facts items={[["Starts", p.startCity], ["Ends", p.endCity], ["Hotels", HOTEL_CATEGORIES[p.hotelCategory]], ["Meals", p.meals], ["Transport", p.transport], ["Sightseeing", p.sightseeing], ["Style", p.style === "GROUP" ? "Small group" : "Private"], ["Tour code", p.code]]} /></div>
            <h3 className="mt-8 text-xl">Best months</h3><p className="mt-1">{monthRanges(p.bestMonths)}</p><SeasonStrip months={p.bestMonths} className="mt-3 max-w-md" />
          </section>

          {safari && (
            <section className="card border-l-4 border-l-teal p-6"><h2 className="text-xl">Safari details</h2>
              <dl className="mt-3 space-y-2">{[["Safaris", safari.count], ["Type", safari.types], ["Zones", safari.zones]].map(([k, v]) => v && <div key={k}><dt className="inline font-bold">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>
              <p className="mt-3 text-muted">Permits and zones are issued by the forest department and may change. Wildlife sightings can never be guaranteed.</p></section>
          )}
          {p.categories.some((c) => c.group === "pilgrimage") && (
            <section className="card border-l-4 border-l-teal p-6"><h2 className="text-xl">About darshan</h2><p className="mt-2">Darshan times, queues and special entry are controlled by each temple trust. We help you plan around them, but do not guarantee VIP darshan or entry. Please carry photo identity and follow the dress code.</p></section>
          )}

          <section id="itinerary">
            <div className="flex flex-wrap items-center justify-between gap-3"><h2>Day-wise itinerary</h2><DownloadItinerary slug={p.slug} /></div>
            <ol className="mt-5 space-y-3">{p.days.map((d, i) => (
              <li key={d.id}><details open={i === 0} className="card group">
                <summary className="flex min-h-16 items-center gap-4 px-4 py-3 sm:px-5"><span className="w-14 shrink-0 text-sm font-extrabold text-teal-dark">Day {d.dayNumber}</span><span className="flex-1 font-bold text-navy">{d.title}</span><span aria-hidden className="text-2xl leading-none text-teal transition-transform group-open:rotate-45">+</span></summary>
                <div className="px-4 pb-5 sm:pl-[5.75rem] sm:pr-5"><p className="max-w-prose">{d.description}</p><p className="mt-3 text-sm text-muted">{[d.meals && `Meals: ${d.meals}`, d.overnight ? `Overnight: ${d.overnight}` : "Tour ends"].filter(Boolean).join(" · ")}</p></div>
              </details></li>
            ))}</ol>
          </section>

          <section id="inclusions" className="grid gap-8 sm:grid-cols-2">
            <div><h2 className="text-2xl">Included</h2><Bullets className="mt-4" items={p.inclusions} /></div>
            <div><h2 className="text-2xl">Not included</h2><Bullets className="mt-4" items={p.exclusions} /></div>
            {p.optional.length > 0 && <div><h3 className="text-xl">Optional activities</h3><Bullets className="mt-3" items={p.optional} /></div>}
            {p.requirements.length > 0 && <div><h3 className="text-xl">What you need</h3><Bullets className="mt-3" items={p.requirements} /></div>}
          </section>

          {(p.hotels.length > 0 || p.vehicles.length > 0) && (
            <section className="grid gap-8 sm:grid-cols-2">
              {p.hotels.length > 0 && <div><h2 className="text-2xl">Hotels</h2><ul className="mt-3 divide-y divide-line border-y border-line">{p.hotels.map((h) => <li key={h.id} className="py-3"><span className="font-bold text-navy">{h.name}</span><span className="block text-sm text-muted">{plain(h.location)} · {HOTEL_CATEGORIES[h.category]}{h.isDemo && " · Placeholder"}</span></li>)}</ul></div>}
              {p.vehicles.length > 0 && <div><h2 className="text-2xl">Transport</h2><ul className="mt-3 divide-y divide-line border-y border-line">{p.vehicles.map((v) => <li key={v.id} className="flex justify-between gap-4 py-3"><span className="font-bold text-navy">{v.name}</span><span className="text-sm text-muted">up to {v.seats} guests</span></li>)}</ul></div>}
            </section>
          )}

          <section id="prices">
            <h2>Prices per person</h2>
            {p.pricing.length ? <>
              <div className="table-scroll mt-4" tabIndex={0} role="region" aria-label="Prices by room occupancy"><table>
                <thead><tr><th scope="col">Hotel category</th><th scope="col">Twin sharing</th><th scope="col">Triple sharing</th><th scope="col">Single room</th><th scope="col">Child with bed</th><th scope="col">Child without bed</th></tr></thead>
                <tbody>{p.pricing.map((r) => <tr key={r.id}><th scope="row">{HOTEL_CATEGORIES[r.hotelCategory]}</th>{[r.twinInr, r.tripleInr, r.singleInr, r.childWithBedInr, r.childNoBedInr].map((n, i) => <td key={i}>{n ? inr(n) : "On request"}</td>)}</tr>)}</tbody>
              </table></div>
              <p className="mt-2 text-sm text-muted">{p.priceVerified ? `Before GST of ${s.taxPercent}%.` : "Sample prices for demonstration, before taxes."} Child rates are for ages 5 to 11.</p>
            </> : <p className="mt-3">Send your dates for a price.</p>}
          </section>

          {p.fixedDeparture && (
            <section id="departures">
              <h2>Departure dates</h2>
              {p.departures.length ? (
                <ul className="mt-4 divide-y divide-line border-y border-line">{p.departures.map((d) => {
                  const left = seatsLeft(d.availability);
                  return (
                    <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <span><span className="font-bold text-navy">{formatDay(d.startDate)}</span><span className="block text-sm text-muted">{left ? `${left} of ${d.availability?.seatsTotal} seats open` : "Fully booked"}{d.isDemo && " · Sample date"} · Booking closes {formatDay(d.bookingCloses)}</span></span>
                      {left > 0 && <Link href={`${bookHref}&departure=${d.id}`} rel="nofollow" aria-label={`Select date ${formatDay(d.startDate)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>Select date</Link>}
                    </li>
                  );
                })}</ul>
              ) : <p className="mt-3">No open dates at the moment. Ask us about the next one.</p>}
            </section>
          )}

          <section id="policies">
            <h2>Policies</h2>
            <div className="mt-4 space-y-5">{[["Children", p.childPolicy], ["Payment", p.paymentPolicy], ["Cancellation", p.cancellation]].map(([k, v]) => v && <div key={k}><h3>{k}</h3><p className="mt-1 max-w-prose">{v}</p></div>)}</div>
            <p className="mt-4"><Link className="link" href="/cancellation-and-refund-policy">Cancellation and refund policy</Link></p>
          </section>
          {p.reviews.length > 0 && <section><h2>Traveller reviews</h2><div className="mt-4 space-y-5">{p.reviews.map((r) => <figure key={r.id} className="border-t border-line pt-4"><p className="font-bold text-navy">{r.rating} / 5</p><blockquote className="mt-1 max-w-prose">{r.body}</blockquote><figcaption className="mt-2 text-sm text-muted">{r.authorName}{r.authorCity && `, ${r.authorCity}`}</figcaption></figure>)}</div></section>}
          {p.faqs.length > 0 && <section id="faqs"><h2 className="mb-4">Questions about this tour</h2><FaqList items={p.faqs} /></section>}
        </div>

        <aside className="order-first lg:order-none">
          <div className="card p-5 lg:sticky lg:top-32 lg:shadow-card">
            <Price amount={p.fromPriceInr} verified={p.priceVerified} large />
            <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-[0.9375rem]">{[["Length", duration(p.nights)], ["Hotels", HOTEL_CATEGORIES[p.hotelCategory]], ["Transport", p.transport]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-navy">{v}</dd></div>)}</dl>
            <div className="mt-5 grid gap-2">
              <EnquireButton size="lg" context={context}>Enquire Now</EnquireButton>
              <Link href={bookHref} rel="nofollow" className={buttonVariants({ variant: "navy", size: "lg" })}>{instant ? "Choose date and book" : "Request to book"}</Link>
              <div className="hidden gap-2 lg:grid"><CallButton phone={s.phone} variant="outline" context={context} /><WhatsAppButton number={s.whatsapp} variant="outline" message={message} /></div>
            </div>
            <p className="mt-3 text-sm text-muted">{instant ? `Seats are held for ${s.holdMinutes} minutes while you pay.` : "No payment now. We check availability first, then send you a quotation."}</p>
          </div>
        </aside>
      </div>

      {similar.length > 0 && <section className="section border-t border-line bg-white"><div className="wrap"><Heading title="Similar tours" href={`/tour-packages/${p.state.slug}`} linkLabel={`All ${p.state.shortName} packages`} /><PackageGrid items={similar} /></div></section>}
      <RecentlyViewed exclude={p.id} />
      <EnquiryBand title="Would you like something different?" text="Change the hotels, add a night or start from another city. Tell us what suits you and we will rework this tour." destination={p.title} packageId={p.id} type="PACKAGE" />
      <MobileBar phone={s.phone} whatsapp={s.whatsapp} message={message} context={context} />
      <JsonLd data={[tripSchema({ path, name: p.title, description: p.summary, image: p.image, days: p.days, price: p.priceVerified && !p.isDemo ? p.fromPriceInr : null }), ...(p.faqs.length ? [faqSchema(p.faqs)] : [])]} />
    </>
  );
}
