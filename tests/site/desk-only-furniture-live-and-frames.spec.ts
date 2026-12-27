// What stands round the view on the desk: the wordmark, the modes, the altimeter,
// the wire legend, a stop's names and its plate. docs/features/the-climb.yml and
// `Layout` in DESIGN.md say where and what each does. It runs over both stages.
// What is only a matter of the page's own style is asked with the Rig's script
// held back, which is also how the page is first painted.
import { expect, type Page } from "@playwright/test";
import { site } from "../../src/rig/routes.ts";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { cuts, focused, framesOnly, isLive, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { hold, LIVE } from "./live.ts";

const FURNITURE = /\/_astro\/furniture\.[^/]+\.js$/;
const CABINS = "/levels/cabins/", CRANE = "/parts/menagerie-crane/";
// The last are just above the height at which the page is one to read.
const WINDOWS = [[701, 800], [1024, 640], [1024, 768], [1152, 720], [1279, 800], [1280, 700], [1280, 800], [1440, 789], [1920, 1080], [2560, 1440], [1280, 510], [1280, 501], [1024, 501], [701, 501]] as const;

async function open(page: Page, address: string) {
  await cuts(page);
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
}
/** The page as it is painted, with none of its script. */
async function painted(page: Page, address: string) {
  // Still to come, and not failed: a page whose Rig has failed is another one.
  await page.route(/\/(the-rig|desk-start)\.[^/]+\.js$/, () => {});
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);
}
type Box = { name: string; left: number; top: number; right: number; bottom: number };
/** Each thing round the view by its name, where it is seen. */
const round = (page: Page) => page.evaluate(() => {
  const one = (name: string, el: Element) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    // As wide as its text, and not the empty rest of the row, and as high as its
    // lines, which are set closer than the letters' own boxes.
    const { top, bottom } = el.getBoundingClientRect(), { left, right } = (el.matches("h1, p") ? range : el).getBoundingClientRect();
    return { name, left, top, right, bottom };
  };
  const seen = (el: Element | null): el is Element => !!el?.getClientRects().length && getComputedStyle(el).visibility === "visible";
  const boxes: { name: string; left: number; top: number; right: number; bottom: number }[] = [];
  for (const [name, selector] of Object.entries({
    wordmark: ".wordmark", mode: ".modes a", mark: ".altimeter a", wire: ".legend a", name: ".names h1", sentence: ".names .sentence-short", control: ".names .open-plate",
  })) for (const el of document.querySelectorAll(selector)) if (seen(el)) boxes.push(one(`${name} ${el.textContent!.trim().slice(0, 20)}`, el));
  return boxes;
});
const over = (a: Box, b: Box, by = 0.5) => a.left < b.right - by && b.left < a.right - by && a.top < b.bottom - by && b.top < a.bottom - by;

for (const [width, height] of WINDOWS) {
  test(`at ${width} by ${height} nothing round the ten stops covers anything else, or leaves the window`, async ({ page }) => {
    framesOnly();
    await page.setViewportSize({ width, height });
    const wide = width >= 1280, said = width >= 1024 && height >= 700;
    for (const address of site.climb) {
      await painted(page, address);
      const boxes = await round(page), at = `${address} at ${width} by ${height}`;
      expect(boxes.map(({ name }) => name.split(" ")[0]).filter((name) => name !== "sentence"), at)
        .toEqual(["wordmark", ...Array(3).fill("mode"), ...Array(5).fill("mark"), ...Array(6).fill("wire"), "name", "control"]);
      expect(boxes.some(({ name }) => name.startsWith("sentence")), at).toBe(said && address !== "/landings/frame/");
      for (const [i, a] of boxes.entries()) {
        expect(a.left >= 0 && a.top >= 0 && a.right <= width && a.bottom <= height, `${a.name} is in the window, ${at}`).toBe(true);
        for (const b of boxes.slice(i + 1)) expect(over(a, b), `${a.name} over ${b.name}, ${at}`).toBe(false);
      }
      // The margin round the view, and the room the pictures leave for the words.
      const side = wide ? 40 : 24, end = wide && height >= 640 ? 24 : 16;
      const words = boxes.filter(({ name }) => /^(name|sentence|control|wire)/.test(name));
      expect(Math.min(...words.map((b) => b.left)), at).toBeCloseTo(side, 0);
      expect(height - Math.max(...words.map((b) => b.bottom)), at).toBeCloseTo(end, 0);
      const [w, h] = {
        "/": wide ? [440, 410] : [330, 410],
        "/levels/workbench/": wide ? [335, 365] : [265, 365],
        "/levels/cabins/": wide ? [500, 140] : [430, 140],
        "/landings/frame/": wide ? [420, 90] : [430, 90],
        "/landings/merge/": wide ? [420, 140] : [330, 180],
      }[address] ?? (wide ? [280, 365] : [230, 365]);
      // What a stop needs in a window lower than 640 is not measured in the-climb.
      if (height < 640) continue;
      expect(Math.max(...words.map((b) => b.right)) - side, `the words' width, ${at}`).toBeLessThanOrEqual(w + 0.5);
      expect(height - end - Math.min(...words.map((b) => b.top)), `the words' height, ${at}`).toBeLessThanOrEqual(h + 0.5);
    }
  });
}

