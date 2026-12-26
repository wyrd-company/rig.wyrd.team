// What only the live picture has: a press on a part, the turn with its names,
// the way back from it, and what the pointer says.
// docs/features/a-part-up-close.yml and moving-between-places.yml.
import { expect, type Page } from "@playwright/test";
import { settledOn, shown, test } from "./helpers.ts";
import { open, rig } from "./live.ts";
import { fills, LEG, names, PLANNING } from "./parts.ts";

const LEGS = "/levels/legs-and-keel/", BENCH = "/levels/workbench/";

/** A point of the picture where nothing stands over the canvas, in the page's
 * pixels: on a part, or, given null, with no part within `clear` pixels. The
 * browser stands over it for as long as one view fades to the next. */
async function spot(page: Page, part: string | null, clear = 0) {
  let at: [number, number] | null = null;
  await expect.poll(async () => !!(at = await find(page, part, clear)), { message: `somewhere to press ${part ?? "nothing"}` }).toBe(true);
  return at!;
}
const find = (page: Page, part: string | null, clear: number) => rig(page, ({ stage }, { part, clear }) => {
  const canvas = document.querySelector<HTMLCanvasElement>(".stage canvas")!, { left, top, width, height } = canvas.getBoundingClientRect();
  stage.fixAll();
  const at = (x: number, y: number) => stage.partAt(x, y);
  for (let y = 12; y < Math.min(height, innerHeight - top) - 12; y += 5) for (let x = 12; x < width - 12; x += 5) {
    if (document.elementFromPoint(left + x, top + y) !== canvas) continue;
    // Well inside it, so that a rounded pixel makes no difference.
    const round = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], ...(clear ? [[clear, 0], [-clear, 0], [0, clear], [0, -clear], [clear * 0.7, clear * 0.7], [-clear * 0.7, clear * 0.7], [clear * 0.7, -clear * 0.7], [-clear * 0.7, -clear * 0.7]] : [])];
    if (round.every(([dx, dy]) => at(x + dx, y + dy) === part)) return [left + x, top + y] as [number, number];
  }
  return null;
}, { part, clear });
const path = (page: Page) => page.evaluate(() => location.pathname);
const cursor = (page: Page) => page.locator(".stage canvas").first().evaluate((el) => getComputedStyle(el).cursor);

test("a press chooses the part that is under it, in paint or in line, and one on nothing chooses nothing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, LEGS);
  await fills(page);
  const length = await page.evaluate(() => history.length);
  await page.mouse.click(...(await spot(page, null, 14)));
  await page.waitForTimeout(400);
  expect([await path(page), await page.evaluate(() => history.length)]).toEqual([LEGS, length]);
  // A pod, and not the leg it stands on.
  await page.mouse.click(...(await spot(page, "grafana")));
  await shown(page, "/parts/grafana/");
  await settledOn(page, "leg02");
  await expect(page.locator("#name-grafana")).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".panel h1")).toBeFocused();
  // Another in the same view: the plate changes and the picture does not.
  await page.mouse.click(...(await spot(page, "nats")));
  await shown(page, "/parts/nats/");
  await settledOn(page, "leg02");
  expect((await names(page)).named.filter(({ current }) => current).map(({ slug }) => slug)).toEqual(["nats"]);
  // One press on the part that is open opens nothing again.
  await page.mouse.click(...(await spot(page, "nats")));
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => history.length)).toBe(length + 2);
  // Back through each, to the stop.
  await page.keyboard.press("Escape");
  await shown(page, "/parts/grafana/");
  await page.keyboard.press("Escape");
  await shown(page, LEGS);
  await settledOn(page, "legs");
  // The keel's level is in paint here, and the crane is in line.
  await page.mouse.click(...(await spot(page, "menagerie-crane")));
  await shown(page, "/parts/menagerie-crane/");
});

test("a landmark's plate on its rack opens the landmark, and its name is at the plate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, PLANNING);
  await fills(page);
  const { plate, machine } = await rig(page, ({ stage }) => ({ plate: stage.painted("beholder")!, machine: stage.where("beholder") }));
  const [name] = (await names(page)).named.filter(({ slug }) => slug === "beholder");
  const layer = await page.locator(".callouts").evaluate((el) => { const { x, y } = el.getBoundingClientRect(); return [x, y]; });
  expect(Math.abs((name.box[0] + name.box[2]) / 2 - layer[0] - plate.x)).toBeLessThanOrEqual(9);
  expect(Math.abs((name.box[1] + name.box[3]) / 2 - layer[1] - plate.y)).toBeLessThan(1);
  if (machine) expect(Math.hypot(machine.x - plate.x, machine.y - plate.y)).toBeGreaterThan(200);
  await page.mouse.click(...(await spot(page, "beholder")));
  await settledOn(page, "part-beholder");
});

