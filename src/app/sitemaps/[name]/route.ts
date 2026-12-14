import { absolute, sitemapEntries, xml } from "@/lib/seo/sitemap";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const rows = name.endsWith(".xml") ? await sitemapEntries(name.slice(0, -4)) : null;
  if (!rows) return new Response("Not found", { status: 404 });
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${rows.map((r) => `<url><loc>${absolute(r.path)}</loc>${r.modified ? `<lastmod>${r.modified.toISOString()}</lastmod>` : ""}${r.image?.startsWith("/") ? `<image:image><image:loc>${absolute(r.image)}</image:loc></image:image>` : ""}</url>`).join("\n")}</urlset>`);
}
