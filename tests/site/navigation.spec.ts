// The navigator over each of the desk's two stages: choosing and closing,
// Back and Forward, a reload, choices made faster than their pages arrive, the
// network off, and a stage that is replaced or lost on the way. The address,
// the words and the picture always agree. The navigation spike's own suite,
// tests/navigation.spec.ts, has the rows that need no stage.
import { expect, type Page } from "@playwright/test";
import { site } from "../../src/rig/routes.ts";
import { focused, holdFetches, isLive, openWords, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";

const LEVEL = "/levels/cabins/", WIRE = "/wires/events/", PART = "/parts/cabin/";

/** Activates a link or a button as a pointer or a keyboard would. */
async function activate(page: Page, selector: string, via: "pointer" | "keyboard") {
  if (via === "pointer") return page.locator(selector).click();
  await page.locator(selector).focus();
  await page.keyboard.press("Enter");
}

/** What the visitor has: the address, its words, the step lit, where the page
 * and the keyboard's focus are, and what is or is about to be in the picture. */
const visit = (page: Page) => page.evaluate(() => {
  const words = document.querySelector<HTMLElement>(`article[data-words][data-address="${location.pathname}"]`);
  const rig = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!;
  return {
    address: location.pathname + location.hash,
    title: document.title,
    heading: words?.querySelector("h1")?.textContent?.trim() ?? null,
    step: words?.querySelector('li[aria-current="step"]')?.id ?? null,
    panel: !document.querySelector(".panel")!.hasAttribute("hidden"),
    scrollY: Math.round(scrollY),
    focus: document.activeElement?.id || null,
    place: rig.routes.addressFromPlace(rig.state.place),
  };
});
const entries = (page: Page) => page.evaluate(() => history.length);
const counts = (page: Page) => page.evaluate(() => ({ ...document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.navigator.counts }));

/** Opens an address and waits until its picture is there. */
async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
}

for (const via of ["pointer", "keyboard"] as const) {
  test(`choose a part from a level, then Close (${via})`, async ({ page }) => {
    await open(page, LEVEL);
    expect((await stage(page))!.kind).toBe(isLive() ? "live" : "frames");
    const before = await visit(page), length = await entries(page);
    await activate(page, "#callout-cabin", via);
    await shown(page, PART);
    expect(await visit(page)).toMatchObject({ address: PART, place: PART, panel: true, focus: "part-cabin-heading" });
    expect(await entries(page)).toBe(length + 1);
    await settledOn(page, await shotOf(page, PART));
    await activate(page, "#rig-close", via);
    await shown(page, LEVEL);
    await settledOn(page, "cabins");
    await expect.poll(() => focused(page)).toBe("callout-cabin");
    expect(await visit(page)).toEqual({ ...before, focus: "callout-cabin" });
  });
}

test("Escape closes a plate, wherever the keyboard's focus is", async ({ page }) => {
  await open(page, LEVEL);
  await activate(page, "#callout-cabin", "keyboard");
  await shown(page, PART);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("Escape");
  await shown(page, LEVEL);
  await expect.poll(() => focused(page)).toBe("callout-cabin");
});

test("Close on a part opened from its address goes to its level", async ({ page }) => {
  await open(page, PART);
  await page.locator("#rig-close").click();
  await shown(page, LEVEL);
  await settledOn(page, "cabins");
  expect(await focused(page)).toBe("level-cabins-heading");
});

test("a stop opens at its own place on the page, with the Rig in the window, and the focus on its name", async ({ page }) => {
  const atPlace = async (address: string, heading: string) => {
    await shown(page, address);
    expect(await visit(page)).toMatchObject({ scrollY: site.climb.indexOf(address) * page.viewportSize()!.height, focus: heading, panel: false });
    const { height } = page.viewportSize()!, picture = (await page.locator("[data-frame]").boundingBox())!;
    expect(picture.y).toBeGreaterThanOrEqual(0);
    expect(picture.y + Math.min(picture.height, height * 0.8)).toBeLessThanOrEqual(height);
  };
  // A link in the words, which are in the stop's plate.
  await open(page, LEVEL);
  await openWords(page);
  await page.locator("#level-cabins-n-up").click();
  await atPlace("/levels/workbench/", "level-workbench-heading");
  // A plate that was opened at its own address, closed in both ways.
  for (const close of ["Escape", "Close"]) {
    await open(page, PART);
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.locator("#rig-close").click();
    await atPlace(LEVEL, "level-cabins-heading");
  }
});

