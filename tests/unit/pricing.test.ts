import { describe, expect, it } from "vitest";
import { calculatePrice, occupancy } from "@/features/bookings/pricing";
import { canBookInstantly } from "@/features/bookings/rules";

const rates = { twinInr: 10_000, tripleInr: 9_000, singleInr: 15_000, childWithBedInr: 7_000, childNoBedInr: 5_000 };
const base = { rates, adults: 2, children: 0, infants: 0, rooms: 1, childBeds: true, addOns: [], taxPercent: 5, advancePercent: 25 };

describe("occupancy", () => {
  it.each([[5, 2, [3, 2]], [4, 2, [2, 2]], [3, 3, [1, 1, 1]], [7, 3, [3, 2, 2]]])("%i adults in %i rooms", (a, r, out) => expect(occupancy(a, r)).toEqual(out));
});
describe("calculatePrice", () => {
  it("charges twin sharing with tax and advance", () => expect(calculatePrice(base)).toMatchObject({ subtotalInr: 20_000, taxInr: 1_000, totalInr: 21_000, advanceInr: 5_250 }));
  it("mixes triple and twin rooms", () => expect(calculatePrice({ ...base, adults: 5, rooms: 2 }).subtotalInr).toBe(47_000));
  it("uses the single rate, or double the twin rate when none is set", () => {
    expect(calculatePrice({ ...base, adults: 1 }).subtotalInr).toBe(15_000);
    expect(calculatePrice({ ...base, adults: 1, rates: { ...rates, singleInr: null } }).subtotalInr).toBe(20_000);
  });
  it("prices children by bed and keeps infants free", () => {
    expect(calculatePrice({ ...base, children: 1, infants: 1 }).subtotalInr).toBe(27_000);
    expect(calculatePrice({ ...base, children: 1, childBeds: false }).subtotalInr).toBe(25_000);
  });
  it("charges add-ons per person or per booking, leaving infants out", () => {
    const addOns = [{ id: "a", name: "Safari", priceInr: 1_000, perPerson: true }, { id: "b", name: "Cake", priceInr: 500, perPerson: false }];
    expect(calculatePrice({ ...base, infants: 1, addOns }).subtotalInr).toBe(22_500);
  });
  it("applies a coupon before tax, never below zero, and only above its minimum", () => {
    const c = { percentOff: 10, amountOffInr: null, minTotalInr: 0 };
    expect(calculatePrice({ ...base, coupon: c })).toMatchObject({ discountInr: 2_000, totalInr: 18_900 });
    expect(calculatePrice({ ...base, coupon: { ...c, minTotalInr: 20_001 } }).discountInr).toBe(0);
    expect(calculatePrice({ ...base, coupon: { percentOff: null, amountOffInr: 99_999, minTotalInr: 0 } }).totalInr).toBe(0);
  });
  it("rejects impossible rooming", () => {
    expect(() => calculatePrice({ ...base, adults: 4 })).toThrow();
    expect(() => calculatePrice({ ...base, rooms: 3 })).toThrow();
    expect(() => calculatePrice({ ...base, adults: 0 })).toThrow();
  });
});
describe("canBookInstantly", () => {
  const real = { bookingMode: "INSTANT", isDemo: false, priceVerified: true };
  it("never sells a sample package through a real gateway", () => {
    expect(canBookInstantly({ ...real, isDemo: true }, { verified: true }, "razorpay")).toBe(false);
    expect(canBookInstantly({ ...real, isDemo: true }, { verified: false }, "mock")).toBe(true);
  });
  it("needs approved prices and a gateway", () => {
    expect(canBookInstantly(real, { verified: false }, "razorpay")).toBe(false);
    expect(canBookInstantly(real, { verified: true }, undefined)).toBe(false);
    expect(canBookInstantly(real, { verified: true }, "razorpay")).toBe(true);
  });
});
