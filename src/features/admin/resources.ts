import "server-only";
import { HOTEL_CATEGORIES, INTERESTS } from "@/config/site";
import type { Permission } from "@/lib/auth/permissions";
import { formatDay, inr, titleCase } from "@/lib/utils";
import type { Field } from "./fields";

export type Row = Record<string, unknown> & { id: string };
type Data = Record<string, unknown>;
export type Resource = {
  model: string; label: string; one: string; permission: Permission; title: (r: Row) => string; search: string[]; fields: Field[]; intro?: string;
  include?: object; orderBy?: object | object[]; columns?: [string, (r: Row) => string | number][]; hasStatus?: boolean; statusOptions?: Record<string, string>;
  noCreate?: boolean; noDelete?: boolean; stampPublish?: boolean;
  publicPath?: (r: Row) => string | null; check?: (d: Data) => Record<string, string | undefined>; derive?: (d: Data) => Data;
};

export const STATUS = { DRAFT: "Draft", PUBLISHED: "Published", UNPUBLISHED: "Unpublished", ARCHIVED: "Archived" };
const REVIEW = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };
const PUB = "Publishing", POLICY = "Inclusions and policies", ROUTE = "Route and itinerary", PRICE = "Price and booking", SUPPLY = "Suppliers";

const field = (kind: Field["kind"]) => (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, kind, ...extra });
const T = field("text"), A = field("textarea"), N = field("number"), B = field("bool"), S = field("select"), D = field("date"), R = field("rel"), RR = field("rels"), MD = field("markdown");
const L = (name: string, label: string, extra: Partial<Field> = {}) => field("lines")(name, label, { hint: "One item per line", ...extra });
const REQ = { required: true };

const status = S("status", "Status", { options: STATUS, ...REQ, initial: "DRAFT", hint: "Only published records appear on the website", group: PUB });
const indexable = B("indexable", "Allow search engines to index this page", { hint: "Switch on only after the content has been checked", group: PUB });
const reviewed = [
  T("reviewedBy", "Reviewed by", { hint: "The real person who checked the facts. Shown on the page", group: PUB }),
  D("reviewedAt", "Reviewed on", { group: PUB }),
  L("references", "References", { hint: "One source per line", group: PUB }),
];
const faqs = (fk: string) => field("rows")("faqs", "Questions and answers", { addLabel: "Add question", child: { model: "fAQ", fk, order: "sortOrder" }, group: "FAQs", fields: [T("question", "Question", REQ), A("answer", "Answer", REQ)] });
const bestMonths = field("months")("bestMonths", "Best months");
const image = field("image")("image", "Image path", { hint: "Upload in Media, then paste the path here" });
const slug = field("slug")("slug", "URL slug", { ...REQ, hint: "Changing this adds a redirect from the old address" });
const sort = N("sortOrder", "Sort order", { initial: 0, max: 9999, ...REQ });
const demo = (what: string, extra: Partial<Field> = {}) => B("isDemo", `Sample ${what}`, { hint: "Keeps the sample label visible. Clear it only when the details are real", ...extra });
const hotelCategory = S("hotelCategory", "Hotel category", { options: HOTEL_CATEGORIES, ...REQ, initial: "STANDARD" });
const name = T("name", "Name", REQ);
const paragraphs = L("overview", "Overview", { hint: "One paragraph per line" });

const rel = (r: Row, key: string, prop = "name") => String((r[key] as Record<string, unknown> | null)?.[prop] ?? "");
const statusCol: [string, (r: Row) => string] = ["Status", (r) => titleCase(String(r.status))];
const named = (r: Row) => String(r.name);
const money: Permission = "pricing.manage";