test("a level, a part, a wire and a step, then Back and Forward through all of them", async ({ page }) => {
  // Twelve flights, each some dozen pictures drawn in software.
  if (isLive()) test.setTimeout(480_000);
  await open(page, "/");
  const been: Awaited<ReturnType<typeof visit>>[] = [];
  for (const [selector, next] of [["#ground-ground-n-cabins", LEVEL], ["#callout-cabin", PART], ["#part-cabin-n-events", WIRE], ["#wire-events-s-3", `${WIRE}#step-3`]] as const) {
    await openWords(page);
    await page.locator(selector).focus();
    await page.waitForTimeout(200);
    been.push(await visit(page));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${next}$`));
    await settledOn(page, await shotOf(page, next));
    // Over the live stage the wire's pulse goes on from there, once, and lights each step as
    // it comes to it. It is at its end once the last is lit, where Back finds it as well.
    if (next === WIRE && isLive()) await expect(page.locator(`article[data-address="${WIRE}"] ol.steps > li`).last()).toHaveAttribute("aria-current", "step", { timeout: 90_000 });
  }
  been.push(await visit(page));
  expect(been.map(({ address }) => address)).toEqual(["/", LEVEL, PART, WIRE, `${WIRE}#step-3`]);
  const arrive = async (i: number) => {
    await shown(page, been[i].address.split("#")[0]);
    await settledOn(page, await shotOf(page, been[i].address));
    await expect.poll(() => visit(page), { message: been[i].address }).toEqual(been[i]);
  };
  for (const i of [3, 2, 1, 0]) { await page.goBack({ waitUntil: "commit" }); await arrive(i); }
  for (const i of [1, 2, 3, 4]) { await page.goForward({ waitUntil: "commit" }); await arrive(i); }
  expect((await counts(page)).pushes).toBe(4);
});

test("Back while the way there is still under way: the picture turns back with the address", async ({ page }) => {
  await open(page, LEVEL);
  await openWords(page);
  await page.locator("#level-cabins-n-up").click();
  await shown(page, "/levels/workbench/");
  await page.goBack({ waitUntil: "commit" });
  await shown(page, LEVEL);
  await settledOn(page, "cabins");
  expect((await visit(page)).place).toBe(LEVEL);
  await page.goForward({ waitUntil: "commit" });
  await shown(page, "/levels/workbench/");
  await settledOn(page, "bench");
});

test("a reload on a part keeps it, and Back then returns to the entry before", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await shown(page, PART);
  const length = await entries(page);
  await page.reload();
  await ready(page);
  await settledOn(page, await shotOf(page, PART));
  expect(await entries(page)).toBe(length);
  expect(await visit(page)).toMatchObject({ address: PART, panel: true });
  await page.goBack({ waitUntil: "commit" });
  await shown(page, LEVEL);
  await settledOn(page, "cabins");
  await expect.poll(() => focused(page)).toBe("callout-cabin");
  expect((await visit(page)).panel).toBe(false);
});

