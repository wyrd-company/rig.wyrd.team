import { test, expect, type Page } from "@playwright/test";
import { fit, fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";
import { site } from "../../src/rig/routes.ts";
import type { RigData } from "../../src/rig/tour.ts";
import { phoneCallouts } from "../../src/scene/views/phone-callouts.ts";
import { overflow } from "./bench-parts.ts";
import { phoneOverflow, ready, setOf, settledOn } from "./helpers.ts";

async function visitData(page: Page) {
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const data: RigData = await (await page.request.get(href!)).json();
  expect(Object.values(data.places).map(p => p.address).sort()).toEqual([...site.climb].sort());

  return data;
}

export async function checkPhoneTags({ page, javaScriptEnabled }: { page: Page; javaScriptEnabled: boolean }) {
  const data = await visitData(page);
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

export const tagViewports = {
  phone: [[320, 568], [390, 844], [480, 320], [568, 320], [700, 844], [844, 390]],
  desk: [[1280, 800]],
} as const;

export function testTagSpacing(viewports: readonly (readonly [number, number])[]) {
  for (const [width, height] of viewports) {
    test(`all stops keep their callouts apart at ${width} × ${height}`, async ({ page, javaScriptEnabled }) => {
      await page.setViewportSize({ width, height });
      const data = await visitData(page);
      const set = setOf(page);
      const staged = javaScriptEnabled && !(width > height && height <= 500);
      const deskReading = set === "desk" && !staged;
      for (const [slug, { address, callouts }] of Object.entries(data.places)) {
        await page.goto(address);
        if (javaScriptEnabled) {
          await ready(page);
          if (staged) {
            await expect(page.locator(".frames-stage")).toHaveAttribute("data-set", set);
            await settledOn(page, data.shots![address][set][0]);
          } else {
            await expect(page.locator("the-rig")).toHaveAttribute("data-stage", "reading");
          }
        }
        const figure = page.locator("figure[data-frame]");
        const stillTags = figure.locator(".phone-still-tags a:visible");
        const stageTags = figure.locator(".callouts .callout:visible");
        const tags = staged ? stageTags : stillTags;
        await expect(staged ? stillTags : stageTags, address).toHaveCount(0);
        const links = deskReading ? page.locator("[data-callout-list] a:visible") : tags;
        const area = deskReading ? page.locator("article[data-words]") : staged ? figure.locator(".callouts") : figure.locator("[data-frame-img]");
        if (deskReading) await expect(tags, address).toHaveCount(0);
        const subset = set === "phone" && phoneCallouts[slug];
        const bounds = (await area.boundingBox())!;
        let expected = callouts.filter(c => !subset || subset.includes(c.part));
        if (staged && set === "phone") {
          // The stage crops its phone picture to fill the available space.
          // Predict which authored fittings are in that crop from the record.
          const shot = data.shots![address].phone[0];
          const frames = data.frames!;
          const record: FrameRecord = await (await page.request.get(frames.base + frames.files.phone[shot][1])).json();
          const placed = fit(record, { ...bounds, clear: { left: 0, right: 0, top: 0, bottom: 0 } });
          expected = expected.filter(c => fixFrom(record.parts[c.part], placed).seen !== "off");
        }
        const boxes = await links.evaluateAll(els => els.map(el => ({
          href: el.getAttribute("href"), name: el.textContent, ...el.getBoundingClientRect().toJSON(),
        })));
        expect.soft(boxes.map(b => b.href).sort(), address).toEqual(expected.map(c => c.address).sort());
        // The live stage places a tag using its integer offsetWidth/Height.
        const rounding = staged ? 0.5 : 0;
        for (const [i, tag] of boxes.entries()) {
          const where = `${address} ${tag.name}`;
          expect.soft(tag.left, where).toBeGreaterThanOrEqual(bounds.x - rounding);
          expect.soft(tag.top, where).toBeGreaterThanOrEqual(bounds.y - rounding);
          expect.soft(tag.right, where).toBeLessThanOrEqual(bounds.x + bounds.width + rounding);
          expect.soft(tag.bottom, where).toBeLessThanOrEqual(bounds.y + bounds.height + rounding);
          for (const other of boxes.slice(0, i)) {
            const gap = Math.max(tag.left - other.right, other.left - tag.right, tag.top - other.bottom, other.top - tag.bottom);
            expect.soft(gap, `${where} beside ${other.name}`).toBeGreaterThanOrEqual(2);
          }
        }
      }
    });
  }
}