const geography: Record<string, Resource> = {
  regions: {
    model: "region", label: "Regions", one: "region", permission: "catalogue.manage", title: named, search: ["name", "slug"], orderBy: { sortOrder: "asc" }, hasStatus: true, columns: [statusCol],
    fields: [name, slug, A("summary", "Summary", REQ), sort, status],
  },
  states: {
    model: "state", label: "States and territories", one: "state", permission: "catalogue.manage", title: named, search: ["name", "slug"], orderBy: { name: "asc" }, include: { region: true }, hasStatus: true,
    columns: [["Region", (r) => rel(r, "region")], statusCol], publicPath: (r) => `/destinations/${r.slug}`,
    fields: [
      name, T("shortName", "Short name", REQ), slug, S("kind", "Type", { options: { STATE: "State", UNION_TERRITORY: "Union territory" }, ...REQ, initial: "STATE" }), R("regionId", "Region", { rel: "region", ...REQ }),
      T("tagline", "Tagline", REQ), A("summary", "Summary", { ...REQ, hint: "Answer first: what this place is and who it suits" }), paragraphs, T("suggestedDays", "Suggested days"), A("bestTime", "Best time to visit"), bestMonths,
      A("howToReach", "How to reach"), A("localFood", "Local food"), A("permitNotes", "Permits and entry rules"), L("tips", "Travel tips"), image, B("featured", "Featured"), faqs("stateId"), status, indexable, ...reviewed,
    ],
  },
  destinations: {
    model: "destination", label: "Destinations", one: "destination", permission: "catalogue.manage", title: named, search: ["name", "slug"], orderBy: { name: "asc" }, include: { state: true }, hasStatus: true,
    columns: [["State", (r) => rel(r, "state", "shortName")], ["Indexed", (r) => (r.indexable ? "Yes" : "No")], statusCol],
    publicPath: (r) => (r.state ? `/destinations/${rel(r, "state", "slug")}/${r.slug}` : null),
    check: (d) => (Number(d.maxDays) < Number(d.minDays) ? { maxDays: "Must not be less than the minimum" } : {}),
    fields: [
      name, slug, R("stateId", "State", { rel: "state", ...REQ }), A("summary", "Summary", REQ), paragraphs, field("tags")("interests", "Interests", { options: INTERESTS }), T("bestTime", "Best time to visit"), bestMonths,
      N("minDays", "Days needed, minimum", { min: 1, max: 30, initial: 1, ...REQ }), N("maxDays", "Days needed, maximum", { min: 1, max: 30, initial: 2, ...REQ }), T("airport", "Nearest airport"), T("railhead", "Nearest railway station"), A("howToReach", "How to reach"),
      N("lat", "Latitude", { float: true, min: 6, max: 38, ...REQ }), N("lng", "Longitude", { float: true, min: 68, max: 98, ...REQ }), L("thingsToDo", "Things to do"), L("localExperiences", "Local experiences"), L("tips", "Travel tips"), A("accessNotes", "Access, permits and rules"),
      field("rows")("attractions", "Attractions", { addLabel: "Add attraction", group: "Attractions and plan", child: { model: "attraction", fk: "destinationId", order: "sortOrder", slugFrom: "name" }, fields: [name, A("description", "Description")] }),
      field("rows")("itinerary", "Suggested plan", { addLabel: "Add day", group: "Attractions and plan", fields: [T("title", "Title", REQ), A("text", "Plan", REQ)] }),
      image, N("priority", "Priority", { initial: 0, max: 1000, ...REQ }), B("trending", "Show as trending"), faqs("destinationId"), status, indexable, ...reviewed,
    ],
  },
  categories: {
    model: "tourCategory", label: "Tour categories", one: "category", permission: "catalogue.manage", title: named, search: ["name", "slug", "path"], orderBy: [{ group: "asc" }, { sortOrder: "asc" }], hasStatus: true,
    columns: [["Group", (r) => titleCase(String(r.group))], ["Page", (r) => String(r.path)], statusCol], publicPath: (r) => String(r.path),
    check: (d) => {
      const shape = { style: /^\/[a-z0-9-]+$/, pilgrimage: /^\/pilgrimage-tours\/[a-z0-9-]+$/, wildlife: /^\/wildlife-tours\/[a-z0-9-]+$/ }[String(d.group)];
      return shape?.test(String(d.path)) ? {} : { path: "Use /name for travel styles, /pilgrimage-tours/name or /wildlife-tours/name" };
    },
    fields: [
      name, { ...slug, hint: "Internal key" }, S("group", "Group", { options: { style: "Travel style", pilgrimage: "Pilgrimage", wildlife: "Wildlife" }, ...REQ, initial: "style" }), field("path")("path", "Page address", { ...REQ, hint: "For example /honeymoon-packages" }),
      T("tagline", "Tagline"), A("intro", "Introduction"), L("body", "Body", { hint: "One paragraph per line" }),
      field("object")("guidance", "Planning guidance", {
        group: "Guidance",
        fields: [A("season", "Season"), A("permit", "Permits"), A("stay", "Where to stay"), T("deity", "Deity"), A("where", "Location"), A("timing", "Best time"), A("darshan", "Darshan", { hint: "Never promise VIP darshan" }), A("access", "Access for elders"), A("tradition", "Traditions"), A("safaris", "Safari types"), A("zones", "Safari zones"), A("age", "Age rules"), A("animals", "Wildlife found here", { hint: "Never promise a sighting" })],
      }),
      image, B("featured", "Featured"), sort, faqs("categoryId"), status, indexable,
    ],
  },
};

