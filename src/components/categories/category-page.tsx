import Link from "next/link";
import { DestinationCard, PictureLink } from "@/components/destinations/destination-card";
import { EnquireButton } from "@/components/enquiry/buttons";
import { PackageGrid, packageHref } from "@/components/packages/package-card";
import { JsonLd } from "@/components/seo/json-ld";
import { Bullets, EnquiryBand, PageHero } from "@/components/shared/blocks";
import { FaqList } from "@/components/shared/faq-list";
import { Heading } from "@/components/shared/section";
import { getAllPlaces, getCategories, getCategoryByPath, getPackages, getPosts } from "@/features/catalogue/queries";
import { originHref, originsFor } from "@/features/catalogue/scope";
import { db } from "@/lib/db";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { faqSchema, webPageSchema } from "@/lib/seo/schema";

type Category = NonNullable<Awaited<ReturnType<typeof getCategoryByPath>>>;
type Guidance = Partial<Record<"deity" | "where" | "timing" | "darshan" | "access" | "tradition" | "safaris" | "zones" | "season" | "permit" | "age" | "stay" | "animals", string>> & { plan?: string[]; states?: string[] };

const PARENT: Record<string, { label: string; href: string }> = { style: { label: "Tour packages", href: "/tour-packages" }, pilgrimage: { label: "Pilgrimage tours", href: "/pilgrimage-tours" }, wildlife: { label: "Wildlife tours", href: "/wildlife-tours" } };
/** Travel styles map to the interests recorded on destinations. */
const INTEREST: Record<string, string> = { family: "family", honeymoon: "romance", beach: "beach", "hill-station": "hills", adventure: "adventure", heritage: "heritage", luxury: "luxury", senior: "senior", weekend: "weekend", winter: "snow", summer: "hills", monsoon: "nature", bike: "roadtrip", "road-trip": "roadtrip" };

export async function categoryMetadata(path: string) {
  const c = await getCategoryByPath(path);
  if (!c) return redirectOrNotFound(path);
  const title = c.group === "wildlife" ? `${c.name}: Safari Guide and Tours` : c.group === "pilgrimage" ? `${c.name}: Darshan, Timing and Travel Guide` : `${c.name}: Packages and Planning Guide`;
  return buildMetadata({ title, description: c.intro, path, image: c.image, noindex: !c.indexable });
}

const Row = ({ label, text }: { label: string; text?: string }) => text ? <div className="border-t border-line py-4 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"><dt className="font-bold text-navy">{label}</dt><dd>{text}</dd></div> : null;

const ALL_12 = "yatra-12-jyotirlinga";
/** Shows which tours reach each of the twelve shrines. */
async function JyotirlingaFinder() {
  const rows = await db.tourCategory.findMany({
    where: { group: "pilgrimage", status: "PUBLISHED" }, orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true, path: true, guidance: true, packages: { where: { status: "PUBLISHED", categories: { some: { slug: ALL_12 } } }, orderBy: { nights: "asc" }, select: { id: true, slug: true, title: true, nights: true, state: { select: { slug: true } } } } },
  });
  const shrines = rows.filter((x) => (x.guidance as { jyotirlinga?: boolean } | null)?.jyotirlinga);
  return (
    <section className="section wrap"><Heading title="Find a tour by Jyotirlinga" subtitle="Each shrine, where it is and the tours that include it, shortest first." />
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Tours by Jyotirlinga"><table><thead><tr><th scope="col">Jyotirlinga</th><th scope="col">Where</th><th scope="col">Tours</th></tr></thead>
        <tbody>{shrines.map((x) => (
          <tr key={x.slug}><th scope="row"><Link href={x.path} className="link">{x.name.replace(/ (Jyotirlinga )?(Tours|Yatra)$/, "")}</Link></th><td className="min-w-44">{(x.guidance as Guidance).where}</td>
            <td className="min-w-72"><ul className="space-y-1">{x.packages.map((p) => <li key={p.id}><Link href={packageHref(p)} className="link">{p.title}</Link>, {p.nights} nights</li>)}{!x.packages.length && <li>On request</li>}</ul></td></tr>
        ))}</tbody></table></div></section>
  );
}

