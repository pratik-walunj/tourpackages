// Builds and serves the production site against the test database. Started by Playwright.
import { execSync, spawn } from "node:child_process";
import { PORT, TEST_ENV } from "../tests/support/env.mjs";

const env = { ...process.env, ...TEST_ENV };
execSync("node scripts/test-db.mjs", { stdio: "inherit" });
execSync("npx next build", { env, stdio: "inherit" });
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env, stdio: "inherit" });
server.on("exit", (code) => process.exit(code ?? 0));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => server.kill());
