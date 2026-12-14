import type { Metadata } from "next";
import Link from "next/link";
import { PictureLink } from "@/components/destinations/destination-card";
import { PackageGrid } from "@/components/packages/package-card";
import { Bullets, EnquiryBand, PageHero } from "@/components/shared/blocks";
import { Heading } from "@/components/shared/section";
import { getCategories, getPackages } from "@/features/catalogue/queries";
import { buildMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;
const PATH = "/pilgrimage-tours";
type G = { jyotirlinga?: boolean; where?: string; timing?: string };

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Pilgrimage Tours in India: Jyotirlinga, Char Dham and More", description: "Plan a yatra with clear guidance on season, darshan rules, access for elders and travel time. Covers the 12 Jyotirlingas, Char Dham, Tirupati, Shirdi and more.", path: PATH, image: "/images/destinations/kedarnath.webp" });
}

export default async function Pilgrimage() {
  const [all, packages] = await Promise.all([getCategories("pilgrimage"), getPackages({ categories: { some: { group: "pilgrimage" } } }, 6)]);
  const g = (c: (typeof all)[number]) => (c.guidance ?? {}) as G;
  const jyoti = all.filter((c) => g(c).jyotirlinga), rest = all.filter((c) => !g(c).jyotirlinga);
  return (
    <>
      <PageHero crumbs={[{ label: "Pilgrimage tours", href: PATH }]} title="Pilgrimage tours in India" text="Yatras planned around darshan times, the season and the needs of elders. We explain what is possible, and what only the temple can decide." image="/images/destinations/kedarnath.webp" alt="Kedarnath temple" />
      <section className="section wrap"><Heading title="Yatras and shrines" /><div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">{rest.map((c) => <PictureLink key={c.slug} href={c.path} title={c.name} text={c.tagline} image={c.image} sizes="(min-width:1024px) 290px, 45vw" />)}</div></section>
      <section className="section border-y border-line bg-white"><div className="wrap">
        <Heading title="The twelve Jyotirlingas" subtitle="Traditions differ on the location of some Jyotirlingas. We describe the places most widely visited and note the alternatives respectfully." href="/pilgrimage-tours/12-jyotirlinga" linkLabel="Plan all twelve" />
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Jyotirlinga comparison"><table><thead><tr><th scope="col">Jyotirlinga</th><th scope="col">Where</th><th scope="col">Best time</th></tr></thead><tbody>{jyoti.map((c) => <tr key={c.slug}><th scope="row"><Link href={c.path} className="link">{c.name.replace(/ (Jyotirlinga )?(Tours|Yatra)$/, "")}</Link></th><td>{g(c).where}</td><td>{g(c).timing}</td></tr>)}</tbody></table></div>
      </div></section>
      {packages.length > 0 && <section className="section wrap"><Heading title="Pilgrimage packages" href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={packages} /></section>}
      <section className="section wrap"><div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]"><h2>Before you book a yatra</h2><Bullets items={["Book darshan, aarti and puja only through the official website of the temple trust.", "Carry photo identity. Many temples check it at the entrance.", "Check the dress code and rules on phones, leather and bags.", "For Himalayan shrines, complete the state registration and keep one spare day for weather.", "Tell us about knee, heart or breathing conditions so that we can plan a pony, doli or wheelchair where permitted."]} /></div></section>
      <EnquiryBand title="Plan your yatra with us" destination="Pilgrimage tour" type="QUOTE" />
    </>
  );
}
