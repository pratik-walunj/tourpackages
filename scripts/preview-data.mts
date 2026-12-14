/**
 * Writes prisma/preview.tar.gz, the content used when the site is deployed without a database.
 * It is made from the starting content only, in a scratch database, so it never holds accounts, customers or bookings.
 * Run again after changing the schema or the starting content: npm run preview:data
 */
import "dotenv/config";
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const PRIVATE = ["User", "Session", "Customer", "Booking", "Payment", "Enquiry", "Quotation", "AuditLog"];
const url = new URL(process.env.DATABASE_URL!);
const admin = new URL(url);
admin.pathname = "/postgres";
url.pathname = "/tourplatform_preview_scratch";
const name = url.pathname.slice(1);
const run = async (...sql: string[]) => {
  const c = new pg.Client({ connectionString: admin.href });
  await c.connect();
  for (const s of sql) await c.query(s);
  await c.end();
};
await run(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`, `CREATE DATABASE "${name}"`);
try {
  const env = { ...process.env, DATABASE_URL: url.href, SEED_ADMIN_EMAIL: "", SEED_ADMIN_PASSWORD: "" };
  execSync("npx prisma migrate deploy", { env, stdio: "pipe" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });

  const source = new pg.Client({ connectionString: url.href });
  await source.connect();
  const target = new PGlite();
  for (const d of readdirSync("prisma/migrations", { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort()) await target.exec(readFileSync(`prisma/migrations/${d}/migration.sql`, "utf8"));
  await target.exec("SET session_replication_role = replica"); // load tables in any order
  const { rows: tables } = await source.query<{ t: string }>(`SELECT tablename AS t FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations' ORDER BY 1`);
  for (const { t } of tables) {
    const { rows } = await source.query<{ n: number; j: string }>(`SELECT count(*)::int AS n, coalesce(json_agg(x), '[]')::text AS j FROM "${t}" x`);
    if (PRIVATE.includes(t) && rows[0].n) throw new Error(`${t} should be empty but has ${rows[0].n} rows`);
    if (rows[0].n) await target.query(`INSERT INTO "${t}" SELECT * FROM json_populate_recordset(null::"${t}", $1::json)`, [rows[0].j]);
    const copied = (await target.query<{ n: number }>(`SELECT count(*)::int AS n FROM "${t}"`)).rows[0].n;
    if (copied !== rows[0].n) throw new Error(`${t}: ${copied} of ${rows[0].n} rows copied`);
  }
  await source.end();
  for (const sql of ["SET session_replication_role = DEFAULT", "VACUUM ANALYZE", "CHECKPOINT"]) await target.exec(sql);
  const out = Buffer.from(await (await target.dumpDataDir("gzip")).arrayBuffer());
  await target.close();
  writeFileSync("prisma/preview.tar.gz", out);
  console.log(`prisma/preview.tar.gz: ${(out.length / 1e6).toFixed(1)} MB, ${tables.length} tables`);
} finally {
  await run(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
}
