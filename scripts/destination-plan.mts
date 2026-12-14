// Writes DESTINATION_MASTER_PLAN.md from the database. Run: npm run docs:destinations
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const regions = await db.region.findMany({ orderBy: { sortOrder: "asc" }, include: { states: { orderBy: { name: "asc" }, include: { destinations: { orderBy: [{ priority: "desc" }, { name: "asc" }] } } } } });
const categories = await db.tourCategory.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }] });
const origins = await db.originPage.findMany({ include: { city: true }, orderBy: { scopeSlug: "asc" } });
const all = regions.flatMap((r) => r.states), places = all.flatMap((s) => s.destinations);
const out = [
  "# Destination master plan", "",
  "This file is generated from the database by `npm run docs:destinations`. Edit places in Admin, not here.", "",
  `The site covers ${all.filter((s) => s.kind === "STATE").length} states and ${all.filter((s) => s.kind === "UNION_TERRITORY").length} Union Territories, with ${places.length} destinations. Each state has at most ten.`, "",
  `**${places.filter((p) => p.indexable).length} destinations and ${all.filter((s) => s.indexable).length} states have a full guide and may be indexed** (marked *guide* below). The others are useful for planning but stay out of search results until someone writes and checks a full guide. Then switch on “Allow search engines to index this page” in Admin.`, "",
  "## Order of work", "",
  "1. Have a person check every guide already written. Record their name and the date in Admin.",
  "2. Write guides for places used by real packages.",
  "3. Write the remaining places by search demand, one state at a time.", "",
];
for (const r of regions) {
  out.push(`## ${r.name}`, "");
  for (const s of r.states) out.push(`### ${s.name}${s.kind === "UNION_TERRITORY" ? " (Union Territory)" : ""}${s.indexable ? " – *guide*" : ""}`, "", s.destinations.map((d) => `${d.name}${d.indexable ? " *(guide)*" : ""}`).join(", ") || "None yet", "");
}
for (const g of ["pilgrimage", "wildlife", "style"]) out.push(`## ${{ pilgrimage: "Pilgrimage pages", wildlife: "Wildlife pages", style: "Travel-style pages" }[g]}`, "", "| Page | Address | Indexed |", "| --- | --- | --- |", ...categories.filter((c) => c.group === g).map((c) => `| ${c.name} | ${c.path} | ${c.indexable ? "Yes" : "No"} |`), "");
out.push("## Departure-city pages", "", "Only approved combinations exist. Each needs its own travel advice.", "", ...origins.map((o) => `- ${o.title}: \`/tour-packages/${o.scopeSlug.replace(/^yatra-/, "")}/from-${o.city.slug}\``), "");
writeFileSync("DESTINATION_MASTER_PLAN.md", out.join("\n"));
console.log({ states: all.length, places: places.length, guides: places.filter((p) => p.indexable).length, stateGuides: all.filter((s) => s.indexable).length, categories: categories.filter((c) => c.indexable).length, origins: origins.length, withoutImage: places.filter((p) => !p.image).map((p) => p.name) });
await db.$disconnect();
