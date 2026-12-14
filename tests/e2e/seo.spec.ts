import { expect, test, type APIRequestContext } from "@playwright/test";
import { BASE_URL } from "../support/env.mjs";

const locs = (xml: string) => [...xml.matchAll(/<(?:url|sitemap)><loc>([^<]+)/g)].map((m) => m[1]);
async function all<T, R>(items: T[], fn: (x: T) => Promise<R>, size = 8) {
  const out: R[] = [], queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { for (let x = queue.shift(); x !== undefined; x = queue.shift()) out.push(await fn(x)); }));
  return out;
}
async function sitemapUrls(request: APIRequestContext) {
  const index = await request.get("/sitemap.xml");
  expect(index.ok()).toBe(true);
  return (await Promise.all(locs(await index.text()).map(async (u) => { const r = await request.get(u); expect(r.ok()).toBe(true); return locs(await r.text()); }))).flat();
}

test("robots and private pages are closed to search engines", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain(`Sitemap: ${BASE_URL}/sitemap.xml`);
  for (const p of ["/login", "/wishlist", "/search", "/booking"]) expect(await (await request.get(p)).text(), p).toMatch(/<meta name="robots" content="noindex/);
  for (const p of ["/admin", "/account", "/booking/BKG-NONE"]) expect((await request.get(p, { maxRedirects: 0 })).headers()["x-robots-tag"], p).toContain("noindex");
  expect((await request.get("/llms.txt")).ok()).toBe(true);
});

test("unknown addresses return a real 404 and moved ones a 308", async ({ request }) => {
  for (const p of ["/nope", "/destinations/nope", "/destinations/kerala/nope", "/destinations/goa/munnar", "/tour-packages/nope", "/tour-packages/kerala/nope", "/tour-packages/kerala/99-nights-100-days", "/tour-packages/kerala/from-nowhere", "/travel-guides/nope", "/pilgrimage-tours/nope", "/wildlife-tours/nope", "/sitemaps/nope.xml", "/media/nope.webp"]) expect((await request.get(p)).status(), p).toBe(404);
  const moved = await request.get("/tour-packages/shirdi", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
});

test("every sitemap page is indexable, canonical and complete, with no broken links or images", async ({ request }) => {
  test.setTimeout(400_000);
  const urls = await sitemapUrls(request);
  expect(urls.length).toBeGreaterThan(80);
  expect(new Set(urls).size).toBe(urls.length);
  const titles = new Map<string, string>(), links = new Set<string>(), images = new Set<string>(), problems: string[] = [];
  await all(urls, async (u) => {
    const r = await request.get(u, { maxRedirects: 0 });
    const html = await r.text(), bad = (m: string) => problems.push(`${u}: ${m}`);
    if (r.status() !== 200) return bad(`status ${r.status()}`);
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    if (!title) bad("no title"); else if (titles.has(title)) bad(`same title as ${titles.get(title)}`); else titles.set(title, u);
    if (/<meta name="robots" content="noindex/.test(html)) bad("noindex in sitemap");
    if (!/<meta name="description" content="[^"]{40,}/.test(html)) bad("short description");
    if (/<link rel="canonical" href="([^"]+)"/.exec(html)?.[1] !== u) bad("canonical mismatch");
    if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) bad("needs one h1");
    if (!/<meta property="og:image" content="http/.test(html)) bad("no og:image");
    for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      try { const j = JSON.parse(m[1]); for (const x of Array.isArray(j) ? j : [j]) if (!x["@type"]) bad("JSON-LD without a type"); } catch { bad("invalid JSON-LD"); }
      if (/aggregateRating|"Review"/.test(m[1])) bad("rating markup without reviews");
    }
    const body = html.slice(html.indexOf("<body"));
    for (const m of body.matchAll(/<a[^>]+href="(\/[^"#]*)/g)) links.add(m[1].replace(/&amp;/g, "&"));
    for (const m of body.matchAll(/<img[^>]+src="([^"]+)"/g)) images.add(m[1].replace(/&amp;/g, "&"));
    for (const m of body.matchAll(/<img(?![^>]*\balt=)[^>]*>/g)) bad(`image without alt: ${m[0].slice(0, 80)}`);
  });
  const originals = new Set([...images].map((s) => (s.startsWith("/_next/image") ? new URL(s, BASE_URL).searchParams.get("url")! : s)).filter((s) => s.startsWith("/")));
  await all([...originals], async (s) => { const st = (await request.get(s)).status(); if (st !== 200) problems.push(`image ${s}: ${st}`); });
  await all([...links], async (l) => { const r = await request.get(l, { maxRedirects: 0 }); if (r.status() >= 400) problems.push(`link ${l}: ${r.status()}`); });
  console.log(`Checked ${urls.length} pages, ${links.size} links and ${originals.size} images`);
  expect(problems).toEqual([]);
});

test("security headers are present", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("public pages load without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
  for (const p of ["/", "/destinations/kerala/munnar", "/tour-packages", "/tour-packages/kashmir/kashmir-valley-family-holiday", "/fixed-departures", "/customized-tours", "/contact-us"]) { await page.goto(p); await page.waitForLoadState("networkidle"); }
  expect(errors).toEqual([]);
});
