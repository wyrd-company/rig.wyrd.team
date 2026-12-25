// A part that its own plate would cut off is in sight beside it, and stands at
// one place in the page's own picture, in the frames stage and in the live one: so
// nothing jumps as a stage takes over. Over both stages.
import { expect } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";
import { MARGIN } from "../../src/rig/slide.ts";
import { ready, settledOn, shotOf, test } from "./helpers.ts";

for (const [width, height, cut] of [
  [1280, 800, ["toha-template", "key-operator", "backup"]],
  [1024, 768, ["grafana", "pipx", "zellij", "worktrees"]],
] as const) {
  test(`at ${width} by ${height} each of ${cut.join(", ")} is beside its plate, and where the page's own picture had it`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const part of cut) {
      await page.goto(`/parts/${part}/`);
      // Before the stage is there, and as script left it.
      const own = () => page.evaluate(() => {
        const { left, top, width, height } = document.querySelector("[data-frame] > .still")!.getBoundingClientRect();
        return { left, top, width, height };
      });
      const before = await own();
      await ready(page);
      await settledOn(page, await shotOf(page, `/parts/${part}/`));
      expect(await own(), part).toEqual(before);
      const { at, plate, shot } = await page.evaluate((part) => {
        const { stage, data } = document.querySelector<TheRig>("the-rig")!, layer = document.querySelector(".callouts")!.getBoundingClientRect();
        const { x, y, seen } = stage!.where(part)!;
        return { at: { x: x + layer.left, y: y + layer.top, seen }, plate: document.querySelector(".panel")!.getBoundingClientRect().left, shot: data.frames!.base + data.frames!.files.desk[data.shots![`/parts/${part}/`].desk[0]][1] };
      }, part);
      expect(at.seen, part).not.toBe("off");
      expect(at.x).toBeGreaterThanOrEqual(MARGIN - 2);
      expect(at.x).toBeLessThanOrEqual(plate - MARGIN + 2);
      const [u, v] = (await (await page.request.get(shot)).json()).parts[part];
      expect(Math.hypot(before.left + u * before.width - at.x, before.top + v * before.height - at.y), part).toBeLessThan(2);
    }
  });
}
