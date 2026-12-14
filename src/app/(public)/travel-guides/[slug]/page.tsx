import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { PackageGrid } from "@/components/packages/package-card";
import { JsonLd } from "@/components/seo/json-ld";
import { EnquiryBand, Provenance } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { FaqList } from "@/components/shared/faq-list";
import { headingId, headings, Markdown } from "@/components/shared/markdown";
import { Photo } from "@/components/shared/photo";
import { Heading } from "@/components/shared/section";
import { faqSelect, getPackages, getPosts } from "@/features/catalogue/queries";
import { db } from "@/lib/db";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { articleSchema, faqSchema } from "@/lib/seo/schema";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ slug: string }> };
const getPost = cache((slug: string) => db.blogPost.findFirst({ where: { slug, status: "PUBLISHED" }, include: { faqs: faqSelect, destinations: { where: { status: "PUBLISHED" }, select: { name: true, slug: true, state: { select: { slug: true } } } } } }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return redirectOrNotFound(`/travel-guides/${slug}`);
  return buildMetadata({ title: p.title, description: p.excerpt, path: `/travel-guides/${slug}`, image: p.image, type: "article", published: p.publishedAt, modified: p.updatedAt, noindex: !p.indexable });
}

export default async function Guide({ params }: Props) {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return redirectOrNotFound(`/travel-guides/${slug}`);
  const [packages, more] = await Promise.all([
    p.stateSlugs.length ? getPackages({ OR: [{ state: { slug: { in: p.stateSlugs } } }, { destinations: { some: { destination: { state: { slug: { in: p.stateSlugs } } } } } }] }, 3) : [],
    getPosts({ slug: { not: slug } }, 4),
  ]);
  const path = `/travel-guides/${slug}`;
  const toc = headings(p.body);
  return (
    <>
      <article className="wrap pb-14 pt-5">
        <Breadcrumbs items={[{ label: "Travel guides", href: "/travel-guides" }, { label: p.title, href: path }]} />
        <h1 className="mt-3 max-w-4xl">{p.title}</h1>
        <p className="mt-4 max-w-[70ch] text-xl leading-relaxed">{p.excerpt}</p>
        <p className="mt-3 text-sm text-muted">By {p.author}</p>
        <div className="relative mt-7 aspect-[16/10] overflow-hidden rounded-card bg-line sm:aspect-[21/9]"><Photo src={p.image} alt={p.destinations[0]?.name ?? p.title} priority sizes="(min-width:1280px) 1232px, 100vw" /></div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_17rem]">
          <div>
            <Markdown source={p.body} />
            {p.faqs.length > 0 && <section className="mt-12 max-w-[70ch]"><h2 className="mb-4">Common questions</h2><FaqList items={p.faqs} /></section>}
            <div className="mt-12 max-w-[70ch]"><Provenance references={p.references} reviewedBy={p.reviewedBy} reviewedAt={p.reviewedAt} updated={p.updatedAt} /></div>
          </div>
          <aside className="order-first space-y-8 lg:sticky lg:top-28 lg:order-none lg:self-start">
            {toc.length > 2 && <nav aria-label="In this guide"><p className="font-bold text-navy">In this guide</p><ul className="mt-2">{toc.map((h) => <li key={h}><a href={`#${headingId(h)}`} className="inline-block py-1.5 leading-snug hover:underline">{h}</a></li>)}</ul></nav>}
            {p.destinations.length > 0 && <div className="hidden lg:block"><p className="font-bold text-navy">Places mentioned</p><ul className="mt-2">{p.destinations.map((d) => <li key={d.slug}><Link href={`/destinations/${d.state.slug}/${d.slug}`} className="link inline-block py-1.5">{d.name}</Link></li>)}</ul></div>}
          </aside>
        </div>
      </article>
      {packages.length > 0 && <section className="section border-y border-line bg-white"><div className="wrap"><Heading title="Tours that fit this guide" href="/tour-packages" linkLabel="All tour packages" /><PackageGrid items={packages} /></div></section>}
      <section className="section wrap"><Heading title="More travel guides" href="/travel-guides" linkLabel="All travel guides" /><ul className="grid gap-x-8 gap-y-6 md:grid-cols-2">{more.map((m) => <li key={m.slug} className="border-t-2 border-navy pt-4"><h3><Link href={`/travel-guides/${m.slug}`} className="hover:underline">{m.title}</Link></h3><p className="mt-1 text-muted">{m.excerpt}</p></li>)}</ul></section>
      <EnquiryBand title="Want this planned for you?" />
      <JsonLd data={[articleSchema({ path, title: p.title, description: p.excerpt, image: p.image, author: p.author, reviewer: p.reviewedBy, published: p.publishedAt, modified: p.updatedAt, references: p.references }), ...(p.faqs.length ? [faqSchema(p.faqs)] : [])]} />
    </>
  );
}
