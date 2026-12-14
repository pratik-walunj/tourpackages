import { expireHolds } from "@/features/bookings/service";
import { cronAuthorised } from "@/lib/api";
import { processCrmOutbox } from "@/lib/crm";
import { db } from "@/lib/db";

/** Run every 5 minutes: releases expired seat holds, retries CRM events and clears old rows. */
export async function GET(req: Request) {
  if (!cronAuthorised(req)) return Response.json({ message: "Unauthorised" }, { status: 401 });
  const now = new Date();
  const expiredHolds = await expireHolds();
  const crm = await processCrmOutbox(50);
  await db.rateLimit.deleteMany({ where: { expiresAt: { lt: now } } });
  await db.session.deleteMany({ where: { expiresAt: { lt: now } } });
  return Response.json({ expiredHolds, crm });
}
