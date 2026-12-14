import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hotelPhotos, hotelPhotoUrl, vehiclePhotos, vehiclePhotoUrl } from "../src/config/example-photos";
import { PERMISSIONS, ROLES } from "../src/lib/auth/permissions";
import { parks, pilgrimages, styles } from "./data/categories";
import { cities, homeFaqs, homeSections, originPages, pages, posts, settings } from "./data/content";
import { destinationDetails } from "./data/destination-details";
import { jyotirlingaPackages } from "./data/jyotirlinga";
import { packages, type PackageSeed } from "./data/packages";
import { allDestinations, months, slugify } from "./data/parse";
import { hotelSeeds, vehicleFeatures, vehicleSeeds } from "./data/services";
import { accessNotes, regions, states, type Faq } from "./data/states";

/**
 * Safe to re-run. Reference content is created once and never overwrites records
 * that already exist, so edits made in the admin panel survive a second run.
 */
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const img = (slug: string) => (existsSync(`public/images/destinations/${slug}.webp`) ? `/images/destinations/${slug}.webp` : null);
const faqs = (list: Faq[] = []) => ({ create: list.map(([question, answer], sortOrder) => ({ question, answer, sortOrder })) });
const PUBLISHED = "PUBLISHED" as const;

async function access() {
  for (const [key, label] of Object.entries(PERMISSIONS)) await db.permission.upsert({ where: { key }, update: { label }, create: { key, label } });
  for (const [key, r] of Object.entries(ROLES)) {
    await db.role.upsert({ where: { key }, update: {}, create: { key, name: r.name, permissions: { connect: r.permissions.map((k) => ({ key: k })) } } });
  }
  const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) return console.log("Admin not seeded: set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 12+ characters.");
  if (await db.user.findUnique({ where: { email } })) return;
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 });
  await db.user.create({ data: { email, name: "Administrator", passwordHash: `${salt.toString("hex")}:${hash.toString("hex")}`, role: { connect: { key: "owner" } } } });
  console.log(`Admin created: ${email}`);
}

async function geography() {
  if (await db.region.count()) return;
  for (const [i, [slug, name, summary]] of regions.entries()) await db.region.create({ data: { slug, name, summary, sortOrder: i } });
  for (const s of states) {
    await db.state.create({
      data: {
        slug: s.slug, name: s.name, shortName: s.short ?? s.name, kind: s.ut ? "UNION_TERRITORY" : "STATE", region: { connect: { slug: s.region } },
        tagline: s.tagline, summary: s.summary, overview: s.overview, bestTime: s.best, howToReach: s.reach, suggestedDays: s.days, localFood: s.food,
        permitNotes: s.permit ?? "", tips: s.tips ?? [], bestMonths: months(s.months), image: img(s.image!), featured: !!s.featured, indexable: !!s.full,
        status: PUBLISHED, references: s.refs ?? [], faqs: faqs(s.faqs),
      },
    });
  }
  const trending = new Set(["srinagar", "jaipur", "munnar", "swaraj-dweep", "varanasi", "leh", "udaipur", "kaziranga", "manali", "jaisalmer", "rann-of-kutch", "hampi"]);
  for (const d of allDestinations()) {
    const x = destinationDetails[d.slug];
    await db.destination.create({
      data: {
        slug: d.slug, name: d.name, state: { connect: { slug: d.stateSlug } }, lat: d.lat, lng: d.lng, summary: d.summary, bestMonths: d.months,
        airport: d.airport, railhead: d.railhead, minDays: d.minDays, maxDays: d.maxDays, interests: d.interests, accessNotes: accessNotes[d.slug] ?? "",
        image: img(d.slug), priority: 100 - d.order, trending: trending.has(d.slug), indexable: !!x, status: PUBLISHED,
        overview: x?.overview ?? [], bestTime: x?.best ?? "", howToReach: x?.reach ?? "", thingsToDo: x?.doing ?? [], localExperiences: x?.local ?? [],
        tips: x?.tips ?? [], itinerary: x?.plan.map(([title, text]) => ({ title, text })) ?? undefined, references: x?.refs ?? [], faqs: faqs(x?.faqs),
        attractions: { create: d.attractions.map((name, sortOrder) => ({ name, slug: slugify(name), sortOrder })) },
      },
    });
  }
}

