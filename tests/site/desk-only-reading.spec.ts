import { test, expect } from "@playwright/test";
import { site } from "../../src/rig/routes.ts";
import type { RigData } from "../../src/rig/tour.ts";

test.use({ javaScriptEnabled: false });

test("without script each desk page lists its callouts as links with captions in the words", async ({ page }) => {
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const data: RigData = await (await page.request.get(href!)).json();
  expect(Object.values(data.places).map(p => p.address).sort()).toEqual([...site.climb].sort());

  for (const { address, callouts } of Object.values(data.places)) {
    await page.goto(address);
    const words = page.locator(`article[data-words][data-address="${address}"]`);
    await expect(words).toBeVisible();
    await expect(page.locator("figure .phone-still-tags a:visible, figure .callout:visible")).toHaveCount(0);
    const items = words.locator("[data-callout-list] li:visible");
    const listed = await items.evaluateAll(rows => rows.map(row => {
      const link = row.querySelector("a[href]");
      const caption = row.querySelector(".caption");
      return [
        link?.getAttribute("href"),
        link?.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) && link.textContent,
        caption?.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) && caption.textContent,
      ];
    }));
    expect(listed, address).toEqual(callouts.map(c => [c.address, c.text, c.line]));
  }
});
