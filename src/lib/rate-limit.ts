import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { PREVIEW } from "@/lib/preview";

/** Fixed-window limiter stored in PostgreSQL, so it works across several app instances. */
export async function rateLimit(name: string, id: string, limit: number, windowSeconds: number): Promise<boolean> {
  if (PREVIEW) return true; // nothing can be stored, and no form is accepted
  const key = createHash("sha256").update(`${name}:${id}`).digest("hex");
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "expiresAt") VALUES (${key}, 1, timezone('utc', now()) + make_interval(secs => ${windowSeconds}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."expiresAt" < timezone('utc', now()) THEN 1 ELSE "RateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimit"."expiresAt" < timezone('utc', now()) THEN EXCLUDED."expiresAt" ELSE "RateLimit"."expiresAt" END
    RETURNING "count"`;
  return rows[0].count <= limit;
}

/**
 * Client address as reported by the hosting proxy. The proxy must overwrite
 * x-forwarded-for, otherwise clients can spoof it (see docs/DEPLOYMENT.md).
 */
export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}
