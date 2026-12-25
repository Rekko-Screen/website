import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : 2,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
    // The 3D scene has its own test: everything else runs on the flat version, which is much faster.
    launchOptions: { args: ["--disable-3d-apis"], executablePath: process.env.CHROMIUM || undefined },
  },
  webServer: { command: "npm run preview -- --port 4173 --strictPort", url: "http://localhost:4173" },
});
