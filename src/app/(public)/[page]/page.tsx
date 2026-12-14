import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { categoryMetadata, CategoryPage } from "@/components/categories/category-page";
import { JsonLd } from "@/components/seo/json-ld";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { headingId, headings, Markdown } from "@/components/shared/markdown";
import { db } from "@/lib/db";
import { buildMetadata } from "@/lib/seo/metadata";
import { webPageSchema } from "@/lib/seo/schema";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ page: string }> };
const getPage = cache((slug: string) => db.contentPage.findFirst({ where: { slug, status: "PUBLISHED" } }));

/** Travel-style landing pages (/honeymoon-packages) and company pages (/about-us). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { page } = await params;
  const p = await getPage(page);
  if (!p) return categoryMetadata(`/${page}`);
  return buildMetadata({ title: p.title, description: p.summary || p.title, path: `/${page}`, noindex: p.needsApproval });
}

export default async function LandingPage({ params }: Props) {
  const { page } = await params;
  const p = await getPage(page);
  if (!p) return <CategoryPage path={`/${page}`} />;
  const toc = headings(p.body);
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: p.title, href: `/${page}` }]} />
      <h1 className="mt-3">{p.title}</h1>
      {p.summary && <p className="lede mt-2">{p.summary}</p>}
      {p.needsApproval && <p role="note" className="mt-5 max-w-[70ch] rounded-control border border-[#e7c66b] bg-[#fff8e6] px-4 py-3 text-[#5c3d00]"><strong>Draft.</strong> This page is awaiting review and approval by the business. It is not final.</p>}
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_16rem]">
        <Markdown source={p.body} />
        {toc.length > 2 && <nav aria-label="On this page" className="order-first lg:sticky lg:top-28 lg:order-none lg:self-start"><p className="font-bold text-navy">On this page</p><ul className="mt-2">{toc.map((h) => <li key={h}><a href={`#${headingId(h)}`} className="inline-block py-1.5 hover:underline">{h}</a></li>)}</ul></nav>}
      </div>
      <p className="mt-12 border-t border-line pt-4 text-sm text-muted">Last updated {new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(p.updatedAt)}. Questions? <Link href="/contact-us" className="link">Contact us</Link>.</p>
      <JsonLd data={webPageSchema({ path: `/${page}`, name: p.title, description: p.summary, modified: p.updatedAt, type: page === "about-us" ? "AboutPage" : undefined })} />
    </div>
  );
}
