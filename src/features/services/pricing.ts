// Pure estimate rules for hotel stays and vehicle hire, shared by the form preview and the server.
// Taxes are not added here: GST depends on the tariff and the supplier, so staff include it in the quotation.
import type { PriceLine } from "@/features/bookings/pricing";

export const TRIP_TYPES = { OUTSTATION: "Outstation trip", LOCAL: "Local use, 8 hours or 80 km a day", TRANSFER: "One-way transfer" } as const;
export type TripType = keyof typeof TRIP_TYPES;
export type RoomRate = { name: string; guests: number; maxExtra: number; nightInr: number; extraBedInr: number };
export type VehicleRate = { seats: number; perKmInr: number | null; minKmPerDay: number; driverDayInr: number; localDayInr: number | null; transferInr: number | null };
export type Estimate = { lines: PriceLine[]; totalInr: number; advanceInr: number };

const DAY = 86_400_000;
export const MAX_NIGHTS = 30;
/** Whole days between two yyyy-mm-dd dates. NaN when either is missing. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

const line = (label: string, quantity: number, unitInr: number): PriceLine => ({ label, quantity, unitInr, amountInr: quantity * unitInr });
const total = (lines: PriceLine[], advancePercent: number): Estimate => {
  const totalInr = lines.reduce((n, l) => n + l.amountInr, 0);
  return { lines, totalInr, advanceInr: Math.min(totalInr, Math.ceil((totalInr * advancePercent) / 100)) };
};
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Guests beyond the room rate sleep on extra beds. Returns the number needed, or null when they do not fit. */
export function extraBeds(room: RoomRate, rooms: number, guests: number): number | null {
  const over = Math.max(0, guests - room.guests * rooms);
  return over <= room.maxExtra * rooms ? over : null;
}
export function hotelEstimate(i: { room: RoomRate; rooms: number; guests: number; nights: number; advancePercent: number }): Estimate {
  if (i.nights < 1 || i.nights > MAX_NIGHTS || !Number.isInteger(i.nights)) throw new Error(`Choose a stay of 1 to ${MAX_NIGHTS} nights`);
  const beds = extraBeds(i.room, i.rooms, i.guests);
  if (beds === null) throw new Error("Add another room for this number of guests");
  const lines = [line(`${i.room.name}, ${plural(i.rooms, "room")} for ${plural(i.nights, "night")}`, i.rooms * i.nights, i.room.nightInr)];
  if (beds) lines.push(line(`Extra beds, ${beds} for ${plural(i.nights, "night")}`, beds * i.nights, i.room.extraBedInr));
  return total(lines, i.advancePercent);
}

export const tripTypes = (v: VehicleRate) => (Object.keys(TRIP_TYPES) as TripType[]).filter((t) => ({ OUTSTATION: v.perKmInr, LOCAL: v.localDayInr, TRANSFER: v.transferInr })[t]);

export function vehicleEstimate(i: { vehicle: VehicleRate; trip: TripType; days: number; km: number; vehicles: number; advancePercent: number }): Estimate {
  const v = i.vehicle;
  if (!tripTypes(v).includes(i.trip)) throw new Error("This vehicle is not offered for that type of trip");
  if (i.days < 1 || i.days > MAX_NIGHTS || !Number.isInteger(i.days)) throw new Error(`Choose a hire of 1 to ${MAX_NIGHTS} days`);
  if (i.trip === "TRANSFER") return total([line("One-way transfer", i.vehicles, v.transferInr!)], i.advancePercent);
  if (i.trip === "LOCAL") return total([line(`Local use for ${plural(i.days, "day")}`, i.days * i.vehicles, v.localDayInr!)], i.advancePercent);
  const least = v.minKmPerDay * i.days, km = Math.max(i.km, least);
  const lines = [line(`${km.toLocaleString("en-IN")} km${km > i.km ? ` (minimum of ${v.minKmPerDay} km a day)` : ""}`, km * i.vehicles, v.perKmInr!)];
  if (v.driverDayInr) lines.push(line(`Driver allowance for ${plural(i.days, "day")}`, i.days * i.vehicles, v.driverDayInr));
  return total(lines, i.advancePercent);
}
