/** Downloads the photos listed in src/config/example-photos.ts from Wikimedia Commons, hides private details and records the credit. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { hotelPhotos, hotelPhotoUrl, vehiclePhotos, vehiclePhotoUrl, type ExamplePhoto } from "../src/config/example-photos";

const CREDITS = "prisma/data/image-credits.json";
const credits = JSON.parse(readFileSync(CREDITS, "utf8"));
const only = process.argv.slice(2);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string): Promise<Response> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { "User-Agent": "TravelSiteImageFetcher/1.0 (one-off content import)" } });
    if (r.ok) return r;
    if (i >= 5 || (r.status !== 429 && r.status < 500)) throw new Error(`${r.status} ${url}`);
    await sleep(Number(r.headers.get("retry-after") ?? 0) * 1000 || 2000 * 2 ** i);
  }
}
const strip = (s = "") => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const FREE = /^(cc0|cc[ -]by([ -]sa)?[ -]\d|public domain)/i;

mkdirSync("public/images/examples", { recursive: true });
const list: [string, string, ExamplePhoto][] = [
  ...Object.entries(hotelPhotos).map(([k, p]): [string, string, ExamplePhoto] => [`hotel-${k}`, hotelPhotoUrl(k), p]),
  ...Object.entries(vehiclePhotos).map(([k, p]): [string, string, ExamplePhoto] => [`vehicle-${k}`, vehiclePhotoUrl(k), p]),
];
for (const [key, url, photo] of list) {
  if (only.length && !only.includes(key)) continue;
  const q = new URLSearchParams({ action: "query", format: "json", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1280", titles: `File:${photo.file}` });
  const j = await (await get(`https://commons.wikimedia.org/w/api.php?${q}`)).json();
  const info = Object.values<{ imageinfo?: { url: string; thumburl?: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }>(j.query.pages)[0].imageinfo?.[0];
  const license = strip(info?.extmetadata.LicenseShortName?.value);
  if (!info || !FREE.test(license)) throw new Error(`${key}: missing, or not a free licence (${license})`);
  const source = Buffer.from(await (await get(info.thumburl ?? info.url)).arrayBuffer());
  const { width: W = 0, height: H = 0 } = await sharp(source).metadata();
  const patches = await Promise.all((photo.blur ?? []).map(async ([x, y, w, h]) => {
    const box = { left: Math.round(x * W), top: Math.round(y * H), width: Math.round(w * W), height: Math.round(h * H) };
    return { input: await sharp(source).extract(box).blur(9).png().toBuffer(), left: box.left, top: box.top };
  }));
  const clean = patches.length ? await sharp(source).composite(patches).png().toBuffer() : source;
  await sharp(clean).resize({ width: 1280, height: 800, fit: "cover", withoutEnlargement: true }).webp({ quality: 72 }).toFile(`public${url}`);
  credits[`example-${key}`] = {
    slug: `example-${key}`, file: url, alt: photo.alt, title: strip(photo.file.replace(/\.\w+$/, "").replace(/-?\d{10}/, "")),
    author: photo.author ?? (strip(info.extmetadata.Artist?.value).slice(0, 120) || "Unknown"), license, licenseUrl: info.extmetadata.LicenseUrl?.value ?? "", sourceUrl: info.descriptionurl,
  };
  console.log(key, "|", credits[`example-${key}`].author, "|", license);
  await sleep(250);
}
writeFileSync(CREDITS, JSON.stringify(credits, null, 1));
