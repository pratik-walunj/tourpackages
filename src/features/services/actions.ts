"use server";
import { cookies } from "next/headers";
import { after } from "next/server";
import type { z } from "zod";
import { accessCookie, accessOptions } from "@/features/bookings/access";
import { getUser } from "@/lib/auth/session";
import { enqueueCrm, processCrmOutbox } from "@/lib/crm";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fieldErrors } from "@/lib/form";
import { PREVIEW, PREVIEW_MESSAGE } from "@/lib/preview";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { accessToken, reference } from "@/lib/reference";
import { getSettings } from "@/lib/settings";
import { formatDay } from "@/lib/utils";
import { hotelBooking, vehicleBooking, type HotelBookingInput, type VehicleBookingInput } from "@/lib/validation/services";
import { daysBetween, hotelEstimate, TRIP_TYPES, vehicleEstimate, type Estimate } from "./pricing";

export type ServiceResult = { ok: true; url: string; reference: string } | { ok: false; message: string; fields?: Record<string, string> };
const fail = (message: string, fields?: Record<string, string>): ServiceResult => ({ ok: false, message, fields });
const invalid = (e: z.ZodError) => fail("Please check the highlighted fields.", fieldErrors(e));

type Contact = { name: string; email: string; phone: string; specialRequest?: string; attribution?: object };
type Item = Pick<Prisma.BookingUncheckedCreateInput, "kind" | "hotelId" | "vehicleId" | "title" | "isDemo" | "travelDate" | "adults" | "children" | "rooms" | "seats" | "hotelCategory"> & { details: [string, string][] };

/** Every hotel and vehicle booking starts as a request. Staff check availability and quote before any payment. */
async function request(c: Contact, item: Item, price: Estimate): Promise<ServiceResult> {
  const user = await getUser();
  try {
    const row = await db.$transaction(async (tx) => {
      const b = await tx.booking.create({
        data: {
          ...item, reference: reference("BKG"), accessToken: accessToken(), mode: "REQUEST", status: "REQUESTED", customerId: user?.customer?.id,
          contactName: c.name, contactEmail: c.email, contactPhone: c.phone, specialRequest: c.specialRequest || null, attribution: c.attribution,
          priceBreakdown: price.lines, subtotalInr: price.totalInr, totalInr: price.totalInr, advanceInr: price.advanceInr, policiesAcceptedAt: new Date(),
        },
      });
      await enqueueCrm(tx, "booking.requested", b.reference, {
        reference: b.reference, kind: b.kind, mode: b.mode, title: b.title, details: item.details, travelDate: b.travelDate.toISOString().slice(0, 10), name: b.contactName, phone: b.contactPhone,
        email: b.contactEmail, adults: b.adults, children: b.children, estimateInr: b.totalInr,
      });
      return b;
    });
    (await cookies()).set(accessCookie(row.reference), row.accessToken, accessOptions);
    after(() => processCrmOutbox(5));
    return { ok: true, reference: row.reference, url: `/booking/${row.reference}` };
  } catch (e) {
    console.error("service booking failed", e);
    return fail("We could not save your request. Nothing has been charged. Please try again.");
  }
}
const limited = async () => !(await rateLimit("booking", await clientIp(), 10, 3600));
const BUSY = "Too many booking attempts. Please try again later or contact us.";

export async function requestHotel(input: HotelBookingInput): Promise<ServiceResult> {
  if (PREVIEW) return { ok: false, message: PREVIEW_MESSAGE };
  const parsed = hotelBooking.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (d.website) return fail("We could not save your request.");
  if (await limited()) return fail(BUSY);
  const [hotel, settings] = await Promise.all([db.hotel.findFirst({ where: { id: d.hotelId, bookable: true, status: "PUBLISHED" }, include: { rooms: true } }), getSettings()]);
  if (!hotel) return fail("This hotel is no longer available.");
  const room = hotel.rooms.find((r) => r.id === d.roomId);
  if (!room) return fail("The room list has changed. Reload the page and choose a room again.", { roomId: "Choose a room" });
  const nights = daysBetween(d.checkIn, d.checkOut), guests = d.adults + d.children;
  let price: Estimate;
  try { price = hotelEstimate({ room, rooms: d.rooms, guests, nights, advancePercent: settings.advancePercent }); } catch (e) { return fail("Please check the highlighted fields.", { rooms: (e as Error).message }); }
  return request(d, {
    kind: "HOTEL", hotelId: hotel.id, title: hotel.name, isDemo: hotel.isDemo, travelDate: new Date(d.checkIn), adults: d.adults, children: d.children, rooms: d.rooms, seats: guests, hotelCategory: hotel.category,
    details: [["Hotel", `${hotel.name}, ${hotel.location}`], ["Check-in", formatDay(d.checkIn)], ["Check-out", formatDay(d.checkOut)], ["Nights", String(nights)], ["Room", `${room.name} × ${d.rooms}`], ["Meals", room.meals], ["Guests", `${d.adults} adults, ${d.children} children`]],
  }, price);
}

export async function requestVehicle(input: VehicleBookingInput): Promise<ServiceResult> {
  if (PREVIEW) return { ok: false, message: PREVIEW_MESSAGE };
  const parsed = vehicleBooking.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const d = parsed.data;
  if (d.website) return fail("We could not save your request.");
  if (await limited()) return fail(BUSY);
  const [v, settings] = await Promise.all([db.vehicle.findFirst({ where: { id: d.vehicleId, bookable: true, status: "PUBLISHED" } }), getSettings()]);
  if (!v) return fail("This vehicle is no longer available.");
  if (d.passengers > v.seats * d.vehicles) return fail("Please check the highlighted fields.", { passengers: `${d.vehicles === 1 ? "This vehicle seats" : "These vehicles seat"} ${v.seats * d.vehicles}. Add a vehicle or choose a larger one.` });
  const single = d.trip === "TRANSFER", days = single ? 1 : daysBetween(d.startDate, d.endDate) + 1;
  let price: Estimate;
  try { price = vehicleEstimate({ vehicle: v, trip: d.trip, days, km: d.km, vehicles: d.vehicles, advancePercent: settings.advancePercent }); } catch (e) { return fail("Please check the highlighted fields.", { trip: (e as Error).message }); }
  return request(d, {
    kind: "VEHICLE", vehicleId: v.id, title: `${v.name}, ${d.pickup} to ${d.drop}`.slice(0, 200), isDemo: v.isDemo, travelDate: new Date(d.startDate), adults: d.passengers, children: 0, rooms: 0, seats: d.passengers,
    details: [
      ["Vehicle", `${v.name} × ${d.vehicles}`], ["Trip", TRIP_TYPES[d.trip]], ["Pick-up", `${d.pickup}, ${formatDay(d.startDate)} at ${d.pickupTime}`], [single ? "Drop" : "Destination", d.drop],
      ...(single ? [] : [["Last day", formatDay(d.endDate)] as [string, string], ["Days", String(days)] as [string, string]]), ...(d.trip === "OUTSTATION" ? [["Distance given", `${d.km.toLocaleString("en-IN")} km`] as [string, string]] : []), ["Passengers", String(d.passengers)],
    ],
  }, price);
}
