import { BedDouble, Briefcase, Bus, CarFront, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { Photo } from "@/components/shared/photo";
import { buttonVariants } from "@/components/ui/button";
import { exampleAlt } from "@/config/example-photos";
import { HOTEL_CATEGORIES } from "@/config/site";
import type { HotelData } from "@/features/services/queries";
import type { Vehicle } from "@/generated/prisma/client";
import { inr } from "@/lib/utils";

export const hotelHref = (h: { slug: string | null }) => `/hotels/${h.slug}`;
export const vehicleHref = (v: { slug: string | null }) => `/vehicle-rental/${v.slug}`;
/** A picture of the town, or of some other hotel, must never pass for a picture of this hotel. */
export function hotelPhoto(h: { name: string; image: string | null }, place: string) {
  const example = exampleAlt(h.image);
  if (example) return { alt: example, note: `Example photo: ${example}`, short: "Example photo, not this hotel" };
  if (h.image?.startsWith("/images/destinations/")) return { alt: place, note: `Photo of ${place}`, short: `Photo of ${place}, not the hotel` };
  return { alt: h.name, note: null, short: null };
}
export const SampleNotice = ({ what }: { what: string }) => <p className="max-w-prose rounded-control border border-[#e7c66b] bg-[#fff8e6] px-4 py-3 text-[#5c3d00]"><strong>Sample {what}.</strong> Names, rates and facilities are demonstration data, not real offers.</p>;

const Rate = ({ amount, unit, isDemo }: { amount: number; unit: string; isDemo: boolean }) => (
  <p className="leading-tight"><span className="block text-xs text-muted">{isDemo ? "Sample rate from" : "From"}</span><span className="text-xl font-extrabold text-navy">{inr(amount)}</span><span className="block text-xs text-muted">{unit}, before GST</span></p>
);

export function HotelCard({ h, query = "", heading: H = "h3" }: { h: HotelData; query?: string; heading?: "h2" | "h3" }) {
  const place = h.destination?.name.replace(/ \(.*\)/, "") ?? h.location;
  const href = hotelHref(h) + query, photo = hotelPhoto(h, place);
  return (
    <article className="card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card">
      <div className="relative aspect-[16/10] bg-line">
        <Photo src={h.image} alt={photo.alt} sizes="(min-width:1280px) 390px, (min-width:768px) 45vw, 92vw" />
        {photo.short && <p className="absolute bottom-3 left-3 rounded-md bg-navy px-2.5 py-1 text-[0.8125rem] font-bold text-white">{photo.short}</p>}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <H className="text-[1.1875rem]"><Link href={href} className="hover:text-teal-dark hover:underline">{h.name}</Link></H>
        <ul className="mt-2 space-y-1.5 text-sm text-muted">
          <li className="flex items-start gap-2"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-teal" />{h.location}</li>
          <li className="flex items-start gap-2"><BedDouble aria-hidden className="mt-0.5 size-4 shrink-0 text-teal" />{HOTEL_CATEGORIES[h.category]}, {h.rooms.length} room {h.rooms.length === 1 ? "type" : "types"}</li>
        </ul>
        <p className="mt-3 text-[0.9375rem]">{h.summary}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5"><Rate amount={Math.min(...h.rooms.map((r) => r.nightInr))} unit="per room, per night" isDemo={h.isDemo} /><Link href={href} aria-label={`View rooms: ${h.name}`} className={buttonVariants({ size: "sm" })}>View rooms</Link></div>
      </div>
    </article>
  );
}

export function VehicleCard({ v, heading: H = "h3" }: { v: Vehicle; heading?: "h2" | "h3" }) {
  const Icon = v.seats > 7 ? Bus : CarFront;
  const [amount, unit] = v.perKmInr ? [v.perKmInr, "per km"] : v.localDayInr ? [v.localDayInr, "per day"] : [v.transferInr ?? 0, "per transfer"];
  return (
    <article className="card flex h-full flex-col p-5 transition-shadow hover:shadow-card">
      {v.image ? <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-control bg-line"><Photo src={v.image} alt={exampleAlt(v.image) ?? v.name} sizes="(min-width:1024px) 290px, 92vw" /></div> : <Icon aria-hidden className="mb-3 size-10 text-teal" strokeWidth={1.5} />}
      <H className="text-[1.1875rem]"><Link href={vehicleHref(v)} className="hover:text-teal-dark hover:underline">{v.name}</Link></H>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        <li className="flex items-center gap-2"><Users aria-hidden className="size-4 text-teal" />Up to {v.seats} passengers</li>
        {v.bags > 0 && <li className="flex items-center gap-2"><Briefcase aria-hidden className="size-4 text-teal" />{v.bags} bags</li>}
      </ul>
      <p className="mt-3 text-[0.9375rem]">{v.summary}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">{amount > 0 && <Rate amount={amount} unit={unit} isDemo={v.isDemo} />}<Link href={vehicleHref(v)} aria-label={`Book: ${v.name}`} className={buttonVariants({ size: "sm" })}>Book</Link></div>
    </article>
  );
}
