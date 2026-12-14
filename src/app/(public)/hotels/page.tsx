import type { Metadata } from "next";
import Link from "next/link";
import { HotelCard, SampleNotice } from "@/components/services/service-cards";
import { EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Button } from "@/components/ui/button";
import { HOTEL_CATEGORIES } from "@/config/site";
import { getHotels } from "@/features/services/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { isoDay, todayInIndia } from "@/lib/utils";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const PATH = "/hotels";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const [hotels, q] = await Promise.all([getHotels(), searchParams]);
  return buildMetadata({ title: "Book Hotels Across India", description: "Request a room near the temple, lake or hill station you are visiting. We check availability with the hotel before you pay anything.", path: PATH, noindex: hotels.every((h) => h.isDemo) || Object.keys(q).length > 0 });
}

export default async function Hotels({ searchParams }: Props) {
  const [all, raw] = await Promise.all([getHotels(), searchParams]);
  const get = (k: string) => { const v = raw[k]; return typeof v === "string" ? v.trim().slice(0, 60) : ""; };
  const place = get("place"), category = Object.hasOwn(HOTEL_CATEGORIES, get("category")) ? get("category") : "";
  const checkIn = get("checkIn"), checkOut = get("checkOut"), adults = get("adults");
  const list = all.filter((h) => (!place || `${h.name} ${h.location} ${h.destination?.name ?? ""}`.toLowerCase().includes(place.toLowerCase())) && (!category || h.category === category));
  const pass = new URLSearchParams(Object.entries({ checkIn, checkOut, adults }).filter(([, v]) => v)).toString();
  const places = [...new Set(all.map((h) => h.destination?.name.replace(/ \(.*\)/, "") ?? h.location))];
  const label = "mb-1 block text-sm font-bold text-navy", today = isoDay(todayInIndia());
  return (
    <>
      <div className="wrap pb-14 pt-5">
        <Breadcrumbs items={[{ label: "Hotels", href: PATH }]} />
        <h1 className="mt-3">Book a hotel</h1>
        <p className="lede mt-2">Choose a hotel and send your dates. We check availability with the hotel, then send you a quotation. You pay only after you accept it.</p>
        <form action={PATH} className="card mt-6 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.6fr_1fr_1fr_0.7fr_1fr_auto] lg:items-end">
          <div className="sm:col-span-2 lg:col-span-1"><label className={label} htmlFor="h-place">Place</label><input id="h-place" name="place" list="h-places" defaultValue={place} placeholder="Somnath, Ujjain, Jaipur…" className="field" /><datalist id="h-places">{places.map((p) => <option key={p} value={p} />)}</datalist></div>
          <div><label className={label} htmlFor="h-in">Check-in</label><input id="h-in" name="checkIn" type="date" min={today} defaultValue={checkIn} className="field" /></div>
          <div><label className={label} htmlFor="h-out">Check-out</label><input id="h-out" name="checkOut" type="date" min={today} defaultValue={checkOut} className="field" /></div>
          <div><label className={label} htmlFor="h-adults">Adults</label><input id="h-adults" name="adults" type="number" min={1} max={60} inputMode="numeric" defaultValue={adults || 2} className="field" /></div>
          <div><label className={label} htmlFor="h-cat">Category</label><select id="h-cat" name="category" defaultValue={category} className="field"><option value="">Any</option>{Object.entries(HOTEL_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <Button type="submit" className="sm:col-span-2 lg:col-span-1">Find hotels</Button>
        </form>
        {list.some((h) => h.isDemo) && <div className="mt-6"><SampleNotice what="hotels" /></div>}
        <p className="mb-4 mt-6 font-semibold text-navy">{list.length} {list.length === 1 ? "hotel" : "hotels"}{place && ` for “${place}”`}</p>
        {list.length
          ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{list.map((h) => <HotelCard key={h.id} h={h} heading="h2" query={pass && `?${pass}`} />)}</div>
          : <div className="card p-7"><h2 className="text-xl">No listed hotel matches</h2><p className="mt-1 text-muted">We can still look for a room. Send a request below, or <Link href={PATH} className="link">see every hotel</Link>.</p></div>}
      </div>
      <EnquiryBand title="Need a hotel somewhere else?" text="Tell us the town, your dates and who is travelling. We will suggest hotels and send a dated price." destination={place ? `Hotel in ${place}` : "Hotel booking"} type="QUOTE" />
    </>
  );
}
