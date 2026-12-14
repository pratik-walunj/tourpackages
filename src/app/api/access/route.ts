import { NextResponse } from "next/server";
import { accessCookie, accessOptions } from "@/features/bookings/access";
import { db } from "@/lib/db";
import { safeEqual } from "@/lib/payments/signature";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Exchanges a private link token for an HttpOnly cookie, then shows the clean URL. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const ref = q.get("ref") ?? "", token = q.get("token") ?? "";
  const to = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" } });
  if (!(await rateLimit("access", await clientIp(), 30, 600))) return new Response("Too many attempts. Please try again later.", { status: 429 });
  const quote = ref.startsWith("QTN-");
  const row = quote ? await db.quotation.findUnique({ where: { reference: ref }, select: { accessToken: true } }) : await db.booking.findUnique({ where: { reference: ref }, select: { accessToken: true } });
  if (!row || !safeEqual(token, row.accessToken)) return to("/contact-us");
  const res = to(`/${quote ? "quotation" : "booking"}/${ref}`);
  res.cookies.set(accessCookie(ref), token, accessOptions);
  return res;
}