test("the page has its last shape before any script has run, and its picture stands where the stage puts it", async ({ page, context }) => {
  framesOnly();
  const picture = (selector: string) => (page: Page) => page.locator(selector).first().evaluate((el) => { const { x, y, width, height } = el.getBoundingClientRect(); return [x, y, width, height]; });
  const plate = (page: Page) => page.evaluate(() => {
    const plate = document.querySelector(".panel:not([hidden])") ?? document.querySelector(".read:has(> .words)")!, h1 = document.querySelector(".words h1")!;
    return [plate, h1].map((el) => { const { x, y, width, height } = el.getBoundingClientRect(); return [x, y, width, height]; });
  });
  for (const [width, height] of [[1024, 640], [1280, 800], [1440, 1200]] as const) for (const address of ["/", CABINS, "/landings/merge/", CRANE, "/wires/events/", "/manifest/", "/parts/new-cabin/"]) {
    const before = await context.newPage(), at = `${address} at ${width} by ${height}`;
    await Promise.all([before, page].map((p) => p.setViewportSize({ width, height })));
    await painted(before, address);
    await open(page, address);
    expect(await round(before), at).toEqual(await round(page));
    if (!site.climb.includes(address)) expect(await plate(before), at).toEqual(await plate(page));
    const [painting, staged] = [await picture(".frame .still img")(before), await picture(".frames-stage .frame-picture")(page)];
    for (const [i, x] of staged.entries()) expect(Math.abs(painting[i] - x), `the picture, ${at}: ${painting} and ${staged}`).toBeLessThan(1);
    await before.close();
  }
});

test("before the Rig is there the rest of a stop's words are under the picture, and its control leads to them", async ({ page }) => {
  framesOnly();
  await painted(page, CABINS);
  const { height } = page.viewportSize()!;
  const tops = await page.locator("article .kicker, article .sentence, article .callout-list, article .neighbours").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(tops[0]).toBeGreaterThanOrEqual(height);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  await page.locator(".open-plate").click();
  await expect.poll(() => page.locator("article .kicker").evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(height / 2);
});

for (const late of ["the live stage", "the file that keeps the furniture"] as const) {
  test(`a visitor who has gone down to a stop's words is left there when ${late} comes late, and the words fold at the top of the page`, async ({ page }) => {
    test.skip(late === "the live stage" && !isLive(), "the frames stage is there as soon as it is asked for");
    await page.setViewportSize({ width: 1024, height: 640 });
    const held = await hold(page, late === "the live stage" ? LIVE : FURNITURE);
    await page.goto(CABINS);
    if (late !== "the live stage") await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    await expect.poll(held.asked).toBe(1);
    // As the page's own link leads down.
    await control(page).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    const reading = await page.evaluate(() => scrollY), words = page.locator("article .callout-list").first();
    const top = await words.evaluate((el) => el.getBoundingClientRect().top);
    held.release();
    // The live stage itself waits for them, once it is drawn.
    await page.locator(late === "the live stage" ? "the-rig[data-drawn]" : "the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => scrollY)).toBe(reading);
    expect(await words.evaluate((el) => el.getBoundingClientRect().top)).toBe(top);
    await expect(words).toBeVisible();
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator("body[data-round]").waitFor({ state: "attached" });
    // They opened it, and it is open.
    await expect(plate(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(plate(page)).toBeHidden();
    await control(page).click();
    await expect(plate(page)).toBeFocused();
  });
}

test.describe("the furniture that comes late undoes nothing that the visitor did", () => {
  /** Cabins with its stage, and the furniture's file still to come. */
  async function begun(page: Page) {
    await cuts(page);
    await page.setViewportSize({ width: 1024, height: 640 });
    const file = await hold(page, FURNITURE);
    await page.goto(CABINS);
    await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    await expect.poll(file.asked).toBe(1);
    return file;
  }
  const taken = (page: Page) => page.locator("body[data-round]").waitFor({ state: "attached" });
  /** From when it is taken over the page stands at its own stop's place, the cabins'. */
  const place = (page: Page) => page.evaluate(() => (document.body.hasAttribute("data-round") ? 2 * innerHeight : 0));
  const down = async (page: Page) => {
    await control(page).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  };
  const up = async (page: Page) => {
    await page.mouse.move(300, 300);
    await page.mouse.wheel(0, -3000);
    await expect.poll(async () => (await page.evaluate(() => scrollY)) - (await place(page))).toBe(0);
  };
  const select = (page: Page, selector: string) => page.evaluate((selector) => {
    getSelection()!.selectAllChildren(document.querySelector(selector)!);
    return getSelection()!.toString();
  }, selector);
  const selected = (page: Page) => page.evaluate(() => getSelection()!.toString());

  test("a plate that was open stays open, with what is selected in it", async ({ page }) => {
    const file = await begun(page);
    await down(page);
    const sentence = await select(page, "article .sentence");
    expect(sentence.length).toBeGreaterThan(100);
    file.release();
    await page.waitForTimeout(500);
    await up(page);
    await taken(page);
    await expect(plate(page)).toBeVisible();
    await expect(control(page)).toHaveAttribute("aria-expanded", "true");
    expect(await selected(page)).toBe(sentence);
    await page.keyboard.press("Escape");
    await expect(plate(page)).toBeHidden();
  });

  test("what is selected in the words is in the open plate, though its control was not used", async ({ page }) => {
    const file = await begun(page);
    await page.mouse.move(300, 300);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
    const caption = await select(page, "article .callout-list .caption");
    file.release();
    await page.waitForTimeout(500);
    expect(await selected(page)).toBe(caption);
    await up(page);
    await taken(page);
    expect(await selected(page)).toBe(caption);
    await expect(plate(page)).toBeVisible();
  });

  for (const id of ["level-cabins-open-plate", "level-cabins-c-cabin", "legend-events", "callout-cabin"]) {
    test(`the focus stays on ${id}, the open plate open, and the page where it is`, async ({ page }) => {
      const file = await begun(page);
      await down(page);
      await up(page);
      await page.locator(`#${id}`).evaluate((el) => el.focus({ preventScroll: true }));
      const where = async () => [(await page.evaluate(() => scrollY)) - (await place(page)), ...await page.evaluate(() => [...["h1", ".legend", ".altimeter", "[data-frame]"].flatMap((one) => { const { x, y } = document.querySelector(one)!.getBoundingClientRect(); return [Math.round(x), Math.round(y)]; })])];
      const before = await where();
      await page.evaluate(() => {
        const seen: string[] = [];
        Object.assign(window, { seen });
        document.addEventListener("focusin", ({ target }) => seen.push((target as Element).id));
      });
      file.release();
      await taken(page);
      await page.waitForTimeout(300);
      expect(await focused(page)).toBe(id);
      expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen), "nothing else had it on the way").toEqual([]);
      expect(await where()).toEqual(before);
      await expect(plate(page)).toBeVisible();
    });
  }
});

test("until there is a stage the links round the view are the browser's own", async ({ page }) => {
  test.skip(!isLive(), "the frames stage is there as soon as it is asked for");
  const live = await hold(page, LIVE);
  await page.goto(CRANE);
  await expect.poll(live.asked).toBe(1);
  await page.waitForTimeout(500);
  await page.locator(".skip").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.evaluate(() => { document.title = "the page that was"; });
  await page.locator('[data-mode="climb"]').click();
  await expect(page).toHaveURL(new RegExp(`${CABINS}$`));
  await expect(page).toHaveTitle(/Cabins/);
  expect(await page.evaluate(() => history.state?.inside ?? null), "a page of its own").toBe(null);
});

/** What is marked as current: the mode, the level and the wire. */
const current = (page: Page) => page.locator("nav > [aria-current=true]").evaluateAll((links) => links.map((link) => link.textContent!.replace(/\s*[\d–]+ m$/, "").trim()));
const entries = (page: Page) => page.evaluate(() => history.length);

test("the modes, the altimeter and the legend are links to places, and say where the visitor is", async ({ page }) => {
  await open(page, "/");
  const links = (selector: string) => page.locator(selector).evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(await links(".modes a")).toEqual(["/", "/wires/ingress/", "/manifest/"]);
  expect(await links(".altimeter a")).toEqual(["/", "/levels/legs-and-keel/", "/levels/cabins/", "/levels/workbench/", "/levels/rigging/"]);
  expect(await links(".legend a")).toEqual(["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"].map((wire) => `/wires/${wire}/`));
  expect(await current(page)).toEqual(["Climb", "Ground"]);
  for (const [selector, address, says] of [
    ['[data-level="cabins"]', CABINS, ["Climb", "Cabins"]],
    ['[data-wire="credentials"]', "/wires/credentials/", ["Wires", "Credentials"]],
    ['[data-mode="manifest"]', "/manifest/", ["Manifest"]],
    ['[data-level="rigging"]', "/levels/rigging/", ["Climb", "Rigging"]],
  ] as const) {
    await page.locator(selector).click();
    await shown(page, address);
    await settledOn(page, await shotOf(page, address));
    expect(await current(page), address).toEqual(says);
  }
  await page.evaluate(() => void document.querySelector<TheRig>("the-rig")!.navigator.go("/landings/prove/"));
  await shown(page, "/landings/prove/");
  expect(await current(page), "a landing is on the rigging").toEqual(["Climb", "Rigging"]);
  await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), CRANE);
  await shown(page, CRANE);
  expect(await current(page), "a part is on its level").toEqual(["Climb", "Cabins"]);
  await expect(page.locator(".names").filter({ visible: true })).toHaveCount(0);
});