async function catalogue() {
  if (await db.tourCategory.count()) return;
  for (const [i, c] of [...styles, ...pilgrimages, ...parks].entries()) {
    await db.tourCategory.create({
      data: {
        slug: c.slug, name: c.name, path: c.path, group: c.group, tagline: c.tagline, intro: c.intro, body: c.body ?? [], guidance: c.guidance as object | undefined,
        image: img(c.image), featured: !!c.featured, indexable: true, sortOrder: i, status: PUBLISHED, faqs: faqs(c.faqs),
      },
    });
  }
  for (const line of cities.trim().split("\n")) {
    const [slug, name, state, airport, railway] = line.split("|").map((x) => x.trim());
    await db.departureCity.create({ data: { slug, name, state, airport, railway } });
  }
  await db.vehicle.createMany({ data: [{ name: "Sedan (Dzire or similar)", seats: 4 }, { name: "SUV (Innova or similar)", seats: 6 }, { name: "Tempo Traveller", seats: 12 }, { name: "Mini coach", seats: 20 }] });
  for (const a of [["Airport lounge access", "One visit on the departure day", 1200], ["Travel insurance assistance", "Help in choosing a policy from a licensed insurer", 500], ["Single-day private guide", "Licensed local guide for one day", 3500]] as const) {
    await db.addOn.create({ data: { name: a[0], description: a[1], priceInr: a[2], perPerson: a[2] < 3000, isDemo: true, status: PUBLISHED } });
  }
  await createPackages(packages, (i) => `DEMO-${String(i + 1).padStart(3, "0")}`);
  const now = new Date();
  await db.coupon.create({ data: { code: "DEMO500", description: "Demonstration coupon: ₹500 off", amountOffInr: 500, minTotalInr: 10000, maxUses: 100, startsAt: now, endsAt: new Date(now.getTime() + 365 * 86_400_000), status: "DRAFT" } });
}

async function createPackages(list: PackageSeed[], code: (i: number) => string) {
  const [vehicles, addOns] = await Promise.all([db.vehicle.findMany({ orderBy: { seats: "asc" } }), db.addOn.findMany({ where: { isDemo: true } })]);
  const dest = await db.destination.findMany({ select: { id: true, slug: true, image: true, name: true } });
  const bySlug = new Map(dest.map((d) => [d.slug, d]));
  const tiers = ["BUDGET", "STANDARD", "DELUXE", "PREMIUM", "LUXURY"] as const;
  const round = (n: number) => Math.round(n / 100) * 100;
  const firstOfMonth = new Date(); firstOfMonth.setUTCDate(1); firstOfMonth.setUTCHours(0, 0, 0, 0);

  for (const [i, p] of list.entries()) {
    const nights = p.days.length - 1;
    const tier = tiers.indexOf(p.hotel ?? "STANDARD");
    const options = [tier, Math.min(tier + 1, 4)].filter((t, k, a) => a.indexOf(t) === k);
    const veg = /vegetarian/.test(p.meals ?? "");
    const best = months(p.months);
    const route = p.route.map(([s]) => bySlug.get(s)!);
    const dates: Date[] = [];
    if (p.fixed) for (let m = 1; dates.length < 4 && m < 16; m++) {
      const d = new Date(Date.UTC(firstOfMonth.getUTCFullYear(), firstOfMonth.getUTCMonth() + m, 1));
      d.setUTCDate(1 + ((6 - d.getUTCDay() + 7) % 7) + 7); // second Saturday
      if (best.includes(d.getUTCMonth() + 1)) dates.push(d);
    }
    await db.tourPackage.create({
      data: {
        slug: p.slug, code: code(i), title: p.title, state: { connect: { slug: p.state } }, nights, summary: p.summary,
        overview: [p.summary, `The tour starts in ${p.from} and ends in ${p.to}. It covers ${route.map((r) => r.name.replace(/\(.*\)/, "").trim()).join(", ")} over ${nights} nights, with a pace that leaves time to rest between drives.`],
        highlights: p.highlights, optional: p.optional ?? [], requirements: ["Government photo identity for every adult traveller", ...(p.needs ?? [])],
        inclusions: [`${nights} nights' accommodation in the chosen hotel category`, `${p.meals ?? "Breakfast"} as listed in the itinerary`, `${p.transport ?? "Private cab"} for transfers and sightseeing on the route`, "Driver allowance, fuel, tolls and parking", ...(p.safari ? [`${p.safari.count} (${p.safari.types.toLowerCase()}), subject to permits`] : []), "Support by phone during the tour"],
        exclusions: ["Flights and trains", "Meals not listed in the inclusions", "Monument, park and activity tickets unless stated", "Travel insurance, tips and personal expenses", "Costs caused by weather, road closures or changes in rules", ...(p.cats.some((c) => c.startsWith("yatra-")) ? ["Paid darshan, puja and donation"] : [])],
        meals: p.meals ?? "Breakfast", transport: p.transport ?? "Private cab", sightseeing: "As per the itinerary", startCity: p.from, endCity: p.to, style: p.group ? "GROUP" : "PRIVATE",
        hotelCategory: p.hotel ?? "STANDARD", bestMonths: best, image: route[0].image, gallery: [...new Set(route.map((r) => r.image).filter((x): x is string => !!x))],
        bookingMode: p.fixed ? "INSTANT" : "REQUEST", fixedDeparture: !!p.fixed, bestseller: !!p.best, featured: !!p.best, isDemo: true, priceVerified: false, fromPriceInr: p.price,
        childPolicy: "Children under 5 sharing the parents' bed travel free of hotel charges. From 5 to 11 years, child rates apply with or without an extra bed. From 12 years, the adult rate applies.",
        cancellation: "Charges depend on the notice given and on hotel terms. See the Cancellation and Refund Policy, which is a draft pending business approval.",
        paymentPolicy: "An advance confirms the booking and the balance is due before departure. Exact amounts are shown before payment.",
        wildlife: p.safari, status: PUBLISHED, publishedAt: new Date(Date.now() - i * 86_400_000),
        destinations: { create: route.map((r, position) => ({ destinationId: r.id, position, nights: p.route[position][1] })) },
        days: { create: p.days.map((d, k) => { const [title, description, overnight] = d.split("|").map((x) => x.trim()); return { dayNumber: k + 1, title, description, overnight, meals: k === 0 ? (/dinner|all meals/i.test(p.meals ?? "") ? "Dinner" : "") : k === nights ? "Breakfast" : (p.meals ?? "Breakfast").replace(", vegetarian", "") }; }) },
        categories: { connect: p.cats.map((slug) => ({ slug })) },
        pricing: { create: options.map((t) => { const twin = round(p.price * (1 + (t - tier) * 0.28)); return { hotelCategory: tiers[t], twinInr: twin, tripleInr: round(twin * 0.92), singleInr: round(twin * 1.45), childWithBedInr: round(twin * 0.75), childNoBedInr: round(twin * 0.5) }; }) },
        departureCities: { connect: (p.cities ?? []).map((slug) => ({ slug })) },
        vehicles: { connect: (p.group ? vehicles.slice(2) : vehicles.slice(0, 3)).map((v) => ({ id: v.id })) },
        addOns: { connect: addOns.map((a) => ({ id: a.id })) },
        hotels: { create: route.slice(0, 4).map((r) => ({ name: `Sample ${(p.hotel ?? "Standard").toLowerCase()} hotel, ${r.name.replace(/\(.*\)/, "").trim()}`, location: r.name, category: p.hotel ?? "STANDARD", notes: "Placeholder. Contracted hotels to be added by the business.", isDemo: true, status: PUBLISHED })) },
        departures: { create: dates.map((d) => ({ startDate: d, bookingCloses: new Date(d.getTime() - 10 * 86_400_000), isDemo: true, status: PUBLISHED, availability: { create: { seatsTotal: 16 } } })) },
        faqs: faqs([
          [`Can I change the ${p.title} itinerary?`, p.group ? "This is a fixed group departure, so the route stays the same. You can add nights before or after it, or ask for a private version." : "Yes. Hotels, nights and sightseeing can be adjusted before we confirm. Any change in cost is shown in your quotation."],
          [`What meals are included?`, `${p.meals ?? "Breakfast"}. ${veg ? "All meals on this route are vegetarian." : "Tell us in advance about vegetarian, Jain or other dietary needs."}`],
        ]),
      },
    });
  }
}

