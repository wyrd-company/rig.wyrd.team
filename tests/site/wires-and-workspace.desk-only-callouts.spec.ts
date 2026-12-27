// A wire's panel and the container's plate on the desk, over the live stage and
// over the frames, as docs/features/a-traced-wire.yml and the-workspace-opens.yml
// say.
import { expect, type Page } from "@playwright/test";
import { cuts, focused, holdFetches, isLive, openWords, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { PORTS } from "../../src/rig/views/workspace/ports.ts";
import { cabinPorts } from "../../src/scene/routes.js";

const WIRES = ["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"];
const CONTAINER = "/parts/new-cabin/", CABINS = "/levels/cabins/";
async function open(page: Page, address: string) {
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
}
const lit = (page: Page) => page.locator(".panel li[aria-current=step]").evaluateAll((all) => all.map((li) => li.id).join());
const filled = (page: Page) => page.locator(".callouts > .step-marker.filled").evaluateAll((all) => all.map((mark) => mark.id).join());
/** The steps that look lit in the panel, by their row, its edge or their number. */
const marked = (page: Page) => page.locator(".panel ol.steps > li").evaluateAll((all) => {
  const looks = all.map((li) => {
    const row = getComputedStyle(li), number = getComputedStyle(li.querySelector(".step-number")!);
    return [row.backgroundColor, row.borderLeftColor, number.backgroundColor, number.color, number.borderTopColor];
  });
  // Most steps look one way, and what differs in anything from that is marked. Of two or
  // three there can be no most: a row that is not marked has nothing behind it.
  const plain = looks.find(([row]) => row === "rgba(0, 0, 0, 0)");
  return looks.flatMap((look, i) => (String(look) === String(plain) ? [] : [i + 1]));
});
const chosen = async (page: Page, step: number) => {
  await expect.poll(() => lit(page)).toBe(`step-${step}`);
  await expect.poll(() => filled(page)).toBe(`marker-step-${step}`);
  expect(new URL(page.url()).hash).toBe(`#step-${step}`);
};

test.beforeEach(({ page }) => cuts(page));

test("a step is chosen from its neighbour, and the ends keep the focus", async ({ page }) => {
  await open(page, "/wires/telemetry/#step-1");
  const previous = page.locator("#wire-telemetry-previous-step"), next = page.locator("#wire-telemetry-next-step");
  await expect(previous).toHaveText("Previous step");
  await expect(next).toHaveText("Next step");
  await expect(previous).toHaveAttribute("aria-disabled", "true");
  const length = await page.evaluate(() => history.length), view = (await stage(page))!.wanted;
  await next.focus();
  await page.keyboard.press("Enter");
  await chosen(page, 2);
  expect(await marked(page)).toEqual([2]);
  await expect(previous).toHaveAttribute("aria-disabled", "false");
  await page.keyboard.press("Enter");
  await chosen(page, 3);
  expect(await marked(page)).toEqual([3]);
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Enter");
  await chosen(page, 3);
  expect(await marked(page)).toEqual([3]);
  expect(await focused(page)).toBe("wire-telemetry-next-step");
  expect(await page.evaluate(() => history.length)).toBe(length + 2);
  expect((await stage(page))!.wanted).toBe(view);
  // What is read of a step that is chosen: its number, its title and its line.
  const { title, line } = await page.locator("#step-3").evaluate((li) => ({ title: li.querySelector(".step-title")!.textContent, line: li.querySelector("p")!.textContent }));
  await expect(page.locator(".panel .said")).toHaveText(`3 ${title} ${line}`);
  await previous.click();
  await chosen(page, 2);
  expect(await marked(page)).toEqual([2]);
  // The wire again, where the page was opened at a step of it. Over the frames none is lit.
  await page.locator('.legend [data-wire="telemetry"]').click();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await expect.poll(() => lit(page)).toBe("");
  expect(await marked(page)).toEqual([]);
});

test("Previous step and Next step stay in sight with the focus, and so does the step they choose", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 580 });
  await open(page, "/wires/events/#step-1");
  /** How far the control with the focus and the chosen step are inside what is seen
   * of the panel: the step under the controls. */
  const inside = () => page.evaluate(() => {
    const panel = document.querySelector(".panel")!, top = panel.getBoundingClientRect().top + panel.clientTop, foot = top + panel.clientHeight;
    const box = (of: Element) => of.getBoundingClientRect(), control = box(document.activeElement!), step = box(document.querySelector(".panel li[aria-current=step]")!);
    const at = document.elementFromPoint(control.left + control.width / 2, control.top + control.height / 2);
    return { control: Math.round(Math.min(control.top - top, foot - control.bottom)), step: Math.round(Math.min(step.top - box(document.querySelector(".step-through")!).bottom, foot - step.bottom)), over: at?.id };
  });
  const through = async (id: string, steps: number[]) => {
    await page.locator(id).focus();
    for (const step of steps) {
      await page.keyboard.press("Enter");
      await chosen(page, step);
      const { control, step: room, over } = await inside();
      expect.soft(control, `${id} at step ${step}`).toBeGreaterThanOrEqual(0);
      expect.soft(over, `nothing is on it at step ${step}`).toBe(id.slice(1));
      expect.soft(room, `step ${step} is whole`).toBeGreaterThanOrEqual(-1);
    }
    expect(await focused(page)).toBe(id.slice(1));
  };
  await through("#wire-events-next-step", [2, 3, 4, 5]);
  await through("#wire-events-previous-step", [4, 3, 2, 1]);
  // Tab goes back up the steps, and none it comes to is under the controls.
  await page.locator("#wire-events-s-5").focus();
  for (const step of [4, 3, 2, 1]) {
    while ((await focused(page)) !== `wire-events-s-${step}`) await page.keyboard.press("Shift+Tab");
    const [link, controls] = await page.evaluate(() => [document.activeElement!.getBoundingClientRect().top, document.querySelector(".step-through")!.getBoundingClientRect().bottom]);
    expect.soft(link, `the link of step ${step}`).toBeGreaterThanOrEqual(controls - 1);
  }
});

