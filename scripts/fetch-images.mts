/**
 * Downloads one freely licensed photo per destination from Wikimedia Commons,
 * converts it to WebP and records author + licence for the /image-credits page.
 * Re-runnable: existing files are skipped. Overrides live in scripts/image-overrides.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { allDestinations } from "../prisma/data/parse";

const UA = "TravelSiteImageFetcher/1.0 (one-off content import)";
const OUT = "public/images/destinations";
const CREDITS = "prisma/data/image-credits.json";
const OVERRIDES: Record<string, string> = existsSync("scripts/image-overrides.json") ? JSON.parse(readFileSync("scripts/image-overrides.json", "utf8")) : {};
type Credit = { slug: string; file: string; alt: string; title: string; author: string; license: string; licenseUrl: string; sourceUrl: string };
const credits: Record<string, Credit> = existsSync(CREDITS) ? JSON.parse(readFileSync(CREDITS, "utf8")) : {};
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, tries = 5): Promise<Response> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "User-Agent": UA } });
    if (r.ok) return r;
    if (i >= tries || (r.status !== 429 && r.status < 500)) throw new Error(`${r.status} ${url}`);
    await sleep(Number(r.headers.get("retry-after") ?? 0) * 1000 || 2000 * 2 ** i);
  }
}
const strip = (s = "") => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const OK = /^(cc0|cc[ -]by([ -]sa)?[ -]\d|public domain|pd|cc by|no restrictions)/i;

type Info = { url: string; thumb: string; width: number; height: number; mime: string; desc: string; meta: Record<string, { value: string }> };
async function fileInfo(titles: string[]): Promise<Map<string, Info>> {
  const map = new Map<string, Info>();
  for (let i = 0; i < titles.length; i += 40) {
    const q = new URLSearchParams({ action: "query", format: "json", prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280", titles: titles.slice(i, i + 40).join("|") });
    const j = await (await get(`https://commons.wikimedia.org/w/api.php?${q}`)).json();
    for (const p of Object.values<{ title: string; imageinfo?: { url: string; thumburl?: string; width: number; height: number; mime: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[]; pageimage?: string }>(j.query?.pages ?? {})) {
      const x = p.imageinfo?.[0];
      if (x) map.set(p.title, { url: x.url, thumb: x.thumburl ?? x.url, width: x.width, height: x.height, mime: x.mime, desc: x.descriptionurl, meta: x.extmetadata ?? {} });
    }
  }
  return map;
}
const usable = (t: string, x?: Info) => !!x && /jpeg|png|webp/.test(x.mime) && x.width >= 1000 && x.width / x.height > 1.1 && x.width / x.height < 2.6
  && OK.test(strip(x.meta.LicenseShortName?.value)) && !/map|locator|logo|flag|seal|emblem|collage|montage|diagram|coat of arms|\.svg/i.test(t);

/** Pictures that are not tied to a destination. Each needs an entry in image-overrides.json. */
const extras = [{ slug: "hero", name: "Dal Lake, Srinagar", stateName: "Jammu & Kashmir", width: 2000, height: 1200 }, { slug: "bhimashankar", name: "Bhimashankar temple", stateName: "Maharashtra" }]
  .map((x) => ({ wiki: x.name, attractions: [x.name], ...x }));
type Item = { slug: string; name: string; stateName: string; wiki: string; attractions: string[]; width?: number; height?: number };
const todo = ([...allDestinations(), ...extras] as Item[]).filter((d) => (!only.length || only.includes(d.slug)) && (only.length || !existsSync(`${OUT}/${d.slug}.webp`)));
console.log(`${todo.length} images to fetch`);
const lead = new Map<string, string>();
for (let i = 0; i < todo.length; i += 40) {
  const batch = todo.slice(i, i + 40);
  const q = new URLSearchParams({ action: "query", format: "json", prop: "pageimages", piprop: "name", pilimit: "50", redirects: "1", titles: batch.map((d) => d.wiki).join("|") });
  const j = await (await get(`https://en.wikipedia.org/w/api.php?${q}`)).json();
  const alias = new Map<string, string>();
  for (const n of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias.set(n.from, n.to);
  const byTitle = new Map<string, string>(Object.values<{ title: string; imageinfo?: { url: string; thumburl?: string; width: number; height: number; mime: string; descriptionurl: string; extmetadata?: Record<string, { value: string }> }[]; pageimage?: string }>(j.query.pages).filter((p) => p.pageimage).map((p) => [p.title, `File:${p.pageimage!.replace(/_/g, " ")}`]));
  for (const d of batch) { let t = d.wiki; for (let k = 0; k < 4 && alias.has(t); k++) t = alias.get(t)!; const f = byTitle.get(t); if (f) lead.set(d.slug, f); }
}
for (const d of todo) if (OVERRIDES[d.slug]) lead.set(d.slug, `File:${OVERRIDES[d.slug].replace(/_/g, " ")}`);
const infos = await fileInfo([...lead.values()]);
const failed: string[] = [];
for (const d of todo) {
  let title = lead.get(d.slug); let info = title ? infos.get(title) : undefined;
  if (!OVERRIDES[d.slug] && !usable(title ?? "", info)) {
    title = undefined;
    for (const term of [d.wiki, `${d.attractions[0]} ${d.name.replace(/\(.*\)/, "")}`]) {
      const q = new URLSearchParams({ action: "query", format: "json", list: "search", srnamespace: "6", srlimit: "15", srsearch: `${term.replace(/[(),]/g, " ")} filetype:bitmap` });
      const j = await (await get(`https://commons.wikimedia.org/w/api.php?${q}`)).json();
      const names: string[] = (j.query?.search ?? []).map((s: { title: string }) => s.title);
      const found = names.length ? await fileInfo(names) : new Map();
      title = names.find((n) => usable(n, found.get(n)));
      if (title) { info = found.get(title); break; }
    }
  }
  if (!title || !info) { failed.push(d.slug); console.log("MISS", d.slug); continue; }
  try {
    const buf = Buffer.from(await (await get(d.width ? info.url : info.thumb)).arrayBuffer());
    await sharp(buf).resize({ width: d.width ?? 1280, height: d.height ?? 860, fit: "cover", position: "attention", withoutEnlargement: true }).webp({ quality: 70 }).toFile(`${OUT}/${d.slug}.webp`);
    credits[d.slug] = { slug: d.slug, file: `/images/destinations/${d.slug}.webp`, alt: `${d.name}, ${d.stateName}`, title: strip(title.replace(/^File:/, "").replace(/\.\w+$/, "")), author: strip(info.meta.Artist?.value).slice(0, 120) || "Unknown", license: strip(info.meta.LicenseShortName?.value) || "See source", licenseUrl: info.meta.LicenseUrl?.value ?? "", sourceUrl: info.desc };
    writeFileSync(CREDITS, JSON.stringify(credits, null, 1));
  } catch (e) { failed.push(d.slug); console.log("FAIL", d.slug, String(e)); }
  await sleep(250);
}
console.log(`done, ${failed.length} failed: ${failed.join(" ")}`);
