import type { Metadata } from "next";
import Link from "next/link";
import { hotelPhoto, SampleNotice } from "@/components/services/service-cards";
import { HotelForm } from "@/components/services/service-forms";
import { Bullets, Facts } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Photo } from "@/components/shared/photo";
import { HOTEL_CATEGORIES } from "@/config/site";
import { getHotel } from "@/features/services/queries";
import { getUser } from "@/lib/auth/session";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { getSettings } from "@/lib/settings";
import { inr, isoDay, todayInIndia } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const h = await getHotel(slug);
  if (!h) return redirectOrNotFound(`/hotels/${slug}`);
  return buildMetadata({ title: `${h.name}: Rooms and Rates`, description: h.summary || `Request a room at ${h.name}, ${h.location}.`, path: `/hotels/${slug}`, image: h.image, noindex: h.isDemo });
}

export default async function Hotel({ params, searchParams }: Props) {
  const [{ slug }, q] = await Promise.all([params, searchParams]);
  const [h, s, user] = await Promise.all([getHotel(slug), getSettings(), getUser()]);
  if (!h) return redirectOrNotFound(`/hotels/${slug}`);
  const day = (k: string) => { const v = q[k]; return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && v >= isoDay(todayInIndia()) ? v : ""; };
  const checkIn = day("checkIn"), checkOut = day("checkOut") > checkIn ? day("checkOut") : "", adults = Number(q.adults);
  const c = user?.customer, place = h.destination?.name.replace(/ \(.*\)/, "");
  const photo = hotelPhoto(h, place ?? h.location);
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Hotels", href: "/hotels" }, { label: h.name, href: `/hotels/${slug}` }]} />
      <h1 className="mt-3">{h.name}</h1>
      <p className="mt-1 text-lg text-muted">{h.location}</p>
      {h.isDemo && <div className="mt-4"><SampleNotice what="hotel" /></div>}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
        <div className="space-y-9">
          <figure>
            <div className="relative aspect-[16/9] overflow-hidden rounded-card bg-line"><Photo src={h.image} alt={photo.alt} sizes="(min-width:1024px) 700px, 92vw" priority /></div>
            {photo.note && <figcaption className="mt-2 text-sm text-muted">{photo.note}. This is not the hotel you are booking.</figcaption>}
          </figure>
          {h.summary && <p className="text-lg">{h.summary}</p>}
          <Facts items={[["Category", HOTEL_CATEGORIES[h.category]], ["Check-in", h.checkIn], ["Check-out", h.checkOut], ["Place", h.destination && <Link key="d" className="link" href={`/destinations/${h.destination.state.slug}/${h.destination.slug}`}>{place}</Link>]]} />
          <section>
            <h2 className="text-2xl">Rooms and rates</h2>
            <div className="table-scroll mt-4" tabIndex={0} role="region" aria-label="Rooms and rates"><table>
              <thead><tr><th scope="col">Room</th><th scope="col">Guests</th><th scope="col">Meals</th><th scope="col">Per night</th><th scope="col">Extra bed</th></tr></thead>
              <tbody>{h.rooms.map((r) => <tr key={r.id}><th scope="row">{r.name}</th><td>{r.guests}{r.maxExtra > 0 && ` + ${r.maxExtra} extra`}</td><td>{r.meals}</td><td>{inr(r.nightInr)}</td><td>{r.maxExtra ? (r.extraBedInr ? inr(r.extraBedInr) : "Free") : "Not available"}</td></tr>)}</tbody>
            </table></div>
            <p className="mt-2 text-sm text-muted">{h.isDemo ? "Sample rates" : "Rates"} per room, before GST. Rates change by season and are confirmed in your quotation.</p>
          </section>
          {h.amenities.length > 0 && <section><h2 className="text-2xl">Facilities</h2><Bullets className="mt-3" items={h.amenities} /></section>}
          {h.policies && <section><h2 className="text-2xl">Good to know</h2><p className="mt-3 max-w-prose whitespace-pre-line">{h.policies}</p></section>}
        </div>
        <section className="card p-5 sm:p-7" aria-labelledby="book-title">
          <h2 id="book-title" className="mb-4 text-xl">Request a room</h2>
          <HotelForm hotelId={h.id} isDemo={h.isDemo} advancePercent={s.advancePercent} contact={{ name: c?.name ?? "", email: c?.email ?? "", phone: c?.phone ?? "" }}
            defaults={{ checkIn, checkOut, adults: Number.isInteger(adults) && adults > 0 && adults <= 60 ? adults : 2 }}
            rooms={h.rooms.map(({ id, name, guests, maxExtra, meals, nightInr, extraBedInr }) => ({ id, name, guests, maxExtra, meals, nightInr, extraBedInr }))} />
        </section>
      </div>
    </div>
  );
}
