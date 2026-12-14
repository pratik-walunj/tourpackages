import "server-only";
import type { BookingStatus, Prisma } from "@/generated/prisma/client";
import { enqueueCrm } from "@/lib/crm";
import { db } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";

type Tx = Prisma.TransactionClient;

/** Guarded update: two customers can never take the same seat. */
export async function holdSeats(tx: Tx, departureId: string, seats: number) {
  const updated = await tx.$executeRaw`UPDATE "Availability" SET "seatsHeld" = "seatsHeld" + ${seats}, "updatedAt" = timezone('utc', now())
    WHERE "departureId" = ${departureId} AND "seatsTotal" - "seatsHeld" - "seatsBooked" >= ${seats}`;
  return updated === 1;
}
const releaseHold = (tx: Tx, departureId: string, seats: number) =>
  tx.$executeRaw`UPDATE "Availability" SET "seatsHeld" = GREATEST("seatsHeld" - ${seats}, 0), "updatedAt" = timezone('utc', now()) WHERE "departureId" = ${departureId}`;
const commitHold = (tx: Tx, departureId: string, seats: number) =>
  tx.$executeRaw`UPDATE "Availability" SET "seatsHeld" = GREATEST("seatsHeld" - ${seats}, 0), "seatsBooked" = "seatsBooked" + ${seats}, "updatedAt" = timezone('utc', now()) WHERE "departureId" = ${departureId}`;
const releaseBooked = (tx: Tx, departureId: string, seats: number) =>
  tx.$executeRaw`UPDATE "Availability" SET "seatsBooked" = GREATEST("seatsBooked" - ${seats}, 0), "updatedAt" = timezone('utc', now()) WHERE "departureId" = ${departureId}`;

export const statusEvent = (tx: Tx, b: { reference: string }, status: string) =>
  enqueueCrm(tx, "booking.status_changed", `${b.reference}:${status}:${Date.now()}`, { reference: b.reference, status });