const catalogue: Record<string, Resource> = {
  packages: {
    model: "tourPackage", label: "Tour packages", one: "package", permission: "catalogue.manage", title: (r) => String(r.title), search: ["title", "code", "slug"], orderBy: { updatedAt: "desc" }, include: { state: true }, hasStatus: true, stampPublish: true,
    columns: [["Code", (r) => String(r.code)], ["State", (r) => rel(r, "state", "shortName")], ["Nights", (r) => Number(r.nights)], ["From", (r) => (r.fromPriceInr ? inr(Number(r.fromPriceInr)) + (r.priceVerified ? "" : " (sample)") : "Not set")], statusCol],
    publicPath: (r) => (r.state ? `/tour-packages/${rel(r, "state", "slug")}/${r.slug}` : null),
    derive: (d) => {
      if (!d.pricing) return {};
      const rows = d.pricing as { twinInr: number; verified: boolean }[];
      return { fromPriceInr: rows.length ? Math.min(...rows.map((r) => r.twinInr)) : null, priceVerified: rows.length > 0 && rows.every((r) => r.verified) && !d.isDemo };
    },
    check: (d) => {
      const e: Record<string, string> = {}, cats = ((d.pricing as { hotelCategory: string }[]) ?? []).map((r) => r.hotelCategory);
      if (new Set(cats).size !== cats.length) e.pricing = "Use each hotel category once";
      if (Array.isArray(d.days) && d.status === "PUBLISHED" && d.days.length !== Number(d.nights) + 1) e.days = `A ${d.nights}-night tour needs ${Number(d.nights) + 1} days before it can be published`;
      if (d.bookingMode === "INSTANT" && !d.fixedDeparture) e.bookingMode = "Instant booking needs a fixed-departure tour";
      return e;
    },
    fields: [
      T("title", "Title", REQ), slug, T("code", "Package code", REQ), R("stateId", "State", { rel: "state", ...REQ }), N("nights", "Nights", { min: 1, max: 40, ...REQ }), S("style", "Tour type", { options: { PRIVATE: "Private", GROUP: "Group" }, ...REQ, initial: "PRIVATE" }),
      A("summary", "Summary", REQ), paragraphs, L("highlights", "Highlights"), T("startCity", "Starts in"), T("endCity", "Ends in"), T("meals", "Meals", { initial: "Breakfast" }), T("transport", "Transport", { initial: "Private cab" }), A("sightseeing", "Sightseeing"), hotelCategory, bestMonths,
      RR("categories", "Categories", { rel: "category" }), RR("departureCities", "Departure cities", { rel: "city" }),
      field("rows")("destinations", "Route", { addLabel: "Add stop", group: ROUTE, child: { model: "packageDestination", fk: "packageId", order: "position" }, fields: [R("destinationId", "Destination", { rel: "destination", ...REQ }), N("nights", "Nights", { max: 30, initial: 1, ...REQ })] }),
      field("rows")("days", "Day-wise itinerary", { addLabel: "Add day", group: ROUTE, child: { model: "itineraryDay", fk: "packageId", order: "dayNumber" }, fields: [T("title", "Title", REQ), A("description", "Plan", REQ), T("meals", "Meals"), T("overnight", "Overnight stay")] }),
      ...([["inclusions", "Included"], ["exclusions", "Not included"], ["optional", "Optional activities"], ["requirements", "Travel requirements"]] as const).map(([n, l]) => L(n, l, { group: POLICY })),
      A("childPolicy", "Child policy", { group: POLICY }), A("paymentPolicy", "Payment policy", { group: POLICY }), A("cancellation", "Cancellation policy", { group: POLICY }),
      RR("hotels", "Hotels", { rel: "hotel", group: SUPPLY }), RR("vehicles", "Vehicles", { rel: "vehicle", group: SUPPLY }), RR("addOns", "Add-ons", { rel: "addOn", group: SUPPLY }),
      field("object")("wildlife", "Safari details", { group: SUPPLY, fields: [T("count", "Safaris"), T("types", "Type"), T("zones", "Zones", { hint: "Zones depend on official allotment" })] }),
      field("rows")("pricing", "Prices per person", {
        addLabel: "Add hotel category", group: PRICE, permission: money, child: { model: "packagePricing", fk: "packageId" }, hint: "The “from” price is the lowest twin-sharing rate",
        fields: [hotelCategory, N("twinInr", "Twin sharing (₹)", { min: 1, ...REQ }), N("tripleInr", "Triple (₹)", { min: 1 }), N("singleInr", "Single (₹)", { min: 1 }), N("childWithBedInr", "Child with bed (₹)"), N("childNoBedInr", "Child without bed (₹)"), B("verified", "Price approved")],
      }),
      S("bookingMode", "Booking", { options: { REQUEST: "Request to book", INSTANT: "Instant, with live seats" }, ...REQ, initial: "REQUEST", group: PRICE, permission: money }), B("fixedDeparture", "Fixed departure", { group: PRICE, permission: money }),
      demo("package", { group: PRICE, permission: money, hint: "Sample packages are labelled, never indexed and never sold with real payments" }),
      image, field("images")("gallery", "Gallery", { hint: "One image path per line" }), B("bestseller", "Show in popular packages", { group: PUB }), B("featured", "Featured", { group: PUB }), faqs("packageId"), status,
    ],
  },
  departures: {
    model: "departureDate", label: "Fixed departures", one: "departure", permission: "inventory.manage", title: (r) => `${rel(r, "package", "title")}, ${formatDay(r.startDate as Date)}`, search: ["package.title", "package.code"], orderBy: { startDate: "asc" }, include: { package: true, availability: true }, hasStatus: true,
    columns: [["Seats", (r) => { const a = r.availability as { seatsTotal: number; seatsBooked: number; seatsHeld: number } | null; return a ? `${a.seatsBooked} booked, ${a.seatsHeld} held, of ${a.seatsTotal}` : "Not set"; }], ["Sample", (r) => (r.isDemo ? "Yes" : "No")], statusCol],
    check: (d) => ((d.bookingCloses as Date) > (d.startDate as Date) ? { bookingCloses: "Bookings must close on or before the start date" } : {}),
    fields: [R("packageId", "Package", { rel: "package", ...REQ }), D("startDate", "Start date", REQ), D("bookingCloses", "Bookings close on", REQ), N("seatsTotal", "Total seats", { min: 1, max: 500, ...REQ, hint: "Cannot go below seats already booked or held" }), demo("departure"), status],
  },
  hotels: {
    model: "hotel", label: "Hotels", one: "hotel", permission: "catalogue.manage", title: named, search: ["name", "location"], include: { rooms: true }, hasStatus: true,
    intro: "Every hotel can be used inside tour packages. Switch on “Take bookings” to give a hotel its own page as well.",
    columns: [["Location", (r) => String(r.location)], ["Takes bookings", (r) => (r.bookable ? `Yes, ${(r.rooms as unknown[]).length} room types` : "No")], ["Sample", (r) => (r.isDemo ? "Yes" : "No")], statusCol],
    publicPath: (r) => (r.bookable && r.slug ? `/hotels/${r.slug}` : null),
    check: (d) => (d.bookable ? { ...(!d.slug && { slug: "A hotel that takes bookings needs a URL slug" }), ...(Array.isArray(d.rooms) && !d.rooms.length && { rooms: "Add at least one room type with a rate" }) } : {}),
    fields: [
      name, { ...slug, required: false, hint: "Needed only if the hotel takes bookings" }, T("location", "Location", REQ), R("destinationId", "Destination", { rel: "destination" }), { ...hotelCategory, name: "category", label: "Category" }, A("summary", "Summary"), L("amenities", "Facilities"),
      T("checkIn", "Check-in time"), T("checkOut", "Check-out time"), A("policies", "Good to know", { hint: "House rules and cancellation terms shown to guests" }), { ...image, hint: "Use a real photo of the hotel that you have the right to use" }, A("notes", "Notes", { hint: "Shown beside the hotel on package pages" }),
      field("rows")("rooms", "Rooms and rates", {
        addLabel: "Add room type", group: PRICE, permission: money, child: { model: "hotelRoom", fk: "hotelId", order: "sortOrder" }, hint: "Rates are per room, per night, before GST",
        fields: [T("name", "Room type", REQ), N("guests", "Guests included", { min: 1, max: 12, initial: 2, ...REQ }), N("maxExtra", "Extra beds allowed", { max: 6, initial: 0, ...REQ }), T("meals", "Meals", { initial: "Breakfast", ...REQ }), N("nightInr", "Rate per night (₹)", { min: 1, ...REQ }), N("extraBedInr", "Extra bed per night (₹)", { initial: 0, ...REQ })],
      }),
      B("bookable", "Take bookings on the website", { group: PRICE, permission: money, hint: "Customers send a request. Staff check availability and send a quotation" }), demo("hotel", { group: PRICE, permission: money }), status,
    ],
  },
  vehicles: {
    model: "vehicle", label: "Vehicles", one: "vehicle", permission: "catalogue.manage", title: named, search: ["name"], orderBy: { seats: "asc" }, hasStatus: true,
    columns: [["Seats", (r) => Number(r.seats)], ["Takes bookings", (r) => (r.bookable ? "Yes" : "No")], ["Per km", (r) => (r.perKmInr ? inr(Number(r.perKmInr)) + (r.isDemo ? " (sample)" : "") : "Not set")], statusCol],
    publicPath: (r) => (r.bookable && r.slug ? `/vehicle-rental/${r.slug}` : null),
    check: (d) => (d.bookable ? { ...(!d.slug && { slug: "A vehicle that takes bookings needs a URL slug" }), ...(!d.perKmInr && !d.localDayInr && !d.transferInr && { perKmInr: "Set at least one rate" }) } : {}),
    fields: [
      name, { ...slug, required: false, hint: "Needed only if the vehicle takes bookings" }, N("seats", "Passenger seats", { min: 1, max: 60, ...REQ, hint: "Do not count the driver" }), N("bags", "Bags", { max: 60, initial: 0, ...REQ }), A("summary", "Summary"), L("features", "Features"), { ...image, hint: "Use a photo you have the right to use" }, A("notes", "Notes"),
      N("perKmInr", "Outstation rate per km (₹)", { min: 1, group: PRICE, permission: money }), N("minKmPerDay", "Minimum km a day", { max: 1000, initial: 250, ...REQ, group: PRICE, permission: money }), N("driverDayInr", "Driver allowance a day (₹)", { initial: 0, ...REQ, group: PRICE, permission: money }),
      N("localDayInr", "Local day, 8 hours or 80 km (₹)", { min: 1, group: PRICE, permission: money }), N("transferInr", "One-way transfer (₹)", { min: 1, group: PRICE, permission: money, hint: "Leave a rate empty if you do not offer that kind of trip" }),
      B("bookable", "Take bookings on the website", { group: PRICE, permission: money, hint: "Customers send a request. Staff check availability and send a quotation" }), demo("vehicle", { group: PRICE, permission: money }), status,
    ],
  },
  "add-ons": {
    model: "addOn", label: "Add-ons", one: "add-on", permission: money, title: named, search: ["name"], hasStatus: true, columns: [["Price", (r) => `${inr(Number(r.priceInr))} ${r.perPerson ? "per person" : "per booking"}`], statusCol],
    fields: [name, A("description", "Description"), N("priceInr", "Price (₹)", { min: 1, ...REQ }), B("perPerson", "Charge per person", { initial: true }), demo("add-on"), status],
  },
  coupons: {
    model: "coupon", label: "Coupons", one: "coupon", permission: money, title: (r) => String(r.code), search: ["code"], orderBy: { endsAt: "desc" }, hasStatus: true,
    columns: [["Discount", (r) => (r.percentOff ? `${r.percentOff}%` : inr(Number(r.amountOffInr)))], ["Used", (r) => `${r.usedCount}${r.maxUses ? ` of ${r.maxUses}` : ""}`], ["Ends", (r) => formatDay(r.endsAt as Date)], statusCol],
    check: (d) => ({
      ...(!/^[A-Z0-9]{3,30}$/.test(String(d.code)) && { code: "Use 3 to 30 capital letters and numbers" }),
      ...(!!d.percentOff === !!d.amountOffInr && { percentOff: "Enter either a percentage or an amount" }),
      ...((d.endsAt as Date) < (d.startsAt as Date) && { endsAt: "Must be after the start date" }),
    }),
    fields: [T("code", "Code", REQ), T("description", "Internal description"), N("percentOff", "Percentage off", { min: 1, max: 90 }), N("amountOffInr", "Amount off (₹)", { min: 1 }), N("minTotalInr", "Minimum order (₹)", { initial: 0, ...REQ }), N("maxUses", "Maximum uses", { min: 1 }), D("startsAt", "Starts", REQ), D("endsAt", "Ends", { ...REQ, hint: "The coupon stops working at the start of this day" }), status],
  },
  cities: {
    model: "departureCity", label: "Departure cities", one: "city", permission: "catalogue.manage", title: named, search: ["name"], orderBy: { name: "asc" }, hasStatus: true, columns: [["State", (r) => String(r.state)], statusCol],
    fields: [name, { ...slug, hint: undefined }, T("state", "State", REQ), T("airport", "Airport", REQ), T("railway", "Railway stations", REQ), status],
  },
};