test("a page says the same of where it is before any script has run", async ({ page }) => {
  framesOnly();
  for (const [address, says] of [["/", ["Climb", "Ground"]], ["/landings/own/", ["Climb", "Rigging"]], [CRANE, ["Climb", "Cabins"]], ["/wires/events/", ["Wires", "Events"]], ["/manifest/", ["Manifest"]]] as const) {
    await painted(page, address);
    expect(await current(page), address).toEqual(says);
  }
});

test("Climb closes what is open, and the stop that is shown makes no entry in the history", async ({ page }) => {
  await open(page, CABINS);
  const length = await entries(page);
  for (const link of ['[data-mode="climb"]', '[data-level="cabins"]']) await page.locator(link).click();
  expect(await entries(page)).toBe(length);
  await page.locator("#callout-menagerie-crane").focus();
  await page.keyboard.press("Enter");
  await shown(page, CRANE);
  await page.locator('[data-mode="climb"]').click();
  await shown(page, CABINS);
  await settledOn(page, "cabins");
  await expect.poll(() => focused(page)).toBe("callout-menagerie-crane");
  expect(await entries(page), "as Back would").toBe(length + 1);
});

const plate = (page: Page) => page.locator(".stop-plate");
const control = (page: Page) => page.locator(".open-plate");

