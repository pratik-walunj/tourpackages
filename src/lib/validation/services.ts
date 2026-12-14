import { z } from "zod";
import { daysBetween, MAX_NIGHTS } from "@/features/services/pricing";
import { attribution, email, fullName, futureDay, phone } from "./common";

const int = (min: number, max: number, message: string) => z.coerce.number({ error: message }).int(message).min(min, message).max(max, message);
const place = (message: string) => z.string().trim().min(3, message).max(160, "Use 160 characters or fewer");
const contact = {
  name: fullName, email, phone,
  specialRequest: z.string().trim().max(1000, "Use 1,000 characters or fewer").optional(),
  acceptPolicies: z.literal(true, { error: "Please accept the booking policies to continue" }),
  attribution,
  /** Honeypot: people never see or fill this field. */
  website: z.string().max(200).optional(),
};

export const hotelBooking = z
  .object({
    hotelId: z.string().min(1).max(40), roomId: z.string({ error: "Choose a room" }).min(1, "Choose a room").max(40),
    checkIn: futureDay, checkOut: futureDay,
    rooms: int(1, 20, "Enter 1 to 20 rooms"), adults: int(1, 60, "Enter 1 to 60 adults"), children: int(0, 30, "Enter 0 to 30 children"),
    ...contact,
  })
  .superRefine((v, ctx) => {
    const n = daysBetween(v.checkIn, v.checkOut);
    if (n < 1) ctx.addIssue({ code: "custom", path: ["checkOut"], message: "Check-out must be after check-in" });
    else if (n > MAX_NIGHTS) ctx.addIssue({ code: "custom", path: ["checkOut"], message: `For more than ${MAX_NIGHTS} nights, please contact us` });
    if (v.rooms > v.adults) ctx.addIssue({ code: "custom", path: ["rooms"], message: "Each room needs at least one adult" });
  });
export type HotelBookingInput = z.input<typeof hotelBooking>;

export const vehicleBooking = z
  .object({
    vehicleId: z.string().min(1).max(40), trip: z.enum(["OUTSTATION", "LOCAL", "TRANSFER"], { error: "Choose a type of trip" }),
    pickup: place("Enter the pick-up place"), drop: place("Enter the destination or drop place"),
    startDate: futureDay, endDate: futureDay, pickupTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a pick-up time"),
    km: int(0, 10_000, "Enter a distance up to 10,000 km"), vehicles: int(1, 10, "Enter 1 to 10 vehicles"), passengers: int(1, 200, "Enter the number of passengers"),
    ...contact,
  })
  .superRefine((v, ctx) => {
    const n = daysBetween(v.startDate, v.endDate);
    if (v.trip !== "TRANSFER" && n < 0) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The last day cannot be before the first" });
    else if (v.trip !== "TRANSFER" && n >= MAX_NIGHTS) ctx.addIssue({ code: "custom", path: ["endDate"], message: `For more than ${MAX_NIGHTS} days, please contact us` });
    if (v.trip === "OUTSTATION" && v.km < 1) ctx.addIssue({ code: "custom", path: ["km"], message: "Enter the approximate distance, there and back" });
  });
export type VehicleBookingInput = z.input<typeof vehicleBooking>;
