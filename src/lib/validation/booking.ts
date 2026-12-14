import { z } from "zod";
import { ADULT_AGE, CHILD_AGE } from "@/features/bookings/pricing";
import { attribution, email, fullName, futureDay, phone } from "./common";

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

export const bookingInput = z
  .object({
    packageId: z.string().min(1).max(40),
    departureId: z.string().max(40).optional(),
    travelDate: futureDay.optional(),
    adults: int(1, 30), children: int(0, 15), infants: int(0, 10), rooms: int(1, 20),
    childBeds: z.boolean().default(false),
    hotelCategory: z.enum(["BUDGET", "STANDARD", "DELUXE", "PREMIUM", "LUXURY"]),
    addOnIds: z.array(z.string().max(40)).max(10).default([]),
    coupon: z.string().trim().toUpperCase().max(30).optional(),
    name: fullName, email, phone,
    travellers: z.array(z.object({ fullName, age: z.coerce.number({ error: "Enter an age" }).int().min(0, "Enter an age").max(110, "Check this age") })).min(1).max(55),
    specialRequest: z.string().trim().max(1000).optional(),
    acceptPolicies: z.literal(true, { error: "Please accept the booking policies to continue" }),
    attribution,
  })
  .superRefine((v, ctx) => {
    if (!v.departureId && !v.travelDate) ctx.addIssue({ code: "custom", path: ["travelDate"], message: "Choose a travel date" });
    if (v.rooms > v.adults || v.adults > v.rooms * 3) ctx.addIssue({ code: "custom", path: ["rooms"], message: "Each room needs one to three adults" });
    const n = { adults: 0, children: 0, infants: 0 };
    for (const t of v.travellers) n[t.age >= ADULT_AGE ? "adults" : t.age >= CHILD_AGE ? "children" : "infants"]++;
    if (n.adults !== v.adults || n.children !== v.children || n.infants !== v.infants)
      ctx.addIssue({ code: "custom", path: ["travellers"], message: `The ages do not match your selection: ${v.adults} adults (12 and over), ${v.children} children (5 to 11) and ${v.infants} under 5.` });
  });
export type BookingInput = z.input<typeof bookingInput>;
