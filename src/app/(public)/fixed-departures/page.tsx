import type { Metadata } from "next";
import Link from "next/link";
import { EnquireButton } from "@/components/enquiry/buttons";
import { packageHref, route } from "@/components/packages/package-card";
import { EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { getDepartures, seatsLeft } from "@/features/catalogue/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { duration, formatDay, inr, MONTHS } from "@/lib/utils";

export const revalidate = 300;
const PATH = "/fixed-departures";

export async function generateMetadata(): Promise<Metadata> {
  const d = await getDepartures(100);
  return buildMetadata({ title: "Fixed Departure Group Tours in India", description: "Join a small group on a set date. See upcoming departures with route, length, price and open seats.", path: PATH, noindex: d.every((x) => x.isDemo) });
}

export default async function Departures() {
  const list = await getDepartures(100);
  const groups = Map.groupBy(list, (d) => `${MONTHS[d.startDate.getUTCMonth()]} ${d.startDate.getUTCFullYear()}`);
  return (
    <>
      <div className="wrap pb-14 pt-5">
        <Breadcrumbs items={[{ label: "Fixed departures", href: PATH }]} />
        <h1 className="mt-3">Fixed departures</h1>
        <p className="lede mt-2">Join a small group on a set date. Seat counts come straight from our booking system, and seats are held only while you pay.</p>
        {list.some((d) => d.isDemo) && <p className="mt-5 max-w-prose rounded-control border border-[#e7c66b] bg-[#fff8e6] px-4 py-3 text-[#5c3d00]"><strong>Sample dates.</strong> These departures are demonstration data and are not real availability.</p>}
        {!list.length && <div className="card mt-8 p-8"><h2 className="text-xl">No departures are open right now</h2><p className="mt-2 text-muted">Tell us where you want to go and we will let you know when a group is planned.</p><EnquireButton className="mt-5">Send an enquiry</EnquireButton></div>}
        {[...groups].map(([month, rows]) => (
          <section key={month} className="mt-10"><h2>{month}</h2>
            <ul className="mt-3">{rows.map((d) => { const left = seatsLeft(d.availability); return (
              <li key={d.id} className="grid gap-x-8 gap-y-3 border-t border-line py-5 last:border-b md:grid-cols-[8rem_1fr_auto_auto] md:items-center">
                <p className="font-extrabold text-navy">{formatDay(d.startDate)}</p>
                <div><h3><Link href={packageHref(d.package)} className="hover:text-teal-dark hover:underline">{d.package.title}</Link></h3><p className="text-sm text-muted">{duration(d.package.nights)} · {route(d.package)}</p></div>
                <p className="text-sm md:text-right">{d.package.fromPriceInr && <span className="block text-lg font-extrabold text-navy">{inr(d.package.fromPriceInr)}</span>}<span className="text-muted">{d.package.priceVerified ? "per adult" : "sample price"} · {left ? `${left} seats open` : "fully booked"}</span></p>
                {left > 0 ? <Link href={`/booking?package=${d.package.slug}&departure=${d.id}`} rel="nofollow" aria-label={`Book seats: ${d.package.title}, ${formatDay(d.startDate)}`} className={`${buttonVariants({ size: "sm" })} justify-self-start`}>Book seats</Link> : <EnquireButton size="sm" variant="outline" className="justify-self-start" context={{ type: "PACKAGE", destination: d.package.title, packageId: d.packageId }}>Ask for next date</EnquireButton>}
              </li>); })}</ul></section>
        ))}
      </div>
      <EnquiryBand title="Travelling as a private group?" text="Any of these routes can run on your own dates, with hotels and pace to suit your group." type="QUOTE" />
    </>
  );
}
