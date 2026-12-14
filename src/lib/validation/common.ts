import { z } from "zod";

export const phone = z
  .string()
  .trim()
  .min(1, "Enter your mobile number")
  .transform((v) => v.replace(/[\s()-]/g, "").replace(/^00/, "+"))
  .transform((v) => (/^(\+?91|0)?[6-9]\d{9}$/.test(v) ? `+91${v.slice(-10)}` : v))
  .refine((v) => /^\+91[6-9]\d{9}$/.test(v) || (/^\+[1-9]\d{7,14}$/.test(v) && !v.startsWith("+91")), "Enter a valid mobile number, for example 98765 43210");

export const fullName = z.string().trim().min(2, "Enter your full name").max(80, "Use 80 characters or fewer").refine((v) => !/https?:|www\.|[<>]/i.test(v), "Enter a name without links");
export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));
export const optionalEmail = z.union([z.literal(""), email]).optional().transform((v) => v || undefined);

const todayIst = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const maxDay = () => new Date(Date.now() + 730 * 86_400_000).toISOString().slice(0, 10);
export const futureDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date").refine((v) => !Number.isNaN(Date.parse(v)), "Choose a valid date").refine((v) => v >= todayIst(), "Choose a date from today onwards").refine((v) => v <= maxDay(), "Choose a date within the next two years");
export const optionalDay = z.union([z.literal(""), futureDay]).optional().transform((v) => v || undefined);

const tag = z.string().max(300).optional();
export const attribution = z
  .object({ utm_source: tag, utm_medium: tag, utm_campaign: tag, utm_content: tag, utm_term: tag, gclid: tag, fbclid: tag, landingPage: z.string().max(500).optional(), referrer: z.string().max(500).optional() })
  .optional();
export type Attribution = z.infer<typeof attribution>;
