import { absolute, sitemapEntries, SITEMAPS, xml } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";
/** Sitemap index. Empty sitemaps are left out. */
export async function GET() {
  const lists = await Promise.all(SITEMAPS.map(async (name) => ({ name, rows: (await sitemapEntries(name)) ?? [] })));
  const items = lists.filter((l) => l.rows.length).map(({ name, rows }) => {
    const last = rows.map((r) => r.modified?.toISOString()).filter(Boolean).sort().at(-1);
    return `<sitemap><loc>${absolute(`/sitemaps/${name}.xml`)}</loc>${last ? `<lastmod>${last}</lastmod>` : ""}</sitemap>`;
  });
  return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("\n")}</sitemapindex>`);
}
