import "server-only";
import { randomBytes } from "node:crypto";

export { safeEqual, sign, verifyCheckoutSignature, verifyWebhookSignature } from "./signature";

export type GatewayPayment = { id: string; orderId: string; amountPaise: number; currency: string; status: string };
export interface PaymentProvider {
  name: "razorpay" | "mock";
  publicKey: string;
  createOrder(amountPaise: number, receipt: string): Promise<{ id: string }>;
  /** Server-to-server lookup. Never trust amounts or status sent by the browser. */
  getPayment(paymentId: string, orderId: string, expectedPaise: number): Promise<GatewayPayment>;
}

function razorpay(keyId: string, secret: string): PaymentProvider {
  const call = async (path: string, init?: RequestInit) => {
    const res = await fetch(`https://api.razorpay.com/v1${path}`, {
      ...init, signal: AbortSignal.timeout(15_000),
      headers: { "Content-Type": "application/json", Authorization: `Basic ${Buffer.from(`${keyId}:${secret}`).toString("base64")}` },
    });
    if (!res.ok) throw new Error(`Razorpay responded with HTTP ${res.status}`);
    return res.json();
  };
  return {
    name: "razorpay", publicKey: keyId,
    createOrder: (amount, receipt) => call("/orders", { method: "POST", body: JSON.stringify({ amount, currency: "INR", receipt }) }),
    async getPayment(id) {
      const p = await call(`/payments/${encodeURIComponent(id)}`);
      return { id: p.id, orderId: p.order_id, amountPaise: p.amount, currency: p.currency, status: p.status };
    },
  };
}

/** Local sandbox. Uses the same signature and settlement code as the real gateway. */
const mock: PaymentProvider = {
  name: "mock", publicKey: "mock",
  createOrder: async () => ({ id: `order_mock_${randomBytes(9).toString("hex")}` }),
  getPayment: async (id, orderId, amountPaise) => ({ id, orderId, amountPaise, currency: "INR", status: "captured" }),
};

export const keySecret = () => process.env.RAZORPAY_KEY_SECRET ?? "";
export const mockAllowed = () => process.env.PAYMENTS_PROVIDER === "mock" && !!keySecret() && (process.env.NODE_ENV !== "production" || process.env.ALLOW_MOCK_PAYMENTS === "true");

export function paymentProvider(): PaymentProvider | null {
  if (process.env.PAYMENTS_PROVIDER === "razorpay" && process.env.RAZORPAY_KEY_ID && keySecret()) return razorpay(process.env.RAZORPAY_KEY_ID, keySecret());
  return mockAllowed() ? mock : null;
}
