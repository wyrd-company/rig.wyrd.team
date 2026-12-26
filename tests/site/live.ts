// Shared steps for the specs that need a browser that can draw the live Rig.
import { expect, type Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import type { LiveStage } from "../../src/scene/live/contracts.ts";
import { ready, settledOn, shotOf } from "./helpers.ts";

/** Waits until the page's own picture has given way to the live Rig. */
export const uncovered = (page: Page) =>
  expect(page.locator("[data-frame] > .still img[data-frame-img]")).toBeHidden({ timeout: 90_000 });
/** Opens an address and waits until the visitor is there, and the Rig is all that
 * is seen. */
export async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
  await uncovered(page);
}
/** Reads something of the page's Rig, or does something to it. */
export const rig = <Result, Given>(page: Page, look: (rig: TheRig & { stage: LiveStage }, given: Given) => Result, given?: Given) =>
  page.evaluate(([look, given]) => new Function("rig", "given", `return (${look})(rig, given)`)(document.querySelector("the-rig"), given), [look.toString(), given] as const) as Promise<Result>;
/** The live stage's own script. */
export const LIVE = /\/_astro\/live\.[^/]+\.js$/;
/** Holds what a pattern matches until the function it gives is called. */
export async function hold(page: Page, pattern: RegExp) {
  let release = () => {}, asked = 0, address = "";
  const held = new Promise<void>((done) => { release = done; });
  await page.route(pattern, async (route) => {
    asked++;
    address = route.request().url();
    await held;
    await route.continue().catch(() => {});
  });
  return { release, asked: () => asked, address: () => address };
}
/** Has the browser take the canvas's context away. */
export const loseContext = (page: Page) => page.evaluate(() =>
  document.querySelector<HTMLCanvasElement>(".stage canvas")!.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
