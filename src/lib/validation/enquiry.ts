import { z } from "zod";
import { attribution, fullName, futureDay, optionalDay, optionalEmail, phone } from "./common";

const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`).optional().transform((v) => v || undefined);
const meta = {
  packageId: z.string().max(40).optional(),
  attribution,
  /** Honeypot: people never see or fill this field. */
  website: z.string().max(200).optional(),
  startedAt: z.number().optional(),
};
const count = (min: number, message: string) => z.coerce.number({ error: message }).int(message).min(min, message).max(60, "For more than 60 travellers, please contact us");

export const quickEnquiry = z.object({
  type: z.enum(["QUICK", "PACKAGE", "QUOTE"]),
  name: fullName, phone,
  destination: z.string().trim().min(2, "Tell us where you would like to go").max(120),
  travelDate: futureDay,
  travellers: count(1, "Enter the number of travellers"),
  ...meta,
});
export const callbackEnquiry = z.object({
  type: z.literal("CALLBACK"), name: fullName, phone,
  destination: z.string().trim().max(120).default("Not decided").transform((v) => v || "Not decided"),
  message: text(300), ...meta,
});
export const contactEnquiry = z.object({
  type: z.literal("CONTACT"), name: fullName, phone, email: optionalEmail,
  destination: z.string().trim().max(120).default("General question").transform((v) => v || "General question"),
  message: z.string().trim().min(10, "Please add a few more details").max(2000), ...meta,
});
export const customTrip = z
  .object({
    type: z.literal("CUSTOM_TRIP"), name: fullName, phone, email: optionalEmail,
    departureCity: text(60),
    destination: z.string().trim().min(2, "Tell us where you would like to go").max(200),
    travelDate: futureDay, returnDate: optionalDay,
    travellers: count(1, "At least one adult is needed"),
    children: count(0, "Enter 0 or more").default(0),
    budget: text(60), hotelPreference: text(40), transport: text(60), message: text(2000), ...meta,
  })
  .refine((v) => !v.returnDate || v.returnDate >= v.travelDate, { path: ["returnDate"], message: "The return date must be after the start date" });

export const enquiryInput = z.union([quickEnquiry, callbackEnquiry, contactEnquiry, customTrip]);
export type EnquiryInput = z.input<typeof enquiryInput>;
export type EnquiryData = z.output<typeof enquiryInput>;
