// The sheet with the parts that a phone's picture does not tag, and the control for it,
// have their style from made.css, which comes with the script that shows them. This is
// that neither is ever seen without it.
import { expect } from "@playwright/test";
import { ready, settledOn, shotOf, test } from "./helpers.ts";

test("the control for more parts and its sheet have their style from the moment they are there", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = { button: [] as string[], sheet: [] as string[] };
    Object.assign(window, { seen });
    const note = (list: string[], what: string) => { if (list.at(-1) !== what) list.push(what); };
    // As the page changes, before the browser draws that, and once more at each frame.
    const look = () => {
      const button = document.querySelector(".more-button"), sheet = document.querySelector(".phone-more dialog[open], dialog[open]");
      if (button?.getClientRects().length) {
        const { position, right, bottom } = getComputedStyle(button);
        note(seen.button, `${button.parentElement!.matches(".frame") ? "over the picture" : "in the words"}: ${position} ${right} ${bottom}`);
      }
      if (sheet) {
        const { position, display, width, bottom } = getComputedStyle(sheet);
        note(seen.sheet, `${position} ${display} ${width === `${document.documentElement.clientWidth}px` ? "as wide as the page" : width} ${bottom}`);
      }
    };
    new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true });
    (function frame() { look(); requestAnimationFrame(frame); })();
  });
  await page.goto("/levels/workbench/");
  await ready(page);
  await settledOn(page, await shotOf(page, "/levels/workbench/"));
  await page.locator(".more-button").click();
  await expect(page.locator(".phone-more dialog")).toBeVisible();
  await page.waitForTimeout(200);
  const seen = await page.evaluate(() => (window as unknown as { seen: { button: string[]; sheet: string[] } }).seen);
  expect(seen).toEqual({ button: ["over the picture: absolute 12px 12px"], sheet: ["fixed flex as wide as the page 0px"] });
});
