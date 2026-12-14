import "server-only";
import { SITE_INDEXABLE, SITE_URL } from "@/config/site";
import { originHref } from "@/features/catalogue/scope";
import { db } from "@/lib/db";
import { durationSlug } from "@/lib/utils";

export type Entry = { path: string; modified?: Date; image?: string | null };
const PUB = { status: "PUBLISHED" as const };
const LIVE = { ...PUB, indexable: true };
const latest = (rows: { updatedAt: Date }[]) => rows.map((r) => r.updatedAt).sort((a, b) => +b - +a)[0];

/** Every list applies the same index rules as the page metadata, so a sitemap never contains a noindex URL. */
const SOURCES: Record<string, () => Promise<Entry[]>> = {
  async pages() {
    const own = { ...PUB, bookable: true, isDemo: false, slug: { not: null } };
    const [hotels, vehicles] = await Promise.all([db.hotel.findMany({ where: { ...own, rooms: { some: {} } } }), db.vehicle.findMany({ where: own })]);
    const [pages, departures] = await Promise.all([db.contentPage.findMany({ where: { ...PUB, needsApproval: false } }), db.departureDate.count({ where: { ...PUB, isDemo: false, package: PUB, bookingCloses: { gte: new Date() } } })]);
    return [...["/", "/destinations", "/tour-packages", "/pilgrimage-tours", "/wildlife-tours", "/customized-tours", "/travel-guides", "/contact-us"].map((path) => ({ path })), ...(departures ? [{ path: "/fixed-departures" }] : []), ...(hotels.length ? [{ path: "/hotels" }] : []), ...hotels.map((h) => ({ path: `/hotels/${h.slug}`, modified: h.updatedAt, image: h.image })), ...(vehicles.length ? [{ path: "/vehicle-rental" }] : []), ...vehicles.map((v) => ({ path: `/vehicle-rental/${v.slug}`, modified: v.updatedAt, image: v.image })), ...pages.map((p) => ({ path: `/${p.slug}`, modified: p.updatedAt }))];
  },
  async destinations() {
    const [states, places] = await Promise.all([db.state.findMany({ where: LIVE }), db.destination.findMany({ where: { ...LIVE, state: PUB }, include: { state: true } })]);
    return [...states.map((s) => ({ path: `/destinations/${s.slug}`, modified: s.updatedAt, image: s.image })), ...places.map((d) => ({ path: `/destinations/${d.state.slug}/${d.slug}`, modified: d.updatedAt, image: d.image }))];
  },
  async tours() {
    const real = await db.tourPackage.findMany({ where: { ...PUB, isDemo: false }, include: { state: { include: { region: true } }, destinations: { include: { destination: { include: { state: true } } } } } });
    const groups = new Map<string, typeof real>();
    const add = (path: string, p: (typeof real)[number]) => groups.set(path, [...(groups.get(path) ?? []), p]);
    for (const p of real) {
      const states = new Set([p.state.slug, ...p.destinations.map((d) => d.destination.state.slug)]);
      for (const s of states) { add(`/tour-packages/${s}`, p); add(`/tour-packages/${s}/${durationSlug(p.nights)}`, p); }
      add(`/tour-packages/${p.state.region.slug}`, p);
    }
    return [...[...groups].map(([path, rows]) => ({ path, modified: latest(rows) })), ...real.map((p) => ({ path: `/tour-packages/${p.state.slug}/${p.slug}`, modified: p.updatedAt, image: p.image }))];
  },
  async departures() {
    return (await db.originPage.findMany({ where: LIVE, include: { city: true } })).map((p) => ({ path: originHref(p), modified: p.updatedAt }));
  },
  async categories() {
    return (await db.tourCategory.findMany({ where: LIVE })).map((c) => ({ path: c.path, modified: c.updatedAt, image: c.image }));
  },
  async guides() {
    return (await db.blogPost.findMany({ where: LIVE })).map((p) => ({ path: `/travel-guides/${p.slug}`, modified: p.updatedAt, image: p.image }));
  },
};
export const SITEMAPS = Object.keys(SOURCES);

export async function sitemapEntries(name: string): Promise<Entry[] | null> {
  if (!Object.hasOwn(SOURCES, name)) return null;
  if (!SITE_INDEXABLE) return [];
  const [rows, hidden] = await Promise.all([SOURCES[name](), db.sEOPage.findMany({ where: { OR: [{ noindex: true }, { canonical: { not: null } }] }, select: { path: true } })]);
  const skip = new Set(hidden.map((h) => h.path));
  return rows.filter((r) => !skip.has(r.path));
}
export const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const absolute = (path: string) => esc(SITE_URL + (path === "/" ? "" : path));
