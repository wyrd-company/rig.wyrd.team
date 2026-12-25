// Question 5: one decoder, one marker. A marker stays on its part through a
// sheet pulled up, a window cropped narrower and a stage replaced. The test
// does not use the stage's own arithmetic: it reads the part's fractions
// from the record file and the picture's rectangle from the screen, and
// checks the marker is at that point of the picture (or, for a part the
// sheet covers, at the clear area's edge toward it). And `fixFrom` is the
// only code that reads a record's entry.
import { expect, type Locator, type Page } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fit } from "../../src/rig/frame-fit.ts";
import { ready, settledOn, shotOf, stage, test } from "./helpers.ts";

const PART = "/parts/xolotl/";
const NAME = "xolotl";

/** Where the marker is, where its part is in the picture on screen, and the
 * clear area, in CSS pixels of the page. The live stage has no picture to read
 * the rectangle of: it is where the page's own would be, fitted as it is. */
async function measure(page: Page) {
  const { shot, set } = (await stage(page))!;
  const { record, box, frame, picture, marker, seen } = await page.evaluate(async ({ name, shot, set }) => {
    const { data, host } = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!;
    const { base, files } = data.frames!;
    const rect = (el: Element | null) => el && (({ left, top, width, height }) => [left, top, width, height])(el.getBoundingClientRect());
    const marker = document.querySelector<HTMLElement>(`#marker-${name}`);
    return {
      record: (await (await fetch(base + files[set][shot!][1])).json()) as import("../../src/rig/frame-fit.ts").FrameRecord,
      box: host.box(),
      // The box the picture and its tags are placed in: the frame inside its border.
      frame: rect(document.querySelector(".callouts"))!,
      picture: rect(document.querySelector(".frames-stage .frame-picture")),
      marker: rect(marker),
      seen: marker?.dataset.seen ?? null,
    };
  }, { name: NAME, shot, set });
  const { x, y, w, h } = fit(record, box);
  const [left, top, width, height] = picture ?? [frame[0] + x, frame[1] + y, w, h];
  const [u, v] = record.parts[NAME];
  return {
    seen,
    marker: marker && [marker[0] + marker[2] / 2, marker[1] + marker[3] / 2],
    part: [left + u * width, top + v * height],
    picture: [left, top, width, height],
    clear: [frame[0] + box.clear.left, frame[1] + box.clear.top, frame[0] + frame[2] - box.clear.right, frame[1] + frame[3] - box.clear.bottom],
  };
}

type M = Awaited<ReturnType<typeof measure>>;
function onItsPart(m: M) {
  expect(m.marker, "a marker is shown").not.toBeNull();
  const [mx, my] = m.marker!;
  if (m.seen === "seen") {
    expect(Math.abs(mx - m.part[0])).toBeLessThan(1);
    expect(Math.abs(my - m.part[1])).toBeLessThan(1);
  } else {
    // Off: on the clear area's border, on the line from its centre to the part.
    const [l, t, r, b] = m.clear;
    const onBorder = Math.min(Math.abs(mx - l), Math.abs(mx - r), Math.abs(my - t), Math.abs(my - b)) < 1;
    expect(onBorder).toBe(true);
    const cx = (l + r) / 2, cy = (t + b) / 2;
    const cross = (mx - cx) * (m.part[1] - cy) - (my - cy) * (m.part[0] - cx);
    expect(Math.abs(cross) / Math.hypot(m.part[0] - cx, m.part[1] - cy)).toBeLessThan(1);
  }
}

test("one marker stays on its part through a sheet pulled up, a crop and a stage replaced", async ({ page }) => {
  await page.goto(PART);
  await ready(page);
  const shot = await shotOf(page, PART);
  await settledOn(page, shot);
  await expect(page.locator(`#marker-${NAME}`)).toHaveCount(1);
  const panel = page.locator(".panel");
  const phone = (page.viewportSize()?.width ?? 1280) <= 700;

  // At rest, with the sheet low.
  if (phone) await panel.evaluate((p) => { p.style.maxHeight = "none"; p.style.height = "30vh"; });
  await page.waitForTimeout(200);
  const rest = await measure(page);
  onItsPart(rest);
  expect(rest.seen).toBe("seen");

  // A sheet pulled up: the clear area shrinks, the picture and its marker move as one.
  if (phone) {
    await panel.evaluate((p) => { p.style.height = "45vh"; });
    await page.waitForTimeout(200);
    const pulled = await measure(page);
    onItsPart(pulled);
    expect(pulled.picture[1]).not.toBeCloseTo(rest.picture[1], 0);
    if (pulled.seen === "seen" && rest.seen === "seen")
      expect(pulled.marker![1] - rest.marker![1]).toBeCloseTo(pulled.picture[1] - rest.picture[1], 0);
  }

  // A window cropped narrower.
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: Math.round(size.width * (phone ? 0.85 : 0.8)), height: Math.round(size.height * (phone ? 1 : 0.8)) });
  await page.waitForTimeout(300);
  const cropped = await measure(page);
  onItsPart(cropped);
  expect(cropped.picture[2]).not.toBeCloseTo(rest.picture[2], 0);

  // The stage replaced: a new stage, the same address, the marker back on its part.
  const before = (await stage(page))!.created;
  await page.evaluate(() => (document.querySelector("the-rig") as unknown as { host: { evaluate(w: string, f: boolean): void } }).host.evaluate("asked", true));
  expect((await stage(page))!.created).toBe(before + 1);
  await settledOn(page, shot);
  await expect(page.locator(`#marker-${NAME}`)).toHaveCount(1);
  onItsPart(await measure(page));
  expect(await page.evaluate(() => location.pathname)).toBe(PART);
});