const content: Record<string, Resource> = {
  guides: {
    model: "blogPost", label: "Travel guides", one: "guide", permission: "content.manage", title: (r) => String(r.title), search: ["title", "slug"], orderBy: { updatedAt: "desc" }, hasStatus: true, stampPublish: true,
    columns: [["Type", (r) => titleCase(String(r.type).replace(/-/g, " "))], ["Author", (r) => String(r.author)], statusCol], publicPath: (r) => `/travel-guides/${r.slug}`,
    fields: [
      T("title", "Title", REQ), slug, S("type", "Type", { ...REQ, initial: "guide", options: { guide: "Guide", "best-time": "Best time to visit", itinerary: "Itinerary", cost: "Cost", comparison: "Comparison", pilgrimage: "Pilgrimage", wildlife: "Wildlife", honeymoon: "Honeymoon" } }),
      A("excerpt", "Short answer", { ...REQ, hint: "Two or three sentences that answer the title" }), MD("body", "Article", { ...REQ, hint: "Supports ## headings, lists, tables, links and **bold**" }), T("author", "Author", { ...REQ, hint: "A real person or your editorial team" }), image,
      L("stateSlugs", "Related states", { hint: "One state slug per line" }), RR("destinations", "Related destinations", { rel: "destination" }), faqs("postId"), status, indexable, ...reviewed,
    ],
  },
  pages: {
    model: "contentPage", label: "Pages and policies", one: "page", permission: "content.manage", title: (r) => String(r.title), search: ["title", "slug"], orderBy: { title: "asc" }, hasStatus: true, columns: [["Approval", (r) => (r.needsApproval ? "Needs approval" : "Approved")], statusCol], publicPath: (r) => `/${r.slug}`,
    fields: [T("title", "Title", REQ), slug, A("summary", "Summary"), MD("body", "Content", REQ), B("needsApproval", "Waiting for business or legal approval", { initial: true, hint: "Shows a draft notice on the page and blocks indexing" }), status],
  },
  "origin-pages": {
    model: "originPage", label: "Departure-city pages", one: "departure-city page", permission: "content.manage", title: (r) => String(r.title), search: ["title", "scopeSlug"], include: { city: true }, hasStatus: true, columns: [["City", (r) => rel(r, "city")], statusCol],
    intro: "Create a page only when it has genuinely different travel advice. Near-identical city pages harm search visibility.",
    check: (d) => (d.status === "PUBLISHED" && (d.logistics as unknown[])?.length < 2 ? { logistics: "Add at least two pieces of travel advice specific to this route" } : {}),
    publicPath: (r) => (r.city ? `/tour-packages/${String(r.scopeSlug).replace(/^yatra-/, "")}/from-${rel(r, "city", "slug")}` : null),
    fields: [
      T("title", "Title", REQ), R("scopeSlug", "Destination", { rel: "scope", ...REQ }), R("cityId", "From city", { rel: "city", ...REQ }), A("intro", "Introduction", REQ),
      field("rows")("logistics", "Getting there", { addLabel: "Add item", fields: [T("mode", "Heading", REQ), A("detail", "Detail", REQ)] }), L("tips", "Travel tips"), faqs("originPageId"), status, indexable,
    ],
  },
  faqs: {
    model: "fAQ", label: "Homepage FAQs", one: "question", permission: "content.manage", title: (r) => String(r.question), search: ["question"], orderBy: [{ placement: "desc" }, { sortOrder: "asc" }], hasStatus: true,
    columns: [["Place", (r) => (r.placement === "home" ? "Homepage" : "Inside a page")], statusCol], intro: "Questions for a destination, package or guide are edited inside that record.",
    fields: [T("question", "Question", REQ), A("answer", "Answer", REQ), S("placement", "Place", { options: { home: "Homepage", entity: "Inside a page" }, ...REQ, initial: "home" }), sort, status],
  },
  homepage: {
    model: "homeSection", label: "Homepage sections", one: "section", permission: "content.manage", title: (r) => String(r.title), search: ["title", "key"], orderBy: { sortOrder: "asc" }, noCreate: true, noDelete: true,
    columns: [["Order", (r) => Number(r.sortOrder)], ["Visible", (r) => (r.enabled ? "Yes" : "No")]],
    fields: [T("title", "Heading", REQ), A("subtitle", "Supporting text"), sort, B("enabled", "Show on homepage")],
  },
  reviews: {
    model: "review", label: "Reviews", one: "review", permission: "reviews.manage", title: (r) => `${r.authorName}, ${r.rating} of 5`, search: ["authorName", "body"], orderBy: { createdAt: "desc" }, include: { package: true }, hasStatus: true, statusOptions: REVIEW,
    columns: [["Package", (r) => rel(r, "package", "title")], statusCol], intro: "Publish only reviews from people who travelled with you. Evidence is required for approval.",
    check: (d) => (d.status === "APPROVED" && !d.evidence ? { evidence: "Add a booking reference or other proof before approving" } : {}),
    fields: [T("authorName", "Customer name", REQ), T("authorCity", "City"), R("packageId", "Package", { rel: "package" }), N("rating", "Rating", { min: 1, max: 5, ...REQ }), A("body", "Review", REQ), D("travelledOn", "Travelled on"), T("evidence", "Evidence", { hint: "Booking reference or source. Not shown publicly" }), S("status", "Status", { options: REVIEW, initial: "PENDING", ...REQ, group: PUB })],
  },
  seo: {
    model: "sEOPage", label: "SEO overrides", one: "override", permission: "seo.manage", title: (r) => String(r.path), search: ["path", "title"], orderBy: { path: "asc" }, columns: [["Title", (r) => String(r.title ?? "")], ["Hidden from search", (r) => (r.noindex ? "Yes" : "No")]],
    check: (d) => (d.canonical && !/^https:\/\/\S+$/.test(String(d.canonical)) ? { canonical: "Enter a full https:// address" } : {}),
    fields: [field("path")("path", "Page address", REQ), T("title", "Title", { hint: "About 55 characters. Blank keeps the automatic title" }), A("description", "Description", { hint: "About 150 characters" }), T("canonical", "Canonical URL"), B("noindex", "Hide from search engines")],
  },
  redirects: {
    model: "redirect", label: "Redirects", one: "redirect", permission: "seo.manage", title: (r) => String(r.fromPath), search: ["fromPath", "toPath"], orderBy: { fromPath: "asc" }, columns: [["To", (r) => String(r.toPath)], ["Active", (r) => (r.enabled ? "Yes" : "No")]],
    intro: "A redirect applies when no page exists at the old address.", check: (d) => (d.fromPath === d.toPath ? { toPath: "Must be different from the old address" } : {}),
    fields: [field("path")("fromPath", "Old address", REQ), field("path")("toPath", "New address", REQ), B("enabled", "Active", { initial: true })],
  },
};

export const RESOURCES: Record<string, Resource> = { ...geography, ...catalogue, ...content };
export const getResource = (key: string) => (Object.hasOwn(RESOURCES, key) ? RESOURCES[key] : undefined);
