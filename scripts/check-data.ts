// Validates referential integrity of the seed data before it reaches the database.
import { existsSync } from "node:fs";
import { accessNotes, states } from "../prisma/data/states";
import { allDestinations } from "../prisma/data/parse";
import { destinationDetails } from "../prisma/data/destination-details";
import { parks, pilgrimages, styles } from "../prisma/data/categories";
import { jyotirlingaPackages } from "../prisma/data/jyotirlinga";
import { packages as firstPackages } from "../prisma/data/packages";
import { hotelSeeds } from "../prisma/data/services";
import { cities, originPages, posts } from "../prisma/data/content";

const packages = [...firstPackages, ...jyotirlingaPackages];
const d = allDestinations();
const slugs = new Set(d.map((x) => x.slug));
const cats = new Set([...styles, ...pilgrimages, ...parks].map((c) => c.slug));
const cityS = new Set(cities.trim().split("\n").map((l) => l.split("|")[0].trim()));
const err: string[] = [];
const need = (ok: boolean, m: string) => { if (!ok) err.push(m); };
const seen = new Map<string, string>();
for (const x of d) { if (seen.has(x.slug)) console.log(`note: slug "${x.slug}" used in ${seen.get(x.slug)} and ${x.stateSlug}`); seen.set(x.slug, x.stateSlug); }
need(states.length === 36, `expected 36 states/UTs, got ${states.length}`);
for (const s of states) { need(d.some((x) => x.stateSlug === s.slug), `no destinations: ${s.slug}`); need(slugs.has(s.image!), `state image ${s.slug}:${s.image}`); }
for (const k of [...Object.keys(accessNotes), ...Object.keys(destinationDetails)]) need(slugs.has(k), `unknown destination ${k}`);
for (const c of [...styles, ...pilgrimages, ...parks]) need(existsSync(`public/images/destinations/${c.image}.webp`), `category image ${c.slug}:${c.image}`);
for (const p of packages) {
  const nights = p.route.reduce((a, r) => a + r[1], 0);
  if (nights !== p.days.length - 1) console.log(`note: ${p.slug} route nights ${nights}, itinerary nights ${p.days.length - 1}`);
  p.route.forEach(([r]) => need(slugs.has(r), `${p.slug} route ${r}`));
  p.cats.forEach((c) => need(cats.has(c), `${p.slug} category ${c}`));
  p.cities?.forEach((c) => need(cityS.has(c), `${p.slug} city ${c}`));
  p.days.forEach((x) => need(x.split("|").length === 3, `${p.slug} day format: ${x}`));
}
for (const h of hotelSeeds) need(slugs.has(h.dest), `hotel place ${h.dest}`);
for (const c of pilgrimages.filter((x) => (x.guidance as { jyotirlinga?: boolean }).jyotirlinga)) need(packages.some((p) => p.cats.includes(c.slug) && p.cats.includes("yatra-12-jyotirlinga")), `no Jyotirlinga tour for ${c.slug}`);
for (const p of posts) { need(slugs.has(p.image), `post image ${p.slug}`); p.dests.forEach((x) => need(slugs.has(x), `post dest ${p.slug}:${x}`)); }
originPages.forEach((o) => need(cityS.has(o.city), `origin ${o.city}`));
console.log({ states: states.length, destinations: d.length, categories: cats.size, packages: packages.length, cities: cityS.size });
if (err.length) { console.error(err.join("\n")); process.exit(1); }
