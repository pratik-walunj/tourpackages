import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./tests/support/env.mjs";

export default defineConfig({
  testDir: "tests/e2e", timeout: 60_000, workers: 2, retries: 0, reporter: [["list"], ["json", { outputFile: "test-results/e2e.json" }]],
  expect: { timeout: 10_000 },
  use: { baseURL: BASE_URL, trace: "retain-on-failure", ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  webServer: { command: "node scripts/e2e-server.mjs", url: `${BASE_URL}/api/health`, timeout: 600_000, reuseExistingServer: !process.env.CI },
});
