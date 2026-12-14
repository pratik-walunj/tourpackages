import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as { db?: PrismaClient };

function create() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. On your computer, copy .env.example to .env. On a host such as Vercel, add it to the project's environment variables and deploy again (see docs/DEPLOYMENT.md).");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: Number(process.env.DATABASE_POOL_MAX ?? 10) }) });
}

export const db = globalForDb.db ?? create();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;
