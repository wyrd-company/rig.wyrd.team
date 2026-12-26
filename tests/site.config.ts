// The site's suite: the navigator with each of the two stages, the frames
// every address gets, what a visit costs, the build and one marker.
//   pnpm test                      Chromium: phone, desk over both stages, script off
//   RIG_ALL_BROWSERS=1 pnpm test   adds Firefox and WebKit, where they start
// It builds the production site with `scripts/build.mjs` into
// node_modules/.rigsite/dist and serves it compressed, as the host does.
//
// The desk has two projects. `desk` is refused WebGL, and so has the frames
// stage. `live` draws, in software, and has the live stage. A spec for the desk
// runs in both unless it is about pictures alone. `live-` is for what needs a
// browser that can draw. `phone` is refused WebGL too, for the specs that widen
// its window: a phone's width has the frames whether it can draw or not. The
// browsers are the same in all of them. `webgl`, in site/helpers.ts, is what
// refuses it.
import { defineConfig, devices } from "@playwright/test";
import type { Drawing } from "./site/helpers.ts";

const PORT = Number(process.env.RIG_PORT ?? 4393);
const all = process.env.RIG_ALL_BROWSERS === "1";
// A phone's screen is its own. With the desktop's 1920 pixels left in, Chromium
// first chooses pictures for that width and asks for the desk's.
const phone = { viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desk = { viewport: { width: 1280, height: 800 } };
const browsers = [
  { name: "chromium", device: devices["Desktop Chrome"], launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  ...(all ? [
    { name: "firefox", device: devices["Desktop Firefox"], launchOptions: { firefoxUserPrefs: { "webgl.force-enabled": true } } },
    { name: "webkit", device: devices["Desktop Safari"], launchOptions: {} },
  ] : []),
];
/** The specs for the desk that are about the visitor and not about pictures. */
const OVER_BOTH = /(navigation|words-and-picture|one-marker|desk-only-callouts|live-[^/]*)\.spec\.ts$/;

export default defineConfig<Drawing>({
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
  projects: browsers.flatMap(({ name, device, launchOptions }) => [
    // Firefox has no isMobile; it gets the phone's size and ratio.
    { name: `${name}-phone`, use: { ...device, ...(name === "firefox" ? { viewport: phone.viewport, screen: phone.screen, deviceScaleFactor: 2 } : phone), launchOptions }, testIgnore: /(script-off|desk-only|navigation|\/live-[^/]*$)/ },
    { name: `${name}-desk`, use: { ...device, ...desk, launchOptions }, testIgnore: /(script-off|phone-only|visit-cost|build|shots|\/live-[^/]*$)/ },
    // Each page draws the whole Rig on the processor, so fewer run at a time.
    { name: `${name}-live`, use: { ...device, viewport: { width: 1024, height: 700 }, launchOptions, webgl: "given" }, testMatch: OVER_BOTH, workers: 3, timeout: 180_000 },
    { name: `${name}-script-off`, use: { ...device, ...phone, ...(name === "firefox" ? { isMobile: undefined, hasTouch: undefined } : {}), javaScriptEnabled: false }, testMatch: /script-off\.spec\.ts$/ },
  ]),
});