for (const via of ["pointer", "keyboard"] as const) {
  test(`three choices made faster than their pages arrive: only the last is shown (${via})`, async ({ page }) => {
    await open(page, LEVEL);
    const pages = await holdFetches(page, "**/parts/**");
    const length = await entries(page), asked = (await counts(page)).requests;
    // What the picture sets off for, from here on.
    await page.evaluate(() => {
      const rig = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!;
      const places: string[] = ((window as unknown as { places: string[] }).places = []);
      rig.on("change", () => places.push(rig.routes.addressFromPlace(rig.state.place)));
    });
    for (const part of ["menagerie-crane", "wyrwood", "identity-keys"]) await activate(page, `#callout-${part}`, via);
    await expect.poll(pages.asked).toBe(3);
    await pages.release();
    await shown(page, "/parts/identity-keys/");
    await settledOn(page, await shotOf(page, "/parts/identity-keys/"));
    expect(await visit(page)).toMatchObject({ address: "/parts/identity-keys/", place: "/parts/identity-keys/", heading: "Identity keypad" });
    expect(await page.evaluate(() => (window as unknown as { places: string[] }).places)).toEqual(["/parts/identity-keys/"]);
    expect(await entries(page)).toBe(length + 1);
    expect((await counts(page)).requests).toBe(asked + 3);
  });
}

test("a step chosen while a page is still arriving wins", async ({ page }) => {
  await open(page, WIRE);
  const pages = await holdFetches(page, "**/parts/**");
  // A step offers its part once it is lit. The list under the steps has them all.
  await page.locator("#wire-events-n-nats-trunk").click();
  await expect.poll(pages.asked).toBe(1);
  await page.locator("#wire-events-s-3").click();
  await expect(page.locator("#marker-step-3.filled")).toHaveCount(1);
  await pages.release();
  expect(await visit(page)).toMatchObject({ address: `${WIRE}#step-3`, place: `${WIRE}#step-3`, step: "step-3" });
});

test("with the network off a choice leaves the visitor and the picture where they are", async ({ page, context }) => {
  await open(page, LEVEL);
  const before = await visit(page), picture = await stage(page);
  await context.setOffline(true);
  await page.locator("#callout-cabin").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".rig-status a")).toHaveAttribute("href", new RegExp(`${PART}$`));
  expect(await visit(page)).toEqual({ ...before, focus: "callout-cabin" });
  expect(await stage(page)).toEqual(picture);
});

test("a window made narrow and wide again with a plate open keeps the address, the plate and the focus", async ({ page }) => {
  await open(page, LEVEL);
  await page.locator("#callout-cabin").click();
  await shown(page, PART);
  await page.locator("#part-cabin-n-events").focus();
  const { width, height } = page.viewportSize()!, before = await visit(page);
  await page.setViewportSize({ width: 600, height });
  await settledOn(page, await phoneShot(page, PART));
  expect(await stage(page)).toMatchObject({ kind: "frames", set: "phone", created: 2 });
  expect({ ...(await visit(page)), scrollY: 0 }).toEqual({ ...before, scrollY: 0 });
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await stage(page))?.created, { timeout: 90_000 }).toBe(3);
  await settledOn(page, await shotOf(page, PART));
  expect(await stage(page)).toMatchObject({ kind: isLive() ? "live" : "frames", set: "desk" });
  expect({ ...(await visit(page)), scrollY: 0 }).toEqual({ ...before, scrollY: 0 });
  await expect(page.locator("[data-frame] .stage")).toHaveCount(1);
});

const phoneShot = (page: Page, address: string) => page.evaluate((address) =>
  document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.data.shots![address].phone[0], address);

test("a window made low is the page to read, with the picture of the place that was chosen", async ({ page }) => {
  await open(page, LEVEL);
  await openWords(page);
  await page.locator("#level-cabins-n-up").click();
  await shown(page, "/levels/workbench/");
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: 400 });
  await expect.poll(() => stage(page), { timeout: 30_000 }).toBe(null);
  await expect(page.locator("[data-frame] .stage")).toHaveCount(0);
  await expect(page.locator("img[data-frame-img]").first()).toBeVisible();
  await expect(page.locator("img[data-frame-img]").first()).toHaveAttribute("src", /\/frames\/bench\.desk\./);
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await stage(page))?.created, { timeout: 90_000 }).toBe(2);
  await settledOn(page, "bench");
});
