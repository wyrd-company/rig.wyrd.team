// The navigation spike's suite. Run with:
//   pnpm test:spike                 Chromium, script on and script off
//   SPIKE_ALL_BROWSERS=1 pnpm test:spike   adds Firefox and WebKit
// It builds the spike into node_modules/.navspike/dist from a copy that
// leaves out the proof, and serves it the way the intended static host does.
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.SPIKE_PORT ?? 4392);
const all = process.env.SPIKE_ALL_BROWSERS === "1";
const desk = { viewport: { width: 1280, height: 720 } };

export default defineConfig({
  testDir: ".",
  // The spike's own specs, in tests/ itself; the site's are in tests/site/.
  testMatch: /tests\/[^/]+\.spec\.ts$/,
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  reporter: [["list"], ["json", { outputFile: "results/last-run.json" }]],
  outputDir: "../node_modules/.navspike/artifacts",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    command: `node tests/build.mjs && node tests/serve.mjs node_modules/.navspike/dist ${PORT}`,
    cwd: "..",
    url: `http://127.0.0.1:${PORT}/spike/`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: "ignore",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...desk }, testIgnore: /(script-off|\/site\/)/ },
    { name: "chromium-script-off", use: { ...devices["Desktop Chrome"], ...desk, javaScriptEnabled: false }, testMatch: /tests\/script-off\.spec\.ts$/ },
    ...(all
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"], ...desk }, testIgnore: /(script-off|\/site\/)/ },
          { name: "firefox-script-off", use: { ...devices["Desktop Firefox"], ...desk, javaScriptEnabled: false }, testMatch: /tests\/script-off\.spec\.ts$/ },
          { name: "webkit", use: { ...devices["Desktop Safari"], ...desk }, testIgnore: /(script-off|\/site\/)/ },
          { name: "webkit-script-off", use: { ...devices["Desktop Safari"], ...desk, javaScriptEnabled: false }, testMatch: /tests\/script-off\.spec\.ts$/ },
        ]
      : []),
  ],
});
