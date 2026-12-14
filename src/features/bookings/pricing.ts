// Pure pricing rules, shared by the checkout preview and the server. The server always recalculates.
export type Rates = { twinInr: number; tripleInr: number | null; singleInr: number | null; childWithBedInr: number | null; childNoBedInr: number | null };
export type PriceInput = {
  rates: Rates; adults: number; children: number; infants: number; rooms: number; childBeds: boolean;
  addOns: { id: string; name: string; priceInr: number; perPerson: boolean }[];
  coupon?: { percentOff: number | null; amountOffInr: number | null; minTotalInr: number } | null;
  taxPercent: number; advancePercent: number;
};
export type PriceLine = { label: string; quantity: number; unitInr: number; amountInr: number };
export type Price = { lines: PriceLine[]; addOns: { id: string; quantity: number; amountInr: number }[]; subtotalInr: number; discountInr: number; taxInr: number; totalInr: number; advanceInr: number };

export const ADULT_AGE = 12;
export const CHILD_AGE = 5;

/** Spreads adults as evenly as possible: 5 adults in 2 rooms -> [3, 2] */
export function occupancy(adults: number, rooms: number): number[] {
  return Array.from({ length: rooms }, (_, i) => Math.floor(adults / rooms) + (i < adults % rooms ? 1 : 0));
}

export function calculatePrice(i: PriceInput): Price {
  if (!Number.isInteger(i.adults) || i.adults < 1) throw new Error("At least one adult is required");
  if (i.rooms < 1 || i.rooms > i.adults || i.adults > i.rooms * 3) throw new Error("Each room must have one to three adults");
  const lines: PriceLine[] = [];
  const add = (label: string, quantity: number, unitInr: number) => {
    if (quantity) lines.push({ label, quantity, unitInr, amountInr: quantity * unitInr });
  };
  const occ = occupancy(i.adults, i.rooms);
  const adultsIn = (n: number) => occ.filter((x) => x === n).length * n;
  add("Adults, twin sharing", adultsIn(2), i.rates.twinInr);
  add("Adults, triple sharing", adultsIn(3), i.rates.tripleInr ?? i.rates.twinInr);
  add("Adults, single room", adultsIn(1), i.rates.singleInr ?? i.rates.twinInr * 2);
  const child = i.childBeds ? i.rates.childWithBedInr : i.rates.childNoBedInr;
  add(i.childBeds ? "Children 5 to 11, with extra bed" : "Children 5 to 11, without bed", i.children, child ?? i.rates.twinInr);
  add("Children under 5, sharing bed", i.infants, 0);
  const people = i.adults + i.children;
  const addOns = i.addOns.map((a) => {
    const quantity = a.perPerson ? people : 1;
    add(a.name, quantity, a.priceInr);
    return { id: a.id, quantity, amountInr: quantity * a.priceInr };
  });
  const subtotalInr = lines.reduce((s, l) => s + l.amountInr, 0);
  const c = i.coupon && subtotalInr >= i.coupon.minTotalInr ? i.coupon : null;
  const discountInr = c ? Math.min(subtotalInr, c.percentOff ? Math.round((subtotalInr * c.percentOff) / 100) : (c.amountOffInr ?? 0)) : 0;
  const taxInr = Math.round(((subtotalInr - discountInr) * i.taxPercent) / 100);
  const totalInr = subtotalInr - discountInr + taxInr;
  return { lines, addOns, subtotalInr, discountInr, taxInr, totalInr, advanceInr: Math.min(totalInr, Math.ceil((totalInr * i.advancePercent) / 100)) };
}
