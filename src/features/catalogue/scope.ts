import "server-only";
import { db } from "@/lib/db";
import { getOriginPages, getRegions } from "./queries";

const jyotirlingas = async () =>
  (await db.tourCategory.findMany({ where: { group: "pilgrimage" }, select: { slug: true, guidance: true } }))
    .filter((c) => (c.guidance as { jyotirlinga?: boolean } | null)?.jyotirlinga).map((c) => c.slug);

/** /tour-packages/[scope] may be a state, a region, or a pilgrimage (yatra-x has the public slug x). */
export async function resolveScope(slug: string) {
  const regions = await getRegions();
  const region = regions.find((r) => r.slug === slug);
  if (region) return { kind: "region" as const, slug, key: slug, name: region.name, image: region.states[0]?.image ?? null, where: { state: { regionId: region.id } } };
  const state = await db.state.findFirst({ where: { slug, status: "PUBLISHED" }, select: { id: true, shortName: true, image: true } });
  if (state) return { kind: "state" as const, slug, key: slug, name: state.shortName, image: state.image, where: { OR: [{ stateId: state.id }, { destinations: { some: { destination: { stateId: state.id } } } }] } };
  const c = await db.tourCategory.findFirst({ where: { slug: `yatra-${slug}`, status: "PUBLISHED" } });
  if (!c) return null;
  const slugs = slug === "12-jyotirlinga" ? [c.slug, ...(await jyotirlingas())] : [c.slug];
  return { kind: "category" as const, slug, key: c.slug, name: c.name.replace(/ (Tours|Yatra)$/, ""), image: c.image, path: c.path, where: { categories: { some: { slug: { in: slugs } } } } };
}

export const originHref = (p: { scopeSlug: string; city: { slug: string } }) => `/tour-packages/${p.scopeSlug.replace(/^yatra-/, "")}/from-${p.city.slug}`;
export const originsFor = (scopeSlug: string) => getOriginPages({ scopeSlug });
