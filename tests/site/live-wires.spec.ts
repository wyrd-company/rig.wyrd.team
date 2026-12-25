// A wire traced in the live Rig: when its pulse runs, what follows it and what
// does not start it, as docs/features/a-traced-wire.yml says under "In the site a
// wire's route is read beside it". What both stages do with a wire is in
// wires-and-workspace.desk-only-callouts.spec.ts.
import { expect, type Page } from "@playwright/test";
import { focused, ready, shown, test } from "./helpers.ts";
import { open, rig } from "./live.ts";

const EVENTS = "/wires/events/", CABINS = "/levels/cabins/";
const SLOW = { timeout: 90_000 };
/** The wire, as the panel, the picture, the address and the pulse each have it. */
const traced = (page: Page) => rig(page, ({ stage, state }) => ({
  lit: [...document.querySelectorAll(".panel li[aria-current=step]")].map((li) => li.id).join(),
  filled: [...document.querySelectorAll(".callouts > .step-marker.filled")].map((mark) => mark.textContent![0]).join(),
  pulse: stage.wire.step, hash: location.hash, state: "step" in state.place ? state.place.step : undefined,
}));
const at = (step: number, named = true) => ({ lit: `step-${step}`, filled: String(step), pulse: step, hash: named ? `#step-${step}` : "", state: named ? step : null });
const entries = (page: Page) => page.evaluate(() => history.length);
const settled = (page: Page, step: number, named = true) => expect.poll(() => traced(page), SLOW).toEqual(at(step, named));
/** Keeps each step that is lit from here on, in the panel and in the picture. */
const follow = (page: Page) => page.evaluate(() => {
  const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
  document.querySelector("the-rig")!.addEventListener("rig:picture", () => {
    const now = `${document.querySelector(".panel li[aria-current=step]")?.id ?? "none"} ${document.querySelector(".callouts > .step-marker.filled")?.id ?? "none"}`;
    if (seen.at(-1) !== now) seen.push(now);
  });
});
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen);
const legend = (page: Page, wire: string) => page.locator(`.legend [data-wire="${wire}"]`);

test("a wire chosen in the legend: the pulse sets off once the camera is there, and goes to its end once", async ({ page }) => {
  await open(page, CABINS);
  await follow(page);
  const before = await entries(page);
  await legend(page, "events").click();
  await shown(page, EVENTS);
  await expect.poll(() => focused(page)).toBe("wire-events-heading");
  await settled(page, 5, false);
  // Software draws few pictures of a run, so it can pass two steps between them.
  // The marks come with the picture in which the camera arrives.
  const lit = (await seen(page)).filter((now) => now.startsWith("step")).map((now) => now.match(/^step-(\d) (?:none|marker-step-(\d))$/)!);
  const order = lit.map(([, step]) => Number(step));
  expect(order).toEqual([...new Set(order)].sort());
  expect(order.length).toBeGreaterThan(1);
  for (const [now, step, mark] of lit.slice(1)) expect(mark, now).toBe(step);
  expect(await entries(page), "one entry for the wire, and none for its steps").toBe(before + 1);
  // It stays, and nothing more is drawn.
  const still = await rig(page, (rig) => new Promise<number>((done) => {
    let drawn = 0;
    rig.on("picture", () => { drawn++; });
    setTimeout(() => done(drawn), 1500);
  }));
  expect(still).toBeLessThan(2);
  await settled(page, 5, false);
});

test("a step chosen while the pulse runs has it, and the view stays where the visitor turned it", async ({ page }) => {
  await open(page, EVENTS);
  await expect.poll(async () => (await traced(page)).pulse, SLOW).toBeGreaterThan(0);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => rig(page, ({ stage }) => stage.angle), SLOW).toBeGreaterThan(0.08);
  const before = await entries(page), turned = await rig(page, ({ stage }) => stage.angle);
  await page.locator("#wire-events-s-2").click();
  await settled(page, 2);
  await rig(page, () => new Promise((done) => setTimeout(done, 1200)));
  await settled(page, 2);
  expect(await entries(page)).toBe(before + 1);
  expect(await rig(page, ({ stage, state }) => [stage.angle, state.yaw, stage.view])).toEqual([turned, turned, "wire-events"]);
  expect(await focused(page)).toBe("wire-events-s-2");
  // By its mark in the picture too. A mark can stand under another's name.
  await page.locator(".callouts > #marker-step-4").dispatchEvent("click");
  await settled(page, 4);
});

