// A desk picture has two files: an AVIF, and a smaller WebP for a browser
// that cannot show one. Whoever chooses, the page's own `picture` or the
// script that swaps it, one is asked for and never the other.
import { test, expect, type Browser, type Page } from "@playwright/test";
import { ready, settledOn, shotOf, shown } from "./helpers.ts";

const START = "/levels/cabins/", NEXT = ["/levels/workbench/", "/wires/events/", "/parts/new-cabin/"];

/** Every desk picture asked of the network, in order, as "shot.type". */
function pictures(page: Page) {
  const asked: string[] = [];
  page.on("request", (request) => {
    const [, shot, type] = /\/frames\/([^/.]+)\.desk\.\d+\.[0-9a-f]{12}\.(avif|webp)$/.exec(request.url()) ?? [];
    if (shot) asked.push(`${shot}.${type}`);
  });
  return asked;
}

/** Makes Chromium a browser without AVIF: it then passes over the source as
 * an older browser does, and cannot decode the file. */
async function withoutAvif(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setDisabledImageTypes", { imageTypes: ["avif"] });
}

const go = async (page: Page, address: string) => {
  await page.evaluate((a) => (document.querySelector("the-rig") as unknown as { navigator: { go(a: string): Promise<string> } }).navigator.go(a), address);
  await shown(page, address);
};
const loaded = (page: Page) => expect.poll(() => page.locator("[data-frame] img[data-frame-img]").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);

for (const type of ["avif", "webp"]) {
  const setUp = async (page: Page, browserName: string) => {
    test.skip(type === "webp" && browserName !== "chromium", "AVIF is turned off through the Chrome DevTools Protocol");
    if (type === "webp") await withoutAvif(page);
    return pictures(page);
  };

  test(`${type}: the page and its stage ask for one format and never the other`, async ({ page, browserName }) => {
    const asked = await setUp(page, browserName);
    const wanted: string[] = [];
    await page.goto(START);
    await ready(page);
    for (const address of [START, ...NEXT]) {
      if (address !== START) await go(page, address);
      const shot = await shotOf(page, address);
      await settledOn(page, shot);
      wanted.push(`${shot}.${type}`);
    }
    await page.waitForLoadState("networkidle");
    // The stage also fetches the next stop ahead, and the container's page
    // has a list of steps, so more may be asked for. All of it is one format.
    expect(asked).toEqual(expect.arrayContaining(wanted));
    expect(asked.filter((picture) => !picture.endsWith(`.${type}`))).toEqual([]);
  });

  test(`${type}: a picture the script swaps is asked for once, in one format`, async ({ page, browserName }) => {
    // At most 500 pixels tall the page has no stage: the script moves its picture.
    await page.setViewportSize({ width: 900, height: 480 });
    const asked = await setUp(page, browserName);
    const wanted: string[] = [];
    await page.goto(START);
    await ready(page);
    await expect(page.locator("the-rig")).toHaveAttribute("data-stage", "reading");
    const shots = await page.evaluate(async () => (await (await fetch(document.querySelector<HTMLElement>("the-rig")!.dataset.rig!)).json()).shots);
    for (const address of [START, "/levels/workbench/", "/wires/events/"]) {
      if (address !== START) await go(page, address);
      wanted.push(`${shots[address].desk[0]}.${type}`);
      await expect.poll(() => asked.at(-1)).toBe(wanted.at(-1));
      await loaded(page);
    }
    await page.waitForLoadState("networkidle");
    expect(asked).toEqual(wanted);
  });

  test(`${type}: a page opened at a phone's width and widened asks for one format`, async ({ page, browserName }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const asked = await setUp(page, browserName);
    await page.goto(START);
    await ready(page);
    await settledOn(page, await shotOf(page, START));
    await page.waitForLoadState("networkidle");
    expect(asked).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator("the-rig")).toHaveAttribute("data-stage", "frames-desk");
    const shot = await shotOf(page, START);
    await settledOn(page, shot);
    await page.waitForLoadState("networkidle");
    expect(asked).toContain(`${shot}.${type}`);
    expect(asked.filter((picture) => !picture.endsWith(`.${type}`))).toEqual([]);
  });

  test(`${type}: with script off the page asks for one picture`, async ({ browser, browserName }) => {
    const page = await scriptOff(browser);
    const asked = await setUp(page, browserName);
    await page.goto(START);
    await page.waitForLoadState("networkidle");
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatch(new RegExp(`\\.${type}$`));
    await page.context().close();
  });
}

const scriptOff = async (browser: Browser) =>
  (await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 }, baseURL: test.info().project.use.baseURL })).newPage();

test("reading the format adds no wait: the stage asks before the page's picture has arrived", async ({ page }) => {
  const asked = pictures(page);
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/\/frames\/.+\.desk\..+\.(?:avif|webp)$/, async (route) => { await held; await route.continue(); });
  await page.goto(START, { waitUntil: "commit" });
  // Both the page's and the stage's requests are out while no picture has come.
  await expect.poll(() => asked.length).toBe(2);
  expect(asked[1]).toBe(asked[0]);
  release();
  await ready(page);
  await settledOn(page, await shotOf(page, START));
});
