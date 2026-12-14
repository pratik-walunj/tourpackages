import "server-only";
import { cookies } from "next/headers";
import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { safeEqual } from "@/lib/payments/signature";

/**
 * Guests open a booking or quotation with a private link (?token=...). The token is moved
 * into an HttpOnly cookie straight away, so it never stays in the address bar, in analytics or in referrers.
 */
export const accessCookie = (ref: string) => `access_${ref.replace(/[^A-Z0-9-]/g, "")}`;
export const accessOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 } as const;

async function tokenMatches(ref: string, stored: string) {
  const token = (await cookies()).get(accessCookie(ref))?.value;
  return !!token && safeEqual(token, stored);
}

export async function findBooking(ref: string) {
  const b = await db.booking.findUnique({ where: { reference: String(ref) } });
  if (!b) return null;
  if (await tokenMatches(b.reference, b.accessToken)) return b;
  const user = await getUser();
  return user?.customer && b.customerId === user.customer.id ? b : null;
}

export async function findQuotation(ref: string) {
  const q = await db.quotation.findUnique({ where: { reference: String(ref) }, include: { booking: true } });
  if (!q || q.status === "DRAFT") return null;
  if (await tokenMatches(q.reference, q.accessToken)) return q;
  // Whoever can open the booking can open the quotations made for it.
  if (q.booking && (await tokenMatches(q.booking.reference, q.booking.accessToken))) return q;
  const user = await getUser();
  return user?.customer && q.customerId === user.customer.id ? q : null;
}
