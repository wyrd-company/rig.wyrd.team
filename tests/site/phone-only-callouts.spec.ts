import { test, expect } from "@playwright/test";
import { ready, settledOn } from "./helpers.ts";
import uncapped from "./uncapped-phone-tags.json" with { type: "json" };
import { racks, overflow } from "./bench-parts.ts";
import { site } from "../../src/rig/routes.ts";

const bench = "/levels/workbench/";

test("the bench shows its five phone tags and keeps all other parts in its keyboard disclosure", async ({ page }) => {
  await page.goto("/levels/cabins/");
  await ready(page);
  await page.locator(`a[href="${bench}"]:visible`).first().click();
  await settledOn(page, "bench");
  const tags = page.locator(".callouts .callout:visible");
  const ids = () => tags.evaluateAll(els => els.map(el => el.id.slice("callout-".length)));
  expect(await ids()).toEqual(racks);
  const button = page.locator('[data-phone-more] > button[aria-controls]');
  await expect(button).toHaveAccessibleName(/more here/);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  const sheet = page.locator(`#${await button.getAttribute("aria-controls")}`);
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(sheet.getByRole("link").first()).toBeFocused();
  const links = await sheet.getByRole("link").evaluateAll(els => els.map(el => el.getAttribute("href")));
  expect(links.slice(0, 2)).toEqual(["/parts/boat/", "/parts/beholder/"]);
  expect(links).toContain("/parts/hoist-homebrew/");
  expect(links).toContain("/parts/gh/");
  expect([...links].sort()).toEqual(overflow);
  await expect(button).toHaveText(`${links.length} more here`);
  await page.keyboard.press("Shift+Tab");
  const close = sheet.getByRole("button", { name: "Close" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(sheet).toHaveJSProperty("open", true);
  expect(await sheet.evaluate(el => el.matches(":modal"))).toBe(true);
  // The browser may move focus to its own chrome at the edge of a modal.
  // Even a direct focus request on the covered invoker must not reach it.
  await button.evaluate(el => el.focus());
  await expect(button).not.toBeFocused();
  await sheet.getByRole("link").last().focus();
  const visibleClose = () => close.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === el;
  });
  expect(await visibleClose()).toBe(true);
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(sheet).toBeHidden();
  await button.press("Space");
  await expect(sheet).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toBeHidden();
  await expect(button).toBeHidden();
  await expect(tags).toHaveCount(7);
  expect(await ids()).toEqual([...racks, "boat", "beholder"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await button.click();
  await sheet.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
  await expect(page.locator("dialog:modal")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/workbench\/$/);
  await expect(sheet.getByRole("link").first()).toBeFocused();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
  await page.goForward();
  await expect(sheet).toBeVisible();
  await close.click();
  await expect(button).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/cabins\/$/);
});

test("other phone stops keep their uncapped callout links", async ({ page }) => {
  // The fixture records the production phone output before the bench acquired its cap.
  for (const address of site.climb.filter(path => path !== bench)) {
    await page.goto(address);
    await ready(page);
    const image = page.locator("figure [data-shot-phone]").first();
    await settledOn(page, (await image.getAttribute("data-shot-phone"))!);
    const shot = await image.getAttribute("data-shot-phone") as keyof typeof uncapped;
    const tags = await page.locator(".callouts .callout:visible").evaluateAll(els => els.map(el => [el.id, el.textContent, el.getAttribute("href")]));
    expect(tags, address).toEqual(uncapped[shot]);
    await expect(page.locator("[data-phone-more]")).toHaveCount(0);
  }
});
