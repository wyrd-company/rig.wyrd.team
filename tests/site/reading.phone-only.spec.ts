// A phone on its side, at most 500 CSS pixels tall: no stage, the reading
// layout, and the page's own picture follows the place the navigator shows.
import { test, expect } from "@playwright/test";
import { ready, shown } from "./helpers.ts";

test.use({ viewport: { width: 844, height: 390 } });

test("on its side: no stage, and the page's picture follows a selection", async ({ page }) => {
  await page.goto("/levels/cabins/");
  await ready(page);
  expect(await page.locator("the-rig").getAttribute("data-stage")).toBe("reading");
  await expect(page.locator(".frames-stage")).toHaveCount(0);
  const img = page.locator("figure[data-frame] img[data-frame-img]");
  await expect(img).toHaveAttribute("src", /\/frames\/cabins\.desk\./);
  await page.locator("#level-cabins-n-up").click();
  await shown(page, "/levels/workbench/");
  await expect(img).toHaveAttribute("src", /\/frames\/bench\.desk\./);
  const marks = page.locator('.marks[data-set="desk"]');
  await expect(marks.locator(".marker")).toHaveCount(0);
  // Open a wire through the navigator, then choose a step without a reload.
  await page.evaluate(() => (document.querySelector("the-rig") as import("../../src/rig/the-rig.ts").TheRig).navigator!.go("/wires/credentials/"));
  await expect(marks.locator(".step-marker")).toHaveCount(5);
  await expect(marks.locator(".step-marker:not(.edge-marker) .marker-label:visible")).toHaveCount(0);
  await page.locator('.panel a[href$="#step-1"]').first().click();
  await expect(marks.locator('[data-mark="credentials/1"]')).toHaveClass(/filled/);
  await expect(marks.locator('[data-mark="credentials/1"] .marker-label').first()).toBeVisible();
  await page.goBack();
  await expect(marks.locator(".filled")).toHaveCount(0);
});
