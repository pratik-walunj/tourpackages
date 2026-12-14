"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { accessCookie } from "@/features/bookings/access";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { checkResetToken, resetUserId } from "@/lib/auth/reset";
import { createSession, destroySession, getUser, requireCustomer } from "@/lib/auth/session";
import { enqueueCrm } from "@/lib/crm";
import { db } from "@/lib/db";
import { formError, invalid, safeNext, type FormResult } from "@/lib/form";
import { safeEqual } from "@/lib/payments/signature";
import { PREVIEW } from "@/lib/preview";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { email, fullName, phone } from "@/lib/validation/common";

const password = z.string().min(10, "Use at least 10 characters").max(128, "Use 128 characters or fewer");
const entries = (f: FormData) => Object.fromEntries(f) as Record<string, string>;

async function mergeWishlist(userId: string, raw: unknown) {
  const ids = String(raw ?? "").split(",").filter((x) => /^[a-z0-9]{10,40}$/.test(x)).slice(0, 50);
  if (!ids.length) return;
  const found = await db.tourPackage.findMany({ where: { id: { in: ids }, status: "PUBLISHED" }, select: { id: true } });
  await db.wishlist.createMany({ data: found.map((p) => ({ userId, packageId: p.id })), skipDuplicates: true });
}

export async function login(form: FormData): Promise<FormResult> {
  if (PREVIEW) return formError("Accounts are not available on this preview website yet.");
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password").max(128) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { email: address, password: secret } = parsed.data;
  const allowed = (await rateLimit("login-ip", await clientIp(), 30, 900)) && (await rateLimit("login-email", address, 8, 900));
  if (!allowed) return formError("Too many attempts. Please wait 15 minutes and try again.");
  const user = await db.user.findUnique({ where: { email: address } });
  const ok = await verifyPassword(secret, user?.passwordHash);
  if (!ok || !user?.isActive) return formError("The email or password is not correct.");
  await createSession(user.id, !!user.roleId);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  if (user.roleId) {
    await db.auditLog.create({ data: { userId: user.id, action: "auth.login", entity: "User", entityId: user.id, summary: "Staff sign-in" } });
    return { ok: true, redirect: safeNext(form.get("next"), "/admin").startsWith("/admin") ? safeNext(form.get("next"), "/admin") : "/admin" };
  }
  await mergeWishlist(user.id, form.get("saved"));
  return { ok: true, redirect: safeNext(form.get("next"), "/account") };
}

export async function register(form: FormData): Promise<FormResult> {
  if (PREVIEW) return formError("Accounts are not available on this preview website yet.");
  const parsed = z.object({ name: fullName, email, phone, password }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await rateLimit("register", await clientIp(), 5, 3600))) return formError("Too many accounts were created from this connection. Please try again later.");
  const d = parsed.data;
  if (await db.user.findUnique({ where: { email: d.email }, select: { id: true } })) return formError("An account already uses this email.", { email: "Sign in instead, or use another email" });
  const passwordHash = await hashPassword(d.password);
  const user = await db.$transaction(async (tx) => {
    const row = await tx.user.create({ data: { email: d.email, name: d.name, passwordHash, customer: { create: { name: d.name, email: d.email, phone: d.phone } } } });
    await enqueueCrm(tx, "customer.registered", row.id, { name: d.name, email: d.email, phone: d.phone });
    return row;
  });
  // Past guest enquiries and bookings are not attached by email or phone, because neither is verified here.
  await mergeWishlist(user.id, form.get("saved"));
  await createSession(user.id, false);
  return { ok: true, redirect: safeNext(form.get("next"), "/account") };
}

export async function logout(): Promise<FormResult> {
  await destroySession();
  return { ok: true, redirect: "/" };
}

export async function updateProfile(form: FormData): Promise<FormResult> {
  const user = await requireCustomer("/account/profile");
  const parsed = z.object({ name: fullName, phone, city: z.string().trim().max(60) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  await db.$transaction([db.customer.update({ where: { id: user.customer.id }, data: parsed.data }), db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } })]);
  return { ok: true, message: "Profile saved." };
}

