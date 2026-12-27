import { expect, type Page } from "@playwright/test";
import { fit, fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";
import { site } from "../../src/rig/routes.ts";
import type { RigData } from "../../src/rig/tour.ts";
import { phoneCallouts } from "../../src/scene/views/phone-callouts.ts";
import { overflow } from "./bench-parts.ts";
import { noRoom } from "./parts.ts";
import { cuts, isLive, phoneOverflow, ready, setOf, settledOn, test } from "./helpers.ts";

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
  phone: [[320, 440], [390, 568], [472, 500], [320, 568], [390, 844], [480, 320], [568, 320], [700, 844], [844, 390]],
  desk: [[701, 501], [701, 800], [1280, 800], [1440, 900]],
} as const;

export function testTagSpacing(viewports: readonly (readonly [number, number])[]) {
  test("a narrow reading frame lists the landing tags with their captions instead of covering the picture", async ({ page, javaScriptEnabled }) => {
    await page.setViewportSize({ width: 390, height: 320 });
    const data = await visitData(page);
    for (const slug of ["rigging", "frame", "own", "prove", "review", "merge"]) {
      const { address, callouts } = data.places[slug];
      await page.goto(address);
      if (javaScriptEnabled) await ready(page);
      await expect(page.locator(".phone-still-tags a:visible, .callout:visible, .more-button:visible")).toHaveCount(0);
      const more = page.locator("summary:visible");
      await expect(more).toHaveText(`${callouts.length} more here`);
      await more.click();
      const items = page.locator("details[open] li:visible");
      expect(await items.evaluateAll(rows => rows.map(row => [
        row.querySelector("a")?.getAttribute("href"), row.querySelector(".caption")?.textContent,
      ])), address).toEqual(callouts.map(c => [c.address, c.line]));
    }
  });

  for (const [width, height] of viewports) {
    test(`all stops keep their callouts apart at ${width} × ${height}`, async ({ page, javaScriptEnabled }) => {
      await cuts(page);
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
            if (!isLive()) await expect(page.locator(".frames-stage")).toHaveAttribute("data-set", set);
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
        const landing = slug === "rigging" || address.startsWith("/landings/");
        const fittings = new Map<string, { x: number; y: number }>();
        const boats: { left: number; right: number; top: number; bottom: number }[] = [];
        let subject: { top: number; bottom: number } | undefined;
        if (set === "phone" && (staged || landing)) {
          // The stage crops its phone picture to fill the available space.
          // Predict which authored fittings are in that crop from the record.
          const shot = data.shots![address].phone[0];
          const frames = data.frames!;
          const record: FrameRecord = await (await page.request.get(frames.base + frames.files.phone[shot][1])).json();
          const placed = fit(record, { ...bounds, clear: { left: 0, right: 0, top: 0, bottom: 0 } });
          // In all five upright compositions the heads, rails and platforms
          // occupy the middle of the 390 × 844 picture, even after a crop.
          if (landing && slug !== "rigging") {
            const at = (y: number) => bounds.y + placed.y + placed.h * y / 844;
            subject = { top: at(350), bottom: at(500) };
            if (slug === "prove") {
              // Projected bounds of each lifeboat and its two davits in the
              // 390 × 844 Prove picture, from the nearest boat to the farthest.
              const across = (x: number) => bounds.x + placed.x + placed.w * x / 390;
              for (const [left, top, right, bottom] of [[45, 523, 127, 607], [108, 493, 171, 549], [147, 473, 198, 516]])
                boats.push({ left: across(left), top: at(top), right: across(right), bottom: at(bottom) });
            }
          }
          expected = expected.filter(c => {
            const fix = fixFrom(record.parts[c.part], placed);
            if (fix.seen === "off") return false;
            if (landing) fittings.set(c.address, { x: bounds.x + fix.x, y: bounds.y + fix.y });
            return true;
          });
        }
        // On a desk narrower than its picture is, a part can be out of the window.
        if (set === "desk" && staged) {
          const frames = data.frames!;
          const record: FrameRecord = await (await page.request.get(frames.base + frames.files.desk[data.shots![address].desk[0]][1])).json();
          const placed = fit(record, { ...bounds, clear: { left: 0, right: 0, top: 0, bottom: 0 } });
          expected = expected.filter(c => fixFrom(record.parts[c.part], placed).seen !== "off");
        }
        // On these short crops the fixed place lands on the fitting itself.
        const blocked = !staged ? undefined
          : slug === "rigging" && width === 320 && height === 440 ? "landing-frame"
          : slug === "rigging" && width === 390 && height === 568 ? "skills-repository"
          : slug === "merge" && width === 472 && height === 500 ? "skills-repository"
          : undefined;
        if (blocked) {
          expected = expected.filter(c => c.part !== blocked);
          const listed = callouts.filter(c => c.part === blocked || (subset && !subset.includes(c.part)));
          const more = page.locator("button.more-button:visible");
          await expect(more).toHaveText(`${listed.length} more here`);
          await more.press("Enter");
          const sheet = page.locator("dialog[open]");
          await expect(sheet.getByRole("link").first()).toBeFocused();
          expect(await sheet.locator("li:visible").evaluateAll(rows => rows.map(row => [
            row.querySelector("a")?.getAttribute("href"), row.querySelector(".caption")?.textContent,
          ]))).toEqual(listed.map(c => [c.address, c.line]));
          await page.keyboard.press("Escape");
          await expect(sheet).toHaveCount(0);
        }
        const boxes = await links.evaluateAll(els => els.map(el => ({
          id: el.id, href: el.getAttribute("href"), name: el.textContent, ...el.getBoundingClientRect().toJSON(),
        })));
        // A narrow desk's window can have no room for a name beside what stands round the
        // picture. Which those are is known, and the plate that the stop opens has them.
        const without = set === "desk" && staged ? noRoom(width, height, address, await page.locator(".rig-status:visible:not(:empty)").count() > 0) : [];
        expect.soft(boxes.map(b => b.href).sort(), address).toEqual(expected.filter(c => !without.includes(c.part)).map(c => c.address).sort());
        if (without.length) {
          await page.locator(".open-plate:visible").click();
          const plate = page.locator(".stop-plate:visible");
          for (const part of without) await expect.soft(plate.locator(`[data-callout-list] a[href="/parts/${part}/"]`), address).toBeVisible();
        }
        if (set === "phone") expect.soft(boxes.length, address).toBeLessThanOrEqual(5);
        const bench = slug === "workbench" && (width === 1280 || (width === 390 && height === 844));
        const figureOnDesk = set === "desk" && ["frame", "own", "prove", "merge"].includes(slug);
        if (staged && (bench || figureOnDesk)) {
          const shot = data.shots![address][set][0];
          const frames = data.frames!;
          const record: FrameRecord = await (await page.request.get(frames.base + frames.files[set][shot][1])).json();
          const placed = fit(record, { ...bounds, clear: { left: 0, right: 0, top: 0, bottom: 0 } });
          if (figureOnDesk) {
            // From head to hem, the figures fit in this box about the coat pin.
            const centre = fixFrom(record.parts["operators-and-agents"], placed);
            const x = bounds.x + centre.x, y = bounds.y + centre.y;
            for (const tag of boxes)
              expect.soft(tag.right < x - placed.w * 0.03 || tag.left > x + placed.w * 0.03 ||
                tag.bottom < y - placed.w * 0.09 || tag.top > y + placed.w * 0.09, address + " " + tag.name).toBe(true);
          }
          if (figureOnDesk && (slug === "frame" || slug === "prove")) {
            // Both lanterns need room beyond the pin even at the first desk width.
            const part = slug === "frame" ? "lantern-designing" : "lantern-executing";
            const fix = fixFrom(record.parts[part], placed);
            // A name that the window's edge would push onto its own goes to the other side.
            for (const tag of boxes)
              expect.soft(distance(tag, { x: bounds.x + fix.x, y: bounds.y + fix.y }), tag.name + " over " + part).toBeGreaterThan(placed.w * 0.035);
          }
          if (figureOnDesk && width >= 1280 && (slug === "own" || slug === "merge")) {
            // The lanterns, pennants and repository extend beyond their pins.
            for (const { part } of callouts) {
              if (part === "operators-and-agents") continue;
              const fix = fixFrom(record.parts[part], placed);
              for (const tag of boxes)
                expect.soft(distance(tag, { x: bounds.x + fix.x, y: bounds.y + fix.y }), tag.name + " over " + part).toBeGreaterThan(placed.w * 0.05);
            }
          }
          if (bench && set === "phone") {
            // A wide tag can straddle its pin, sending a vertical line down
            // the end post. Both front leaders must leave the rack outwards.
            for (const [rack, side] of [["rack-plan-build-release", -1], ["rack-agents-search-comms", 1]] as const) {
              const dx = await page.locator("#leader-callout-" + rack).evaluate(el => {
                const style = getComputedStyle(el);
                return new DOMMatrix(style.transform).a * parseFloat(style.width);
              });
              expect.soft(dx * side, rack).toBeGreaterThan(placed.w * 0.1);
            }
          }
          // An overhead tag can cover the row behind even if the tags are far apart.
          if (bench) for (const [part, entry] of Object.entries(record.parts)) {
            if (!part.startsWith("rack-") && !part.startsWith("hoist-")) continue;
            const fix = fixFrom(entry, placed);
            for (const tag of boxes)
              expect.soft(distance(tag, { x: bounds.x + fix.x, y: bounds.y + fix.y }), tag.name + " over " + part).toBeGreaterThan(2);
          }
        }
        // The live stage places a tag using its integer offsetWidth/Height.
        const rounding = staged ? 0.5 : 0;
        for (const [i, tag] of boxes.entries()) {
          const where = `${address} ${tag.name}`;
          expect.soft(tag.left, where).toBeGreaterThanOrEqual(bounds.x - rounding);
          expect.soft(tag.top, where).toBeGreaterThanOrEqual(bounds.y - rounding);
          expect.soft(tag.right, where).toBeLessThanOrEqual(bounds.x + bounds.width + rounding);
          expect.soft(tag.bottom, where).toBeLessThanOrEqual(bounds.y + bounds.height + rounding);
          for (const boat of boats)
            expect.soft(tag.right <= boat.left || tag.left >= boat.right || tag.bottom <= boat.top || tag.top >= boat.bottom,
              where + " over a lifeboat or davit").toBe(true);
          const fitting = fittings.get(tag.href);
          if (fitting) {
            if (subject) expect.soft(tag.bottom <= subject.top || tag.top >= subject.bottom, where).toBe(true);
            expect.soft(distance(tag, fitting), where).toBeGreaterThanOrEqual(bounds.width * 0.025);
            const line = page.locator(`#leader-${tag.id}:visible`);
            const count = await line.count();
            expect.soft(count, where).toBe(1);
            if (count) {
              const { start, end, edge, ring } = await line.evaluate(el => {
                // Rotation preserves the centre of the leader's bounding box.
                const rect = el.getBoundingClientRect();
                const style = getComputedStyle(el);
                const axis = new DOMMatrix(style.transform);
                const half = parseFloat(style.width) / 2;
                const point = (t: number) => ({
                  x: rect.x + rect.width / 2 + t * axis.a,
                  y: rect.y + rect.height / 2 + t * axis.b,
                });
                return { start: point(-half), end: point(half), edge: style.boxShadow, ring: getComputedStyle(el, "::before").boxShadow };
              });
              expect.soft(Math.hypot(start.x - fitting.x, start.y - fitting.y), where).toBeLessThan(1);
              expect.soft(distance(tag, end), where).toBeLessThan(1);
              expect.soft(edge, where).toContain("1.5px");
              expect.soft(ring, where).toBe(edge);
            }
          }
          for (const other of boxes.slice(0, i)) {
            const gap = Math.max(tag.left - other.right, other.left - tag.right, tag.top - other.bottom, other.top - tag.bottom);
            expect.soft(gap, `${where} beside ${other.name}`).toBeGreaterThanOrEqual(2);
          }
        }
      }
    });
  }
}

function distance(box: DOMRect, { x, y }: { x: number; y: number }) {
  return Math.hypot(Math.max(0, box.left - x, x - box.right), Math.max(0, box.top - y, y - box.bottom));
}
