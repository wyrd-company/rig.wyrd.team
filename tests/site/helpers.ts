// Shared steps for the site's suite.
import { expect, type Page } from "@playwright/test";
import { resolve } from "node:path";

export const siteDist = resolve(process.env.RIG_DIST || "node_modules/.rigsite/dist");

export type Status = { settled: boolean; failed: boolean; shot: string | null; wanted: string };

/** Waits for the Rig's element to upgrade. */
export async function ready(page: Page) {
  await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 15_000 });
}

/** The frames stage's state: settled, failed, the shot shown (null while
 * veiled), the shot asked for, its set, and what it has swapped in. */
export const stage = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector("the-rig") as unknown as { host: { stage: { status: Status; set: string; log: { key: string }[] } | null; created: number } };
    const st = el.host.stage;
    return st ? { ...st.status, set: st.set, log: st.log.map((l) => l.key), created: el.host.created } : null;
  });

/** Waits until the stage has settled showing `shot`. */
export async function settledOn(page: Page, shot: string, timeout = 15_000) {
  await expect.poll(async () => {
    const s = await stage(page);
    return s?.settled && !s.failed ? s.shot : `(${s?.settled ? "failed" : "waiting"} ${s?.wanted})`;
  }, { timeout }).toBe(shot);
}

/** The shot `shotFor` gave an address in the stage's set, from the data file. */
export const shotOf = (page: Page, address: string) =>
  page.evaluate(async (address) => {
    const el = document.querySelector<HTMLElement>("the-rig")! as HTMLElement & { host: { stage: { set: "phone" | "desk" } } };
    const data = await (await fetch(el.dataset.rig!)).json();
    return data.shots[address][el.host.stage.set][0] as string;
  }, address);

/** The picture file of a shot in a set, as a pattern for page.route. */
export const pictureOf = (shot: string, set: string) => new RegExp(`/frames/${shot}\\.${set}\\.\\d+\\.[0-9a-f]{12}\\.(?:avif|webp)$`);
/** Makes the stage wait for a shot's picture, whether the browser asks for it
 * or holds it already. */
export const holdPicture = (page: Page, shot: string, ms: number) =>
  page.evaluate(({ shot, ms }) => {
    const { decode } = HTMLImageElement.prototype;
    HTMLImageElement.prototype.decode = async function () {
      if (this.src.includes(`/frames/${shot}.`)) await new Promise((r) => setTimeout(r, ms));
      return decode.call(this);
    };
  }, { shot, ms });
export const recordOf = (shot: string, set: string) => new RegExp(`/frames/${shot}\\.${set}\\.\\d+\\.[0-9a-f]{12}\\.json$`);

/** Waits until the address is `path` and its words are on screen. */
export async function shown(page: Page, path: string) {
  await expect.poll(() => page.evaluate((path) => {
    const a = document.querySelector<HTMLElement>(`article[data-words][data-address="${path}"]`);
    return location.pathname === path && !!a && a.getClientRects().length > 0;
  }, path), { timeout: 10_000 }).toBe(true);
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
