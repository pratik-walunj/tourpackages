"use server";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { getUser } from "@/lib/auth/session";
import { enqueueCrm, processCrmOutbox } from "@/lib/crm";
import { db } from "@/lib/db";
import { PREVIEW, PREVIEW_MESSAGE } from "@/lib/preview";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { reference } from "@/lib/reference";
import { enquiryInput, type EnquiryInput } from "@/lib/validation/enquiry";

export type EnquiryResult = { ok: true; reference: string; repeated: boolean } | { ok: false; message: string; fields?: Record<string, string> };

export async function submitEnquiry(input: EnquiryInput): Promise<EnquiryResult> {
  if (PREVIEW) return { ok: false, message: PREVIEW_MESSAGE };
  const parsed = enquiryInput.safeParse(input);
  if (!parsed.success) {
    // For a union, report the errors of the branch that matches the submitted type.
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const branches = issue.code === "invalid_union" ? issue.errors.filter((b) => !b.some((i) => i.path[0] === "type")) : [[issue]];
      for (const i of branches[0] ?? []) fields[String(i.path[0])] ??= i.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", fields };
  }
  const d = parsed.data;
  // Bots fill hidden fields or submit instantly. Answer normally, but store nothing.
  if (d.website || (d.startedAt && Date.now() - d.startedAt < 1500)) return { ok: true, reference: reference("ENQ"), repeated: false };

  const ip = await clientIp();
  if (!(await rateLimit("enquiry-ip", ip, 10, 600)) || !(await rateLimit("enquiry-phone", d.phone, 6, 3600)))
    return { ok: false, message: "We have received several requests from you already. Please wait a few minutes before trying again." };

  const user = await getUser();
  const pkg = d.packageId ? await db.tourPackage.findFirst({ where: { id: d.packageId, status: "PUBLISHED" }, select: { id: true, title: true, code: true } }) : null;
  const kind = d.type === "CONTACT" || d.type === "CALLBACK" ? d.type : "TRIP";
  const dedupeKey = createHash("sha256").update([d.phone, d.destination.toLowerCase(), pkg?.id ?? "", kind].join("|")).digest("hex");
  const fields = {
    name: d.name, phone: d.phone, destination: d.destination,
    ...("email" in d && d.email ? { email: d.email } : {}),
    ...("message" in d && d.message ? { message: d.message } : {}),
    ...("travelDate" in d ? { travelDate: new Date(d.travelDate), travellers: d.travellers } : {}),
    ...(d.type === "CUSTOM_TRIP"
      ? { departureCity: d.departureCity, returnDate: d.returnDate ? new Date(d.returnDate) : null, children: d.children, budget: d.budget, hotelPreference: d.hotelPreference, transport: d.transport }
      : {}),
  };
  const a = d.attribution;
  const source = a?.utm_source ? [a.utm_source, a.utm_medium].filter(Boolean).join(" / ") : a?.gclid ? "google / cpc" : a?.fbclid ? "meta / paid" : a?.referrer ? hostOf(a.referrer) : "direct";

  const result = await db.$transaction(async (tx) => {
    // Serialises double-clicks and retries of the same lead.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${dedupeKey}))`;
    const recent = await tx.enquiry.findFirst({ where: { dedupeKey, createdAt: { gte: new Date(Date.now() - 86_400_000) }, status: { in: ["NEW", "CONTACTED", "QUALIFIED"] } } });
    const row = recent
      ? await tx.enquiry.update({ where: { id: recent.id }, data: { ...fields, submissions: { increment: 1 } } })
      : await tx.enquiry.create({ data: { ...fields, reference: reference("ENQ"), type: d.type, packageId: pkg?.id, customerId: user?.customer?.id, attribution: a, source, dedupeKey } });
    await enqueueCrm(tx, recent ? "enquiry.repeated" : "enquiry.created", `${row.reference}:${row.submissions}`, {
      reference: row.reference, type: row.type, name: row.name, phone: row.phone, email: row.email, destination: row.destination, departureCity: row.departureCity,
      travelDate: row.travelDate?.toISOString().slice(0, 10) ?? null, returnDate: row.returnDate?.toISOString().slice(0, 10) ?? null, travellers: row.travellers, children: row.children,
      budget: row.budget, hotelPreference: row.hotelPreference, transport: row.transport, message: row.message, packageCode: pkg?.code ?? null, packageTitle: pkg?.title ?? null,
      source: row.source, attribution: a ?? null, submittedAt: row.updatedAt.toISOString(),
    });
    return { reference: row.reference, repeated: !!recent };
  });
  after(() => processCrmOutbox(5));
  return { ok: true, ...result };
}

function hostOf(url: string) {
  try { return new URL(url).hostname; } catch { return "unknown"; }
}
