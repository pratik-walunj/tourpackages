import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DestinationCard, PictureLink } from "@/components/destinations/destination-card";
import { IndiaMap } from "@/components/destinations/india-map";
import { mapData } from "@/components/destinations/map-data";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid, packageHref } from "@/components/packages/package-card";
import { HomeSearch } from "@/components/search/home-search";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqList } from "@/components/shared/faq-list";
import { Photo } from "@/components/shared/photo";
import { SeasonStrip } from "@/components/shared/season-strip";
import { Heading } from "@/components/shared/section";
import { buttonVariants } from "@/components/ui/button";
import { HotelCard, vehicleHref } from "@/components/services/service-cards";
import { getHotels, getVehicles } from "@/features/services/queries";
import { faqSelect, getAllPlaces, getCategories, getDepartures, getPackages, getPosts, getRegions, seatsLeft } from "@/features/catalogue/queries";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo/metadata";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";
import { getSettings } from "@/lib/settings";
import { cn, duration, inr, MONTHS } from "@/lib/utils";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const m = await buildMetadata({ title: `${s.name}: India Tour Packages and Customised Holidays`, description: "Plan family, honeymoon, pilgrimage and wildlife tours across India. Compare routes, seasons and inclusions, then ask for a quotation built around you.", path: "/", image: "/images/destinations/srinagar.webp" });
  return { ...m, title: { absolute: String(m.title) } };
}

