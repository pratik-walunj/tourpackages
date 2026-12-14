import { createHmac, timingSafeEqual } from "node:crypto";

export const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("hex");

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Razorpay checkout signature: HMAC-SHA256(order_id|payment_id, key_secret) */
export const verifyCheckoutSignature = (orderId: string, paymentId: string, signature: string, secret: string) =>
  !!secret && safeEqual(sign(`${orderId}|${paymentId}`, secret), signature);

/** Razorpay webhook signature: HMAC-SHA256(raw body, webhook_secret) */
export const verifyWebhookSignature = (rawBody: string, signature: string, secret: string) =>
  !!secret && safeEqual(sign(rawBody, secret), signature);