test("a page that is opened at a wire's last step has it whole under the controls", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 520 });
  await open(page, "/wires/events/#step-5");
  const room = () => page.evaluate(() => {
    const step = document.querySelector("#step-5")!.getBoundingClientRect();
    return Math.round(Math.min(step.top - document.querySelector(".step-through")!.getBoundingClientRect().bottom, innerHeight - step.bottom));
  });
  expect(await room()).toBeGreaterThanOrEqual(0);
  await page.reload();
  await ready(page);
  expect(await room()).toBeGreaterThanOrEqual(0);
});

test("the same wire again wins over a page that is still arriving", async ({ page }) => {
  await open(page, "/wires/events/");
  const pages = await holdFetches(page, "**/parts/**"), length = await page.evaluate(() => history.length);
  await page.locator("#wire-events-n-nats-trunk").click();
  await expect.poll(pages.asked).toBe(1);
  await page.locator('.legend [data-wire="events"]').click();
  await pages.release();
  expect(new URL(page.url()).pathname).toBe("/wires/events/");
  await expect(page.locator("#wire-events-heading")).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test("Tab goes through a wire's panel in order, each step with its part while it is lit, and not through the marks", async ({ page }) => {
  await open(page, "/wires/telemetry/#step-2");
  await page.locator("#rig-close").focus();
  const order = [await focused(page)];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    order.push(await focused(page));
  }
  expect(order).toEqual(["rig-close", "wire-telemetry-previous-step", "wire-telemetry-next-step", ...[1, 2].map((n) => `wire-telemetry-s-${n}`), "wire-telemetry-p-2", "wire-telemetry-s-3"]);
  expect(await page.locator(".callouts > .step-marker").evaluateAll((all) => all.map((mark) => (mark as HTMLElement).tabIndex))).toEqual([-1, -1, -1]);
  // The part of the step opens as any link's does.
  await page.locator("#wire-telemetry-p-2").click();
  await shown(page, "/parts/clickhouse/");
});

test("the same wire again is a step within it: closing leaves it", async ({ page }) => {
  await open(page, CABINS);
  const legend = page.locator('.legend [data-wire="credentials"]');
  await legend.click();
  await shown(page, "/wires/credentials/");
  await settledOn(page, "wire-credentials");
  const length = await page.evaluate(() => history.length);
  await legend.click();
  expect(await page.evaluate(() => history.length)).toBe(length);
  await page.locator("#wire-credentials-s-4").click();
  await chosen(page, 4);
  await legend.click();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await expect.poll(() => lit(page)).toBe("");
  expect(await page.evaluate(() => history.length)).toBe(length + 2);
  await page.goBack();
  await chosen(page, 4);
  await page.goForward();
  await expect.poll(() => new URL(page.url()).hash).toBe("");
  await page.keyboard.press("Escape");
  await shown(page, CABINS);
});

test("what is missing on a wire is said at its loose end, clear of its marks", async ({ page }) => {
  await open(page, "/wires/telemetry/");
  const gap = page.locator(".callouts > .gap-name");
  await expect(gap).toHaveText("Not connected");
  await expect(gap).toBeVisible();
  await expect(page.locator(".panel ol.steps + .gap")).toContainText("Not connected");
  await open(page, "/wires/events/");
  await expect(gap).toHaveCount(0);
});

test("no mark of a wire stands under what is round the view, or on another", async ({ page }) => {
  test.setTimeout(isLive() ? 400_000 : 120_000);
  for (const [width, height] of [[1280, 800], [1024, 640], [1024, 768], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const wire of WIRES) {
      await open(page, `/wires/${wire}/#step-1`);
      const boxes = await page.evaluate(() => {
        const box = (el: Element) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom, name: el.id || el.className }; };
        const seen = (el: Element) => el.getClientRects().length && getComputedStyle(el).visibility === "visible";
        return {
          marks: [...document.querySelectorAll(".callouts > .step-marker")].map(box),
          round: [...document.querySelectorAll("[data-keep-clear], .panel, .picture-button")].filter(seen).map(box),
        };
      });
      expect(boxes.marks.length, `${wire} at ${width}`).toBe(await page.locator(".panel ol.steps > li").count());
      const over = boxes.marks.flatMap((a, i) => [...boxes.round, ...boxes.marks.slice(i + 1)]
        .filter((b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5).map((b) => `${a.name} on ${b.name}`));
      expect.soft(over, `${wire} at ${width} by ${height}`).toEqual([]);
    }
  }
});

