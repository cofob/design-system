import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4321);
const baseURL = `http://127.0.0.1:${port}`;

// CI tests the static build that is deployed. Local runs keep the dev server, so they need no build.
const server = process.env.PLAYWRIGHT_SERVER ?? (process.env.CI ? "preview" : "dev");
const serverCommands: Record<string, string> = {
  dev: `ASTRO_DEV_BACKGROUND=0 npm run dev --workspace @cofob/design-system-showroom -- --host 127.0.0.1 --port ${port} --ignore-lock`,
  preview: `npm run preview --workspace @cofob/design-system-showroom -- --host 127.0.0.1 --port ${port}`,
};
const serverCommand = serverCommands[server];
if (!serverCommand) throw new Error(`Unknown PLAYWRIGHT_SERVER "${server}". Use "dev" or "preview".`);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? "100%" : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    // Tracing every test is slow. CI records a trace only when it retries a failed test.
    trace: process.env.CI ? "on-first-retry" : "retain-on-failure",
  },
  expect: {
    toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.01 },
  },
  projects: [
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", grepInvert: /@desktop-only/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: serverCommand,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