test("a pointer that only passes over the Rig asks nothing of it, and shows whether the view turns", async ({ page }) => {
  await open(page, LEGS);
  await rig(page, ({ stage }) => {
    const gl = document.querySelector<HTMLCanvasElement>(".stage canvas")!.getContext("webgl2")!;
    const count = ((window as unknown as { count: { read: number; drawn: number } }).count = { read: 0, drawn: 0 });
    const { readPixels } = gl;
    gl.readPixels = function (this: WebGL2RenderingContext, ...all: unknown[]) { count.read++; return (readPixels as (...all: unknown[]) => void).apply(this, all); } as typeof gl.readPixels;
    document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.on("picture", () => count.drawn++);
    return stage.kind;
  });
  const before = await names(page);
  const [x, y] = await spot(page, null, 14);
  await page.evaluate(() => { (window as unknown as { count: { read: number } }).count.read = 0; });
  await page.mouse.move(x, y);
  expect(await cursor(page)).toBe("grab");
  await page.mouse.move(x - 200, y - 100, { steps: 20 });
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { count: object }).count)).toEqual({ read: 0, drawn: 0 });
  expect(await names(page)).toEqual(before);
  // The closed hand while they drag. It goes on over a view that turned no further.
  await page.mouse.move(x, y);
  await page.mouse.down();
  expect(await cursor(page)).toBe("grabbing");
  await page.mouse.move(x + 60, y, { steps: 4 });
  expect(await cursor(page)).toBe("grabbing");
  await page.mouse.up();
  expect(await cursor(page)).toBe("grab");
  await rig(page, ({ navigator }) => void navigator.go("/manifest/"));
  await settledOn(page, "manifest");
  expect(await cursor(page)).toBe("auto");
});

test("a drag from a part turns the view, chooses nothing and leaves the plate, and Reset view brings it back", async ({ page }) => {
  await open(page, LEG(2));
  const plate = await page.locator(".panel").boundingBox(), rest = await names(page);
  const reset = page.locator("#rig-reset");
  await expect(reset).toBeHidden();
  const [x, y] = await spot(page, "clickhouse");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 3, y);
  expect(await rig(page, ({ stage }) => stage.yaw)).not.toBe(0);
  for (let i = 1; i <= 12; i++) await page.mouse.move(x + 8 * i, y);
  // Back where it was pressed, it is still a drag.
  await page.mouse.up();
  await expect(reset).toBeVisible();
  await expect(reset).toHaveText("Reset view");
  expect(await path(page)).toBe(LEG(2));
  expect(await page.locator(".panel").boundingBox()).toEqual(plate);
  // The names are on their pods, each on the side it was.
  await expect.poll(() => rig(page, ({ stage }) => stage.angle - stage.yaw)).toBe(0);
  const off = await rig(page, ({ stage }) => [...document.querySelectorAll<HTMLElement>('.callouts > [id^="leader-name-"]')].map((el) => {
    const fix = stage.where(el.id.replace("leader-name-", ""))!;
    return Math.hypot(parseFloat(el.style.left) - fix.x, parseFloat(el.style.top) - fix.y);
  }));
  expect(off.length).toBeGreaterThan(2);
  expect(Math.max(...off)).toBeLessThan(0.6);
  expect((await names(page)).listed).toEqual(rest.listed);
  // In the middle of what the plate leaves.
  const foot = (await page.locator(".foot").boundingBox())!, picture = (await page.locator(".callouts").boundingBox())!;
  expect(foot.x + foot.width / 2).toBeCloseTo((picture.x + Math.min(picture.x + picture.width, plate!.x)) / 2, 0);
  const took = await rig(page, (rig) => new Promise<number>((done) => {
    const from = performance.now();
    document.querySelector<HTMLElement>("#rig-reset")!.click();
    rig.on("picture", () => { if (rig.stage.angle === 0) done(performance.now() - from); });
  }));
  expect(took).toBeGreaterThan(390);
  await expect(reset).toBeHidden();
  await expect.poll(async () => (await names(page)).named).toEqual(rest.named);
  await expect(page.locator(".panel")).toBeVisible();
});

