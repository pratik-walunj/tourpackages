"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BookingStatus, EnquiryStatus, SupportStatus } from "@/generated/prisma/enums";
import { changeBookingStatus } from "@/features/bookings/service";
import { hashPassword } from "@/lib/auth/password";
import { PERMISSIONS, type Permission } from "@/lib/auth/permissions";
import { resetToken } from "@/lib/auth/reset";
import { requireStaff } from "@/lib/auth/session";
import { SITE_URL } from "@/config/site";
import { enqueueCrm } from "@/lib/crm";
import { db } from "@/lib/db";
import { formError, invalid, type FormResult } from "@/lib/form";
import { accessToken, reference } from "@/lib/reference";
import { todayInIndia } from "@/lib/utils";
import { email, fullName, futureDay } from "@/lib/validation/common";

const entries = (f: FormData) => Object.fromEntries(f) as Record<string, string>;
const rupees = (label: string) => z.string().trim().regex(/^\d{1,9}$/, `${label}: enter whole rupees`).transform(Number).refine((n) => n > 0, "Enter more than zero");
const audit = (userId: string, action: string, entity: string, entityId: string, summary: string) => ({ data: { userId, action, entity, entityId, summary: summary.slice(0, 500) } });

// ───────────── Enquiries ─────────────

export async function updateEnquiry(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("leads.manage");
  const parsed = z.object({ status: z.enum(EnquiryStatus), ownerId: z.string() }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { status, ownerId } = parsed.data;
  if (ownerId && !(await db.user.findFirst({ where: { id: ownerId, isActive: true, roleId: { not: null } } }))) return formError("Choose an active staff member.");
  await db.$transaction(async (tx) => {
    const before = await tx.enquiry.findUniqueOrThrow({ where: { id } });
    await tx.enquiry.update({ where: { id }, data: { status, ownerId: ownerId || null } });
    await tx.auditLog.create(audit(user.id, "enquiry.update", "Enquiry", id, `${before.reference}: ${before.status} to ${status}`));
  });
  return { ok: true, message: "Saved." };
}
export async function addNote(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("leads.manage");
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 2 || body.length > 3000) return formError("Please check the highlighted fields.", { body: "Write a note of up to 3,000 characters" });
  await db.enquiryNote.create({ data: { enquiryId: id, authorId: user.id, body } });
  return { ok: true, message: "Note added." };
}
export async function answerSupport(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("leads.manage");
  const parsed = z.object({ status: z.enum(SupportStatus), response: z.string().trim().max(3000) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  await db.$transaction([db.supportRequest.update({ where: { id }, data: { status: parsed.data.status, response: parsed.data.response || null } }), db.auditLog.create(audit(user.id, "support.update", "SupportRequest", id, parsed.data.status))]);
  return { ok: true, message: "Saved. The customer can see your reply in their account." };
}

// ───────────── Quotations ─────────────

const quotation = z
  .object({ title: z.string().trim().min(3, "Add a title").max(160), details: z.string().trim().min(20, "Describe the route, hotels, inclusions and exclusions").max(12_000), totalInr: rupees("Total"), advanceInr: rupees("Advance"), validUntil: futureDay })
  .refine((q) => q.advanceInr <= q.totalInr, { path: ["advanceInr"], message: "Cannot be more than the total" });

export async function saveQuotation(id: string | null, link: { enquiryId?: string; bookingId?: string }, form: FormData): Promise<FormResult> {
  const user = await requireStaff("quotes.manage");
  const parsed = quotation.safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const data = { ...parsed.data, validUntil: new Date(parsed.data.validUntil) };
  if (id) {
    const hit = await db.quotation.updateMany({ where: { id, status: "DRAFT" }, data });
    if (!hit.count) return formError("This quotation has already been sent and cannot be edited. Create a new one.");
    await db.auditLog.create(audit(user.id, "quotation.update", "Quotation", id, data.title));
    return { ok: true, message: "Draft saved." };
  }
  const booking = link.bookingId ? await db.booking.findUnique({ where: { id: link.bookingId } }) : null;
  const enquiry = link.enquiryId ? await db.enquiry.findUnique({ where: { id: link.enquiryId } }) : null;
  if (!booking && !enquiry) return formError("Start a quotation from an enquiry or a booking.");
  if (booking && booking.status !== "REQUESTED") return formError("Only a booking request that is waiting for a quotation can be quoted.");
  const q = await db.quotation.create({ data: { ...data, reference: reference("QTN"), accessToken: accessToken(), bookingId: booking?.id, enquiryId: enquiry?.id, customerId: booking?.customerId ?? enquiry?.customerId } });
  await db.auditLog.create(audit(user.id, "quotation.create", "Quotation", q.id, q.reference));
  return { ok: true, redirect: `/admin/quotations/${q.id}` };
}

export async function sendQuotation(id: string): Promise<FormResult> {
  const user = await requireStaff("quotes.manage");
  return db.$transaction(async (tx) => {
    const hit = await tx.quotation.updateMany({ where: { id, status: "DRAFT", validUntil: { gte: todayInIndia() } }, data: { status: "SENT" } });
    if (!hit.count) return formError("This quotation is not a current draft. Check the valid-until date.");
    const q = await tx.quotation.findUniqueOrThrow({ where: { id } });
    if (q.enquiryId) await tx.enquiry.updateMany({ where: { id: q.enquiryId, status: { in: ["NEW", "CONTACTED", "QUALIFIED"] } }, data: { status: "QUOTED" } });
    await enqueueCrm(tx, "quotation.sent", q.reference, { reference: q.reference, totalInr: q.totalInr, validUntil: q.validUntil.toISOString().slice(0, 10) });
    await tx.auditLog.create(audit(user.id, "quotation.send", "Quotation", id, q.reference));
    return { ok: true, message: "The customer link is now active. Share it using the options on this page." };
  });
}
export async function withdrawQuotation(id: string): Promise<FormResult> {
  const user = await requireStaff("quotes.manage");
  const hit = await db.quotation.updateMany({ where: { id, status: "SENT" }, data: { status: "EXPIRED" } });
  if (!hit.count) return formError("Only a sent quotation can be withdrawn.");
  await db.auditLog.create(audit(user.id, "quotation.withdraw", "Quotation", id, ""));
  return { ok: true, message: "Quotation withdrawn." };
}

// ───────────── Bookings and refunds ─────────────

export async function setBookingStatus(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("bookings.manage");
  const parsed = z.object({ status: z.enum(BookingStatus, { error: "Choose a status" }), reason: z.string().trim().max(500) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { status, reason } = parsed.data;
  if (status === "CANCELLED" && reason.length < 5) return formError("Please check the highlighted fields.", { reason: "Give the reason for cancelling" });
  try {
    await changeBookingStatus(id, status, user.id, reason);
  } catch (e) {
    return formError(e instanceof Error && e.message.startsWith("This booking") ? e.message : "The status could not be changed.");
  }
  return { ok: true, message: "Booking updated." };
}

/** Refund requests are limited to money actually received. Nothing is paid out from here. */
export async function requestRefund(bookingId: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("payments.manage");
  const parsed = z.object({ amountInr: rupees("Amount"), reason: z.string().trim().min(5, "Give a reason").max(500) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { amountInr, reason } = parsed.data;
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${bookingId} FOR UPDATE`;
    const b = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { payments: { where: { status: { in: ["CAPTURED", "REVIEW"] } } }, refunds: { where: { status: { not: "REJECTED" } } } } });
    const left = b.payments.reduce((n, p) => n + p.amountInr, 0) - b.refunds.reduce((n, r) => n + r.amountInr, 0);
    if (amountInr > left) return formError("Please check the highlighted fields.", { amountInr: `At most ₹${left.toLocaleString("en-IN")} can be refunded` });
    const r = await tx.refund.create({ data: { bookingId, amountInr, reason } });
    await tx.auditLog.create(audit(user.id, "refund.request", "Refund", r.id, `${b.reference}: ₹${amountInr}`));
    return { ok: true, message: "Refund recorded. Pay it from the gateway dashboard, then mark it as processed here." };
  });
}
export async function settleRefund(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("payments.manage");
  const parsed = z.object({ result: z.enum(["PROCESSED", "REJECTED"]), providerRefundId: z.string().trim().max(80) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { result, providerRefundId } = parsed.data;
  if (result === "PROCESSED" && providerRefundId.length < 4) return formError("Please check the highlighted fields.", { providerRefundId: "Enter the gateway or bank refund reference" });
  if (providerRefundId && (await db.refund.findFirst({ where: { providerRefundId, id: { not: id } } }))) return formError("Please check the highlighted fields.", { providerRefundId: "This reference is already used" });
  return db.$transaction(async (tx) => {
    const found = await tx.refund.findUniqueOrThrow({ where: { id } });
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id" = ${found.bookingId} FOR UPDATE`;
    const hit = await tx.refund.updateMany({ where: { id, status: "REQUESTED" }, data: { status: result, providerRefundId: providerRefundId || null } });
    if (!hit.count) return formError("This refund has already been dealt with.");
    const b = await tx.booking.findUniqueOrThrow({ where: { id: found.bookingId }, include: { refunds: { where: { status: "PROCESSED" } }, payments: { where: { status: { in: ["CAPTURED", "REVIEW"] } } } } });
    if (result === "PROCESSED") {
      const refunded = b.refunds.reduce((n, r) => n + r.amountInr, 0), received = b.payments.reduce((n, p) => n + p.amountInr, 0);
      await tx.booking.update({ where: { id: b.id }, data: { paymentState: refunded >= received ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
      await enqueueCrm(tx, "payment.refunded", id, { booking: b.reference, amountInr: found.amountInr });
    }
    await tx.auditLog.create(audit(user.id, `refund.${result.toLowerCase()}`, "Refund", id, `${b.reference}: ₹${found.amountInr}`));
    return { ok: true, message: "Refund updated." };
  });
}

// ───────────── Settings ─────────────

const number = (lo: number, hi: number) => (v: string) => (/^\d+$/.test(v) && +v >= lo && +v <= hi ? "" : `Enter a whole number from ${lo} to ${hi}`);
const url = (v: string) => (!v || /^https:\/\/[^\s"'<>]+$/.test(v) ? "" : "Enter a full https:// address");
const RULES: Record<string, (v: string) => string> = {
  "brand.name": (v) => (v ? "" : "Enter a brand name"),
  "brand.logoUrl": (v) => (!v || /^\/(images|media)\/[\w\-./]+$/.test(v) ? "" : "Use a path from Media, such as /media/logo.webp"),
  "contact.phone": (v) => (!v || /^\+[\d\s-]{8,20}$/.test(v) ? "" : "Start with the country code, for example +91"),
  "contact.whatsapp": (v) => (!v || /^\d{10,15}$/.test(v) ? "" : "Digits only, including the country code"),
  "contact.email": (v) => (!v || z.email().safeParse(v).success ? "" : "Enter a valid email address"),
  "social.facebook": url, "social.instagram": url, "social.youtube": url, "social.linkedin": url,
  "site.demoMode": (v) => (v === "true" || v === "false" ? "" : "Choose one"),
  "booking.taxPercent": number(0, 28), "booking.advancePercent": number(1, 100), "booking.holdMinutes": number(5, 120), "booking.balanceDays": number(0, 120),
};
export async function saveSettings(form: FormData): Promise<FormResult> {
  const user = await requireStaff("settings.manage");
  const rows = await db.siteSetting.findMany();
  const errors: Record<string, string> = {}, changes: { key: string; value: string }[] = [];
  for (const r of rows) {
    if (!form.has(r.key)) continue;
    const value = String(form.get(r.key)).replace(/\r\n/g, "\n").trim().slice(0, 2000);
    const problem = RULES[r.key]?.(value);
    if (problem) errors[r.key] = problem;
    else if (value !== r.value) changes.push({ key: r.key, value });
  }
  if (Object.keys(errors).length) return formError("Please check the highlighted fields.", errors);
  if (changes.length) await db.$transaction([...changes.map((c) => db.siteSetting.update({ where: { key: c.key }, data: { value: c.value } })), db.auditLog.create(audit(user.id, "settings.update", "SiteSetting", "settings", changes.map((c) => c.key).join(", ")))]);
  revalidatePath("/", "layout");
  return { ok: true, message: changes.length ? "Settings saved. The website has been updated." : "Nothing has changed." };
}

// ───────────── Staff and roles ─────────────

async function ownersLeft(excludeUserId: string) {
  return db.user.count({ where: { id: { not: excludeUserId }, isActive: true, role: { permissions: { some: { key: "staff.manage" } } } } });
}
export async function createStaff(form: FormData): Promise<FormResult> {
  const user = await requireStaff("staff.manage");
  const parsed = z.object({ name: fullName, email, roleId: z.string().min(1, "Choose a role"), password: z.string().min(12, "Use at least 12 characters").max(128) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { password, ...d } = parsed.data;
  if (!(await db.role.findUnique({ where: { id: d.roleId } }))) return formError("Choose a role from the list.");
  if (await db.user.findUnique({ where: { email: d.email } })) return formError("Please check the highlighted fields.", { email: "An account already uses this email" });
  const created = await db.user.create({ data: { ...d, passwordHash: await hashPassword(password) } });
  await db.auditLog.create(audit(user.id, "staff.create", "User", created.id, d.email));
  return { ok: true, message: "Staff account created. Share the password privately and ask them to change it." };
}
export async function updateStaff(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("staff.manage");
  const role = await db.role.findUnique({ where: { id: String(form.get("roleId")) }, include: { permissions: true } });
  const isActive = form.get("isActive") === "on";
  const target = await db.user.findFirst({ where: { id, roleId: { not: null } } });
  if (!role || !target) return formError("Choose a role from the list.");
  if ((!isActive || !role.permissions.some((p) => p.key === "staff.manage")) && !(await ownersLeft(id))) return formError("At least one active person must be able to manage staff.");
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id }, data: { roleId: role.id, isActive } });
    if (!isActive) await tx.session.deleteMany({ where: { userId: id } });
    await tx.auditLog.create(audit(user.id, "staff.update", "User", id, `${target.email}: ${role.name}, ${isActive ? "active" : "deactivated"}`));
  });
  return { ok: true, message: "Saved." };
}
export async function saveRole(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("staff.manage");
  const role = await db.role.findUnique({ where: { id } });
  if (!role) return formError("Role not found.");
  if (role.key === "owner") return formError("The owner role always has every permission.");
  const keys = form.getAll("permissions").map(String).filter((k): k is Permission => Object.hasOwn(PERMISSIONS, k));
  const staffManagersElsewhere = await db.user.count({ where: { isActive: true, roleId: { not: id }, role: { permissions: { some: { key: "staff.manage" } } } } });
  if (!keys.includes("staff.manage") && !staffManagersElsewhere) return formError("At least one active person must be able to manage staff.");
  await db.$transaction([db.role.update({ where: { id }, data: { permissions: { set: keys.map((key) => ({ key })) } } }), db.auditLog.create(audit(user.id, "role.update", "Role", id, `${role.name}: ${keys.join(", ")}`))]);
  return { ok: true, message: "Permissions saved." };
}

/** Creates a one-hour, single-use link. Staff send it to the person after checking who they are. */
export async function createResetLink(userId: string): Promise<FormResult> {
  const user = await requireStaff("staff.manage");
  const target = await db.user.findUnique({ where: { id: userId } });
  if (!target?.isActive) return formError("This account is not active.");
  const token = resetToken(target);
  if (!token) return formError("Set AUTH_SECRET on the server to use reset links.");
  await db.auditLog.create(audit(user.id, "auth.reset_link", "User", userId, target.email));
  return { ok: true, message: `${SITE_URL}/reset-password#${token}` };
}

export async function retryEvent(id: string): Promise<FormResult> {
  const user = await requireStaff("audit.view");
  const hit = await db.integrationEvent.updateMany({ where: { id, direction: "out", status: { in: ["FAILED", "DEAD", "SKIPPED"] } }, data: { status: "PENDING", attempts: 0, nextAttemptAt: new Date() } });
  if (!hit.count) return formError("This event cannot be retried.");
  await db.auditLog.create(audit(user.id, "integration.retry", "IntegrationEvent", id, ""));
  return { ok: true, message: "Queued." };
}
