// A phone on its side, at most 500 CSS pixels tall: no stage, the reading
// layout, and the page's own picture follows the place the navigator shows.
import { expect } from "@playwright/test";
import { ready, shown, test } from "./helpers.ts";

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

test("upright: a stop opens at its name, under the picture that fills the window", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/levels/cabins/");
  await ready(page);
  await page.locator("#level-cabins-n-up").click();
  await shown(page, "/levels/workbench/");
  await expect(page.locator("#level-workbench-heading")).toBeFocused();
  await expect(page.locator("#level-workbench-heading")).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test("narrow landscape picture tags follow navigation, Back and rotation", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 320 });
  await page.goto("/landings/prove/");
  await ready(page);
  const tags = page.locator("figure .phone-still-tags a:visible");
  await expect(tags).toHaveCount(5);
  await page.locator("#landing-prove-n-up").click();
  await shown(page, "/landings/review/");
  await expect(tags).toHaveCount(4);
  await expect(tags.filter({ hasText: "Standards lantern" })).toHaveCount(1);
  await page.goBack();
  const boat = tags.filter({ hasText: "Boat lantern" });
  await boat.focus();
  await boat.press("Enter");
  await shown(page, "/parts/lantern-boat/");
  await expect(tags).toHaveCount(0);
  await page.goBack();
  await expect(boat).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tags).toHaveCount(0);
  await expect(page.locator(".callouts .callout:visible")).toHaveCount(5);
  await page.setViewportSize({ width: 480, height: 320 });
  await expect(tags).toHaveCount(5);
});
