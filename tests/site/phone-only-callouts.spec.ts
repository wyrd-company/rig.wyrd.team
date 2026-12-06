import { test, expect } from "@playwright/test";
import { ready, settledOn } from "./helpers.ts";
import { site } from "../../src/rig/routes.ts";

const bench = "/levels/workbench/";
const racks = ["rack-plan-build-release", "rack-agents-search-comms", "rack-evidence-publishing", "rack-shell-data-infra", "rack-workspace-commands"];

test("the bench shows its five phone tags and keeps all other parts in its keyboard disclosure", async ({ page }) => {
  await page.goto(bench);
  await ready(page);
  await settledOn(page, "bench");
  const tags = page.locator(".callouts .callout:visible");
  const ids = () => tags.evaluateAll(els => els.map(el => el.id.slice("callout-".length)));
  expect(await ids()).toEqual(racks);
  const button = page.getByRole("button", { name: /more here/ });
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
  expect(new Set(links).size).toBe(links.length);
  await expect(button).toHaveText(`${links.length} more here`);
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(sheet).toBeHidden();
  await button.press("Space");
  await expect(sheet).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toBeHidden();
  await expect(button).toHaveCount(0);
  await expect(tags).toHaveCount(7);
  expect(await ids()).toEqual([...racks, "boat", "beholder"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await button.click();
  await sheet.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
  await expect(page.locator(":popover-open")).toHaveCount(0);
});

test("other phone stops keep their uncapped callout links", async ({ page }) => {
  // The uncapped tour drew every seen link in copy order. The strict records
  // guarantee every authored callout is seen, including all seven on each level.
  for (const address of site.climb.filter(path => path !== bench)) {
    await page.goto(address);
    await ready(page);
    const image = page.locator("figure [data-shot-phone]").first();
    await settledOn(page, (await image.getAttribute("data-shot-phone"))!);
    const links = (selector: string) => page.locator(selector).evaluateAll(els => els.map(el => [el.textContent, el.getAttribute("href")]));
    const uncapped = await links("[data-read] [data-callout-list] a");
    expect(await links(".callouts .callout:visible"), address).toEqual(uncapped);
    await expect(page.locator("[data-phone-more]")).toHaveCount(0);
  }
});
