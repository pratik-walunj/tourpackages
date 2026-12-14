import type { Metadata } from "next";
import Link from "next/link";
import { PictureLink } from "@/components/destinations/destination-card";
import { PackageGrid } from "@/components/packages/package-card";
import { Bullets, EnquiryBand, PageHero } from "@/components/shared/blocks";
import { Heading } from "@/components/shared/section";
import { getCategories, getPackages } from "@/features/catalogue/queries";
import { buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;
const PATH = "/wildlife-tours";
type G = { animals?: string; season?: string; safaris?: string };

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Wildlife Tours in India: National Parks and Safaris Compared", description: "Compare India's national parks by season, safari type, zones and wildlife, with clear notes on permits and age rules.", path: PATH, image: "/images/destinations/kanha.webp" });
}

export default async function Wildlife() {
  const [parks, packages] = await Promise.all([getCategories("wildlife"), getPackages({ categories: { some: { group: "wildlife" } } }, 6)]);
  const g = (c: (typeof parks)[number]) => (c.guidance ?? {}) as G;
  return (
    <>
      <PageHero crumbs={[{ label: "Wildlife tours", href: PATH }]} title="Wildlife tours and safaris" text="Choose a park by season, animals and how you would like to explore. Two or three safaris in one park usually work better than one safari in several." image="/images/destinations/kanha.webp" alt="Tiger in Kanha National Park" />
      <section className="section wrap"><Heading title="National parks and reserves" /><div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{parks.map((c) => <PictureLink key={c.slug} href={c.path} title={c.name} text={c.tagline} image={c.image} sizes="(min-width:1024px) 290px, 45vw" />)}</div></section>
      <section className="section border-y border-line bg-white"><div className="wrap"><Heading title="Compare the parks" />
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Park comparison"><table><thead><tr><th scope="col">Park</th><th scope="col">Season</th><th scope="col">Safari types</th><th scope="col">Animals to look for</th></tr></thead><tbody>{parks.map((c) => <tr key={c.slug}><th scope="row"><Link href={c.path} className="link">{c.name}</Link></th><td>{g(c).season}</td><td>{g(c).safaris}</td><td>{g(c).animals}</td></tr>)}</tbody></table></div></div></section>
      {packages.length > 0 && <section className="section wrap"><Heading title="Wildlife packages" href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={packages} /></section>}
      <section className="section wrap"><div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>What to know before a safari</h2><Bullets items={["No operator can guarantee a tiger, a lion or any other sighting. Wildlife is free to roam.", "Permits are issued by the forest department and need the name, age and photo identity of each visitor.", "Popular zones sell out months ahead for weekends and holidays.", "Most parks close in the monsoon, though some buffer zones stay open.", "Wear muted colours, keep your voice low and stay in the vehicle."]} /></div></section>
      <EnquiryBand title="Plan your safari with us" destination="Wildlife tour" type="QUOTE" />
    </>
  );
}
