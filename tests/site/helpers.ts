// Shared steps for the site's suite.
import { test as base, expect, type Browser, type Page } from "@playwright/test";
import { resolve } from "node:path";
import type { FramesStage } from "../../src/rig/frames-stage.ts";
import type { TheRig } from "../../src/rig/the-rig.ts";
import type { LiveStage } from "../../src/scene/live/contracts.ts";

export const siteDist = resolve(process.env.RIG_DIST || "node_modules/.rigsite/dist");

/** What a project says of its browser. The pictures' projects are refused WebGL
 * before a page's own script runs, which holds in every engine and on every
 * machine. The live one has to be given it. */
export type Drawing = { webgl: "refused" | "given" };

function refuseWebGL() {
  for (const canvas of [HTMLCanvasElement, globalThis.OffscreenCanvas]) {
    if (!canvas) continue;
    const { getContext } = canvas.prototype;
    canvas.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (getContext as (...all: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof getContext;
  }
}

let given: Promise<boolean> | undefined;
async function gives(browser: Browser) {
  const page = await browser.newPage();
  const context = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2"));
  await page.close();
  return context;
}

export const test = base.extend<Drawing>({
  webgl: ["refused", { option: true }],
  context: async ({ context, webgl, browser, browserName }, use, info) => {
    if (webgl === "refused") await context.addInitScript(refuseWebGL);
    else if (!(await (given ??= gives(browser)))) {
      // The suite's own Chromium draws in software, so there it is a fault.
      if (browserName === "chromium") throw Error("This Chromium gives no WebGL 2, and the live stage was not tested");
      info.skip(true, "this browser gives no WebGL 2 here");
    }
    await use(context);
  },
});

/** Whether this project's desk has the live stage. */
export const isLive = () => test.info().project.name.endsWith("-live");
/** Skips a test that is about pictures and how they are fetched. */
export const framesOnly = () => test.skip(isLive(), "about the frames stage's pictures");
/** For a test that is not about the way from one place to another: over the live
 * stage a cut is one picture, where a flight or the Rig's step at the ground is
 * dozens, each drawn in software. The frames have no way there to leave out. */
export const cuts = async (page: Page) => { if (isLive()) await page.emulateMedia({ reducedMotion: "reduce" }); };
/** What the live stage takes, drawn in software. */
const patient = (ms: number) => (isLive() ? Math.max(ms, 90_000) : ms);

/** Waits for the Rig's element to upgrade, and on the desk for what keeps the
 * view's surroundings up to date. */
export async function ready(page: Page) {
  await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: patient(15_000) });
  if (await page.locator(".altimeter").filter({ visible: true }).count()) await page.locator("body[data-round]").waitFor({ state: "attached" });
}

/** The stage's state, and how many there have been: whether the visitor has
 * arrived, whether a picture failed, the shot shown (null until then), the shot
 * asked for, its set, and, of the frames stage, what it has swapped in. */
export const stage = (page: Page) =>
  page.evaluate(() => {
    const { host } = document.querySelector<TheRig>("the-rig")!;
    const st = host.stage;
    if (!st) return null;
    const common = { kind: st.kind, set: st.set, created: host.created };
    if (st.kind === "live") {
      const { view, yaw } = st as LiveStage;
      const { arrived } = host.picture;
      return { ...common, settled: arrived, failed: false, shot: arrived ? view : null, wanted: view, yaw, log: [] };
    }
    const { status, log } = st as FramesStage;
    return { ...common, ...status, yaw: 0, log: log.map((l) => l.key) };
  });

/** Waits until the visitor is at `shot`. */
export async function settledOn(page: Page, shot: string, timeout = 15_000) {
  await expect.poll(async () => {
    const s = await stage(page);
    return s?.settled && !s.failed ? s.shot : `(${s?.settled ? "failed" : "waiting"} ${s?.wanted})`;
  }, { timeout: patient(timeout) }).toBe(shot);
}

/** The shot `shotFor` gave an address in the stage's set, from the data file. */
export const shotOf = (page: Page, address: string) =>
  page.evaluate((address) => {
    const { data, stage } = document.querySelector<TheRig>("the-rig")!;
    return data.shots![address][stage!.set][0];
  }, address);

/** The picture file of a shot in a set, as a pattern for page.route. */
export const pictureOf = (shot: string, set: string) => new RegExp(`/frames/${shot}\\.${set}\\.\\d+\\.[0-9a-f]{12}\\.webp$`);
export const recordOf = (shot: string, set: string) => new RegExp(`/frames/${shot}\\.${set}\\.\\d+\\.[0-9a-f]{12}\\.json$`);

/** Waits until the address is `path` and its words are on screen. */
export async function shown(page: Page, path: string) {
  await expect.poll(() => page.evaluate((path) => {
    const a = document.querySelector<HTMLElement>(`article[data-words][data-address="${path}"]`);
    return location.pathname === path && !!a && a.getClientRects().length > 0;
  }, path), { timeout: patient(10_000) }).toBe(true);
}

/** Opens the plate that the rest of a stop's words are in on the desk, before
 * one of its links is used. On a phone they are in the page. */
export async function openWords(page: Page) {
  const control = page.locator('.open-plate[aria-expanded="false"]:visible');
  if (await control.count()) await control.click();
}

export const focused = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || null);
export const setOf = (page: Page) => ((page.viewportSize()?.width ?? 1280) <= 700 ? "phone" : "desk");

/** The failed state's message, from the copy. */
export const FAILED = "The picture for this view did not load; the words are complete. Open it directly:";

/** The authored callouts behind More at each stop that has more than five. */
export const phoneOverflow = {
  "/levels/legs-and-keel/": ["OpenBao vault", "Xolotl"],
  "/levels/cabins/": ["Identity keypad"],
  "/levels/rigging/": ["Instruction pennants", "Kaizen locker"],
};

/** Holds what the page's script fetches of these addresses, so that a visitor can
 * choose again before a page has come. `release` lets them all come, and gives the
 * page time to do something with one that it has no more use for. */
export async function holdFetches(page: Page, addresses: string) {
  let go = () => {}, asked = 0;
  const held = new Promise<void>((done) => { go = done; });
  await page.route(addresses, async (route) => {
    if (route.request().resourceType() === "fetch") {
      asked++;
      await held;
    }
    await route.continue().catch(() => {});
  });
  return { asked: () => asked, release: async () => { go(); await page.waitForTimeout(500); } };
}
