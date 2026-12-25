// A part that its own plate would cut off is in sight beside it, and stands at
// one place in the page's own picture, in the frames stage and in the live one: so
// nothing jumps as a stage takes over. Over both stages.
import { expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fit, fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { MARGIN } from "../../src/rig/slide.ts";
import { isLive, ready, settledOn, shotOf, siteDist, test } from "./helpers.ts";

const { parts, shots, frames } = JSON.parse(readFileSync(join(siteDist, readdirSync(siteDist).find((file) => /^rig\.[0-9a-f]+\.json$/.test(file))!), "utf8")) as TheRig["data"];
const recordOf = (shot: string) => JSON.parse(readFileSync(join(siteDist, frames!.base, frames!.files.desk[shot][1]), "utf8")) as FrameRecord;

/** The parts that a plate would cut off, or leave less than their room. */
const cutOff = (width: number, height: number) => Object.keys(parts).filter((part) => {
  const [shot, marks] = shots![`/parts/${part}/`]?.desk ?? [];
  if (!shot || !marks || marks[0] !== part || parts[part].kind === "rack") return false;
  const record = recordOf(shot), { x } = fixFrom(record.parts[part], fit(record, { width, height, clear: { top: 0, left: 0, bottom: 0, right: 430 } }));
  return x < MARGIN || x > width - 430 - MARGIN;
});

for (const [width, height, some] of [
  [1280, 800, ["toha-template", "key-operator", "backup"]],
  [1024, 768, ["grafana", "pipx", "zellij", "worktrees"]],
] as const) {
  test(`at ${width} by ${height} a part cut off by its plate is beside it, where the page's own picture had it`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    const cut = cutOff(width, height);
    expect(cut).toEqual(expect.arrayContaining([...some]));
    // Each is a page of its own to load, and the live stage is drawn in software.
    for (const part of isLive() ? some : cut) {
      await page.goto(`/parts/${part}/`);
      const own = () => page.evaluate(() => {
        const { left, top, width, height } = document.querySelector("[data-frame] > .still")!.getBoundingClientRect();
        return { left, top, width, height };
      });
      const before = await own();
      await ready(page);
      await settledOn(page, await shotOf(page, `/parts/${part}/`));
      expect(await own(), part).toEqual(before);
      const { at, plate } = await page.evaluate((part) => {
        const { stage } = document.querySelector<TheRig>("the-rig")!, layer = document.querySelector(".callouts")!.getBoundingClientRect();
        const { x, y, seen } = stage!.where(part)!;
        return { at: { x: x + layer.left, y: y + layer.top, seen }, plate: document.querySelector(".panel")!.getBoundingClientRect().left };
      }, part);
      expect.soft(at.seen, part).not.toBe("off");
      expect.soft(at.x, part).toBeGreaterThanOrEqual(MARGIN - 2);
      expect.soft(at.x, part).toBeLessThanOrEqual(plate - MARGIN + 2);
      const [u, v] = recordOf(shots![`/parts/${part}/`].desk[0]).parts[part];
      expect.soft(Math.hypot(before.left + u * before.width - at.x, before.top + v * before.height - at.y), part).toBeLessThan(2);
    }
  });
}
