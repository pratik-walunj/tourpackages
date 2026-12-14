import "server-only";
import { createHmac } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * Travel CRM integration: a transactional outbox plus a pluggable adapter.
 * No CRM contract is assumed. When real API documentation is available, add an
 * adapter that maps these events to that CRM and select it with CRM_PROVIDER.
 */
export type CrmEventType =
  | "enquiry.created" | "enquiry.repeated" | "customer.registered" | "quotation.sent" | "quotation.accepted"
  | "booking.requested" | "booking.status_changed" | "payment.captured" | "payment.refunded";

export interface CrmAdapter {
  name: string;
  /** Throw to trigger a retry. The idempotency key is stable across retries. */
  deliver(event: { type: string; idempotencyKey: string; payload: unknown; createdAt: Date }): Promise<void>;
}

const webhookAdapter: CrmAdapter = {
  name: "webhook",
  async deliver(event) {
    const url = process.env.CRM_WEBHOOK_URL, secret = process.env.CRM_WEBHOOK_SECRET;
    if (!url || !secret) throw new Error("CRM_WEBHOOK_URL and CRM_WEBHOOK_SECRET are required");
    const body = JSON.stringify({ id: event.idempotencyKey, type: event.type, createdAt: event.createdAt, data: event.payload });
    const res = await fetch(url, {
      method: "POST", body, signal: AbortSignal.timeout(10_000), redirect: "error",
      headers: { "Content-Type": "application/json", "Idempotency-Key": event.idempotencyKey, "X-Signature-SHA256": createHmac("sha256", secret).update(body).digest("hex") },
    });
    if (!res.ok) throw new Error(`CRM responded with HTTP ${res.status}`);
  },
};

const adapters: Record<string, CrmAdapter> = { webhook: webhookAdapter };
export const crmAdapter = () => adapters[process.env.CRM_PROVIDER ?? "none"] as CrmAdapter | undefined;

/** Call inside the same transaction as the change it describes. */
export async function enqueueCrm(tx: Prisma.TransactionClient, type: CrmEventType, idempotencyKey: string, payload: Prisma.InputJsonValue) {
  const adapter = crmAdapter();
  await tx.integrationEvent.createMany({
    data: [{ provider: adapter?.name ?? "none", type, idempotencyKey: `${type}:${idempotencyKey}`, payload, status: adapter ? "PENDING" : "SKIPPED" }],
    skipDuplicates: true,
  });
}

const MAX_ATTEMPTS = 8;
/** Delivers due events. Safe to run concurrently: each event is claimed by a guarded update. */
export async function processCrmOutbox(limit = 25) {
  const adapter = crmAdapter();
  if (!adapter) return { sent: 0, failed: 0 };
  const due = await db.integrationEvent.findMany({ where: { direction: "out", status: { in: ["PENDING", "FAILED"] }, nextAttemptAt: { lte: new Date() } }, orderBy: { createdAt: "asc" }, take: limit });
  let sent = 0, failed = 0;
  for (const e of due) {
    const claim = await db.integrationEvent.updateMany({ where: { id: e.id, attempts: e.attempts, status: e.status }, data: { attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + 60_000) } });
    if (!claim.count) continue;
    const attempt = e.attempts + 1;
    try {
      await adapter.deliver(e);
      await db.integrationEvent.update({ where: { id: e.id }, data: { status: "SENT", sentAt: new Date(), lastError: null, provider: adapter.name } });
      sent++;
    } catch (error) {
      await db.integrationEvent.update({
        where: { id: e.id },
        data: { status: attempt >= MAX_ATTEMPTS ? "DEAD" : "FAILED", lastError: String(error).slice(0, 500), nextAttemptAt: new Date(Date.now() + Math.min(2 ** attempt * 30_000, 6 * 3_600_000)) },
      });
      failed++;
    }
  }
  return { sent, failed };
}