test("Open plate opens the rest of a stop's words at the right, and Escape or Close plate closes them", async ({ page }) => {
  await open(page, CABINS);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(plate(page)).toBeHidden();
  const before = { stage: await stage(page), length: await entries(page), names: await page.locator(".callouts .callout:visible").count() };
  for (const close of ["Escape", "Close", "Climb"]) {
    await control(page).focus();
    await page.keyboard.press(close === "Escape" ? "Enter" : "Space");
    await expect(plate(page)).toBeVisible();
    await expect(plate(page)).toBeFocused();
    await expect(control(page)).toHaveAttribute("aria-expanded", "true");
    // The camera stays, and so does the address.
    expect(await stage(page)).toEqual(before.stage);
    await expect(page).toHaveURL(new RegExp(`${CABINS}$`));
    const [box, { width, height }] = [(await plate(page).boundingBox())!, page.viewportSize()!];
    expect([box.y, box.height, Math.round(box.width)]).toEqual([0, height, 430]);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    const modes = (await page.locator(".modes").boundingBox())!, first = (await plate(page).locator(".kicker").boundingBox())!;
    expect(first.y, "its words begin under the modes").toBeGreaterThan(modes.y + modes.height);
    // No name of a part is under it, and none that is hidden can have the focus.
    const names = await page.locator(".callouts .callout:visible").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().right));
    expect(names.length).toBeGreaterThan(0);
    expect(Math.max(...names)).toBeLessThanOrEqual(box.x);
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.getByText(close === "Close" ? "Close plate" : "Climb", { exact: true }).click();
    await expect(plate(page)).toBeHidden();
    await expect(control(page)).toHaveAttribute("aria-expanded", "false");
    await expect(control(page)).toBeFocused();
    await expect(page.locator(".callouts .callout:visible")).toHaveCount(before.names);
  }
  expect(await entries(page)).toBe(before.length);
  await page.locator(".skip").focus();
  await page.keyboard.press("Enter");
  await expect(plate(page)).toBeFocused();
  expect(await page.evaluate(() => [scrollY / innerHeight, location.hash])).toEqual([2, ""]);
  await plate(page).locator("#level-cabins-n-up").click();
  await shown(page, "/levels/workbench/");
  await expect(plate(page)).toBeHidden();
  expect(await focused(page)).toBe("level-workbench-heading");
});

test("text that is only in the closed plate can be found by the browser, which opens the plate at it", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "a link to a piece of text, which stands in for a search, is Chromium's");
  await open(page, CABINS);
  expect(await plate(page).getAttribute("hidden")).toBe("until-found");
  // The browser looks for the words, and shows what hides them. Were the plate not
  // drawn at all while it is closed, it would find nothing.
  await page.goto(`${CABINS}#:~:text=Sockets%20for%20Caddy`);
  await expect(plate(page)).toBeVisible();
  await expect(control(page)).toHaveAttribute("aria-expanded", "true");
  expect(await page.evaluate(() => [scrollY / innerHeight, document.querySelector("the-rig")!.hasAttribute("data-ready")])).toEqual([2, true]);
});

test("Back to a link in a stop's plate opens the plate, with the focus on the link", async ({ page }) => {
  await open(page, CABINS);
  await control(page).click();
  await plate(page).locator("#level-cabins-n-up").focus();
  await page.keyboard.press("Enter");
  await shown(page, "/levels/workbench/");
  await settledOn(page, "bench");
  await page.goBack({ waitUntil: "commit" });
  await shown(page, CABINS);
  await expect(plate(page)).toBeVisible();
  await expect(page.locator("#level-cabins-n-up")).toBeFocused();
});

/** That a control has the focus, and is in sight: in the window, in its plate and
 * under nothing else. */
async function inHand(page: Page, id: string) {
  await expect.poll(() => focused(page), { timeout: isLive() ? 90_000 : 5_000 }).toBe(id);
  // A place that is cut to is faded in by the browser, over all of the page.
  await expect.poll(() => seenAt(page, `#${id}`), { message: `${id} is in sight` }).toBe(true);
}
/** Whether a press in the middle of a control would reach it. */
const seenAt = (page: Page, selector: string) => page.locator(selector).evaluate((el) => {
  const { x, y, width, height } = el.getBoundingClientRect();
  return !!width && !!height && el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
});

test("the plate that was just opened is open, with the focus, after a reload and after a phone's width", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await open(page, CABINS);
  const opened = "level-cabins-open-plate-opened";
  await control(page).focus();
  await page.keyboard.press("Enter");
  await expect(plate(page)).toBeFocused();
  await page.reload();
  await ready(page);
  await inHand(page, opened);
  await expect(control(page)).toHaveAttribute("aria-expanded", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await stage(page))?.set).toBe("phone");
  await expect(page.locator("#level-cabins-heading")).toBeFocused();
  await page.setViewportSize({ width: 1024, height: 640 });
  await expect.poll(async () => (await stage(page))?.set, { timeout: 90_000 }).toBe("desk");
  await inHand(page, opened);
});

test("Back to a link far down a plate brings it into sight in the plate, and the page stays", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await open(page, CABINS);
  await control(page).click();
  // Down to the last link by keyboard, as a visitor comes to it.
  for (let i = 0; i < 20 && await focused(page) !== "level-cabins-n-up"; i++) await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await shown(page, "/levels/workbench/");
  await page.goBack({ waitUntil: "commit" });
  await shown(page, CABINS);
  await inHand(page, "level-cabins-n-up");
  expect(await page.evaluate(() => [scrollY / innerHeight, document.querySelector(".stop-plate")!.scrollTop > 0])).toEqual([2, true]);
});