test("each wire's name at the open container is the scene's own place for it", async ({ page }) => {
  expect(Object.fromEntries(Object.entries(PORTS).map(([wire, { at, step }]) => [wire, [at, step]]))).toEqual(
    Object.fromEntries(Object.entries(cabinPorts).map(([wire, { waypoint, step }]) => [wire,
      // Its first step is the rack behind the socket.
      [wire === "model-exchanges" ? "group-connection-strip.in" : "at" in waypoint ? waypoint.at : waypoint.open, step]])));
  await open(page, `${CONTAINER}#step-11`);
  // The step it is opened at is whole, under the control that stays at the head.
  const [step, play] = await page.evaluate(() => ["#step-11", "[data-play-steps]"].map((of) => document.querySelector(of)!.getBoundingClientRect().toJSON()));
  if (play.height) expect(step.top).toBeGreaterThanOrEqual(play.bottom);
  const names = page.locator(".callouts > .wire-name");
  // A picture's record has no place for a socket that is no part.
  await expect(names).toHaveCount(isLive() ? 6 : 5);
  expect(await names.evaluateAll((all) => all.filter((el) => getComputedStyle(el).visibility !== "visible").map((el) => el.textContent))).toEqual([]);
  await page.locator(".wire-name[data-wire=events]").click();
  await shown(page, "/wires/events/");
  await chosen(page, 4);
  await page.goBack();
  await settledOn(page, "container-step-11");
  await expect(names).toHaveCount(isLive() ? 6 : 5);
  await page.locator("#part-new-cabin-s-9").click();
  await settledOn(page, "container-step-9");
  await expect(names).toHaveCount(0);
});

