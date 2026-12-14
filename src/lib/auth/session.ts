import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Permission } from "./permissions";

const COOKIE = "session";
const DAYS = 14;
const STAFF_HOURS = 12;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createSession(userId: string, isStaff: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + (isStaff ? STAFF_HOURS * 3_600_000 : DAYS * 86_400_000));
  await db.session.create({ data: { id: sha(token), userId, expiresAt } });
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha(token) } });
  jar.delete(COOKIE);
}

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({
    where: { id: sha(token) },
    select: { expiresAt: true, user: { select: { id: true, name: true, email: true, isActive: true, role: { select: { key: true, name: true, permissions: { select: { key: true } } } }, customer: true } } },
  });
  if (!s || s.expiresAt < new Date() || !s.user.isActive) return null;
  return { id: s.user.id, name: s.user.name, email: s.user.email, customer: s.user.customer, role: s.user.role?.name ?? null, permissions: new Set(s.user.role?.permissions.map((p) => p.key as Permission)) };
});
export type SessionUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireCustomer(next = "/account") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!user.customer) redirect("/admin"); // staff accounts have no customer area
  return { ...user, customer: user.customer };
}

export async function requireStaff(permission?: Permission) {
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.role) notFound();
  if (permission && !user.permissions.has(permission)) notFound();
  return user;
}