for (const [id, to] of [["altimeter-workbench", "/levels/workbench/"], ["legend-events", "/wires/events/"], ["mode-manifest", "/manifest/"]] as const) {
  test(`Back returns the keyboard to what was chosen round the view: ${id}`, async ({ page }) => {
    await open(page, CABINS);
    await page.locator(`nav > [href="${to}"]`).first().focus();
    if (id === "legend-events") await page.locator(`.legend [href="${to}"]`).focus();
    await page.keyboard.press("Enter");
    await shown(page, to);
    await page.goBack({ waitUntil: "commit" });
    await shown(page, CABINS);
    await inHand(page, id);
  });
}

test("in a narrow window an open plate covers nothing that the keyboard can reach", async ({ page }) => {
  await page.setViewportSize({ width: 701, height: 800 });
  for (const address of [CABINS, "/landings/frame/", "/landings/merge/", "/levels/workbench/", "/"]) {
    await open(page, address);
    await control(page).click();
    const reach = ".wordmark, .modes a, .altimeter a, .legend a, .open-plate, .stop-plate .panel-close";
    for (const link of await page.locator(reach).all()) expect(await link.evaluate((el) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      // Its ends as well as its middle.
      return [left + 2, (left + right) / 2, right - 2].map((x) => !!document.elementFromPoint(x, (top + bottom) / 2)?.closest("a, button")?.isSameNode(el));
    }), `${await link.textContent()}, ${address}`).toEqual([true, true, true]);
    const edge = await plate(page).evaluate((el) => el.getBoundingClientRect().left);
    for (const name of await page.locator(".callouts > a:visible").all()) expect((await name.boundingBox())!.x, address).toBeLessThan(edge);
  }
  await open(page, CRANE);
  const right = await page.locator(".panel").evaluate((el) => el.getBoundingClientRect().left);
  for (const { name, right: to } of await round(page)) if (!/^mode/.test(name)) expect(to, name).toBeLessThan(right);
});

const LINE = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";
for (const [width, height] of [[701, 800], [800, 800], [1023, 640], [900, 501]] as const) {
  test(`at ${width} by ${height} the status line is on the picture, and covers no control`, async ({ page }) => {
    framesOnly();
    await page.setViewportSize({ width, height });
    for (const [address, close] of [[CABINS, ".stop-plate .panel-close"], [CRANE, "#rig-close"]] as const) {
      await open(page, address);
      if (address === CABINS) await control(page).click();
      const line = page.locator(".rig-status");
      await expect(line).toHaveText(LINE);
      for (const link of await page.locator(`.wordmark, .modes a, .altimeter a, .legend a, .open-plate:visible, ${close}`).all())
        expect(await link.evaluate((el) => { const { x, y, width, height } = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(x + width / 2, y + height / 2)); }), `${await link.textContent()}, ${address}`).toBe(true);
      const box = (await line.boundingBox())!, edge = (await page.locator(address === CABINS ? ".stop-plate" : ".panel").boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(edge.x);
      expect(box.y).toBeGreaterThan((await page.locator(".wordmark").boundingBox())!.y + 20);
    }
  });
}

test("a plate is set in the design's type: no word is cut, no weight is made up, and nothing named is smaller than 14 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/parts/rack-agents-search-comms/");
  const type = (selector: string) => page.locator(selector).first().evaluate((el) => {
    const { fontFamily, fontWeight, fontSize } = getComputedStyle(el);
    return `${fontFamily.split(",")[0].replaceAll('"', "")} ${fontWeight} ${fontSize}`;
  });
  expect(await type(".panel h1")).toBe("Syne 800 28px");
  // Each word of the name is on one line.
  expect(await page.locator(".panel h1").evaluate((h1) => {
    const text = h1.firstChild!, range = document.createRange();
    return [...text.textContent!.matchAll(/\S+/g)].filter(({ 0: word, index }) => {
      range.setStart(text, index);
      range.setEnd(text, index + word.length);
      return range.getClientRects().length > 1;
    }).map(([word]) => word);
  })).toEqual([]);
  expect(await type("#rig-close")).toBe("Martian Mono 700 14px");
  for (const selector of [".panel .kicker", ".panel dt"]) expect(await type(selector), selector).toBe("Martian Mono 400 14px");
  // The control is on the kicker's line, and the name is under both.
  const [close, kicker, name] = await Promise.all(["#rig-close", ".panel .kicker", ".panel h1"].map(async (one) => (await page.locator(one).first().boundingBox())!));
  expect(close.y).toBeLessThanOrEqual(kicker.y + kicker.height / 2);
  expect(close.y + close.height).toBeGreaterThanOrEqual(kicker.y + kicker.height / 2);
  expect(name.y).toBeGreaterThanOrEqual(close.y + close.height);
  // No text in a plate asks for a weight that its family is not loaded in.
  for (const address of ["/parts/new-cabin/", "/wires/telemetry/", "/landings/review/", "/parts/xolotl/", "/wires/events/"]) {
    await open(page, address);
    if (address.startsWith("/landings")) await control(page).click();
    expect(await page.locator(".panel:not([hidden]), .stop-plate").first().evaluate((plate) => {
      const loaded = ["Syne 800", "Instrument Sans 500", "Martian Mono 400", "Martian Mono 700"], other = new Set<string>();
      const texts = document.createTreeWalker(plate, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const el = texts.currentNode.parentElement!;
        if (!texts.currentNode.textContent!.trim() || !el.getClientRects().length) continue;
        const { fontFamily, fontWeight, fontSize } = getComputedStyle(el), family = fontFamily.split(",")[0].replaceAll('"', "");
        if (!loaded.includes(`${family} ${fontWeight}`) || parseFloat(fontSize) < 14) other.add(`${el.tagName}.${el.className} ${family} ${fontWeight} ${fontSize}`);
      }
      return [...other];
    }), address).toEqual([]);
  }
});