test("the container's steps come first in its plate, and what is chosen goes back with Back", async ({ page }) => {
  await open(page, CABINS);
  await openWords(page);
  await page.locator("#level-cabins-c-new-cabin").click();
  await shown(page, CONTAINER);
  await settledOn(page, "container-step-12");
  const order = await page.locator(".panel .plate").evaluate((plate) => [...plate.querySelectorAll(".sentence, .play-steps, .steps, .rows")].map((el) => el.className));
  expect(order).toEqual(["sentence", "play-steps", "steps", "steps", "steps", "steps", "steps", "rows"]);
  await page.locator("#rig-close").focus();
  await page.keyboard.press("Tab");
  if (await page.locator("[data-play-steps]").isVisible()) {
    expect(await focused(page)).toBe("part-new-cabin-play");
    await page.keyboard.press("Tab");
  }
  expect(await focused(page)).toBe("part-new-cabin-s-1");
  for (const step of [5, 8]) {
    await page.locator(`#part-new-cabin-s-${step}`).focus();
    await page.keyboard.press("Enter");
    await settledOn(page, `container-step-${step}`);
    expect(await focused(page)).toBe(`part-new-cabin-s-${step}`);
  }
  await page.goBack();
  await settledOn(page, "container-step-5");
  await page.goBack();
  await settledOn(page, "container-step-12");
  await page.goForward();
  await page.locator("#rig-close").click();
  await shown(page, CABINS);
});

/** The windows the container is looked at in, and what each has of the altimeter. */
const ROOMS = [
  [1280, 800, "column"], [1440, 900, "column"], [1024, 768, "column"], [1024, 640, "column"], [1024, 600, "column"], [900, 680, "column"], [760, 700, "column"], [720, 620, "column"],
  [1920, 1080, "row"], [2560, 1440, "row"], [1280, 720, "row"], [1280, 620, "row"], [1440, 760, "row"], [1536, 730, "row"], [1920, 950, "row"], [1920, 910, "row"], [1024, 580, "row"],
  [900, 505, "away"], [1366, 625, "away"], [1440, 620, "away"], [2560, 950, "away"],
] as const;

test("the altimeter gives the container its room, which stands under it and above the legend, before the Rig comes and after", async ({ page }) => {
  test.setTimeout(isLive() ? 600_000 : 120_000);
  const LINKS = ["altimeter-ground", "altimeter-legs-and-keel", "altimeter-cabins", "altimeter-workbench", "altimeter-rigging"];
  /** The altimeter, and what stands round the picture. */
  const round = () => page.evaluate((links) => {
    const box = (el: Element) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { left, top, right, bottom }; };
    const altimeter = document.querySelector(".altimeter")!, marks = links.map((id) => box(document.getElementById(id)!)), shown = !!altimeter.getClientRects().length;
    const seen = (of: string) => [...altimeter.querySelectorAll(of)].filter((el) => el.getClientRects().length).length;
    return {
      as: !shown ? "away" : marks[0].top === marks[4].top ? "row" : "column", altitudes: seen(".altitude"), bottom: box(altimeter).bottom,
      ordered: marks.every((mark, i) => !i || (marks[0].top === marks[4].top ? mark.left > marks[i - 1].right : mark.bottom <= marks[i - 1].top + 0.1)),
      right: box(altimeter).right, plate: box([...document.querySelectorAll(".panel, .read")].find((el) => el.getClientRects().length)!).left,
      current: altimeter.querySelector("[aria-current]")!.id, width: getComputedStyle(altimeter.querySelector("[aria-current]")!, "::before").width,
      wordmark: box(document.querySelector(".wordmark")!), legend: box(document.querySelector(".legend")!).top, inner: innerHeight,
      still: (({ top, height }) => ({ top, height }))(document.querySelector("[data-frame] > .still")!.getBoundingClientRect()),
    };
  }, LINKS);
  for (const [width, height, as] of ROOMS) {
    const name = `${width} by ${height}`;
    await page.setViewportSize({ width, height });
    // Before the Rig: its script is held back.
    let release = () => {};
    const held = new Promise<void>((done) => { release = done; });
    await page.route(/\/_astro\/the-rig\./, async (route) => { await held; await route.continue().catch(() => {}); });
    await page.goto(`${CONTAINER}#step-11`);
    const before = await round();
    release();
    await ready(page);
    await settledOn(page, "container-step-11");
    // A line that says the Rig comes from pictures moves the altimeter of a narrow
    // window down until the visitor goes on.
    await page.locator("#part-new-cabin-s-12").click();
    await settledOn(page, "container-step-12");
    await page.goBack();
    await settledOn(page, "container-step-11");
    await expect(page.locator(".rig-status")).toBeEmpty();
    const after = await round(), picture = await page.evaluate(() => {
      const { y, h } = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.host.area;
      return { y, h };
    });
    // Where it starts, put away or not: under the modes' row, and 8 pixels lower in a high window.
    const starts = (height < 640 ? 16 : width < 1280 ? 16 : 24) + 44 + 12 + (height < 640 ? 0 : 8), under = as === "away" ? starts : after.bottom;
    const bar = picture.y + 0.08 * picture.h, end = picture.y + 0.83 * picture.h;
    console.log(`${name}: ${after.as}, the bar ${Math.round(bar - under)} under it, the loose end ${Math.round(after.legend - end)} over the legend`);
    for (const [when, at] of [["before", before], ["after", after]] as const) {
      expect.soft(at.as, `${name}, ${when}`).toBe(as);
      if (as === "away") continue;
      expect.soft([at.ordered, at.current, at.width, at.altitudes > 0], `${name}, ${when}`).toEqual([true, "altimeter-cabins", "22px", as === "column" && height >= 640]);
      expect.soft(at.right, `${name}, ${when}: beside the plate`).toBeLessThanOrEqual(at.plate - 24);
    }
    expect.soft(Math.abs(picture.y - before.still.top), `${name}, against the page's own picture`).toBeLessThan(1);
    expect.soft(Math.abs(picture.h - before.still.height), `${name}, its size`).toBeLessThan(1);
    // Under the altimeter, but for a window that has no room for it over the legend.
    if (after.legend - end > 9) expect.soft(bar - under, `${name}, under the altimeter`).toBeGreaterThan(7);
    else if (bar > 0) expect.soft(after.legend - end, `${name}, over the legend`).toBeGreaterThan(7);
    expect.soft(Math.max(0, -bar), `${name}: what is cut at its head and at its foot`).toBeLessThanOrEqual(Math.max(0, end - after.inner) + 1);
    // The wires' names find their places in what is left.
    const names = await page.locator(".callouts > .wire-name").evaluateAll((all) => all.filter((el) => getComputedStyle(el).visibility === "visible").length);
    expect.soft(names, `${name}: the wires' names`).toBe(isLive() ? 6 : 5);
    await page.unroute(/\/_astro\/the-rig\./);
  }
});