export async function updatePreferences(form: FormData): Promise<FormResult> {
  const user = await requireCustomer("/account/profile");
  const t = z.string().trim().max(120);
  const parsed = z.object({ interests: z.array(z.string().max(30)).max(25), hotel: t, budget: t, meal: t, notes: z.string().trim().max(500) }).safeParse({ ...entries(form), interests: form.getAll("interests") });
  if (!parsed.success) return invalid(parsed.error);
  await db.customer.update({ where: { id: user.customer.id }, data: { preferences: parsed.data } });
  return { ok: true, message: "Preferences saved." };
}

export async function changePassword(form: FormData): Promise<FormResult> {
  const user = await getUser();
  if (!user) return { ok: false, redirect: "/login" };
  const parsed = z.object({ current: z.string().min(1, "Enter your current password"), password: user.role ? password.min(12, "Use at least 12 characters") : password }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await rateLimit("password", user.id, 5, 900))) return formError("Too many attempts. Please try again later.");
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(parsed.data.current, row.passwordHash))) return formError("Please check the highlighted fields.", { current: "This is not your current password" });
  await setPassword(user.id, parsed.data.password);
  await createSession(user.id, !!user.role);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}
/** Also signs out every device. */
async function setPassword(userId: string, value: string) {
  const passwordHash = await hashPassword(value);
  await db.$transaction([db.user.update({ where: { id: userId }, data: { passwordHash } }), db.session.deleteMany({ where: { userId } })]);
}

/** Uses a one-hour, single-use link made by staff. */
export async function resetPassword(form: FormData): Promise<FormResult> {
  if (!(await rateLimit("reset", await clientIp(), 10, 900))) return formError("Too many attempts. Please try again later.");
  const token = String(form.get("token") ?? "").slice(0, 300);
  const user = await db.user.findUnique({ where: { id: resetUserId(token) } });
  if (!user?.isActive || !checkResetToken(token, user)) return formError("This link has expired or has already been used. Please ask us for a new one.");
  const parsed = z.object({ password: user.roleId ? password.min(12, "Use at least 12 characters") : password }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  await setPassword(user.id, parsed.data.password);
  return { ok: true, redirect: "/login" };
}

export async function addTraveller(form: FormData): Promise<FormResult> {
  const user = await requireCustomer("/account/travellers");
  const parsed = z.object({ fullName, age: z.coerce.number({ error: "Enter an age" }).int().min(0).max(110, "Check this age") }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  if ((await db.traveller.count({ where: { customerId: user.customer.id } })) >= 30) return formError("You can save up to 30 travellers.");
  await db.traveller.create({ data: { ...parsed.data, customerId: user.customer.id } });
  return { ok: true, message: "Traveller saved." };
}
export async function removeTraveller(id: string): Promise<FormResult> {
  const user = await requireCustomer("/account/travellers");
  await db.traveller.deleteMany({ where: { id: String(id), customerId: user.customer.id } });
  return { ok: true };
}

export async function createSupport(form: FormData): Promise<FormResult> {
  const user = await requireCustomer("/account/support");
  const parsed = z.object({ subject: z.string().trim().min(3, "Add a short subject").max(120), message: z.string().trim().min(10, "Please add a few more details").max(2000) }).safeParse(entries(form));
  if (!parsed.success) return invalid(parsed.error);
  if (!(await rateLimit("support", user.id, 10, 3600))) return formError("Too many requests. Please try again later.");
  await db.supportRequest.create({ data: { ...parsed.data, customerId: user.customer.id } });
  return { ok: true, message: "Your request has been sent. Replies appear on this page." };
}

/** Attaches a guest booking to the account. Needs the private link cookie, so it proves access. */
export async function claimBooking(reference: string): Promise<FormResult> {
  const user = await requireCustomer(`/booking/${reference}`);
  const b = await db.booking.findUnique({ where: { reference: String(reference) } });
  const token = (await cookies()).get(accessCookie(String(reference)))?.value;
  if (!b || !token || !safeEqual(token, b.accessToken)) return formError("Booking not found.");
  const hit = await db.booking.updateMany({ where: { id: b.id, customerId: null }, data: { customerId: user.customer.id } });
  revalidatePath(`/booking/${reference}`);
  return hit.count ? { ok: true, message: "Added to your account." } : formError("This booking already belongs to an account.");
}
