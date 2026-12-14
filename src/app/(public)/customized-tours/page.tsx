import type { Metadata } from "next";
import { LazyEnquiryForm } from "@/components/enquiry/lazy-form";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { getDepartureCities } from "@/features/catalogue/queries";
import { buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;
const PATH = "/customized-tours";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Customized India Tours Planned Around You", description: "Share your dates, budget, hotel preference and special needs. A planner prepares an India itinerary and a dated quotation.", path: PATH });

export default async function Customized() {
  const cities = await getDepartureCities();
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Customized tours", href: PATH }]} />
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-16">
        <div>
          <h1>Customize your trip</h1>
          <p className="mt-3 text-lg">Tell us what matters and we will plan the route, hotels and transport. You only pay once you accept a quotation.</p>
          <h2 className="mt-10 text-2xl">What happens next</h2>
          <ol className="mt-4 space-y-5">{[["We check the basics", "A planner confirms your dates, travellers and anything special."], ["You receive a plan", "Day-wise itinerary, hotel names, what is included and a price with a clear validity date."], ["You adjust it", "Change hotels, add nights or slow the pace until it feels right."], ["You confirm", "Accept the quotation online and pay the advance securely."]].map(([t, d], i) => <li key={t} className="grid grid-cols-[2.25rem_1fr] gap-3"><span className="text-2xl font-extrabold leading-7 text-teal">{i + 1}</span><span><span className="block font-bold text-navy">{t}</span><span className="text-muted">{d}</span></span></li>)}</ol>
          <h2 className="mt-10 text-2xl">Good to mention</h2>
          <p className="mt-2 text-muted">Children&apos;s ages, vegetarian or Jain meals, wheelchair or low-step needs, birthdays and anniversaries, and places you have already seen.</p>
        </div>
        <div className="card h-fit p-5 sm:p-8"><h2 className="mb-5 text-2xl">Your trip details</h2><LazyEnquiryForm type="CUSTOM_TRIP" cities={cities.map((c) => c.name)} minHeight={900} submitLabel="Send my trip details" /></div>
      </div>
    </div>
  );
}
