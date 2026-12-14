// Recreates and seeds the test database. Refuses to touch any database whose name does not end in _test.
import { execSync } from "node:child_process";
import pg from "pg";
import { ADMIN_DATABASE_URL, TEST_ENV } from "../tests/support/env.mjs";

const name = new URL(TEST_ENV.DATABASE_URL).pathname.slice(1);
if (!/^\w+_test$/.test(name)) throw new Error(`Refusing to recreate ${name}`);
const admin = new pg.Client({ connectionString: ADMIN_DATABASE_URL });
await admin.connect();
await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
await admin.query(`CREATE DATABASE "${name}"`);
await admin.end();
const env = { ...process.env, ...TEST_ENV };
execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