for (const how of ["refused", "late"] as const) {
  test(`with the file that keeps the furniture ${how}, every way on still leads to a whole page`, async ({ page }) => {
    await cuts(page);
    let release = () => {};
    const held = new Promise<void>((done) => { release = done; });
    await page.route(FURNITURE, async (route) => {
      if (how === "refused") return route.abort();
      await held;
      await route.continue().catch(() => {});
    });
    const begun = async (address: string) => {
      await page.goto(address);
      await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    };
    /** That the page is the one for its address, made anew and not by the Rig. */
    const whole = async (address: string, says: string[]) => {
      await expect(page).toHaveURL(new RegExp(`${address}(#.*)?$`));
      // The page can still be loading, and a look at it then is lost.
      await expect(async () => {
        expect(await current(page)).toEqual(says);
        await expect(page.locator(`article[data-words][data-address="${address}"]`)).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 20_000 });
    };
    await begun(CABINS);
    await control(page).click();
    await expect.poll(() => page.locator("article .kicker").evaluate((el) => el.getBoundingClientRect().top), { message: "Open plate leads down to the words" }).toBeLessThan(200);
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('.altimeter [data-level="workbench"]').click();
    await whole("/levels/workbench/", ["Climb", "Workbench"]);
    await page.goBack();
    await whole(CABINS, ["Climb", "Cabins"]);
    // What is no link: the control that closes a part's plate.
    await begun(CRANE);
    await page.keyboard.press("Escape");
    await whole(CABINS, ["Climb", "Cabins"]);
    if (how === "late") {
      await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
      release();
      await page.locator("body[data-round]").waitFor({ state: "attached" });
      await control(page).click();
      await expect(plate(page)).toBeFocused();
    }
  });
}

for (const close of ["Escape", "Close plate"]) {
  test(`with the furniture's file refused, ${close} leaves the container after a step of it is chosen`, async ({ page }) => {
    if (!isLive()) test.setTimeout(90_000);
    await cuts(page);
    await page.route(FURNITURE, (route) => route.abort());
    await page.goto("/parts/new-cabin/");
    await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    await settledOn(page, "container-step-12");
    await page.locator("#part-new-cabin-s-6").click();
    await settledOn(page, "container-step-6");
    expect(await page.evaluate(() => [history.state.inside, history.state.steps])).toEqual([false, 1]);
    if (close === "Escape") await page.keyboard.press("Escape");
    else await page.locator("#rig-close").click();
    // The page there is loaded in full, once the picture on its way is drawn.
    await expect(page).toHaveURL(new RegExp(`${CABINS}$`), { timeout: 60_000 });
    await expect(page.locator(`article[data-words][data-address="${CABINS}"]`)).toBeVisible();
    expect(await page.locator("[data-stop]").getAttribute("data-stop")).toBe("cabins");
  });
}

test("a link far down the words that has the focus on a phone is in sight in the plate when the window is widened", async ({ page }) => {
  for (const id of ["level-cabins-n-up", "level-cabins-c-identity-keys"]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(CABINS);
    await page.locator("the-rig[data-ready]").waitFor({ state: "attached", timeout: 90_000 });
    // The desk lists what a phone has behind More.
    if (!await page.locator(`#${id}`).isVisible()) continue;
    await page.locator(`#${id}`).focus();
    await page.setViewportSize({ width: 1024, height: 640 });
    await expect.poll(async () => (await stage(page))?.set, { timeout: 90_000 }).toBe("desk");
    await inHand(page, id);
    expect(await page.evaluate(() => scrollY / innerHeight)).toBe(2);
  }
});

