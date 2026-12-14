// Project-local PostgreSQL for development. Data lives in .pgdata (git-ignored).
// It is independent of any PostgreSQL service installed on this machine.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";

const port = Number(process.env.DEV_DB_PORT ?? 54329);
const databaseDir = path.resolve(".pgdata");
const pg = new EmbeddedPostgres({
  databaseDir, port, user: "postgres", password: "postgres", persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: () => {}, onError: (e) => console.error(String(e)),
});
if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
const reachable = () => new Promise((done) => {
  const s = net.connect({ port, host: "127.0.0.1" });
  s.once("connect", () => { s.destroy(); done(true); });
  s.once("error", () => done(false));
});
// If another program holds the port for a moment, PostgreSQL listens on only one local address and the site
// fails now and then. Start again until both work.
for (let i = 1; ; i++) {
  await pg.start();
  if (await reachable()) break;
  if (i === 5) { console.error(`Another program is using port ${port} on 127.0.0.1. The database is running, but pages may fail at times.`); break; }
  await pg.stop();
  await new Promise((r) => setTimeout(r, 3000));
}
pg.process?.once("close", () => process.exit(0)); // do not linger after the database is stopped elsewhere
for (const name of ["tourplatform"]) {
  try { await pg.createDatabase(name); } catch { /* already exists */ }
}
console.log(`Dev PostgreSQL ready on port ${port}`);
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
