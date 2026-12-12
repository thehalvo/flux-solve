import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.ts",
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 20000,
  use: {
    browserName: "firefox",
    headless: true,
    actionTimeout: 6000,
    trace: "off",
    screenshot: "only-on-failure",
  },
});
