import { randomBytes } from "node:crypto";
import { sameOrigin } from "@/lib/api";
import { keySecret, mockAllowed, sign } from "@/lib/payments";

/** Sandbox only: plays the part of the gateway and returns a signed result. */
export async function POST(req: Request) {
  if (!mockAllowed() || !sameOrigin(req)) return new Response("Not found", { status: 404 });
  const { orderId } = await req.json().catch(() => ({}));
  if (typeof orderId !== "string" || !orderId.startsWith("order_mock_")) return Response.json({ message: "Invalid order" }, { status: 400 });
  const paymentId = `pay_mock_${randomBytes(9).toString("hex")}`;
  return Response.json({ orderId, paymentId, signature: sign(`${orderId}|${paymentId}`, keySecret()) });
}
