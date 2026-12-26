// The site's suite: the navigator and the real frames stage together, the
// frames every address gets, what a visit costs, the build and one marker.
//   pnpm test                      Chromium: phone, desk and script off
//   RIG_ALL_BROWSERS=1 pnpm test   adds Firefox and WebKit, where they start
// It builds the production site with `scripts/build.mjs` into
// node_modules/.rigsite/dist and serves it compressed, as the host does.
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.RIG_PORT ?? 4393);
const all = process.env.RIG_ALL_BROWSERS === "1";
// A phone's screen is its own. With the desktop's 1920 pixels left in, Chromium
// first chooses pictures for that width and asks for the desk's.
const phone = { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1280, height: 800 } };
const browsers = [
  { name: "chromium", device: devices["Desktop Chrome"] },
  ...(all ? [{ name: "firefox", device: devices["Desktop Firefox"] }, { name: "webkit", device: devices["Desktop Safari"] }] : []),
];

export default defineConfig({
  testDir: "site",
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 40_000,
  reporter: [["list"], ["json", { outputFile: "results/site-last-run.json" }]],
  outputDir: "../node_modules/.rigsite/artifacts",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    // A deployment has built `dist` already (RIG_DIST) and the suite runs
    // against that; otherwise the suite builds the production site.
    command: process.env.RIG_DIST
      ? `node tests/serve.mjs ${process.env.RIG_DIST} ${PORT}`
      : `node scripts/build.mjs --out node_modules/.rigsite/dist && node tests/serve.mjs node_modules/.rigsite/dist ${PORT}`,
    cwd: "..",
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: "ignore",
  },
  projects: browsers.flatMap(({ name, device }) => [
    // Firefox has no isMobile; it gets the phone's size and ratio.
    { name: `${name}-phone`, use: { ...device, ...(name === "firefox" ? { viewport: phone.viewport, screen: phone.screen, deviceScaleFactor: 2 } : phone) }, testIgnore: /(script-off|desk-only)/ },
    { name: `${name}-desk`, use: { ...device, ...desk }, testIgnore: /(script-off|phone-only|visit-cost|build|shots)/ },
    { name: `${name}-script-off`, use: { ...device, ...phone, ...(name === "firefox" ? { isMobile: undefined, hasTouch: undefined } : {}), javaScriptEnabled: false }, testMatch: /script-off\.spec\.ts$/ },
  ]),
});
