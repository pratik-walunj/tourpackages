// Runs before `npm run dev`. Starts the project database in the background if it is not already running.
import "dotenv/config";
import { spawn } from "node:child_process";
import { openSync, readFileSync } from "node:fs";
import net from "node:net";

const port = Number(process.env.DEV_DB_PORT ?? 54329);
const LOG = "db-dev.log";
// Another program can hold the port on one local address, so the database may listen only on the other.
const tryHost = (host) => new Promise((done) => {
  const s = net.connect({ port, host });
  s.once("connect", () => { s.destroy(); done(true); });
  s.once("error", () => done(false));
});
const open = async () => (await Promise.all(["127.0.0.1", "::1"].map(tryHost))).some(Boolean);

let url;
try { url = new URL(process.env.DATABASE_URL ?? ""); } catch { /* the app reports a missing address itself */ }
const usesProjectDb = url && ["localhost", "127.0.0.1"].includes(url.hostname) && Number(url.port) === port;

if (usesProjectDb && !(await open())) {
  console.log("Starting the local database...");
  const log = openSync(LOG, "w");
  const child = spawn(process.execPath, ["scripts/db-dev.mjs"], { detached: true, windowsHide: true, stdio: ["ignore", log, log] });
  let ended = false;
  child.once("exit", () => { ended = true; });
  child.unref();
  const ready = () => readFileSync(LOG, "utf8").includes("ready on port");
  for (let i = 0; i < 120 && !ended && !ready(); i++) await new Promise((r) => setTimeout(r, 500));
  if (!ready()) { console.error(`The local database did not start. See ${LOG}.\n${readFileSync(LOG, "utf8").slice(-1500)}`); process.exit(1); }
  console.log("Local database ready.");
}
process.exit(0);
