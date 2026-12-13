import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.js",
  workers: 1,
  use: { browserName: "chromium", trace: "retain-on-failure" },
  reporter: "list",
});