/** Added after the first release. Each part runs once: if any of its records exist, it is left alone. */
async function additions() {
  if (!(await db.tourPackage.count({ where: { slug: { in: jyotirlingaPackages.map((p) => p.slug) } } }))) await createPackages(jyotirlingaPackages, (i) => `DEMO-J${String(i + 1).padStart(2, "0")}`);
  if (!(await db.vehicle.count({ where: { slug: { not: null } } }))) for (const { match, ...v } of vehicleSeeds) {
    await db.vehicle.updateMany({ where: { name: match, slug: null }, data: { ...v, features: vehicleFeatures, bookable: true, isDemo: true } });
  }
  if (!(await db.hotel.count({ where: { slug: { not: null } } }))) for (const h of hotelSeeds) {
    const d = await db.destination.findFirstOrThrow({ where: { slug: h.dest }, include: { state: true } });
    const place = d.name.replace(/\(.*\)/, "").trim(), up = (x: number) => Math.round((h.night * x) / 100) * 100;
    await db.hotel.create({
      data: {
        slug: `sample-hotel-${h.dest}`, name: `Sample Hotel, ${place}`, location: `${place}, ${d.state.shortName}`, destinationId: d.id, category: h.category, image: d.image, bookable: true, isDemo: true, status: PUBLISHED,
        summary: h.note, checkIn: "12 noon", checkOut: "10 am", notes: "Placeholder. Replace with a contracted hotel.",
        amenities: ["Attached bathroom with hot water", "Wi-Fi in public areas", "Parking", h.yatra ? "Vegetarian restaurant" : "Restaurant"],
        policies: "Every adult guest must show government photo identity at check-in. Early check-in and late check-out depend on the hotel. Cancellation terms are confirmed in your quotation.",
        rooms: { create: [
          { name: "Standard double room", guests: 2, maxExtra: 1, nightInr: h.night, extraBedInr: up(0.3), sortOrder: 1 },
          { name: "Deluxe double room", guests: 2, maxExtra: 1, nightInr: up(1.35), extraBedInr: up(0.35), sortOrder: 2 },
          { name: "Family room", guests: 4, maxExtra: 1, nightInr: up(1.8), extraBedInr: up(0.3), sortOrder: 3 },
        ] },
      },
    });
  }
  // Example photos go only on sample records that still have no photo of their own.
  for (const dest of Object.keys(hotelPhotos)) await db.hotel.updateMany({ where: { slug: `sample-hotel-${dest}`, isDemo: true, image: { startsWith: "/images/destinations/" } }, data: { image: hotelPhotoUrl(dest) } });
  for (const slug of Object.keys(vehiclePhotos)) await db.vehicle.updateMany({ where: { slug, isDemo: true, image: null }, data: { image: vehiclePhotoUrl(slug) } });
  await db.homeSection.upsert({ where: { key: "services" }, update: {}, create: { key: "services", title: "Book a hotel or a vehicle", subtitle: "Need only a room or a car with a driver? Request either one without taking a full tour.", sortOrder: 25 } });
}

