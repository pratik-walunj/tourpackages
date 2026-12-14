import "server-only";
import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/payments/signature";

const VALID_FOR = 60 * 60 * 1000;
/** Signing includes the current password hash, so a link stops working as soon as the password changes. */
const mac = (userId: string, expires: number, passwordHash: string, secret: string) => createHmac("sha256", secret).update(`reset|${userId}|${expires}|${passwordHash}`).digest("base64url");

export function resetToken(user: { id: string; passwordHash: string }) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;
  const expires = Date.now() + VALID_FOR;
  return `${user.id}.${expires}.${mac(user.id, expires, user.passwordHash, secret)}`;
}
export const resetUserId = (token: string) => token.split(".")[0];
export function checkResetToken(token: string, user: { id: string; passwordHash: string }) {
  const secret = process.env.AUTH_SECRET;
  const [id, expires, given] = token.split(".");
  return !!secret && !!given && id === user.id && Number(expires) > Date.now() && safeEqual(mac(id, Number(expires), user.passwordHash, secret), given);
}