for (const [width, height] of [[701, 501], [701, 640], [701, 800], [1024, 501]] as const) {
  test(`at ${width} by ${height} what could not be fetched is told in the clear, with its whole address`, async ({ page, context }) => {
    framesOnly();
    await page.setViewportSize({ width, height });
    for (const [from, link] of [[CABINS, "#altimeter-workbench"], ["/levels/workbench/", ".stop-plate [data-part=rack-agents-search-comms]"]] as const) {
      await open(page, from);
      await control(page).click();
      await context.setOffline(true);
      await page.locator(link).click();
      const line = page.locator(".rig-status"), address = line.locator("a");
      await expect(address).toBeVisible();
      // Its height moves the altimeter in the frame after.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const box = (await line.boundingBox())!, told = (await address.boundingBox())!, edge = (await plate(page).boundingBox())!;
      const at = `${from} at ${width} by ${height}`;
      expect(told.x >= box.x && told.x + told.width <= box.x + box.width && told.y + told.height <= box.y + box.height, `the address is on the paper, ${at}`).toBe(true);
      if (width < 1024) expect(box.x + box.width, at).toBeLessThanOrEqual(edge.x);
      const said: Box = { name: "the line", left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
      for (const other of await round(page)) expect(over(said, other), `the line over ${other.name}, ${at}`).toBe(false);
      const boxes = await round(page);
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(over(a, b), `${a.name} over ${b.name}, ${at}`).toBe(false);
      await context.setOffline(false);
    }
  });
}

test("at 701 by 501 the longest message has its place beside every stop's plate, and the altimeter still climbs", async ({ page, context }) => {
  framesOnly();
  await page.setViewportSize({ width: 701, height: 501 });
  for (const from of site.climb) {
    await open(page, from);
    await control(page).click();
    await context.setOffline(true);
    // The part with the longest address of all.
    const longest = await page.evaluate(() => {
      const { data, navigator } = document.querySelector<TheRig>("the-rig")!;
      const [longest] = Object.keys(data.shots!).filter((address) => !address.includes("#")).sort((a, b) => b.length - a.length);
      void navigator.go(longest);
      return longest;
    });
    const line = page.locator(".rig-status");
    await expect(line.locator("a")).toHaveText(longest);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    const paper = (await line.boundingBox())!, address = (await line.locator("a").boundingBox())!, edge = (await plate(page).boundingBox())!;
    expect(paper.x + paper.width, from).toBeLessThanOrEqual(edge.x);
    expect(address.x + address.width <= paper.x + paper.width && address.y + address.height <= paper.y + paper.height, `the address is on the paper, ${from}`).toBe(true);
    const boxes = [...await round(page), { name: "the line", left: paper.x, top: paper.y, right: paper.x + paper.width, bottom: paper.y + paper.height }];
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(over(a, b), `${a.name} over ${b.name}, ${from}`).toBe(false);
    // All five, from the foot of the first column up, and then of the second.
    const marks = await page.locator(".altimeter a").evaluateAll((all) => all.map((el) => { const { left, bottom } = el.getBoundingClientRect(); return [el.querySelector("span")!.textContent, left, bottom] as const; }));
    expect(marks.map(([name]) => name)).toEqual(["Ground", "Legs and keel", "Cabins", "Workbench", "Rigging"]);
    const [ground, legs, cabins, bench, rigging] = marks;
    expect([legs, cabins].every(([, left]) => left === ground[1]) && bench[1] > ground[1] && rigging[1] === bench[1], "two columns").toBe(true);
    expect(ground[2] > legs[2] && legs[2] > cabins[2] && bench[2] > rigging[2] && bench[2] === ground[2], "each from its foot up").toBe(true);
    await context.setOffline(false);
  }
});

test("the title on the front page gives way to the message beside a plate alone, and has its size and the room under it back when the message goes", async ({ page, context }) => {
  framesOnly();
  await page.setViewportSize({ width: 701, height: 501 });
  await open(page, "/");
  // The size, and the room that is kept for a line under the title.
  const title = () => page.evaluate(() => [
    getComputedStyle(document.querySelector(".names h1")!).fontSize,
    Math.round(document.querySelector(".names .open-plate")!.getBoundingClientRect().top - document.querySelector(".names h1")!.getBoundingClientRect().bottom),
  ]);
  const say = (words: string) => page.evaluate((words) => document.querySelector<TheRig>("the-rig")!.tour.say(words), words);
  const whole = await title();
  expect(whole[0]).toBe("72px");
  expect(whole[1]).toBeGreaterThanOrEqual(42);
  await context.setOffline(true);
  await page.locator("#altimeter-workbench").click();
  await expect(page.locator(".rig-status a")).toBeVisible();
  expect(await title(), "with no plate").toEqual(whole);
  await control(page).click();
  const beside = await title();
  expect(beside[0], "beside a plate").toBe("36px");
  expect(beside[1]).toBeLessThan(42);
  await context.setOffline(false);
  // A line about the stage can be left from before, and then is said again.
  await page.evaluate(() => { Object.assign(document.querySelector<TheRig>("the-rig")!.tour, { stageNote: "" }); });
  await say("");
  await expect(page.locator(".rig-status")).toBeEmpty();
  await expect(plate(page)).toBeVisible();
  expect(await title(), "when the message has gone").toEqual(whole);
});

test("the marks are laid out again when the status line has moved the altimeter", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 800 });
  await open(page, CRANE);
  const top = () => page.locator(".altimeter").evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  // Where the altimeter is each time that they are.
  await page.evaluate(() => {
    const { tour } = document.querySelector<TheRig>("the-rig")!, { layout } = tour, laid: number[] = [];
    Object.assign(window, { laid });
    tour.layout = (...how) => { laid.push(document.querySelector(".altimeter")!.getBoundingClientRect().top); layout.apply(tour, how); };
    document.querySelector(".rig-status")!.textContent = "A line that is long enough to take three rows of a window as narrow as this one, whatever it is that there is to say of the picture in it.";
  });
  await expect.poll(() => page.evaluate(() => (window as unknown as { laid: number[] }).laid.at(-1) ?? 0)).toBeGreaterThan(before + 20);
  expect(await page.evaluate(() => (window as unknown as { laid: number[] }).laid.at(-1))).toBe(await top());
});

test("by keyboard: the skip link, the wordmark, the modes, the altimeter from the ground up, the control, the wires, then the names of parts", async ({ page }) => {
  await open(page, CABINS);
  const order: string[] = [];
  for (let i = 0; i < 17; i++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => {
      const el = document.activeElement!, name = el.classList[0] ?? el.parentElement!.classList[0];
      const ring = getComputedStyle(el);
      return ring.outlineStyle === "none" || el.getBoundingClientRect().width === 0 ? `${name}, with no ring` : name;
    }));
  }
  expect(order).toEqual(["skip", "wordmark", ...Array(3).fill("modes"), ...Array(5).fill("altimeter"), "open-plate", ...Array(6).fill("legend")]);
  await page.keyboard.press("Tab");
  expect(await focused(page)).toMatch(/^callout-/);
});

