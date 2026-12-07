import { expect, type Page } from "@playwright/test";
import { site } from "../../src/rig/routes.ts";
import type { RigData } from "../../src/rig/tour.ts";
import { phoneCallouts } from "../../src/scene/views/phone-callouts.ts";
import { overflow } from "./bench-parts.ts";
import { phoneOverflow, ready, settledOn } from "./helpers.ts";

export async function checkPhoneTags({ page, javaScriptEnabled }: { page: Page; javaScriptEnabled: boolean }) {
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const data: RigData = await (await page.request.get(href!)).json();
  expect(Object.values(data.places).map(p => p.address).sort()).toEqual([...site.climb].sort());

  for (const [slug, { address, callouts }] of Object.entries(data.places)) {
    await page.goto(address);
    if (javaScriptEnabled) {
      await ready(page);
      await settledOn(page, data.shots![address].phone[0]);
    }
    const tags = page.locator(javaScriptEnabled ? ".callouts .callout:visible" : "figure .phone-still-tags a:visible");
    const shown = await tags.evaluateAll(els => els.map(el => [el.getAttribute("href"), el.textContent]).sort());
    const subset = phoneCallouts[slug];
    const expected = callouts.filter(c => !subset || subset.includes(c.part));
    expect.soft(shown.length, address).toBeLessThanOrEqual(5);
    expect.soft(shown, address).toEqual(expected.map(c => [c.address, c.phoneText ?? c.text]).sort());

    const remaining = callouts.filter(c => subset && !subset.includes(c.part));
    const extra = slug === "workbench" ? overflow : remaining.map(c => c.address).sort();
    const more = page.locator("summary:visible, button.more-button:visible").filter({ hasText: /more here/ });
    if (!extra.length) {
      await expect(more, address).toHaveCount(0);
      continue;
    }
    await expect(more, address).toHaveText(`${extra.length} more here`);
    await more.click();
    const disclosure = page.locator("[data-phone-callouts]");
    const links = disclosure.getByRole("link");
    expect(await links.evaluateAll(els => els.map(el => el.getAttribute("href")).sort()), address).toEqual(extra);
    if (address in phoneOverflow) expect(await links.allTextContents()).toEqual(phoneOverflow[address as keyof typeof phoneOverflow]);
    for (const c of remaining) {
      await expect(disclosure.locator("li:visible").filter({ has: page.locator(`a[href="${c.address}"]`) }).locator(".caption")).toHaveText(c.line);
    }
  }
}
