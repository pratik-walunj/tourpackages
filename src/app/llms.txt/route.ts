import { SITE_INDEXABLE, SITE_URL } from "@/config/site";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
/** A short map of the site for AI assistants. Lists only pages that search engines may index. */
export async function GET() {
  if (!SITE_INDEXABLE) return new Response("Not found", { status: 404 });
  const live = { status: "PUBLISHED" as const, indexable: true };
  const [s, states, categories, guides] = await Promise.all([getSettings(), db.state.findMany({ where: live, orderBy: { name: "asc" } }), db.tourCategory.findMany({ where: live, orderBy: [{ group: "asc" }, { sortOrder: "asc" }] }), db.blogPost.findMany({ where: live, orderBy: { title: "asc" } })]);
  const line = (title: string, path: string, text: string) => `- [${title}](${SITE_URL}${path}): ${text.replace(/\s+/g, " ")}`;
  const body = [`# ${s.name}`, `> ${s.tagline || "Tour packages and travel guides for India."}`, "Prices and departures marked as samples are not offers. Wildlife sightings, safari permits and special darshan are never guaranteed.",
    "## Destinations", ...states.map((x) => line(x.name, `/destinations/${x.slug}`, x.summary)), "## Tour types", ...categories.map((x) => line(x.name, x.path, x.tagline || x.intro)), "## Travel guides", ...guides.map((x) => line(x.title, `/travel-guides/${x.slug}`, x.excerpt))].join("\n\n").replace(/\n\n- /g, "\n- ");
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
