import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Photo } from "@/components/shared/photo";
import { getPosts } from "@/features/catalogue/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { titleCase } from "@/lib/utils";

export const revalidate = 3600;
const PATH = "/travel-guides";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "India Travel Guides", description: "Practical guides on when to go, how long to stay, what it costs and what to check before you book.", path: PATH });

export default async function Guides() {
  const posts = await getPosts();
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Travel guides", href: PATH }]} />
      <h1 className="mt-3">Travel guides</h1>
      <p className="lede mb-9 mt-2">Short, practical answers to the questions travellers ask before booking.</p>
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p, i) => (
          <article key={p.slug} className="group relative">
            <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-line"><Photo src={p.image} alt="" priority={i === 0} sizes="(min-width:1024px) 400px, (min-width:640px) 45vw, 92vw" /></div>
            <p className="mt-3 text-sm text-muted">{titleCase(p.type)}</p>
            <h2 className="mt-0.5 text-xl"><Link href={`${PATH}/${p.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:underline">{p.title}</Link></h2>
            <p className="mt-1.5 text-muted">{p.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
