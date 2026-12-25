// Nothing is fetched twice, in any engine, as docs/features/while-the-rig-loads.yml
// and issue 68 say: the page's picture, its record, its data and each file of the
// script. container-steps.spec.ts has the play of the container's twelve steps.
import { expect } from "@playwright/test";
import { test } from "./counted.ts";
import { ready, setOf, settledOn, shotOf } from "./helpers.ts";

for (const address of ["/", "/levels/cabins/", "/parts/xolotl/", "/parts/new-cabin/"])
  test(`the page asks once for each thing it needs: ${address}`, async ({ page, counted }) => {
    await page.goto(counted.url + address);
    await ready(page);
    const shot = await shotOf(page, address);
    await settledOn(page, shot);
    await page.waitForLoadState("networkidle");
    const { asked } = counted;
    expect(asked.filter((path, i) => asked.indexOf(path) !== i)).toEqual([]);
    expect(counted.pictures(setOf(page))).toContain(shot);
    for (const file of [/^\/rig\.[0-9a-f]+\.json$/, /^\/_astro\/the-rig\.[^/]+\.js$/, new RegExp(`^/frames/${shot}\\.${setOf(page)}\\..*\\.json$`)])
      expect(asked.filter((path) => file.test(path)), String(file)).toHaveLength(1);
  });
