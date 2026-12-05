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
  // The markers were placed for the address the page was loaded at, so they go.
  await expect(page.locator(".marks[hidden]")).toHaveCount(2);
});