test("a row or none is the container's alone: the column is back when it is left, and Tab goes through a row as it does through the column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 760 });
  await open(page, `${CONTAINER}#step-11`);
  await page.locator("#altimeter-ground").focus();
  const order = [await focused(page)];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    order.push(await focused(page));
  }
  expect(order).toEqual(["ground", "legs-and-keel", "cabins", "workbench", "rigging"].map((slug) => `altimeter-${slug}`));
  await page.locator("#rig-close").click();
  await shown(page, CABINS);
  await expect.poll(() => page.locator(".altimeter").evaluate((el) => getComputedStyle(el).flexDirection)).toBe("column-reverse");
  await page.setViewportSize({ width: 1440, height: 620 });
  await expect(page.locator(".altimeter")).toBeVisible();
  await openWords(page);
  await page.locator("#level-cabins-c-new-cabin").click();
  await shown(page, CONTAINER);
  await expect(page.locator(".altimeter")).toBeHidden();
  await page.goBack();
  await shown(page, CABINS);
  await expect(page.locator(".altimeter")).toBeVisible();
});

test("nothing in the container's plate moves as the Rig comes", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => { release = done; });
  await page.route(/\/_astro\/the-rig\./, async (route) => { await held; await route.continue().catch(() => {}); });
  await page.goto(CONTAINER);
  await page.evaluate(() => document.fonts.ready);
  const tops = () => page.evaluate(() => Object.fromEntries([".sentence", "#step-1", "#step-12", ".rows"].map((of) => [of, Math.round(document.querySelector(`.plate ${of}`)!.getBoundingClientRect().top)])));
  const before = await tops();
  release();
  await ready(page);
  await settledOn(page, "container-step-12");
  // With reduced motion there is nothing to play, and no room is kept for it.
  const after = await tops(), off = Object.fromEntries(Object.entries(after).map(([of, top]) => [of, top - before[of]]));
  console.log(`moved: ${JSON.stringify(off)}`);
  for (const [of, by] of Object.entries(off)) expect.soft(Math.abs(by), of).toBeLessThan(2);
});
