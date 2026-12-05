// Script off: every address is a complete page, and a step's fragment
// marks its step. Run in the projects with JavaScript disabled.
import { test, expect } from "@playwright/test";
import { ADDRESSES, P } from "./helpers.ts";

for (const [kind, { path, heading }] of Object.entries(ADDRESSES)) {
  test(`script off: a direct link to the ${kind} is a complete page`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1").first()).toHaveText(heading);
    if (kind === "note") {
      // The notes' relative links were rewritten through the routes.
      const hrefs = await page.locator("article a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
      expect(hrefs.filter((h) => !/^https?:/.test(h) && /\.md(#|$)/.test(h))).toEqual([]);
      expect(hrefs).toContain(`${P}/notes/development/#updates-from-git-pushes`);
      return;
    }
    const words = page.locator(`article[data-words][data-address="${path}"]`);
    await expect(words).toBeVisible();
    // Every control that goes somewhere is a link.
    expect(await words.locator("a[href]").count()).toBeGreaterThan(2);
    await expect(page.locator("img[data-frame-img]")).toBeVisible();
  });
}

test("script off: a direct link to a step marks the step", async ({ page }) => {
  await page.goto(`${ADDRESSES.wire.path}#step-3`);
  const step = page.locator("#step-3");
  await expect(step).toBeInViewport();
  expect(await step.evaluate((li) => li.matches(":target"))).toBe(true);
  // The :target rule draws the accent bar on the marked step only.
  expect(await step.evaluate((li) => getComputedStyle(li).borderLeftColor)).toBe("rgb(199, 72, 46)");
  expect(await page.locator("#step-2").evaluate((li) => getComputedStyle(li).borderLeftColor)).not.toBe("rgb(199, 72, 46)");
});

test("script off: a step link moves the mark", async ({ page }) => {
  await page.goto(ADDRESSES.wire.path);
  await page.locator("#wire-events-s-4").click();
  await expect(page).toHaveURL(new RegExp(`${ADDRESSES.wire.path}#step-4$`));
  expect(await page.locator("#step-4").evaluate((li) => li.matches(":target"))).toBe(true);
});

test("script off: a missing address is the site's 404 page with a 404 status", async ({ page }) => {
  const response = await page.goto(`${P}/parts/not-a-part/`);
  expect(response?.status()).toBe(404);
  await expect(page.locator("[data-not-found] h1")).toHaveText("Not on the Rig");
});

test("script off: select a part from a level, then Back, is the browser's own", async ({ page }) => {
  await page.goto(ADDRESSES.level.path);
  await page.evaluate(() => window.scrollTo(0, 200));
  await page.locator("#level-cabins-c-new-cabin").scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => Math.round(window.scrollY));
  await page.locator("#level-cabins-c-new-cabin").click();
  await expect(page).toHaveURL(new RegExp(`${P}/parts/new-cabin/$`));
  await expect(page.locator("h1")).toHaveText("New cabin");
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Cabins · Workspaces");
  // The browser restores the scroll position of a plain page itself.
  expect(await page.evaluate(() => Math.round(window.scrollY))).toBe(y);
});

test("script off: landscape at most 500 CSS pixels tall is the reading layout", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ADDRESSES.part.path);
  const [frame, words] = await Promise.all([
    page.locator("[data-frame]").boundingBox(),
    page.locator("[data-read]").boundingBox(),
  ]);
  expect(words!.x).toBeGreaterThan(frame!.x + frame!.width - 1);
});
