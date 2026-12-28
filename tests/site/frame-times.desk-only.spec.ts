// That climb-reading.mjs reads the time between two pictures of the Rig as it was. The
// page's clock is stepped here, so that each time is known.
import { expect, test } from "@playwright/test";
import { watchFrames } from "./frame-times.mjs";

for (const order of ["before", "after"] as const) {
  test(`a long wait before a picture is counted, and a rest is not, with the picture drawn ${order} the page's own callback`, async ({ page }) => {
    await page.setContent("<the-rig></the-rig>");
    await page.evaluate(() => {
      let due: (() => void)[] = [];
      const clock = { currentTime: 0 };
      Object.defineProperty(document, "timeline", { value: clock });
      Object.assign(window, {
        requestAnimationFrame: (callback: () => void) => due.push(callback),
        /** A frame at a time, in which the Rig is drawn or is not. */
        frame(time: number, drawn: boolean, first: boolean) {
          clock.currentTime = time;
          const draw = () => { if (drawn) document.querySelector("the-rig")!.dispatchEvent(new CustomEvent("rig:picture")); };
          const callbacks = due;
          due = [];
          if (first) draw();
          for (const callback of callbacks) callback();
          if (!first) draw();
        },
      });
    });
    await page.evaluate(watchFrames);
    const read = (frames: [number, boolean][]) => page.evaluate(([frames, first]) => {
      const { frame, seen } = window as unknown as { frame(time: number, drawn: boolean, first: boolean): void; seen: { times: number[]; start(): void } };
      seen.start();
      for (const [time, drawn] of frames) frame(time, drawn, first);
      return [...seen.times];
    }, [frames, order === "before"] as const);
    // Still, then a picture, one after a long frame, and two as they should be.
    expect(await read([[16, false], [33, true], [133, true], [150, true], [167, true], [183, false]])).toEqual([100, 17, 17]);
    // It rests between two pictures, for one frame and for more.
    expect(await read([[200, true], [217, true], [233, false], [250, true], [267, true], [283, false], [300, false], [450, true], [467, true]])).toEqual([17, 17, 17]);
    // A new reading has nothing of the one before it.
    expect(await read([[483, true], [500, true]])).toEqual([17]);
  });
}
