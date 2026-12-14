import { BedDouble, CarFront, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { EnquireButton } from "@/components/enquiry/buttons";
import { Photo } from "@/components/shared/photo";
import { buttonVariants } from "@/components/ui/button";
import { HOTEL_CATEGORIES } from "@/config/site";
import type { PackageCardData } from "@/features/catalogue/queries";
import { duration } from "@/lib/utils";
import { Price } from "./price";
import { SaveButton } from "./save-button";

export const packageHref = (p: { slug: string; state: { slug: string } }) => `/tour-packages/${p.state.slug}/${p.slug}`;
export const route = (p: PackageCardData) => p.destinations.map((d) => `${d.destination.name.replace(/ \(.*\)/, "")}${d.nights ? ` (${d.nights}N)` : ""}`).join(" – ");

export function PackageCard({ p, heading: H = "h3" }: { p: PackageCardData; heading?: "h2" | "h3" }) {
  const href = packageHref(p);
  const facts = [[BedDouble, `${HOTEL_CATEGORIES[p.hotelCategory]} hotels`], [UtensilsCrossed, p.meals], [CarFront, p.transport]] as const;
  return (
    <article className="card flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card">
      <div className="relative aspect-[16/10] bg-line">
        <Photo src={p.image} alt={`${p.destinations[0]?.destination.name ?? p.title}`} sizes="(min-width:1280px) 390px, (min-width:768px) 45vw, 92vw" />
        <p className="absolute bottom-3 left-3 rounded-md bg-navy px-2.5 py-1 text-[0.8125rem] font-bold text-white">{duration(p.nights)}</p>
        <div className="absolute right-3 top-3"><SaveButton id={p.id} title={p.title} /></div>
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-sm text-muted">{p.fixedDeparture ? "Fixed departure" : p.style === "GROUP" ? "Group tour" : "Private tour"}{p.categories[0] && ` · ${p.categories[0].name.replace(/ Tours?$/, "")}`}</p>
        <H className="mt-0.5 text-[1.1875rem]"><Link href={href} className="hover:text-teal-dark hover:underline">{p.title}</Link></H>
        <p className="mt-1.5 text-[0.9375rem] font-medium text-teal-dark">{route(p)}</p>
        <ul className="mt-3 space-y-1.5 text-sm text-muted">{facts.map(([Icon, t]) => <li key={t} className="flex items-start gap-2"><Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-teal" />{t}</li>)}</ul>
        <div className="mt-auto pt-5">
          <Price amount={p.fromPriceInr} verified={p.priceVerified} />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href={href} aria-label={`View Details: ${p.title}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View Details</Link>
            <EnquireButton size="sm" aria-label={`Enquire Now: ${p.title}`} context={{ type: "PACKAGE", destination: p.title, packageId: p.id, title: "Enquire about this tour" }}>Enquire Now</EnquireButton>
          </div>
        </div>
      </div>
    </article>
  );
}
export const PackageGrid = ({ items, heading }: { items: PackageCardData[]; heading?: "h2" | "h3" }) => <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{items.map((p) => <PackageCard key={p.id} p={p} heading={heading} />)}</div>;