test("fixFrom is the only code that reads a record's entry", () => {
  const dir = join(process.cwd(), "src/rig");
  const offenders: string[] = [];
  for (const file of readdirSync(dir).filter((f: string) => /\.(ts|astro)$/.test(f) && f !== "frame-fit.ts")) {
    const text = readFileSync(join(dir, file), "utf8");
    text.split("\n").forEach((line: string, i: number) => {
      // An entry's parts read directly: indexing it, or destructuring it.
      if (/(entry|parts\[[^\]]+\])\s*\[\s*[0-2]\s*\]/.test(line) || /\[\s*u\s*,\s*v\b/.test(line) || /\.parts\[[^\]]+\]\.(x|y)\b/.test(line))
        offenders.push(`${file}:${i + 1}: ${line.trim()}`);
    });
  }
  expect(offenders).toEqual([]);
});

test("a part arrow shows paper and ink on light and dark ground", async ({ page }) => {
  const path = "/parts/horizon-github/";
  await page.goto(path);
  await ready(page);
  await settledOn(page, await shotOf(page, path));
  await checkArrowPaint(page, page.locator(".callouts"));
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("a part arrow shows paper and ink on light and dark ground", async ({ page, browser }, info) => {
    const set = info.project.name.endsWith("-phone") ? "phone" : "desk";
    await page.goto("/parts/horizon-github/");
    // Firefox stalls on image.decode() with script disabled. Decode only the
    // screenshot in a blank page, keeping the reading page script-free.
    const decoder = await browser.newPage({ javaScriptEnabled: true });
    try {
      await checkArrowPaint(decoder, page.locator(`figure .marks[data-set="${set}"]`));
    } finally {
      await decoder.close();
    }
  });
});

async function checkArrowPaint(decoder: Page, layer: Locator) {
  const arrow = layer.locator(".edge-marker:not(.step-marker)");
  await expect(arrow).toBeVisible();
  // Keep the real marker at the edge and replace only the picture behind it.
  for (const ground of ["#fff", "#000"]) {
    await layer.evaluate((el, color) => { el.style.background = color; }, ground);
    const png = await arrow.screenshot({ scale: "css" });
    const paint = await decoder.evaluate(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
      const count = (r: number, g: number, b: number) => {
        let n = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i] === r && pixels[i + 1] === g && pixels[i + 2] === b) n++;
        return n;
      };
      return { paper: count(246, 236, 212), ink: count(28, 26, 48) };
    }, "data:image/png;base64," + png.toString("base64"));
    expect.soft(paint.paper, `paper on ${ground}`).toBeGreaterThan(3);
    expect.soft(paint.ink, `ink on ${ground}`).toBeGreaterThan(12);
  }
}

test("a part arrow needs a leader only when pushed aside, independently of its neighbour", async ({ page }, info) => {
  test.skip(!info.project.name.endsWith("-phone"));
  // A window at which both pairs collide in the phone pictures as they are now.
  await page.setViewportSize({ width: 360, height: 440 });
  for (const [part, atEdge, withLeader] of [
    ["horizon-discord", "horizon-discord", "deck-pod"],
    ["horizon-models", "xolotl", "horizon-models"],
  ] as const) {
    const path = `/parts/${part}/`;
    await page.goto(path);
    await ready(page);
    await settledOn(page, await shotOf(page, path));
    await expect(page.locator(`#marker-${atEdge}.edge-marker`)).toBeVisible();
    await expect(page.locator(`#leader-marker-${atEdge}`)).toBeHidden();
    await expect(page.locator(`#leader-marker-${withLeader}`)).toBeVisible();
  }
});
