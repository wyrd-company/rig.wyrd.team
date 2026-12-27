// Shared steps for the specs of the climb by scroll.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { site } from "../../src/rig/routes.ts";
import { isLive, ready, settledOn, shotOf } from "./helpers.ts";

export const STOPS = site.climb;
export const [GROUND, LEGS, CABINS, BENCH, MAST, FRAME, OWN, PROVE, REVIEW, MERGE] = STOPS;

/** What a visitor on the climb has: where the page is among the stops, and each thing
 * that says where that is. */
export const climb = (page: Page) => page.evaluate(() => {
  const { state, routes, words } = document.querySelector<TheRig>("the-rig")!, { place } = state;
  const heading = document.querySelector("h1")!, height = innerHeight;
  return {
    at: Math.round(scrollY / height * 1000) / 1000,
    long: document.documentElement.scrollHeight / height,
    address: location.pathname, title: document.title, words: words?.dataset.address ?? null,
    place: place.at === "climb" ? routes.climb[place.station] : null,
    heading: heading.firstChild!.textContent, headings: document.querySelectorAll("h1").length,
    level: document.querySelector('.altimeter [aria-current="true"] span')?.textContent ?? null,
    stop: document.body.dataset.stop, entries: history.length, kept: history.state?.place?.station ?? null,
  };
});
export type Climb = Awaited<ReturnType<typeof climb>>;

/** Waits until the page is at a place among the stops. */
export const at = (page: Page, place: number, within = 0.05) =>
  expect.poll(async () => Math.abs((await climb(page)).at - place) <= within, { timeout: isLive() ? 90_000 : 5_000 }).toBe(true);

/** Opens an address and waits until the visitor is there and the page is the climb's. */
export async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
  // The pointer is over the Rig, and not over what stands round it.
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.6, height * 0.3);
}

/** Notes the page's place at each frame, and what says where it is, until it is read. */
export const watch = (page: Page) => page.evaluate(() => {
  const seen: [number, number, string][] = [];
  Object.assign(window, { seen });
  (function look(now) {
    seen.push([now, scrollY / innerHeight, document.body.dataset.stop!]);
    requestAnimationFrame(look);
  })(performance.now());
});
export const watched = (page: Page) => page.evaluate(() => (window as unknown as { seen: [number, number, string][] }).seen);

/** A button that is held, which keeps the page from being carried on, and let go again. It
 * is on nothing: a press on the Rig would open what is under it. */
export const hold = (page: Page) => page.evaluate(() => void document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, buttons: 1 })));
export const letGo = (page: Page) => page.evaluate(() => void document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, buttons: 0 })));

/** Scrolls as a hand on a wheel does, in windows. */
export const wheel = async (page: Page, windows: number) => page.mouse.wheel(0, Math.round(windows * page.viewportSize()!.height));

/** Waits until the page is at rest at a stop, with its words. */
export async function rests(page: Page, address: string) {
  await expect.poll(async () => { const { at, address, words, place } = await climb(page); return { at: Math.abs(at - Math.round(at)) < 0.201 ? Math.round(at) : at, address, words, place }; }, { timeout: isLive() ? 90_000 : 15_000 })
    .toEqual({ at: STOPS.indexOf(address), address, words: address, place: address });
}
