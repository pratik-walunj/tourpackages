import { SITE_INDEXABLE, SITE_URL } from "@/config/site";

export const dynamic = "force-dynamic";
/**
 * Private pages are protected by sign-in and noindex. Filtered lists stay crawlable so that
 * crawlers can read their noindex tag, which a Disallow rule would hide.
 */
export function GET() {
  const body = SITE_INDEXABLE ? `User-agent: *\nDisallow: /admin\nDisallow: /account\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
