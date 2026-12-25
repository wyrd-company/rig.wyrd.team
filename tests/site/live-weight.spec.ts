// The build's check on the weights (scripts/check-weight.mjs) adds up files. This
// holds its sums to what a browser transfers: when the picture is painted, and
// when the live Rig has taken its place, on the desk; and to use, on a phone.
import { expect, type Page } from "@playwright/test";
import { weigh } from "../../scripts/check-weight.mjs";
import { ready, settledOn, shotOf, siteDist, test } from "./helpers.ts";

const PAGES = ["/", "/levels/cabins/", "/parts/xolotl/", "/parts/new-cabin/", "/wires/events/", "/manifest/"];
/** What a response's headers can take. The check adds up bodies. */
const HEADERS = 400;

async function transferred(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  // A server on this machine answers within the frame that asks. No other does.
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: -1, uploadThroughput: -1 });
  const files = new Map<string, { path: string; bytes: number; at: number; offset: number }>();
  cdp.on("Network.requestWillBeSent", ({ requestId, request, wallTime, timestamp }) =>
    files.set(requestId, { path: new URL(request.url).pathname, bytes: 0, at: Infinity, offset: wallTime - timestamp }));
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength, timestamp }) => {
    const file = files.get(requestId);
    if (file) Object.assign(file, { bytes: encodedDataLength, at: (timestamp + file.offset) * 1000 });
  });
  /** What had come by a time on the page's clock. The list of the container's
   * steps has pictures of its own, which come as they are scrolled to. */
  return (at = Infinity) => {
    const came = [...files.values()].filter((file) => file.at <= at && file.path !== "/favicon.svg");
    const of = (type: RegExp) => came.filter(({ path }) => type.test(path)).reduce((sum, { bytes }) => sum + bytes, 0);
    return { all: came, bytes: of(/./), script: of(/\.js$/), fonts: of(/\.woff2$/), pictures: came.filter(({ path }) => /\.webp$/.test(path)) };
  };
}
/** Notes when the page's picture is first painted, and when it has given way. */
const watchPicture = (page: Page) => page.addInitScript(() => {
  const times = ((window as unknown as { times: Record<string, number> }).times = {} as Record<string, number>);
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as (PerformanceEntry & { element?: Element; renderTime: number })[])
      if (entry.element?.matches("[data-frame-img]")) times.painted ??= performance.timeOrigin + (entry.renderTime || entry.startTime);
  }).observe({ type: "largest-contentful-paint", buffered: true });
});

test("before the picture paints, and before the Rig can be used, the desk's page transfers what the build's check says", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "bytes are counted from the Chrome DevTools Protocol");
  const weights = weigh(siteDist);
  await watchPicture(page);
  for (const address of PAGES) {
    const came = await transferred(page);
    await page.goto(address);
    await ready(page);
    await settledOn(page, await shotOf(page, address));
    const { desk, picture } = weights[address];
    const painted = came(await page.evaluate(() => (window as unknown as { times: { painted: number } }).times.painted));
    // No script but the few lines the page itself has, and no font.
    expect(painted.fonts, address).toBe(0);
    expect(painted.all.map(({ path }) => path).filter((path) => /the-rig|\/live\.|\.json$/.test(path)), address).toEqual([]);
    const words = painted.bytes - painted.script;
    expect(words, address).toBeGreaterThanOrEqual(desk.painted);
    expect(words, address).toBeLessThanOrEqual(desk.painted + 3 * HEADERS);

    const used = came(), steps = used.pictures.filter(({ path }) => !path.endsWith(`/${picture}`)).reduce((sum, { bytes }) => sum + bytes, 0);
    console.log(`${address}: ${words} B painted; ${used.script} B of script, ${used.fonts} B of fonts and ${used.bytes} B in all in use${steps ? `, ${steps} B of it the list's own pictures` : ""}`);
    expect(used.fonts, address).toBeLessThanOrEqual(desk.fonts + 2 * HEADERS);
    expect(Math.abs(used.script - desk.script), address).toBeLessThanOrEqual(6 * HEADERS);
    expect(Math.abs(used.bytes - steps - desk.usable), address).toBeLessThanOrEqual(12 * HEADERS);
  }
});

test("a phone's page transfers what the build's check says, and nothing of the live Rig", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "bytes are counted from the Chrome DevTools Protocol");
  const weights = weigh(siteDist);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const address of PAGES) {
    const came = await transferred(page);
    // What the stage fetches ahead is after the page can be used.
    await page.goto(address);
    await ready(page);
    await settledOn(page, await shotOf(page, address));
    const { all, script, fonts } = came(), { phone } = weights[address];
    expect(fonts, address).toBe(0);
    expect(Math.abs(script - phone.script), address).toBeLessThanOrEqual(3 * HEADERS);
    const first = all.filter(({ path }) => !path.startsWith("/frames/")).reduce((sum, { bytes }) => sum + bytes, 0);
    const shot = await shotOf(page, address);
    const own = all.filter(({ path }) => path.startsWith(`/frames/${shot}.`)).reduce((sum, { bytes }) => sum + bytes, 0);
    expect(Math.abs(first + own - phone.usable), address).toBeLessThanOrEqual(8 * HEADERS);
  }
});