/** Every element of the article in its order, with the words that are its own.
 * The phone's More control moves its own list. */
const words = (page: Page) => page.locator("article[data-words]").evaluate((el) => [...el.querySelectorAll(":not(.phone-more *)")].map((el) =>
  `${el.tagName} ${el.id} ${[...el.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent!.trim()).join("")}`));

test("a window made narrow with the plate open is the phone's page, whole and in its order, and has its plate when it is wide again", async ({ page }) => {
  await page.route(/\.js$/, (route) => route.abort());
  await page.goto(CABINS);
  const built = await words(page);
  await page.unroute(/\.js$/);
  await open(page, CABINS);
  await control(page).click();
  await plate(page).locator("#level-cabins-c-cabin").focus();
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: 600, height });
  await expect.poll(async () => (await stage(page))?.set).toBe("phone");
  await settledOn(page, "cabins");
  expect(await words(page)).toEqual(built);
  await expect(plate(page)).toHaveCount(0);
  await expect(page.locator(".modes, .altimeter, .legend, .open-plate, .sentence-short").filter({ visible: true })).toHaveCount(0);
  await expect(page.locator("#level-cabins-c-cabin")).toBeFocused();
  await page.setViewportSize({ width, height });
  await expect.poll(async () => (await stage(page))?.set, { timeout: 90_000 }).toBe("desk");
  await expect(plate(page)).toBeVisible();
  await expect(page.locator("#level-cabins-c-cabin")).toBeFocused();
});

/** The steps of the container whose pictures the page asks for, but for the last,
 * which is the page's own. */
function stepsAskedFor(page: Page) {
  const asked = new Set<number>();
  page.on("request", (request) => { const step = /\/container-step-(\d+)\.desk\..*webp$/.exec(request.url()); if (step && step[1] !== "12") asked.add(Number(step[1])); });
  return () => [...asked].sort((a, b) => a - b);
}
const CONTAINER = "/parts/new-cabin/";
const toItsEnd = async (page: Page, selector: string) => {
  const end = await page.locator(selector).evaluate(async (el) => {
    for (let y = 0; y < el.scrollHeight; y += el.clientHeight / 2) { el.scrollTop = y; await new Promise((done) => setTimeout(done, 50)); }
    return Math.round(el.scrollHeight - el.scrollTop - el.clientHeight);
  });
  expect(end).toBeLessThan(2);
  await page.waitForTimeout(300);
};

test("the container's list beside the Rig has no small pictures", async ({ page }) => {
  await cuts(page);
  await open(page, CONTAINER);
  await expect(page.locator(".panel .steps > li")).toHaveCount(12);
  await expect(page.locator(".still-small").filter({ visible: true })).toHaveCount(0);
});

test("before any script the container's list asks for no small pictures, and it has them once the Rig is known not to come", async ({ page }) => {
  framesOnly();
  const asked = stepsAskedFor(page);
  await painted(page, CONTAINER);
  expect(asked(), "as it opens").toEqual([]);
  await toItsEnd(page, ".read");
  expect(asked(), "read to its end").toEqual([]);
  await page.evaluate(() => document.documentElement.classList.add("rig-failed"));
  await expect(page.locator(".still-small").filter({ visible: true })).toHaveCount(12);
  await toItsEnd(page, ".read");
  await expect.poll(asked).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
});

test("a phone on its side keeps the small pictures in the container's list", async ({ page }) => {
  framesOnly();
  await page.setViewportSize({ width: 844, height: 390 });
  await painted(page, CONTAINER);
  await expect(page.locator(".still-small").filter({ visible: true })).toHaveCount(12);
});

test("a plate is no more than half of a narrow window", async ({ page }) => {
  framesOnly();
  await page.setViewportSize({ width: 720, height: 800 });
  await painted(page, CRANE);
  expect((await page.locator(".read").boundingBox())!.width).toBeLessThanOrEqual(360);
  await page.setViewportSize({ width: 1024, height: 800 });
  expect((await page.locator(".read").boundingBox())!.width).toBe(430);
});

test("the long name of the agent tools' rack is clear of what stands round the view at 1024 pixels", async ({ page }) => {
  for (const height of [640, 768]) {
    await page.setViewportSize({ width: 1024, height });
    await open(page, "/levels/workbench/");
    const { x, y, width, height: h } = (await page.locator("#callout-rack-agents-search-comms").boundingBox())!;
    const name = { name: "the name", left: x, top: y, right: x + width, bottom: y + h };
    for (const box of await round(page)) expect(over(name, box), box.name).toBe(false);
  }
});

test.describe("with script off", () => {
  test.use({ javaScriptEnabled: false });
  test("the desk's page is one to read: the picture whole, the words under it, and the ways round as links", async ({ page }) => {
    framesOnly();
    await page.goto(CABINS);
    const [picture, words] = [(await page.locator(".frame").boundingBox())!, (await page.locator("article .sentence").boundingBox())!];
    expect(picture.width / picture.height).toBeCloseTo(1.6, 1);
    expect(words.y).toBeGreaterThan(picture.y + picture.height);
    await expect(page.locator(".open-plate, .sentence-short").filter({ visible: true })).toHaveCount(0);
    for (const [nav, links] of [[".modes", 3], [".altimeter", 5], [".legend", 6]] as const) await expect(page.locator(`${nav} a:visible`)).toHaveCount(links);
    await page.locator('.altimeter [data-level="workbench"]').click();
    await expect(page).toHaveURL(/\/levels\/workbench\/$/);
  });
});