/** Releases seats held by unpaid bookings. Runs from cron and before every new hold. */
export async function expireHolds() {
  const due = await db.booking.findMany({ where: { status: "AWAITING_PAYMENT", holdExpiresAt: { lt: new Date() } }, select: { id: true }, take: 100 });
  let expired = 0;
  for (const { id } of due) {
    expired += await db.$transaction(async (tx) => {
      const hit = await tx.booking.updateMany({ where: { id, status: "AWAITING_PAYMENT", holdExpiresAt: { lt: new Date() } }, data: { status: "EXPIRED" } });
      if (!hit.count) return 0;
      const b = await tx.booking.findUniqueOrThrow({ where: { id } });
      if (b.departureId) await releaseHold(tx, b.departureId, b.seats);
      if (b.couponId) await tx.coupon.updateMany({ where: { id: b.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
      await statusEvent(tx, b, "EXPIRED");
      return 1;
    });
  }
  return expired;
}

/** What the customer may pay now, or null when nothing is payable. */
export function payable(b: { status: BookingStatus; totalInr: number; advanceInr: number; paidInr: number; holdExpiresAt: Date | null }) {
  const due = b.totalInr - b.paidInr;
  if (due <= 0) return null;
  if (b.status === "AWAITING_PAYMENT" && (!b.holdExpiresAt || b.holdExpiresAt > new Date()))
    return { kinds: b.advanceInr < b.totalInr ? (["ADVANCE", "FULL"] as const) : (["FULL"] as const), due };
  if (b.status === "CONFIRMED") return { kinds: ["BALANCE"] as const, due };
  return null;
}

export async function createPayment(bookingId: string, kind: "ADVANCE" | "FULL" | "BALANCE") {
  const provider = paymentProvider();
  if (!provider) throw new Error("Online payment is not available yet. Our team will contact you.");
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  const options = payable(b);
  if (!options || !(options.kinds as readonly string[]).includes(kind)) throw new Error("This booking cannot be paid right now.");
  const amountInr = kind === "ADVANCE" ? b.advanceInr : options.due;
  const open = await db.payment.findFirst({ where: { bookingId, kind, amountInr, status: "CREATED", provider: provider.name } });
  if (open) return { orderId: open.providerOrderId, amountInr, key: provider.publicKey, provider: provider.name };
  const order = await provider.createOrder(amountInr * 100, b.reference);
  await db.payment.create({ data: { bookingId, kind, amountInr, provider: provider.name, providerOrderId: order.id } });
  return { orderId: order.id, amountInr, key: provider.publicKey, provider: provider.name };
}

/**
 * The only code path that marks money as received and confirms a booking.
 * Called after signature verification, by both the checkout callback and the webhook. Idempotent.
 */
export async function settlePayment(p: { orderId: string; paymentId: string; amountPaise: number; currency: string }): Promise<"confirmed" | "already" | "review" | "unknown"> {
  return db.$transaction(async (tx) => {
    const found = await tx.payment.findUnique({ where: { providerOrderId: p.orderId }, select: { id: true, bookingId: true } });
    if (!found) return "unknown";
    // Booking first, then payment: every caller locks in the same order, so settlements cannot deadlock.
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${found.bookingId} FOR UPDATE`;
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: found.id }, include: { booking: true } });
    if (payment.status === "CAPTURED") return "already";
    if (payment.status === "REVIEW") return "review";
    const b = payment.booking;
    const review = async (failureReason: string) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "REVIEW", providerPaymentId: p.paymentId, capturedAt: new Date(), failureReason } });
      await tx.auditLog.create({ data: { action: "payment.review", entity: "Booking", entityId: b.id, summary: `${b.reference}: ${failureReason}` } });
      return "review" as const;
    };
    if (p.currency !== "INR" || p.amountPaise !== payment.amountInr * 100) return review("Amount or currency does not match the order");
    if (b.paidInr + payment.amountInr > b.totalInr) return review("Payment is more than the balance due");

    if (b.status === "AWAITING_PAYMENT") {
      if (b.departureId && b.mode === "INSTANT") await commitHold(tx, b.departureId, b.seats);
    } else if (b.status === "EXPIRED" && b.departureId) {
      // Paid just after the hold ended: confirm only if the seats are still free.
      if (!(await holdSeats(tx, b.departureId, b.seats))) return review("Seats were released before payment arrived. Offer another date or a refund.");
      await commitHold(tx, b.departureId, b.seats);
      if (b.couponId) await tx.coupon.update({ where: { id: b.couponId }, data: { usedCount: { increment: 1 } } });
    } else if (b.status !== "CONFIRMED") {
      return review(`Payment received while the booking was ${b.status}`);
    }
    const paidInr = b.paidInr + payment.amountInr;
    await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED", providerPaymentId: p.paymentId, capturedAt: new Date(), failureReason: null } });
    await tx.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", paidInr, paymentState: paidInr >= b.totalInr ? "PAID" : "ADVANCE_PAID", confirmedAt: b.confirmedAt ?? new Date(), holdExpiresAt: null } });
    await enqueueCrm(tx, "payment.captured", payment.id, { booking: b.reference, amountInr: payment.amountInr, kind: payment.kind, paidInr, totalInr: b.totalInr });
    if (b.status !== "CONFIRMED") await statusEvent(tx, b, "CONFIRMED");
    return "confirmed";
  });
}

/** Staff transitions. Confirmation is missing on purpose: only a verified payment confirms. */
const ALLOWED: Partial<Record<BookingStatus, BookingStatus[]>> = {
  REQUESTED: ["CANCELLED"],
  AWAITING_PAYMENT: ["CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  CANCELLATION_REQUESTED: ["CANCELLED", "CONFIRMED"],
};
export const nextStatuses = (s: BookingStatus) => ALLOWED[s] ?? [];

export async function changeBookingStatus(id: string, to: BookingStatus, userId: string, reason?: string) {
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${id} FOR UPDATE`;
    const b = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (!nextStatuses(b.status).includes(to)) throw new Error(`This booking cannot be changed from ${b.status} to ${to}.`);
    // Request-to-book reservations never take counted seats.
    if (to === "CANCELLED" && b.departureId && b.mode === "INSTANT") {
      if (b.status === "AWAITING_PAYMENT") await releaseHold(tx, b.departureId, b.seats);
      else await releaseBooked(tx, b.departureId, b.seats);
    }
    await tx.booking.update({ where: { id }, data: { status: to, cancelReason: reason || b.cancelReason, holdExpiresAt: null } });
    await tx.auditLog.create({ data: { userId, action: "booking.status", entity: "Booking", entityId: id, summary: `${b.reference}: ${b.status} to ${to}${reason ? ` (${reason})` : ""}` } });
    await statusEvent(tx, b, to);
  });
}
