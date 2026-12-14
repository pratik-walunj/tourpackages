import "server-only";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { SITE_INDEXABLE, SITE_URL } from "@/config/site";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

type Input = { title: string; description: string; path: string; image?: string | null; noindex?: boolean; type?: "website" | "article"; canonical?: string; published?: Date | null; modified?: Date };

const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,.;:]$/, "")}…`);

/** One place for titles, canonicals, Open Graph and index rules. Admin > SEO overrides win. */
export async function buildMetadata(i: Input): Promise<Metadata> {
  const [settings, o] = await Promise.all([getSettings(), db.sEOPage.findUnique({ where: { path: i.path } })]);
  const title = o?.title || i.title;
  const description = clip(o?.description || i.description, 160);
  const canonical = o?.canonical || SITE_URL + (i.canonical ?? (i.path === "/" ? "" : i.path));
  const images = [{ url: SITE_URL + (i.image || "/og-default.png"), alt: title }];
  const noindex = !SITE_INDEXABLE || i.noindex || o?.noindex;
  return {
    title, description, alternates: { canonical },
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: { title, description, url: canonical, siteName: settings.name, locale: "en_IN", images, ...(i.type === "article" ? { type: "article" as const, publishedTime: i.published?.toISOString(), modifiedTime: i.modified?.toISOString() } : { type: "website" as const }) },
    twitter: { card: "summary_large_image", title, description, images: images.map((x) => x.url) },
  };
}

/** Checks the redirect table before returning a real 404. */
export async function redirectOrNotFound(path: string): Promise<never> {
  const r = await db.redirect.findFirst({ where: { fromPath: path, enabled: true } });
  if (r && r.toPath !== path) permanentRedirect(r.toPath);
  notFound();
}