export async function CategoryPage({ path }: { path: string }) {
  const c: Category | null = await getCategoryByPath(path);
  if (!c) return redirectOrNotFound(path);
  const g = (c.guidance ?? {}) as Guidance;
  const all12 = c.slug === ALL_12;
  const [packages, siblings, places, origins, posts] = await Promise.all([getPackages({ categories: { some: { id: c.id } } }, all12 ? 30 : 9), getCategories(c.group), getAllPlaces(), originsFor(c.slug), getPosts({}, 10)]);
  const parent = PARENT[c.group];
  const subject = c.name.replace(/ (Tours?|Packages|Yatra|Holidays)$/i, "");
  const interest = INTEREST[c.slug];
  const states = g.states ?? [];
  const suggestions = c.group === "style" ? (interest ? places.filter((p) => p.interests.includes(interest)).slice(0, 8) : []) : places.filter((p) => p.image === c.image || (states.includes(p.state.slug) && p.interests.includes(c.group))).slice(0, 4);
  const words = subject.toLowerCase().split(/\W+/).filter((w) => w.length > 4);
  const guides = posts.filter((p) => words.some((w) => p.title.toLowerCase().includes(w))).slice(0, 3);
  const others = siblings.filter((x) => x.slug !== c.slug).sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 8);
  const wild = c.group === "wildlife", holy = c.group === "pilgrimage";
  return (
    <>
      <PageHero crumbs={[parent, { label: c.name, href: path }]} title={c.name} text={c.intro} image={c.image} alt={subject}>
        <EnquireButton size="lg" context={{ type: "QUOTE", destination: c.name, title: "Get a free quote" }}>{wild ? "Plan my safari" : holy ? "Plan my yatra" : "Plan my trip"}</EnquireButton>
      </PageHero>

      {(holy || wild) && (
        <section className="section wrap grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h2>{wild ? "Plan your safari" : "Plan your visit"}</h2>
            <dl className="mt-4">
              {holy && <><Row label="Dedicated to" text={g.deity} /><Row label="Where" text={g.where} /><Row label="Best time" text={g.timing} /><Row label="Darshan" text={g.darshan} /><Row label="Getting there" text={g.access} /><Row label="Traditions" text={g.tradition} /></>}
              {wild && <><Row label="Safari types" text={g.safaris} /><Row label="Zones" text={g.zones} /><Row label="Season" text={g.season} /><Row label="Permits" text={g.permit} /><Row label="Children" text={g.age} /><Row label="Where to stay" text={g.stay} /><Row label="Animals to look for" text={g.animals} /></>}
            </dl>
          </div>
          <aside className="space-y-6">
            {!!g.plan?.length && <div className="card p-5"><h2 className="text-lg">Suggested plan</h2><Bullets className="mt-3" items={g.plan} /></div>}
            <div className="card border-l-4 border-l-orange p-5"><h2 className="text-lg">Please note</h2><p className="mt-2">{wild ? "Permits and zones are decided by the forest department, and rules can change during the season. No operator can guarantee a sighting." : "Temple trusts decide timings, queues and special entry, and these change on festival days. We do not guarantee VIP darshan. Please check the official temple website before you travel."}</p></div>
          </aside>
        </section>
      )}

      {packages.length > 0 ? <section className={holy || wild ? "section border-y border-line bg-white" : "section wrap"}><div className={holy || wild ? "wrap" : undefined}><Heading title={`${subject} packages`} href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={packages} /></div></section>
        : <section className="section wrap"><div className="card p-8"><h2 className="text-xl">Made to order</h2><p className="mt-2 max-w-prose text-muted">We plan this trip around your dates rather than sell a fixed package. Tell us who is travelling and we will send a route with hotels and transport.</p><EnquireButton className="mt-5" context={{ type: "QUOTE", destination: c.name, title: "Get a free quote" }}>Request a quote</EnquireButton></div></section>}

      {all12 && <JyotirlingaFinder />}
      {c.body.length > 0 && <section className="section wrap"><div className="prose-site"><h2 className="!mt-0">How to choose</h2>{c.body.map((t) => <p key={t}>{t}</p>)}</div></section>}
      {suggestions.length > 0 && <section className="section border-y border-line bg-white"><div className="wrap"><Heading title={c.group === "style" ? `Places for ${subject.toLowerCase()} trips` : "Places on the way"} href="/destinations" linkLabel="Explore India" /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{suggestions.map((d) => <DestinationCard key={d.id} d={d} />)}</div></div></section>}
      {origins.length > 0 && <section className="section wrap"><Heading title="From your city" /><ul className="flex flex-wrap gap-x-8">{origins.map((o) => <li key={o.id}><Link href={originHref(o)} className="link inline-flex min-h-11 items-center">{o.title}</Link></li>)}</ul></section>}
      {c.faqs.length > 0 && <section className="section wrap grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>Common questions</h2><FaqList items={c.faqs} /></section>}
      {guides.length > 0 && <section className="section wrap"><Heading title="Read before you plan" /><ul className="grid gap-6 md:grid-cols-3">{guides.map((p) => <li key={p.slug} className="border-t-2 border-navy pt-4"><h3><Link href={`/travel-guides/${p.slug}`} className="hover:underline">{p.title}</Link></h3><p className="mt-1 text-muted">{p.excerpt}</p></li>)}</ul></section>}
      <section className="section wrap"><Heading title={wild ? "Other parks" : holy ? "Other journeys" : "Other ways to travel"} href={parent.href} linkLabel={`All ${parent.label.toLowerCase()}`} /><div className="rail" tabIndex={0} role="region" aria-label="More categories">{others.map((x) => <PictureLink key={x.slug} href={x.path} title={x.name} text={x.tagline} image={x.image} />)}</div></section>
      <EnquiryBand title={wild ? "Plan your safari with us" : holy ? "Plan your yatra with us" : `Plan your ${subject.toLowerCase()} trip`} destination={c.name} type="QUOTE" />
      <JsonLd data={[webPageSchema({ path, name: c.name, description: c.intro, modified: c.updatedAt, type: "CollectionPage" }), ...(c.faqs.length ? [faqSchema(c.faqs)] : [])]} />
    </>
  );
}
