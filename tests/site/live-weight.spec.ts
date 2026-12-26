// The build's check on the weights (scripts/check-weight.mjs) adds up files. This
// holds its sums to what a browser transfers: when the picture is painted, and
// when the live Rig has taken its place, on the desk; and to use, on a phone.
import { expect, type Page, type Response } from "@playwright/test";
import { LIMITS, weigh } from "../../scripts/check-weight.mjs";
import { ready, settledOn, shotOf, siteDist, stage, test } from "./helpers.ts";

const PAGES = ["/", "/levels/cabins/", "/parts/xolotl/", "/parts/new-cabin/", "/wires/events/", "/manifest/"];
/** What a response's headers can take. The check adds up bodies. */
const HEADERS = 400;

async function transferred(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  // A server on this machine answers within the frame that asks. No other does.
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 250, downloadThroughput: -1, uploadThroughput: -1 });
  const files = new Map<string, { path: string; bytes: number; at: number; offset: number }>();
  cdp.on("Network.requestWillBeSent", ({ requestId, request, wallTime, timestamp }) =>
    files.set(requestId, { path: new URL(request.url).pathname, bytes: 0, at: Infinity, offset: wallTime - timestamp }));
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength, timestamp }) => {
    const file = files.get(requestId);
    if (file) Object.assign(file, { bytes: encodedDataLength, at: (timestamp + file.offset) * 1000 });
  });
  /** What had come by a time on the page's clock. */
  return (at = Infinity) => {
    const came = [...files.values()].filter((file) => file.at <= at && file.path !== "/favicon.svg");
    const of = (type: RegExp) => came.filter(({ path }) => type.test(path)).reduce((sum, { bytes }) => sum + bytes, 0);
    return { all: came, bytes: of(/./), script: of(/\.js$/), fonts: of(/\.woff2$/) };
  };
}
/** Notes when the page's picture is first painted, and when it has given way. */
const watchPicture = (page: Page) => page.addInitScript(() => {
  const times = ((window as unknown as { times: Record<string, number> }).times = {} as Record<string, number>);
  // Not the largest paint: a picture that fills the window does not count as one.
  new MutationObserver((_, seen) => {
    const picture = document.querySelector("[data-frame] img[data-frame-img]");
    if (!picture) return;
    picture.setAttribute("elementtiming", "picture");
    seen.disconnect();
  }).observe(document, { subtree: true, childList: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as (PerformanceEntry & { renderTime: number })[]) times.painted ??= performance.timeOrigin + entry.renderTime;
  }).observe({ type: "element", buffered: true });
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
    const { desk } = weights[address];
    const painted = came(await page.evaluate(() => (window as unknown as { times: { painted: number } }).times.painted));
    // No script but the few lines the page itself has. A font can have come by
    // then, but not have been waited for, and is not of this sum.
    expect(painted.all.map(({ path }) => path).filter((path) => /the-rig|\/live\.|\.json$/.test(path)), address).toEqual([]);
    const words = painted.bytes - painted.script - painted.fonts;
    expect(words, address).toBeGreaterThanOrEqual(desk.painted);
    expect(words, address).toBeLessThanOrEqual(desk.painted + 3 * HEADERS);

    const used = came();
    console.log(`${address}: ${words} B painted; ${used.script} B of script, ${used.fonts} B of fonts and ${used.bytes} B in all in use`);
    expect(used.fonts, address).toBeGreaterThan(0);
    expect(used.fonts, address).toBeLessThanOrEqual(desk.fonts + 5 * HEADERS);
    expect(Math.abs(used.script - desk.script), address).toBeLessThanOrEqual(used.all.filter(({ path }) => path.endsWith(".js")).length * HEADERS);
    expect(Math.abs(used.bytes - desk.usable), address).toBeLessThanOrEqual(24 * HEADERS);
    // The container's page is the heaviest by far where its steps' pictures come.
    // The style hides them, and a copy that is made of the words must not ask.
    expect.soft(used.bytes, address).toBeLessThanOrEqual(LIMITS.usable);
  }
});

for (const [which, viewport] of Object.entries({ upright: { width: 390, height: 844 }, "on its side": { width: 844, height: 390 } }))
  test(`a phone ${which} asks for the files that the build's check counts, and no other`, async ({ page }) => {
    const weights = weigh(siteDist);
    await page.setViewportSize(viewport);
    for (const address of PAGES) {
      const came: Record<string, number> = {};
      const hear = (response: Response) => { came[new URL(response.url()).pathname.replace(/^\/$/, "/index.html").replace(/\/$/, "/index.html").slice(1)] = Number(response.headers()["content-length"]); };
      page.on("response", hear);
      await page.goto(address);
      await ready(page);
      await expect.poll(async () => (await stage(page))?.settled ?? true).toBe(true);
      page.off("response", hear);
      const { phoneFiles } = weights[address];
      const [file] = Object.keys(phoneFiles);
      // On its side it has no stage, and so asks for no record of its picture. The
      // list's own pictures and the next stop's come as they are needed.
      const own = Object.keys(came).filter((path) => path in phoneFiles || !/^(frames\/|favicon)/.test(path));
      const counted = Object.keys(phoneFiles).filter((path) => which === "upright" || !/^frames\/.*\.json$|\.phone\./.test(path));
      expect(own.filter((path) => which === "upright" || !/\.phone\./.test(path)).sort(), address).toEqual(counted.sort());
      for (const path of counted) expect(came[path], `${address}: ${path}`).toBe(phoneFiles[path]);
      expect(file in came).toBe(true);
    }
  });
