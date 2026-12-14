import type { HotelCategory, Prisma } from "@/generated/prisma/client";
import { HOTEL_CATEGORIES } from "@/config/site";

export type RawParams = Record<string, string | string[] | undefined>;
export type Filters = {
  q?: string; state?: string; region?: string; place?: string; category?: string; from?: string; hotel?: HotelCategory; style?: "PRIVATE" | "GROUP"; transport?: string;
  month?: number; travellers?: number; min?: number; max?: number; nightsMin?: number; nightsMax?: number; fixed?: boolean; sort: keyof typeof SORTS; page: number;
};
export const SORTS = { recommended: "Recommended", "price-asc": "Price: low to high", "price-desc": "Price: high to low", duration: "Duration: shortest first", recent: "Recently added", popular: "Most enquired" } as const;
export const PER_PAGE = 12;
export const DURATIONS = [{ value: "1-2", label: "1 to 2 nights" }, { value: "3-4", label: "3 to 4 nights" }, { value: "5-6", label: "5 to 6 nights" }, { value: "7-30", label: "7 nights or more" }];
export const TRANSPORTS = [{ value: "cab", label: "Private cab" }, { value: "tempo", label: "Tempo Traveller" }, { value: "ferry", label: "Includes ferry" }];

const slug = (v?: string) => (v && /^[a-z0-9-]{1,60}$/.test(v) ? v : undefined);
const int = (v: string | undefined, min: number, max: number) => { const n = Number(v); return v && Number.isInteger(n) && n >= min && n <= max ? n : undefined; };
const range = (v: string | undefined, max: number): [number?, number?] => { const m = /^(\d{1,7})-(\d{0,7})$/.exec(v ?? ""); return m ? [int(m[1], 0, max), m[2] ? int(m[2], 0, max) : undefined] : []; };

/** Unknown or malformed values are ignored, never passed to the database. */
export function parseFilters(raw: RawParams): Filters {
  const one = (k: string) => { const v = raw[k]; return (Array.isArray(v) ? v[0] : v)?.trim() || undefined; };
  const [min, max] = range(one("budget"), 5_000_000);
  const [nightsMin, nightsMax] = range(one("nights"), 60);
  const hotel = one("hotel"), style = one("style"), sort = one("sort"), transport = one("transport");
  return {
    q: one("q")?.slice(0, 80), state: slug(one("state")), region: slug(one("region")), place: slug(one("place")), category: slug(one("category")), from: slug(one("from")),
    hotel: hotel && Object.hasOwn(HOTEL_CATEGORIES, hotel) ? (hotel as HotelCategory) : undefined, style: style === "PRIVATE" || style === "GROUP" ? style : undefined,
    transport: TRANSPORTS.some((t) => t.value === transport) ? transport : undefined, month: int(one("month"), 1, 12), travellers: int(one("travellers"), 1, 60),
    min, max, nightsMin, nightsMax, fixed: one("fixed") === "1" || undefined, sort: sort && Object.hasOwn(SORTS, sort) ? (sort as keyof typeof SORTS) : "recommended", page: int(one("page"), 1, 500) ?? 1,
  };
}

export function filterWhere(f: Filters): Prisma.TourPackageWhereInput {
  const and: Prisma.TourPackageWhereInput[] = [{ status: "PUBLISHED" }];
  if (f.q) {
    // Every word must match somewhere, so "kerala family" narrows rather than widens.
    for (const w of f.q.split(/[\s,]+/).filter((x) => x.length > 1 && !/^(tour|tours|package|packages|in|to|and|the|trip)$/i.test(x)).slice(0, 6)) {
      const has = { contains: w, mode: "insensitive" } as const;
      and.push({ OR: [{ title: has }, { state: { OR: [{ name: has }, { shortName: has }, { region: { name: has } }] } }, { destinations: { some: { destination: { name: has } } } }, { categories: { some: { name: has } } }] });
    }
  }
  if (f.state) and.push({ OR: [{ state: { slug: f.state } }, { destinations: { some: { destination: { state: { slug: f.state } } } } }] });
  if (f.region) and.push({ state: { region: { slug: f.region } } });
  if (f.place) and.push({ destinations: { some: { destination: { slug: f.place } } } });
  if (f.category) and.push({ categories: { some: { slug: f.category } } });
  if (f.from) and.push({ departureCities: { some: { slug: f.from } } });
  if (f.hotel) and.push({ pricing: { some: { hotelCategory: f.hotel } } });
  if (f.style) and.push({ style: f.style });
  if (f.transport) and.push({ transport: { contains: f.transport, mode: "insensitive" } });
  if (f.month) and.push({ bestMonths: { has: f.month } });
  if (f.min !== undefined || f.max !== undefined) and.push({ fromPriceInr: { gte: f.min, lte: f.max } });
  if (f.nightsMin !== undefined || f.nightsMax !== undefined) and.push({ nights: { gte: f.nightsMin, lte: f.nightsMax } });
  if (f.fixed) and.push({ fixedDeparture: true });
  // Private tours suit any group size. Group tours need a departure that can hold the party.
  if (f.travellers) and.push({ OR: [{ fixedDeparture: false }, { departures: { some: { status: "PUBLISHED", availability: { seatsTotal: { gte: f.travellers } } } } }] });
  return { AND: and };
}

export const ORDER: Record<keyof typeof SORTS, Prisma.TourPackageOrderByWithRelationInput[]> = {
  recommended: [{ featured: "desc" }, { publishedAt: "desc" }, { id: "asc" }],
  "price-asc": [{ fromPriceInr: { sort: "asc", nulls: "last" } }, { id: "asc" }],
  "price-desc": [{ fromPriceInr: { sort: "desc", nulls: "last" } }, { id: "asc" }],
  duration: [{ nights: "asc" }, { id: "asc" }],
  recent: [{ publishedAt: "desc" }, { id: "asc" }],
  popular: [{ enquiries: { _count: "desc" } }, { featured: "desc" }, { id: "asc" }],
};

/** True when any filter other than the page number is present. Such URLs are not indexed. */
export const isFiltered = (raw: RawParams) => Object.entries(raw).some(([k, v]) => k !== "page" && v);
export function withParams(raw: RawParams, change: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...raw, ...change })) { const x = Array.isArray(v) ? v[0] : v; if (x) q.set(k, x); }
  const s = q.toString();
  return s ? `?${s}` : "";
}
