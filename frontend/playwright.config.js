import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:5189";
if (!["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname))
  throw new Error("Run browser tests on a local fixture server.");
export default defineConfig({
  testDir: "./e2e",
  timeout: 100000,
  expect: { timeout: 10000 },
  workers: 1,
  use: {
    baseURL,
    actionTimeout: 10000,
    launchOptions: { executablePath: process.env.TEST_BROWSER_PATH },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev -- --host 127.0.0.1 --port 5189 --strictPort",
        url: baseURL,
        env: { VITE_API_URL: "http://127.0.0.1:5098/api" },
        reuseExistingServer: false,
      },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 5"] } },
  ],
});