test("the same wire chosen again runs from the first step, and closing leaves the wire", async ({ page }) => {
  await open(page, CABINS);
  await legend(page, "skills").click();
  await shown(page, "/wires/skills/");
  await settled(page, 5, false);
  // Where the address names no step the history has as many entries as before.
  const length = await entries(page);
  await follow(page);
  await legend(page, "skills").click();
  await expect.poll(async () => (await seen(page)).join(), SLOW).toContain("step-1 marker-step-1");
  await settled(page, 5, false);
  expect(await entries(page)).toBe(length);
  await page.locator("#wire-skills-s-3").click();
  await settled(page, 3);
  await legend(page, "skills").click();
  await expect.poll(async () => (await traced(page)).pulse, SLOW).toBe(1);
  await settled(page, 5, false);
  expect(await entries(page), "a step, and the wire again").toBe(length + 2);
  // Back goes through them, and runs nothing.
  await follow(page);
  await page.goBack();
  await settled(page, 3);
  await page.goBack();
  await settled(page, 5, false);
  expect((await seen(page)).filter((now) => /step-[124] /.test(now))).toEqual([]);
  await page.goForward();
  await settled(page, 3);
  await page.goForward();
  await settled(page, 5, false);
  await page.locator("#rig-close").click();
  await shown(page, CABINS);
});

test("a wire opened at a step rests there, and one loaded again with none runs", async ({ page }) => {
  await open(page, "/wires/credentials/#step-3");
  await follow(page);
  await settled(page, 3);
  await page.reload();
  await ready(page);
  await settled(page, 3);
  await page.goto("/wires/telemetry/");
  await ready(page);
  await follow(page);
  await settled(page, 3, false);
  expect((await seen(page)).filter((now) => now.startsWith("step")).slice(-2).join()).toContain("step-3 marker-step-3");
  await page.goto("/wires/credentials/");
  await ready(page);
  await settled(page, 5, false);
  // Back to a page the browser loads again is a way back all the same.
  await page.goBack();
  await ready(page);
  await follow(page);
  await settled(page, 3, false);
  expect((await seen(page)).filter((now) => /step-[12] /.test(now))).toEqual([]);
});

test("from one wire to another: the Rig stays in the blueprint, and the other's steps are there", async ({ page }) => {
  await open(page, "/wires/telemetry/#step-1");
  await rig(page, (rig) => {
    const seen: unknown[] = ((window as unknown as { grounds: unknown[] }).grounds = []);
    rig.on("picture", () => seen.push(document.querySelectorAll(".panel ol.steps > li").length));
  });
  await legend(page, "skills").click();
  await shown(page, "/wires/skills/");
  await expect.poll(() => rig(page, ({ stage }) => stage.view)).toBe("wire-skills");
  await settled(page, 5, false);
  await expect(legend(page, "skills")).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".panel ol.steps > li")).toHaveCount(5);
});

test("with reduced motion no pulse travels and no step is lit until one is chosen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, EVENTS);
  await rig(page, () => new Promise((done) => setTimeout(done, 1500)));
  const none = { lit: "", filled: "", pulse: null, hash: "", state: null };
  expect(await traced(page)).toEqual(none);
  await page.locator("#wire-events-next-step").click();
  await settled(page, 1);
  await page.locator("#wire-events-s-4").click();
  await settled(page, 4);
  // Motion that is allowed again sets nothing off.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await rig(page, () => new Promise((done) => setTimeout(done, 1500)));
  await settled(page, 4);
});

