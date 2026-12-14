import path from "node:path";
import { defineConfig } from "vitest/config";
import { TEST_ENV } from "./tests/support/env.mjs";

const alias = { "@": path.resolve("src"), "server-only": path.resolve("tests/support/empty.ts") };
export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      { resolve: { alias }, test: { name: "integration", include: ["tests/integration/**/*.test.ts"], env: TEST_ENV, fileParallelism: false, testTimeout: 30_000 } },
    ],
  },
});