test("a turned rack keeps its names under the tools, and of two that would touch the further one goes", async ({ page }) => {
  await open(page, PLANNING);
  await fills(page);
  const rest = await names(page);
  for (const yaw of [0.35, 0.69]) {
    await rig(page, (rig, yaw) => rig.change({ type: "turn", yaw }), yaw);
    await expect.poll(() => rig(page, ({ stage }) => stage.angle)).toBeCloseTo(yaw, 3);
    await page.waitForTimeout(600);
    const { named, listed } = await names(page);
    expect(named.length).toBeGreaterThan(3);
    expect(named.length).toBeLessThan(rest.named.length + Number(yaw < 0.5));
    expect(listed).toEqual(rest.listed);
    const places = await rig(page, ({ stage }, slugs) => slugs.map((slug) => stage.painted(slug)!), rest.named.map(({ slug }) => slug));
    const layer = (await page.locator(".callouts").boundingBox())!;
    for (const { slug, box } of named) {
      const place = places[rest.named.findIndex((name) => name.slug === slug)];
      expect.soft(Math.abs((box[1] + box[3]) / 2 - layer.y - place.y), slug).toBeLessThan(1);
      expect.soft(box[0] - layer.x - 1 <= place.x && box[2] - layer.x + 1 >= place.x, slug).toBe(true);
    }
    // The furthest tools are the crowded ones.
    const away = (slugs: string[]) => slugs.reduce((sum, slug) => sum + places[rest.named.findIndex((name) => name.slug === slug)].away, 0) / slugs.length;
    const shown = named.map(({ slug }) => slug), hidden = rest.named.map(({ slug }) => slug).filter((slug) => !shown.includes(slug));
    if (hidden.length) expect(away(hidden)).toBeGreaterThan(away(shown));
  }
  await page.locator("#rig-reset").click();
  await expect.poll(async () => (await names(page)).named).toEqual(rest.named);
});

test("in a turn the graphics card is asked what covers a name ten times a second at most", async ({ page }) => {
  await open(page, LEG(2));
  const { seconds, pictures, asked } = await rig(page, async (rig) => {
    const gl = document.querySelector<HTMLCanvasElement>(".stage canvas")!.getContext("webgl2")!, { readPixels } = gl;
    let picture = 0;
    const read = new Set<number>();
    gl.readPixels = function (this: WebGL2RenderingContext, ...all: unknown[]) { read.add(picture); return (readPixels as (...all: unknown[]) => void).apply(this, all); } as typeof gl.readPixels;
    rig.on("picture", () => picture++);
    const from = performance.now();
    for (let i = 1; i <= 60; i++) {
      rig.change({ type: "turn", yaw: i / 100 });
      await new Promise((next) => requestAnimationFrame(next));
    }
    while (rig.stage.angle !== rig.stage.yaw) await new Promise((next) => requestAnimationFrame(next));
    return { seconds: (performance.now() - from) / 1000, pictures: picture, asked: read.size };
  });
  console.log(`${pictures} pictures of a turn in ${seconds.toFixed(1)} s, and ${asked} of them read back`);
  expect(asked).toBeLessThanOrEqual(seconds * 10 + 2);
});

for (const [width, height] of [[1024, 640], [1024, 768], [1280, 800], [1920, 1080]]) {
  test(`at ${width} by ${height} no name covers a pod of its leg, or a landmark on the bench`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, LEG(1));
    await fills(page, width, height);
    /** The parts drawn behind the names, by name. */
    const behind = (selector: string) => rig(page, ({ stage }, selector) => {
      const layer = document.querySelector(".callouts")!.getBoundingClientRect(), found: string[] = [];
      stage.fixAll();
      for (const el of document.querySelectorAll<HTMLElement>(selector)) {
        if (!el.getClientRects().length) continue;
        const { left, top, right, bottom } = el.getBoundingClientRect(), parts = new Set<string | null>();
        for (let x = left; x <= right; x += 3) for (let y = top; y <= bottom; y += 3) parts.add(stage.partAt(x - layer.x, y - layer.y));
        for (const part of parts) if (part) found.push(`${el.textContent} over ${part}`);
      }
      return found;
    }, selector);
    for (const n of [1, 2, 3, 4, 5] as const) {
      await rig(page, ({ navigator }, address) => void navigator.go(address), LEG(n));
      await settledOn(page, `leg0${n}`);
      const { named } = await names(page), pods = await rig(page, ({ data }, leg) => Object.keys(data.parts).filter((slug) => data.parts[slug].kind === "pod" && (data.parts[slug].on === leg || data.parts[slug].also_on?.includes(leg))), LEG(n).split("/")[2]);
      expect(named.length).toBeGreaterThan(0);
      expect.soft((await behind('.callouts > [id^="name-"]')).filter((over) => pods.some((pod) => over.endsWith(` over ${pod}`))), LEG(n)).toEqual([]);
    }
    await rig(page, ({ navigator }, address) => void navigator.go(address), BENCH);
    await settledOn(page, "bench");
    expect(await page.locator(".callouts > .callout").count()).toBe(7);
    expect((await behind(".callouts > .callout")).filter((over) => /over (beholder|boat|deck-horn|seek-light)$/.test(over))).toEqual([]);
  });
}
