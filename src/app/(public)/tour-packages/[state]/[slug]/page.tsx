import type { Metadata } from "next";
import { DurationPage, loadDuration } from "@/components/packages/duration-page";
import { loadOrigin, OriginPage } from "@/components/packages/origin-page";
import { PackagePage } from "@/components/packages/package-page";
import { getPackage } from "@/features/catalogue/queries";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { duration } from "@/lib/utils";

export const revalidate = 3600;
export const generateStaticParams = () => [];
type Props = { params: Promise<{ state: string; slug: string }> };

/** One URL level, three page types: 5-nights-6-days, from-mumbai, or a package. */
async function resolve(state: string, slug: string) {
  if (/^\d+-nights-\d+-days$/.test(slug)) {
    const data = await loadDuration(state, slug);
    if (data) return { kind: "duration" as const, data };
  } else if (slug.startsWith("from-")) {
    const data = await loadOrigin(state, slug.slice(5));
    if (data) return { kind: "origin" as const, data };
  }
  const data = await getPackage(slug);
  if (data && data.state.slug === state) return { kind: "package" as const, data };
  return redirectOrNotFound(`/tour-packages/${state}/${slug}`);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, slug } = await params;
  const r = await resolve(state, slug);
  const path = `/tour-packages/${state}/${slug}`;
  if (r.kind === "package") return buildMetadata({ title: `${r.data.title}: ${duration(r.data.nights)}`, description: `${r.data.summary} ${r.data.meals}, ${r.data.transport.toLowerCase()} and day-wise itinerary.`, path, image: r.data.image, noindex: r.data.isDemo });
  if (r.kind === "origin") return buildMetadata({ title: r.data.page.title, description: r.data.page.intro, path, image: r.data.scope.image, noindex: !r.data.page.indexable });
  return buildMetadata({ title: `${r.data.scope.name} Packages for ${duration(r.data.nights)}`, description: `${r.data.scope.name} tours lasting ${r.data.nights} nights. Compare the route, hotels and day-wise plan of each.`, path, image: r.data.scope.image, noindex: r.data.packages.every((p) => p.isDemo) });
}

export default async function Page({ params }: Props) {
  const { state, slug } = await params;
  const r = await resolve(state, slug);
  if (r.kind === "package") return <PackagePage p={r.data} />;
  if (r.kind === "origin") return <OriginPage {...r.data} />;
  return <DurationPage {...r.data} />;
}
