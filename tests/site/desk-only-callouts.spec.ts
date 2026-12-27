import { expect } from "@playwright/test";
import { ready, settledOn, test } from "./helpers.ts";
import { tagViewports, testTagSpacing } from "./phone-tags.ts";

testTagSpacing(tagViewports.desk);

test("the seven desk labels clear the racks as their names change at 1024 px", async ({ page }) => {
  await page.goto("/levels/workbench/");
  await ready(page);
  await settledOn(page, "bench");
  await page.evaluate(() => document.fonts.ready);

  // Projected edges of the five racks in the uncropped desk picture,
  // as fractions of its width and height. Include the feet and top rails.
  const faces = {
    Planning: [0.346, 0.485, 0.529, 0.668],
    "Agent tools": [0.574, 0.439, 0.742, 0.611],
    Evidence: [0.341, 0.293, 0.459, 0.461],
    Shell: [0.314, 0.381, 0.481, 0.560],
    Commands: [0.518, 0.284, 0.616, 0.424],
  };
  const tags = page.locator(".callouts .callout:visible");
  await expect.poll(() => tags.count()).toBeGreaterThan(3);
  const full = await page.locator("[data-callout-list] a").allTextContents();
  const short = [...Object.keys(faces), "Boat", "Beholder"];
  for (const width of [701, 768, 800, 1023, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    // From 1024 up a rack has its full name, or the short one where that would
    // cover something. In a narrower window some have no room, and the picture is cut.
    const allowed = width < 1024 ? short : [...full, ...short];
    await expect.poll(async () => (await tags.allTextContents()).filter((text) => !allowed.includes(text))).toEqual([]);
    // These are places in the whole picture, and a narrower window cuts it.
    if (width < 1024) continue;
    await expect(tags).toHaveCount(7);
    // Give ResizeObserver a turn even when the text did not change.
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    const frame = (await page.locator(".callouts").boundingBox())!;
    const boxes = await tags.evaluateAll(els => els.map(el => ({ text: el.textContent, ...el.getBoundingClientRect().toJSON() })));
    for (const [rack, [left, top, right, bottom]] of Object.entries(faces)) {
      for (const box of boxes) {
        const clear = box.right <= frame.x + frame.width * left || box.left >= frame.x + frame.width * right ||
          box.bottom <= frame.y + frame.height * top || box.top >= frame.y + frame.height * bottom;
        expect.soft(clear, width + " px: " + box.text + " over " + rack).toBe(true);
      }
    }
  }
});
