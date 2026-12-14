import type { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { PictureLink } from "@/components/destinations/destination-card";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid, packageHref } from "@/components/packages/package-card";
import { JsonLd } from "@/components/seo/json-ld";
import { EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { HOTEL_CATEGORIES } from "@/config/site";
import { getPackages, getRegions, getState } from "@/features/catalogue/queries";
import { originHref, originsFor, resolveScope } from "@/features/catalogue/scope";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { faqSchema } from "@/lib/seo/schema";
import { duration, durationSlug, inr, monthRanges } from "@/lib/utils";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ state: string }> };

async function load(slug: string) {
  const scope = await resolveScope(slug);
  if (!scope) return redirectOrNotFound(`/tour-packages/${slug}`);
  if (scope.kind === "category") permanentRedirect(scope.path);
  return { scope, packages: await getPackages(scope.where, 24) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { scope, packages } = await load((await params).state);
  return buildMetadata({ title: `${scope.name} Tour Packages`, description: `Compare ${scope.name} tour packages by length, hotel category, route and inclusions, then ask for a plan made around your dates.`, path: `/tour-packages/${scope.slug}`, image: scope.image, noindex: packages.every((p) => p.isDemo) });
}

export default async function StatePackages({ params }: Props) {
  const { scope, packages } = await load((await params).state);
  const [origins, guide, regions] = await Promise.all([originsFor(scope.key), scope.kind === "state" ? getState(scope.slug) : null, getRegions()]);
  const path = `/tour-packages/${scope.slug}`;
  const lengths = [...new Set(packages.map((p) => p.nights))].sort((a, b) => a - b);
  const region = regions.find((r) => r.slug === scope.slug);
  return (
    <>
      <div className="wrap pt-5">
        <Breadcrumbs items={[{ label: "Tour packages", href: "/tour-packages" }, { label: scope.name, href: path }]} />
        <h1 className="mt-3">{scope.name} tour packages</h1>
        <p className="lede mt-2">{guide ? `${guide.summary} The best months are ${monthRanges(guide.bestMonths)}.` : `Tours across ${region?.states.map((s) => s.shortName).join(", ")}.`}</p>
        {lengths.length > 1 && scope.kind === "state" && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Choose a length">
            {lengths.map((n) => <li key={n}><Link href={`${path}/${durationSlug(n)}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-bold text-navy hover:border-navy">{duration(n)}</Link></li>)}
          </ul>
        )}
      </div>
      <section className="wrap py-8" aria-label={`${scope.name} packages`}>
        {packages.length ? <PackageGrid items={packages} heading="h2" /> : (
          <div className="card p-8">
            <h2 className="text-xl">We plan {scope.name} trips on request</h2>
            <p className="mt-2 max-w-prose text-muted">There is no ready-made package for {scope.name} yet. Send your dates and we will prepare a route with hotels and transport.</p>
            <EnquireButton className="mt-5" context={{ type: "QUOTE", destination: scope.name, title: `Plan a ${scope.name} trip` }}>Request a quote</EnquireButton>
          </div>
        )}
      </section>
      {packages.length > 1 && (
        <section className="section border-y border-line bg-white"><div className="wrap">
          <Heading title={`Compare ${scope.name} packages`} />
          <div className="table-scroll" tabIndex={0} role="region" aria-label={`${scope.name} package comparison`}>
            <table>
              <thead><tr><th scope="col">Package</th><th scope="col">Length</th><th scope="col">Hotels</th><th scope="col">Meals</th><th scope="col">Best months</th><th scope="col">Price per adult</th></tr></thead>
              <tbody>{packages.map((p) => (
                <tr key={p.id}><th scope="row"><Link href={packageHref(p)} className="link">{p.title}</Link></th><td>{duration(p.nights)}</td><td>{HOTEL_CATEGORIES[p.hotelCategory]}</td><td>{p.meals}</td><td>{monthRanges(p.bestMonths)}</td><td>{p.fromPriceInr ? `${inr(p.fromPriceInr)}${p.priceVerified ? "" : " (sample)"}` : "On request"}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div></section>
      )}
      {origins.length > 0 && <section className="section wrap"><Heading title={`Travelling to ${scope.name} from your city`} /><ul className="flex flex-wrap gap-x-8 gap-y-2">{origins.map((o) => <li key={o.id}><Link href={originHref(o)} className="link inline-flex min-h-11 items-center">{o.title}</Link></li>)}</ul></section>}
      {guide && (
        <section className="section wrap">
          <Heading title={`Places to include in ${scope.name}`} href={`/destinations/${scope.slug}`} linkLabel={`${scope.name} travel guide`} />
          <div className="rail" tabIndex={0} role="region" aria-label="Places">{guide.destinations.slice(0, 8).map((d) => <PictureLink key={d.id} href={`/destinations/${scope.slug}/${d.slug}`} title={d.name} text={d.summary.split(". ")[0]} image={d.image} />)}</div>
        </section>
      )}
      {!!guide?.faqs.length && <section className="section bg-white"><div className="wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>Questions about {scope.name}</h2><FaqList items={guide.faqs} /></div></section>}
      <EnquiryBand title={`Get a ${scope.name} plan made for you`} destination={scope.name} type="QUOTE" />
      {!!guide?.faqs.length && <JsonLd data={faqSchema(guide.faqs)} />}
    </>
  );
}
