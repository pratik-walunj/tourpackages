import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { Bullets, EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { faqSelect, getPackages } from "@/features/catalogue/queries";
import { originHref, resolveScope } from "@/features/catalogue/scope";
import { db } from "@/lib/db";
import { faqSchema } from "@/lib/seo/schema";
import { PackageGrid } from "./package-card";

export async function loadOrigin(scopeSlug: string, citySlug: string) {
  const scope = await resolveScope(scopeSlug);
  if (!scope) return null;
  const page = await db.originPage.findFirst({ where: { status: "PUBLISHED", scopeSlug: scope.key, city: { slug: citySlug } }, include: { city: true, faqs: faqSelect } });
  return page && { scope, page };
}

export async function OriginPage({ scope, page }: NonNullable<Awaited<ReturnType<typeof loadOrigin>>>) {
  const packages = await getPackages(scope.where, 6);
  const logistics = page.logistics as { mode: string; detail: string }[];
  const parent = { label: scope.name, href: scope.kind === "category" ? scope.path : `/tour-packages/${scope.slug}` };
  return (
    <>
      <div className="wrap pb-12 pt-5">
        <Breadcrumbs items={[{ label: "Tour packages", href: "/tour-packages" }, parent, { label: `From ${page.city.name}`, href: originHref(page) }]} />
        <h1 className="mt-3">{page.title}</h1>
        <p className="mt-3 max-w-prose text-lg">{page.intro}</p>
        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
          <section>
            <h2>Getting there from {page.city.name}</h2>
            <dl className="mt-4">{logistics.map((l) => <div key={l.mode} className="border-t border-line py-4 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-6"><dt className="font-bold text-navy">{l.mode}</dt><dd>{l.detail}</dd></div>)}</dl>
            <p className="mt-2 text-sm text-muted">Schedules and fares change. Check with the airline or Indian Railways before booking.</p>
          </section>
          <aside className="space-y-6">
            <div className="card p-5"><h2 className="text-lg">Tips for {page.city.name} travellers</h2><Bullets className="mt-3" items={page.tips} /></div>
            <div className="card p-5"><h2 className="text-lg">Departure points</h2><p className="mt-2"><strong>Airport:</strong> {page.city.airport}</p><p className="mt-1"><strong>Stations:</strong> {page.city.railway}</p></div>
          </aside>
        </div>
      </div>
      {packages.length > 0 && <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={`${scope.name} tours to consider`} subtitle={`Prices are for the land arrangement. Travel from ${page.city.name} is quoted separately.`} href={parent.href} linkLabel={`More on ${scope.name}`} /><PackageGrid items={packages} /></div></section>}
      {page.faqs.length > 0 && <section className="section wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><div><h2>Questions from {page.city.name}</h2><p className="mt-2"><Link href="/customer-support" className="link">More help</Link></p></div><FaqList items={page.faqs} /></section>}
      <EnquiryBand title={`Plan your trip from ${page.city.name}`} destination={`${scope.name} from ${page.city.name}`} type="QUOTE" />
      {page.faqs.length > 0 && <JsonLd data={faqSchema(page.faqs)} />}
    </>
  );
}
