// Shared steps for the navigation suite.
import { expect, type Page, type Locator } from "@playwright/test";

export const P = "/spike";
export const ADDRESSES = {
  level: { path: `${P}/levels/cabins/`, heading: "Cabins · Workspaces" },
  landing: { path: `${P}/landings/review/`, heading: "Review" },
  part: { path: `${P}/parts/nats/`, heading: "NATS" },
  wire: { path: `${P}/wires/events/`, heading: "What a push to main sets off" },
  note: { path: `${P}/notes/homelab/`, heading: "Homelab infrastructure" },
} as const;

export type Via = "pointer" | "keyboard";

/** Waits for the Rig's element to upgrade. */
export async function ready(page: Page) {
  await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 10_000 });
}

/** Activates a link or button the way a pointer or a keyboard would. */
export async function activate(page: Page, target: string | Locator, via: Via) {
  const el = typeof target === "string" ? page.locator(target) : target;
  if (via === "pointer") await el.click();
  else {
    await el.focus();
    await page.keyboard.press("Enter");
  }
}

export type Shot = {
  url: string;
  heading: string | null;
  visible: boolean;
  scrollY: number;
  focus: string | null;
  step: string | null;
  panel: boolean;
};

/** What is on screen: the address, the words for it, scroll and focus. */
export async function shot(page: Page): Promise<Shot> {
  return page.evaluate(() => {
    const a = document.querySelector<HTMLElement>(`article[data-words][data-address="${location.pathname}"]`);
    const panel = document.querySelector<HTMLElement>(".panel");
    return {
      url: location.pathname + location.hash,
      heading: a?.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim() ?? null,
      visible: !!a && a.getClientRects().length > 0,
      scrollY: Math.round(window.scrollY),
      focus: (document.activeElement as HTMLElement | null)?.id || null,
      step: a?.querySelector('li[aria-current="step"]')?.id ?? null,
      panel: !!panel && !panel.hidden,
    };
  });
}

/** Waits until the address is `path` and its words are on screen. */
export async function shown(page: Page, path: string) {
  await expect.poll(async () => {
    const s = await shot(page);
    return s.url.split("#")[0] === path && s.visible;
  }, { timeout: 10_000 }).toBe(true);
}

/** Scrolls the window and waits for the navigator to have written it. */
export async function scrollTo(page: Page, y: number) {
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await page.waitForTimeout(250);
  return Math.round(await page.evaluate(() => window.scrollY));
}

export const historyLength = (page: Page) => page.evaluate(() => history.length);
export const counts = (page: Page) =>
  page.evaluate(() => (document.querySelector("the-rig") as unknown as { navigator: { counts: Record<string, number> } }).navigator.counts);
export const stageOf = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("the-rig")!;
    return { stage: el.dataset.stage, stages: Number(el.dataset.stages) };
  });
