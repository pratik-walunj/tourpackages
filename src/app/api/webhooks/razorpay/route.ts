import { settlePayment } from "@/features/bookings/service";
import { db } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/payments";

/** Configure in Razorpay for: payment.captured, payment.failed, refund.processed */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") ?? "", process.env.RAZORPAY_WEBHOOK_SECRET ?? ""))
    return Response.json({ message: "Invalid signature" }, { status: 400 });
  const event = JSON.parse(raw);
  const payment = event.payload?.payment?.entity;
  const refund = event.payload?.refund?.entity;
  const idempotencyKey = `razorpay:${req.headers.get("x-razorpay-event-id") ?? `${event.event}:${refund?.id ?? payment?.id}`}`;
  const log = await db.integrationEvent.upsert({
    where: { idempotencyKey }, update: {},
    create: { direction: "in", provider: "razorpay", type: String(event.event), idempotencyKey, payload: { orderId: payment?.order_id ?? null, paymentId: payment?.id ?? null, refundId: refund?.id ?? null, amount: refund?.amount ?? payment?.amount ?? null } },
  });
  if (log.status === "SENT") return Response.json({ ok: true, duplicate: true });

  if (event.event === "payment.captured" && payment?.order_id) {
    await settlePayment({ orderId: payment.order_id, paymentId: payment.id, amountPaise: payment.amount, currency: payment.currency });
  } else if (event.event === "payment.failed" && payment?.order_id) {
    // The order stays open: the customer may retry with another method.
    await db.payment.updateMany({ where: { providerOrderId: payment.order_id, status: "CREATED" }, data: { failureReason: String(payment.error_description ?? "Payment failed").slice(0, 300) } });
  } else if (event.event === "refund.processed" && refund) {
    await db.refund.updateMany({ where: { providerRefundId: refund.id }, data: { status: "PROCESSED" } });
  }
  await db.integrationEvent.update({ where: { id: log.id }, data: { status: "SENT", sentAt: new Date() } });
  return Response.json({ ok: true });
}
