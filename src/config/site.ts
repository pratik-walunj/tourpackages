export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
/** Search engines are blocked unless this is explicitly switched on in production. */
export const SITE_INDEXABLE = process.env.SITE_INDEXABLE === "true";

export const INTERESTS: Record<string, string> = {
  hills: "Hill stations", beach: "Beaches", heritage: "Heritage", pilgrimage: "Pilgrimage", wildlife: "Wildlife", nature: "Nature",
  adventure: "Adventure", romance: "Romantic", family: "Family", culture: "Culture", snow: "Snow", desert: "Desert", backwaters: "Backwaters",
  city: "City breaks", food: "Food", offbeat: "Offbeat", senior: "Senior friendly", weekend: "Weekend", luxury: "Luxury", roadtrip: "Road trips", nightlife: "Nightlife",
};

export const HOTEL_CATEGORIES = { BUDGET: "Budget", STANDARD: "Standard", DELUXE: "Deluxe", PREMIUM: "Premium", LUXURY: "Luxury" } as const;

export const BUDGETS = [
  { value: "0-15000", label: "Up to ₹15,000" },
  { value: "15000-25000", label: "₹15,000 to ₹25,000" },
  { value: "25000-40000", label: "₹25,000 to ₹40,000" },
  { value: "40000-", label: "Above ₹40,000" },
];
