import { z } from "zod";
import { settlePayment } from "@/features/bookings/service";
import { sameOrigin } from "@/lib/api";
import { db } from "@/lib/db";
import { keySecret, paymentProvider, verifyCheckoutSignature } from "@/lib/payments";

const body = z.object({ orderId: z.string().max(60), paymentId: z.string().max(60), signature: z.string().max(200) });

/** Checkout callback. The browser only passes identifiers; status and amount come from the gateway. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ message: "Forbidden" }, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  const provider = paymentProvider();
  if (!parsed.success || !provider) return Response.json({ message: "Invalid request" }, { status: 400 });
  const { orderId, paymentId, signature } = parsed.data;
  if (!verifyCheckoutSignature(orderId, paymentId, signature, keySecret())) return Response.json({ message: "Payment signature is not valid" }, { status: 400 });
  const payment = await db.payment.findUnique({ where: { providerOrderId: orderId } });
  if (!payment || payment.provider !== provider.name) return Response.json({ message: "Unknown order" }, { status: 404 });
  const g = await provider.getPayment(paymentId, orderId, payment.amountInr * 100);
  if (g.orderId !== orderId) return Response.json({ message: "Payment does not belong to this order" }, { status: 400 });
  if (g.status !== "captured") return Response.json({ result: "pending" }); // the webhook will settle it
  return Response.json({ result: await settlePayment({ orderId, paymentId, amountPaise: g.amountPaise, currency: g.currency }) });
}
