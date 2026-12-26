// Every part of the parts list is reached without a pointer, and seen: from the
// manifest, by Tab's own stops and Enter, on to its view with its plate beside
// it, and back. docs/features/a-part-up-close.yml, over both stages.
import { expect } from "@playwright/test";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { CABIN } from "../../src/rig/shots.ts";
import { site } from "../../src/rig/routes.ts";
import { cuts, focused, ready, settledOn, shotOf, shown, test } from "./helpers.ts";
import { names } from "./parts.ts";

const list = Object.entries(readSceneParts()), AT_ONCE = 30;
for (let from = 0; from < list.length; from += AT_ONCE) {
  const some = list.slice(from, from + AT_ONCE);
  test(`parts ${from + 1} to ${from + some.length} of ${list.length} are each reached by keyboard, and marked in the picture beside their plate`, async ({ page }) => {
    test.setTimeout(240_000);
    await cuts(page);
    await page.goto("/manifest/");
    await ready(page);
    await settledOn(page, "manifest");
    for (const [slug, { kind }] of some) {
      const address = site.addressOf({ part: slug, kind }), link = page.locator(`#manifest-manifest-p-${slug}`);
      expect(await link.evaluate((a: HTMLAnchorElement) => a.tabIndex >= 0 && !a.closest("[hidden]")), slug).toBe(true);
      await link.focus();
      const id = await focused(page);
      await page.keyboard.press("Enter");
      await shown(page, address);
      await settledOn(page, await shotOf(page, address));
      const { named, marks, plate } = await names(page);
      if (kind !== "landing") {
        // The container's own view is of nothing else, and has no mark.
        const marked = [...marks, ...named.filter(({ current }) => current).map(({ slug }) => slug)];
        if (slug !== CABIN) expect.soft(marked.filter((mark) => mark === slug), `${slug} is marked once`).toHaveLength(1);
        const at = await page.evaluate((slug) => {
          const el = document.getElementById(`name-${slug}`)?.getClientRects().length ? document.getElementById(`name-${slug}`) : document.getElementById(`marker-${slug}`);
          const box = el?.getBoundingClientRect();
          return box ? (box.left + box.right) / 2 : null;
        }, slug);
        if (at !== null) expect.soft(at, slug).toBeLessThanOrEqual(plate);
        // The picture slides until its marker is on it. A light can be past the
        // horizon's end, and a rack's own marker past the rack's.
        const off = await page.locator(`.callouts > .marker[data-mark="${slug}"][data-seen="off"]`).count();
        if (kind !== "light" && kind !== "rack") expect.soft(off, `${slug} is cut off by its plate`).toBe(0);
        await expect(page.locator(".panel h1")).toBeFocused();
      }
      await page.goBack();
      await shown(page, "/manifest/");
      expect(await focused(page)).toBe(id);
    }
  });
}
