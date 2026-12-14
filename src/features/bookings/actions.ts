"use server";
import { cookies } from "next/headers";
import { after } from "next/server";
import { getUser } from "@/lib/auth/session";
import { enqueueCrm, processCrmOutbox } from "@/lib/crm";
import { db } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";
import { PREVIEW, PREVIEW_MESSAGE } from "@/lib/preview";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { accessToken, reference } from "@/lib/reference";
import { getSettings } from "@/lib/settings";
import { inr, todayInIndia } from "@/lib/utils";
import { bookingInput, type BookingInput } from "@/lib/validation/booking";
import { accessCookie, accessOptions, findBooking, findQuotation } from "./access";
import { calculatePrice } from "./pricing";
import { canBookInstantly } from "./rules";
import { createPayment, expireHolds, holdSeats, statusEvent } from "./service";

export type BookingResult = { ok: true; url: string; reference: string; mode: "REQUEST" | "INSTANT" } | { ok: false; message: string; fields?: Record<string, string> };
class Rejected extends Error {}

export async function createBooking(input: BookingInput): Promise<BookingResult> {
  if (PREVIEW) return { ok: false, message: PREVIEW_MESSAGE };
  const parsed = bookingInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, fields: Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])) };
  const d = parsed.data;
  if (!(await rateLimit("booking", await clientIp(), 10, 3600))) return { ok: false, message: "Too many booking attempts. Please try again later or contact us." };
  await expireHolds();
  const [settings, user] = await Promise.all([getSettings(), getUser()]);
  try {
    const b = await db.$transaction(async (tx) => {
      const pkg = await tx.tourPackage.findFirst({
        where: { id: d.packageId, status: "PUBLISHED" },
        include: { pricing: true, addOns: { where: { status: "PUBLISHED", id: { in: d.addOnIds } } }, departures: { where: { id: d.departureId ?? "", status: "PUBLISHED" } } },
      });
      if (!pkg) throw new Rejected("This package is no longer available.");
      const rates = pkg.pricing.find((r) => r.hotelCategory === d.hotelCategory);
      if (!rates) throw new Rejected("Choose one of the listed hotel categories.");
      const departure = pkg.departures[0];
      if (d.departureId && (!departure || departure.bookingCloses < todayInIndia())) throw new Rejected("Bookings for this departure have closed.");
      if (pkg.fixedDeparture && !departure) throw new Rejected("Choose a departure date.");
      const instant = !!departure && canBookInstantly(pkg, rates, paymentProvider()?.name);

      const now = new Date();
      const coupon = d.coupon ? await tx.coupon.findFirst({ where: { code: d.coupon, status: "PUBLISHED", startsAt: { lte: now }, endsAt: { gte: now } } }) : null;
      if (d.coupon && !coupon) throw new Rejected("This coupon is not valid.");
      const price = calculatePrice({ rates, adults: d.adults, children: d.children, infants: d.infants, rooms: d.rooms, childBeds: d.childBeds, addOns: pkg.addOns, coupon, taxPercent: settings.taxPercent, advancePercent: settings.advancePercent });
      if (coupon) {
        if (!price.discountInr) throw new Rejected(`This coupon needs a minimum order of ${inr(coupon.minTotalInr)}.`);
        const used = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${coupon.id} AND ("maxUses" IS NULL OR "usedCount" < "maxUses")`;
        if (!used) throw new Rejected("This coupon has been fully used.");
      }
      const seats = d.adults + d.children + d.infants;
      if (instant && !(await holdSeats(tx, departure.id, seats))) throw new Rejected("There are not enough seats left on this date. Please choose another date or fewer travellers.");

      const row = await tx.booking.create({
        data: {
          reference: reference("BKG"), accessToken: accessToken(), mode: instant ? "INSTANT" : "REQUEST", status: instant ? "AWAITING_PAYMENT" : "REQUESTED",
          packageId: pkg.id, departureId: departure?.id, customerId: user?.customer?.id, contactName: d.name, contactEmail: d.email, contactPhone: d.phone,
          travelDate: departure?.startDate ?? new Date(d.travelDate!), adults: d.adults, children: d.children + d.infants, rooms: d.rooms, seats, hotelCategory: d.hotelCategory,
          specialRequest: d.specialRequest || null, priceBreakdown: price.lines, subtotalInr: price.subtotalInr, discountInr: price.discountInr, taxInr: price.taxInr, totalInr: price.totalInr, advanceInr: price.advanceInr,
          couponId: coupon?.id, policiesAcceptedAt: now, holdExpiresAt: instant ? new Date(now.getTime() + settings.holdMinutes * 60_000) : null, attribution: d.attribution,
          travellers: { create: d.travellers.map((t, i) => ({ ...t, isLead: i === 0 })) },
          addOns: { create: price.addOns.map((a) => ({ addOnId: a.id, quantity: a.quantity, amountInr: a.amountInr })) },
        },
      });
      await enqueueCrm(tx, "booking.requested", row.reference, {
        reference: row.reference, mode: row.mode, packageCode: pkg.code, travelDate: row.travelDate.toISOString().slice(0, 10), name: row.contactName, phone: row.contactPhone,
        email: row.contactEmail, adults: row.adults, children: row.children, estimateInr: row.totalInr,
      });
      return row;
    });
    (await cookies()).set(accessCookie(b.reference), b.accessToken, accessOptions);
    after(() => processCrmOutbox(5));
    return { ok: true, reference: b.reference, mode: b.mode, url: `/booking/${b.reference}` };
  } catch (e) {
    if (e instanceof Rejected) return { ok: false, message: e.message };
    console.error("createBooking failed", e);
    return { ok: false, message: "We could not save your booking. Nothing has been charged. Please try again." };
  }
}

export async function startPayment(ref: string, kind: "ADVANCE" | "FULL" | "BALANCE") {
  const b = await findBooking(ref);
  if (!b || !["ADVANCE", "FULL", "BALANCE"].includes(kind)) return { ok: false as const, message: "Booking not found." };
  try {
    return { ok: true as const, ...(await createPayment(b.id, kind)), name: b.contactName, email: b.contactEmail, phone: b.contactPhone };
  } catch (e) {
    console.error("startPayment failed", e);
    return { ok: false as const, message: e instanceof Error ? e.message : "Payment could not be started." };
  }
}

export async function requestCancellation(ref: string, reason: string) {
  const b = await findBooking(ref);
  if (!b) return { ok: false, message: "Booking not found." };
  const done = await db.$transaction(async (tx) => {
    const hit = await tx.booking.updateMany({ where: { id: b.id, status: "CONFIRMED" }, data: { status: "CANCELLATION_REQUESTED", cancelReason: String(reason).slice(0, 500) } });
    if (hit.count) await statusEvent(tx, b, "CANCELLATION_REQUESTED");
    return hit.count;
  });
  return done
    ? { ok: true, message: "Your request has been sent. We will share the charges before cancelling anything." }
    : { ok: false, message: "This booking cannot be cancelled online. Please contact us." };
}

export async function respondToQuotation(ref: string, accept: boolean): Promise<{ ok: boolean; message: string; url?: string }> {
  const q = await findQuotation(ref);
  if (!q) return { ok: false, message: "Quotation not found." };
  if (q.validUntil < todayInIndia()) return { ok: false, message: "This quotation has expired. Please ask us for a new one." };
  const result = await db.$transaction(async (tx) => {
    const hit = await tx.quotation.updateMany({ where: { id: q.id, status: "SENT" }, data: { status: accept ? "ACCEPTED" : "DECLINED" } });
    if (!hit.count) return { ok: false, message: "This quotation has already been answered." };
    if (!accept) return { ok: true, message: "Thank you for letting us know. Tell us what to change and we will prepare another option." };
    await enqueueCrm(tx, "quotation.accepted", q.reference, { reference: q.reference, totalInr: q.totalInr });
    if (q.booking?.status === "REQUESTED") {
      await tx.booking.update({
        where: { id: q.booking.id },
        data: {
          status: "AWAITING_PAYMENT", totalInr: q.totalInr, advanceInr: q.advanceInr, subtotalInr: q.totalInr, taxInr: 0, discountInr: 0,
          priceBreakdown: [{ label: `As per quotation ${q.reference}, taxes included`, quantity: 1, unitInr: q.totalInr, amountInr: q.totalInr }],
        },
      });
      await statusEvent(tx, q.booking, "AWAITING_PAYMENT");
      return { ok: true, message: "Quotation accepted. You can now pay the advance.", url: `/booking/${q.booking.reference}` };
    }
    return { ok: true, message: "Quotation accepted. Our team will contact you to complete the booking." };
  });
  if ("url" in result && q.booking) (await cookies()).set(accessCookie(q.booking.reference), q.booking.accessToken, accessOptions);
  return result;
}

/** Coupon terms for the price preview. The server checks the coupon again when the booking is made. */
export async function checkCoupon(code: string) {
  if (!(await rateLimit("coupon", await clientIp(), 20, 600))) return { ok: false as const, message: "Too many attempts. Please try again later." };
  const now = new Date();
  const c = await db.coupon.findFirst({ where: { code: String(code).trim().toUpperCase().slice(0, 30), status: "PUBLISHED", startsAt: { lte: now }, endsAt: { gte: now } } });
  if (!c || (c.maxUses !== null && c.usedCount >= c.maxUses)) return { ok: false as const, message: "This coupon is not valid." };
  return { ok: true as const, coupon: { code: c.code, percentOff: c.percentOff, amountOffInr: c.amountOffInr, minTotalInr: c.minTotalInr } };
}
