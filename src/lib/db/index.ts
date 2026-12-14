import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { PrismaClient } from "@/generated/prisma/client";
import { PREVIEW } from "@/lib/preview";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

/** Sample content held in memory. See src/lib/preview.ts and scripts/preview-data.mts. */
function preview() {
  const file = readFileSync(path.join(process.cwd(), "prisma", "preview.tar.gz"));
  const pg = new PGlite({ loadDataDir: new Blob([new Uint8Array(file)], { type: "application/x-gzip" }) });
  // Queued before any other query, so a forgotten write fails loudly instead of being lost.
  pg.exec("SET default_transaction_read_only = on").catch((e) => console.error("preview database", e));
  return new PrismaClient({ adapter: new PrismaPGlite(pg) });
}

function create() {
  if (PREVIEW) return preview();
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. On your computer, copy .env.example to .env (see README.md).");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: Number(process.env.DATABASE_POOL_MAX ?? 10) }) });
}

export const db = globalForDb.db ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