async function content() {
  if (!(await db.originPage.count())) for (const o of originPages) {
    await db.originPage.create({ data: { city: { connect: { slug: o.city } }, scopeSlug: o.scope, title: o.title, intro: o.intro, logistics: o.logistics.map(([mode, detail]) => ({ mode, detail })), tips: o.tips, indexable: true, status: PUBLISHED, faqs: faqs(o.faqs) } });
  }
  if (!(await db.blogPost.count())) for (const p of posts) {
    const ids = await db.destination.findMany({ where: { slug: { in: p.dests } }, select: { id: true } });
    await db.blogPost.create({ data: { slug: p.slug, title: p.title, type: p.type, excerpt: p.excerpt, body: p.body, image: img(p.image), author: "Editorial team", references: p.refs, stateSlugs: p.states, destinations: { connect: ids }, faqs: faqs(p.faqs), indexable: true, status: PUBLISHED, publishedAt: new Date() } });
  }
  if (!(await db.fAQ.count({ where: { placement: "home" } }))) await db.fAQ.createMany({ data: homeFaqs.map(([question, answer], sortOrder) => ({ question, answer, sortOrder, placement: "home" })) });
  for (const [slug, title, summary, body] of pages) await db.contentPage.upsert({ where: { slug }, update: {}, create: { slug, title, summary, body } });
  for (const [i, [key, title, subtitle]] of homeSections.entries()) await db.homeSection.upsert({ where: { key }, update: {}, create: { key, title, subtitle, sortOrder: i * 10 } });
  for (const [key, value, label, group] of settings) await db.siteSetting.upsert({ where: { key }, update: {}, create: { key, value, label, group } });
  for (const [fromPath, toPath] of [["/destinations/jammu-kashmir", "/destinations/kashmir"], ["/destinations/jammu-and-kashmir", "/destinations/kashmir"], ["/destinations/andaman", "/destinations/andaman-nicobar"], ["/tour-packages/shirdi", "/pilgrimage-tours/shirdi"], ["/tour-packages/andaman", "/tour-packages/andaman-nicobar"]]) {
    await db.redirect.upsert({ where: { fromPath }, update: {}, create: { fromPath, toPath } });
  }
  if (existsSync("prisma/data/image-credits.json")) {
    const credits: Record<string, { file: string; alt: string; title: string; author: string; license: string; licenseUrl: string; sourceUrl: string }> = JSON.parse(readFileSync("prisma/data/image-credits.json", "utf8"));
    for (const { file, alt, title, author, license, licenseUrl, sourceUrl } of Object.values(credits)) {
      const data = { alt, title, author, license, licenseUrl, sourceUrl };
      await db.mediaAsset.upsert({ where: { url: file }, update: data, create: { url: file, ...data } });
    }
  }
}

async function main() {
  await access();
  await geography();
  await catalogue();
  await additions();
  await content();
  console.log({ states: await db.state.count(), destinations: await db.destination.count(), categories: await db.tourCategory.count(), packages: await db.tourPackage.count(), departures: await db.departureDate.count(), posts: await db.blogPost.count(), images: await db.mediaAsset.count(), hotels: await db.hotel.count({ where: { bookable: true } }), vehicles: await db.vehicle.count({ where: { bookable: true } }) });
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