test("the panel keeps the lit step in sight until the visitor scrolls it", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 520 });
  await open(page, EVENTS);
  await settled(page, 5, false);
  const inSight = () => page.evaluate(() => {
    const panel = document.querySelector(".panel")!, step = document.querySelector("#step-5")!.getBoundingClientRect();
    const top = panel.getBoundingClientRect().top + panel.clientTop;
    return [step.top >= top - 1, step.bottom <= top + panel.clientHeight + 1, scrollY];
  });
  expect(await inSight()).toEqual([true, true, 0]);
  await legend(page, "events").click();
  await expect.poll(async () => (await traced(page)).pulse, SLOW).toBe(1);
  await page.locator(".panel").evaluate((panel) => { panel.scrollTop = 5; });
  await settled(page, 5, false);
  expect(await page.locator(".panel").evaluate((panel) => panel.scrollTop)).toBe(5);
});

test("a window that changes while the pulse runs: it goes on, and the marks are on their fittings at once", async ({ page }) => {
  await open(page, "/wires/credentials/");
  await expect.poll(async () => (await traced(page)).pulse, SLOW).toBe(1);
  await follow(page);
  await page.setViewportSize({ width: 1180, height: 760 });
  // The page keeps a scroll bar's room.
  await expect.poll(() => rig(page, ({ host }) => host.box().width)).toBeGreaterThan(1150);
  const apart = () => rig(page, ({ stage, host }) => [...document.querySelectorAll<HTMLElement>(".callouts > .step-marker")].map((mark) => {
    const fix = stage.where(mark.dataset.mark!)!, line = document.getElementById(`leader-${mark.id}`);
    // A mark that had to make room has a line, which starts at the fitting.
    const [x, y] = line ? [parseFloat(line.style.left), parseFloat(line.style.top)] : [parseFloat(mark.style.left), parseFloat(mark.style.top)];
    const [toX, toY] = fix.edge ?? [fix.x, fix.y];
    return Math.hypot(x - toX, y - toY) < (fix.edge ? 24 : 2) && fix.x > -host.box().width;
  }));
  await expect.poll(apart).toEqual([true, true, true, true, true]);
  await settled(page, 5, false);
  expect((await seen(page)).filter((now) => now.startsWith("step-1 ")).length, "it does not start again").toBeLessThan(2);
});

test("in a turn a wire's marks go with their fittings, and the graphics card is not waited for at each picture", async ({ page }) => {
  await open(page, "/wires/credentials/#step-2");
  await settled(page, 2);
  const { seconds, pictures, asked, moved } = await rig(page, async (rig) => {
    const gl = document.querySelector<HTMLCanvasElement>(".stage canvas")!.getContext("webgl2")!, { readPixels } = gl;
    const mark = () => document.querySelector<HTMLElement>(".callouts > #marker-step-2")!.getBoundingClientRect().x;
    let picture = 0;
    const read = new Set<number>(), places = new Set<number>();
    gl.readPixels = function (this: WebGL2RenderingContext, ...all: unknown[]) { read.add(picture); return (readPixels as (...all: unknown[]) => void).apply(this, all); } as typeof gl.readPixels;
    rig.on("picture", () => { picture++; places.add(mark()); });
    const from = performance.now();
    for (let i = 1; i <= 40; i++) {
      rig.change({ type: "turn", yaw: i / 200 });
      await new Promise((next) => requestAnimationFrame(next));
    }
    while (rig.stage.angle !== rig.stage.yaw) await new Promise((next) => requestAnimationFrame(next));
    gl.readPixels = readPixels;
    return { seconds: (performance.now() - from) / 1000, pictures: picture, asked: read.size, moved: places.size };
  });
  console.log(`${pictures} pictures of a turned wire in ${seconds.toFixed(1)} s, and ${asked} of them read back`);
  expect(moved).toBeGreaterThan(pictures / 2);
  expect(asked).toBeLessThanOrEqual(seconds * 10 + 2);
});
