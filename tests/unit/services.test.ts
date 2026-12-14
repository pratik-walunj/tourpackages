import { describe, expect, it } from "vitest";
import { daysBetween, extraBeds, hotelEstimate, tripTypes, vehicleEstimate } from "@/features/services/pricing";
import { hotelBooking, vehicleBooking } from "@/lib/validation/services";

const room = { name: "Double", guests: 2, maxExtra: 1, nightInr: 2000, extraBedInr: 600 };
const car = { seats: 4, perKmInr: 12, minKmPerDay: 250, driverDayInr: 300, localDayInr: 2400, transferInr: 1200 };
const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

describe("hotel estimate", () => {
  it("charges rooms by night and adds extra beds", () => {
    const e = hotelEstimate({ room, rooms: 2, guests: 5, nights: 3, advancePercent: 25 });
    expect(e.lines.map((l) => [l.quantity, l.amountInr])).toEqual([[6, 12000], [3, 1800]]);
    expect(e).toMatchObject({ totalInr: 13800, advanceInr: 3450 });
  });
  it("refuses more guests than the rooms hold", () => {
    expect(extraBeds(room, 1, 3)).toBe(1);
    expect(extraBeds(room, 1, 4)).toBeNull();
    expect(() => hotelEstimate({ room, rooms: 1, guests: 4, nights: 1, advancePercent: 25 })).toThrow("Add another room");
  });
  it("refuses an empty or very long stay", () => {
    for (const nights of [0, -1, 31, NaN]) expect(() => hotelEstimate({ room, rooms: 1, guests: 2, nights, advancePercent: 25 })).toThrow("1 to 30 nights");
  });
  it("counts nights across a month end", () => expect(daysBetween("2027-02-27", "2027-03-02")).toBe(3));
});

describe("vehicle estimate", () => {
  const base = { vehicle: car, days: 3, km: 900, vehicles: 1, advancePercent: 25 };
  it("uses the real distance when it is above the daily minimum", () => expect(vehicleEstimate({ ...base, trip: "OUTSTATION" }).totalInr).toBe(900 * 12 + 900));
  it("uses the daily minimum on short routes and says so", () => {
    const e = vehicleEstimate({ ...base, trip: "OUTSTATION", km: 100 });
    expect(e.lines[0]).toMatchObject({ quantity: 750, amountInr: 9000 });
    expect(e.lines[0].label).toContain("minimum of 250 km a day");
  });
  it("prices local days and transfers for every vehicle", () => {
    expect(vehicleEstimate({ ...base, trip: "LOCAL", vehicles: 2 }).totalInr).toBe(14400);
    expect(vehicleEstimate({ ...base, trip: "TRANSFER", vehicles: 2 }).totalInr).toBe(2400);
  });
  it("offers only trips that have a rate", () => {
    const v = { ...car, perKmInr: null };
    expect(tripTypes(v)).toEqual(["LOCAL", "TRANSFER"]);
    expect(() => vehicleEstimate({ ...base, vehicle: v, trip: "OUTSTATION" })).toThrow("not offered");
  });
});

describe("request validation", () => {
  const contact = { name: "Asha Rao", email: "asha@example.test", phone: "9876543210", acceptPolicies: true as const };
  const stay = { hotelId: "h", roomId: "r", checkIn: day(5), checkOut: day(7), rooms: 1, adults: 2, children: 0, ...contact };
  const hire = { vehicleId: "v", trip: "OUTSTATION" as const, pickup: "Rajkot", drop: "Somnath", startDate: day(5), endDate: day(7), pickupTime: "09:00", km: 500, vehicles: 1, passengers: 3, ...contact };
  const bad = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => r.error?.issues.map((i) => i.path[0]);
  it("accepts good requests", () => { expect(hotelBooking.safeParse(stay).success).toBe(true); expect(vehicleBooking.safeParse(hire).success).toBe(true); });
  it("checks dates, rooms and consent", () => {
    expect(bad(hotelBooking.safeParse({ ...stay, checkOut: stay.checkIn }))).toEqual(["checkOut"]);
    expect(bad(hotelBooking.safeParse({ ...stay, checkIn: day(-3) }))).toContain("checkIn");
    expect(bad(hotelBooking.safeParse({ ...stay, rooms: 3 }))).toEqual(["rooms"]);
    expect(bad(hotelBooking.safeParse({ ...stay, acceptPolicies: false }))).toEqual(["acceptPolicies"]);
    expect(bad(vehicleBooking.safeParse({ ...hire, endDate: day(4) }))).toEqual(["endDate"]);
    expect(bad(vehicleBooking.safeParse({ ...hire, km: 0 }))).toEqual(["km"]);
    expect(bad(vehicleBooking.safeParse({ ...hire, trip: "constructor" }))).toContain("trip");
  });
});