export default async function Home() {
  const [settings, sections, regions, places, styles, shrines, parks, best, honeymoon, departures, posts, faqs, reviews] = await Promise.all([
    getSettings(), db.homeSection.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } }), getRegions(), getAllPlaces(), getCategories("style"), getCategories("pilgrimage"), getCategories("wildlife"),
    getPackages({ bestseller: true }, 6), getPackages({ categories: { some: { slug: "honeymoon" } } }, 4), getDepartures(5), getPosts({}, 5),
    db.fAQ.findMany({ ...faqSelect, where: { status: "PUBLISHED", placement: "home" } }), db.review.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);
  const [hotels, vehicles] = await Promise.all([getHotels(3), getVehicles()]);
  const month = Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()));
  const upcoming = [0, 1, 2].map((k) => ((month - 1 + k) % 12) + 1);
  const trendingIds = (await db.destination.findMany({ where: { trending: true, status: "PUBLISHED" }, select: { id: true } })).map((x) => x.id);
  const trending = places.filter((p) => trendingIds.includes(p.id)).sort((a, b) => Number(b.bestMonths.includes(month)) - Number(a.bestMonths.includes(month))).slice(0, 8);
  const map = mapData(places, regions);
  const suggestions = [...regions.flatMap((r) => r.states.map((s) => s.shortName)), ...places.filter((p) => p._count.packages > 0).map((p) => p.name.replace(/ \(.*\)/, ""))];

  const blocks: Record<string, (title: string, subtitle: string) => React.ReactNode> = {
    regions: (t, s) => <section className="section wrap"><Heading title={t} subtitle={s} href="/destinations" linkLabel="See every destination" /><IndiaMap {...map} /></section>,

    trending: (t, s) => (
      <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={t} subtitle={s} href="/destinations" linkLabel="Explore India" />
        <div className="rail" tabIndex={0} role="region" aria-label={t}>{trending.map((d) => <DestinationCard key={d.id} d={d} />)}</div></div></section>
    ),

    bestsellers: (t, s) => best.length > 0 && <section className="section wrap"><Heading title={t} subtitle={s} href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={best} /></section>,

    services: (t, s) => (hotels.length > 0 || vehicles.length > 0) && (
      <section className="section wrap"><Heading title={t} subtitle={s} href="/hotels" linkLabel="All hotels" />
        {hotels.length > 0 && <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{hotels.map((h) => <HotelCard key={h.id} h={h} />)}</div>}
        {vehicles.length > 0 && (
          <div className="mt-9"><h3 className="text-xl">Vehicles with a driver</h3>
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">{vehicles.map((v) => (
              <li key={v.id} className="border-t border-line"><Link href={vehicleHref(v)} className="group flex min-h-16 items-center justify-between gap-4 py-2.5"><span><span className="block font-bold text-navy group-hover:underline">{v.name}</span><span className="block text-sm text-muted">Up to {v.seats} passengers</span></span>{v.perKmInr && <span className="shrink-0 text-right text-sm text-muted"><strong className="block text-lg text-navy">{inr(v.perKmInr)}</strong>{v.isDemo ? "sample rate per km" : "per km"}</span>}</Link></li>
            ))}</ul>
            <Link href="/vehicle-rental" className={cn(buttonVariants({ variant: "navy" }), "mt-6")}>Compare vehicles</Link></div>
        )}</section>
    ),

    interests: (t, s) => (
      <section className="pb-12 lg:pb-20"><div className="wrap"><Heading title={t} subtitle={s} />
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-6">{styles.filter((c) => c.featured).slice(0, 6).map((c) => <PictureLink key={c.slug} href={c.path} title={c.name} text={c.tagline} image={c.image} tall sizes="(min-width:1024px) 200px, 45vw" />)}</div>
        <ul className="mt-8 flex flex-wrap gap-2">{styles.filter((c) => !c.featured).map((c) => <li key={c.slug}><Link href={c.path} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-bold text-navy hover:border-navy">{c.name}</Link></li>)}</ul></div></section>
    ),

    pilgrimage: (t, s) => {
      const lead = shrines.find((c) => c.slug === "yatra-kashi-vishwanath") ?? shrines[0];
      return (
        <section className="section bg-teal-tint"><div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
          <div className="relative min-h-72 overflow-hidden rounded-card lg:min-h-full"><Photo src={lead?.image} alt="Ghats and temples of Varanasi" sizes="(min-width:1024px) 520px, 92vw" /></div>
          <div><Heading title={t} subtitle={s} />
            <ul className="grid sm:grid-cols-2 sm:gap-x-8">{shrines.filter((c) => c.featured).slice(0, 10).map((c) => (
              <li key={c.slug} className="border-t border-navy/15"><Link href={c.path} className="group flex min-h-16 items-center justify-between gap-3 py-2.5"><span><span className="block font-bold leading-snug text-navy group-hover:underline">{c.name}</span><span className="block text-sm text-[#465468]">{c.tagline}</span></span><ArrowRight aria-hidden className="size-4 shrink-0 text-teal-dark" /></Link></li>
            ))}</ul>
            <Link href="/pilgrimage-tours" className={cn(buttonVariants({ variant: "navy" }), "mt-7")}>See all pilgrimage tours</Link></div>
        </div></section>
      );
    },

    wildlife: (t, s) => (
      <section className="section on-dark bg-navy"><div className="wrap"><Heading title={t} subtitle={s} href="/wildlife-tours" linkLabel="Compare all parks" dark />
        <div className="rail lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible" tabIndex={0} role="region" aria-label={t}>{parks.filter((c) => c.featured).slice(0, 4).map((c) => {
          const g = c.guidance as { season?: string; animals?: string } | null;
          const place = places.find((p) => p.image === c.image);
          return <div key={c.slug}><PictureLink href={c.path} title={c.name} text={g?.animals?.split(",").slice(0, 3).join(",")} image={c.image} dark />{place && <SeasonStrip months={place.bestMonths} dark className="mt-3" />}</div>;
        })}</div>
        <p className="mt-8 max-w-prose text-sm text-white/75">Wildlife is free to roam. No operator can guarantee a sighting or a particular safari zone.</p></div></section>
    ),

    honeymoon: (t, s) => honeymoon.length > 1 && (
      <section className="section wrap"><Heading title={t} subtitle={s} href="/honeymoon-packages" linkLabel="All honeymoon packages" />
        <div className="grid gap-5 lg:grid-cols-2">{honeymoon.slice(0, 2).map((p) => (
          <Link key={p.id} href={packageHref(p)} className="group relative block min-h-80 overflow-hidden rounded-card bg-navy sm:min-h-[26rem]"><Photo src={p.destinations.at(-1) ? (places.find((x) => x.slug === p.destinations.at(-1)!.destination.slug)?.image ?? p.image) : p.image} alt="" sizes="(min-width:1024px) 620px, 92vw" className="transition-transform duration-500 group-hover:scale-[1.02]" />
            <span className="absolute inset-x-0 bottom-0 bg-navy/85 p-5 text-white"><span className="block text-xl font-bold">{p.title}</span><span className="mt-1 block text-white/85">{duration(p.nights)}. {p.summary}</span></span></Link>
        ))}</div></section>
    ),

    departures: (t, s) => departures.length > 0 && (
      <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={t} subtitle={s} href="/fixed-departures" linkLabel="All departures" />
        <ul>{departures.map((d) => (
          <li key={d.id} className="grid grid-cols-[4.25rem_1fr] items-center gap-x-5 gap-y-1 border-t border-line py-4 last:border-b sm:grid-cols-[4.25rem_1fr_auto_auto] sm:gap-x-8">
            <p className="row-span-2 rounded-control bg-canvas py-2 text-center leading-none sm:row-span-1"><span className="block text-2xl font-extrabold text-navy">{d.startDate.getUTCDate()}</span><span className="mt-1 block text-xs font-bold text-muted">{MONTHS[d.startDate.getUTCMonth()].slice(0, 3)} {d.startDate.getUTCFullYear()}</span></p>
            <div><h3><Link href={packageHref(d.package)} className="hover:text-teal-dark hover:underline">{d.package.title}</Link></h3><p className="text-sm text-muted">{duration(d.package.nights)} from {d.package.destinations[0]?.destination.name}{d.isDemo && " · Sample date"}</p></div>
            <p className="text-sm sm:text-right">{d.package.fromPriceInr && <><span className="block text-lg font-extrabold text-navy">{inr(d.package.fromPriceInr)}</span><span className="text-muted">{d.package.priceVerified ? "per adult" : "sample price"}</span></>}</p>
            <Link href={`/booking?package=${d.package.slug}&departure=${d.id}`} rel="nofollow" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "col-start-2 justify-self-start sm:col-start-auto")}>{seatsLeft(d.availability) ? "Check seats" : "Fully booked"}</Link>
          </li>
        ))}</ul></div></section>
    ),

    seasonal: (t, s) => (
      <section className="section wrap"><Heading title={t} subtitle={s} />
        <div className="grid gap-8 md:grid-cols-3">{upcoming.map((m) => {
          // One place per state, starting at a different point each month so the columns differ.
          const good = places.filter((p) => p.bestMonths.includes(m)).filter((p, i, a) => a.findIndex((x) => x.state.slug === p.state.slug) === i);
          const list = Array.from({ length: Math.min(5, good.length) }, (_, i) => good[((m - month + 12) % 12 * 5 + i) % good.length]);
          return (
            <div key={m} className="border-t-4 border-orange pt-4"><h3 className="text-xl">{MONTHS[m - 1]}</h3>
              <ul className="mt-2">{list.map((p) => <li key={p.id} className="border-b border-line"><Link href={`/destinations/${p.state.slug}/${p.slug}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-teal-dark"><span className="font-semibold">{p.name.replace(/ \(.*\)/, "")}</span><span className="text-sm text-muted">{p.state.shortName}</span></Link></li>)}</ul>
              <Link href={`/tour-packages?month=${m}`} rel="nofollow" className="mt-3 inline-flex min-h-11 items-center font-bold text-teal-dark hover:underline">Tours for {MONTHS[m - 1]}</Link></div>
          );
        })}</div></section>
    ),

    why: (t, s) => (
      <section className="section bg-white"><div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><div><h2>{t}</h2><p className="lede mt-2">{s}</p></div>
        <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">{[
          ["Honest driving times", "Every itinerary shows distances and how long the road takes, so you know what each day feels like."],
          ["Clear inclusions", "What is excluded is listed as plainly as what is included, before you ask for a price."],
          ["No false promises", "We do not guarantee tiger sightings, VIP darshan or permits that only an authority can issue."],
          ["Plans that bend", "Private tours can be changed for children, parents, diets and pace until you confirm."],
        ].map(([a, b]) => <div key={a}><dt className="text-lg font-bold text-navy">{a}</dt><dd className="mt-1 text-muted">{b}</dd></div>)}</dl></div></section>
    ),

    how: (t, s) => (
      <section className="section wrap"><Heading title={t} subtitle={s} />
        <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{[
          ["Tell us your plan", "Share dates, travellers and budget. No account or payment is needed."],
          ["Get a quotation", "A planner checks hotels and transport, then sends you a dated price."],
          ["Confirm securely", "Accept the quotation and pay the advance. We confirm only after payment is verified."],
          ["Travel with support", "Receive your vouchers and contacts, with help on call throughout the trip."],
        ].map(([a, b], i) => <li key={a} className="border-t-2 border-navy pt-4"><span className="text-3xl font-extrabold text-teal">{i + 1}</span><h3 className="mt-1">{a}</h3><p className="mt-1 text-muted">{b}</p></li>)}</ol></section>
    ),

    custom: (t, s) => (
      <section className="on-dark bg-teal-dark"><div className="wrap flex flex-wrap items-center justify-between gap-6 py-10 lg:py-14"><div><h2 className="text-white">{t}</h2><p className="mt-2 max-w-xl text-lg text-white/90">{s}</p></div><Link href="/customized-tours" className={buttonVariants({ size: "lg" })}>Customize My Trip</Link></div></section>
    ),

    reviews: (t, s) => reviews.length > 0 && (
      <section className="section wrap"><Heading title={t} subtitle={s} /><div className="grid gap-5 md:grid-cols-3">{reviews.map((r) => <figure key={r.id} className="card p-6"><p className="font-bold text-navy" aria-label={`${r.rating} out of 5`}>{r.rating} / 5</p><blockquote className="mt-2">{r.body}</blockquote><figcaption className="mt-4 text-sm text-muted">{r.authorName}{r.authorCity && `, ${r.authorCity}`}</figcaption></figure>)}</div></section>
    ),

    guides: (t, s) => posts.length > 0 && (
      <section className="section wrap"><Heading title={t} subtitle={s} href="/travel-guides" linkLabel="All travel guides" />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <Link href={`/travel-guides/${posts[0].slug}`} className="group block"><span className="relative block aspect-[16/10] overflow-hidden rounded-card bg-line"><Photo src={posts[0].image} alt="" sizes="(min-width:1024px) 640px, 92vw" /></span><span className="mt-4 block text-2xl font-extrabold leading-tight text-navy group-hover:underline">{posts[0].title}</span><span className="mt-2 block text-muted">{posts[0].excerpt}</span></Link>
          <ul className="divide-y divide-line border-y border-line">{posts.slice(1).map((p) => <li key={p.slug} className="py-5"><h3><Link href={`/travel-guides/${p.slug}`} className="hover:text-teal-dark hover:underline">{p.title}</Link></h3><p className="mt-1 text-[0.9375rem] text-muted">{p.excerpt}</p></li>)}</ul>
        </div></section>
    ),

    faq: (t, s) => faqs.length > 0 && <section className="section bg-white"><div className="wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><div><h2>{t}</h2>{s && <p className="lede mt-2">{s}</p>}<p className="mt-3 text-muted">Something else on your mind? <Link href="/contact-us" className="link">Ask us directly</Link>.</p></div><FaqList items={faqs} /></div></section>,

    final: (t, s) => (
      <section className="section wrap"><div className="grid items-center gap-6 rounded-card border border-line bg-white p-7 sm:p-10 lg:grid-cols-[1fr_auto]"><div><h2>{t}</h2><p className="lede mt-2">{s}</p></div><div className="flex flex-wrap gap-3"><EnquireButton size="lg" context={{ type: "QUOTE", title: "Get a free quote" }}>Get a Free Quote</EnquireButton><EnquireButton size="lg" variant="outline" context={{ type: "CALLBACK" }}>Request a Callback</EnquireButton></div></div></section>
    ),
  };

  return (
    <>
      <section className="relative isolate bg-navy">
        <div className="absolute inset-0 -z-10 overflow-hidden"><Photo src="/images/destinations/hero.webp" alt="" sizes="100vw" priority quality={60} /><div className="absolute inset-0 bg-navy/55" /></div>
        <div className="wrap on-dark pb-10 pt-16 sm:pt-24 lg:pb-14 lg:pt-32">
          <h1 className="max-w-3xl text-[clamp(2.4rem,1.6rem+3.6vw,4.4rem)] text-white">Explore India, Your Way</h1>
          <p className="mt-4 max-w-xl text-lg text-white sm:text-xl">Private and small-group holidays planned around your dates, your family and your pace.</p>
          <div className="mt-9"><HomeSearch places={suggestions} /></div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-white"><Link href="/customized-tours" className={buttonVariants({ variant: "light" })}>Customize My Trip</Link><p className="text-[0.9375rem]">{places.length} destinations across {regions.reduce((n, r) => n + r.states.length, 0)} states and Union Territories</p></div>
        </div>
      </section>
      {settings.registrations.length > 0 && <section aria-label="Registrations" className="border-b border-line bg-white"><ul className="wrap flex flex-wrap gap-x-10 gap-y-2 py-4 font-semibold text-navy">{settings.registrations.map((r) => <li key={r}>{r}</li>)}</ul></section>}
      {sections.map((s) => <div key={s.key}>{blocks[s.key]?.(s.title, s.subtitle)}</div>)}
      <JsonLd data={[organizationSchema(settings), websiteSchema(settings)]} />
    </>
  );
}
