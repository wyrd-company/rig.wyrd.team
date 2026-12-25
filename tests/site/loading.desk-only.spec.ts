// A desk whose browser cannot draw the Rig, as docs/features/while-the-rig-loads.yml
// says: the frames stage takes the page's own picture, and says so once.
import { expect } from "@playwright/test";
import { test } from "./counted.ts";
import { ready, recordOf, settledOn, shotOf, stage } from "./helpers.ts";

const LEVEL = "/levels/cabins/";
const CANNOT_DRAW = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";

test("no WebGL: the picture that was painted stays, is not fetched again, and the page says so until the visitor goes on", async ({ page, counted }) => {
  let release = () => {}, held = new Promise<void>((done) => { release = done; });
  await page.route(recordOf("cabins", "desk"), async (route) => { await held; await route.continue(); });
  await page.goto(counted.url + LEVEL);
  await ready(page);
  // The stage waits for the picture's record, and no veil is seen meanwhile.
  const picture = page.locator("img[data-frame-img]");
  expect(await stage(page)).toMatchObject({ kind: "frames", settled: false, shot: null });
  await expect(picture).toBeVisible();
  const { x, y, width, height } = (await picture.boundingBox())!;
  expect(await page.evaluate(([x, y]) => document.elementsFromPoint(x, y).some((el) => el.matches(".veil")), [x + width / 2, y + height / 2])).toBe(true);
  await expect(picture).toHaveCSS("z-index", "2");
  release();
  await settledOn(page, "cabins");
  await expect(picture).toBeHidden();
  const stood = (await page.locator(".frame-picture").boundingBox())!;
  for (const [is, was] of [[stood.x, x], [stood.y, y], [stood.width, width], [stood.height, height]]) expect(Math.abs(is - was)).toBeLessThan(2);
  await page.waitForLoadState("networkidle");
  expect(counted.pictures().filter((shot) => shot === "cabins")).toHaveLength(1);
  expect(counted.asked.filter((path) => /\/live\./.test(path))).toEqual([]);

  const status = page.locator(".rig-status");
  await expect(status).toHaveText(CANNOT_DRAW);
  await page.locator("#callout-cabin").click();
  await settledOn(page, await shotOf(page, "/parts/cabin/"));
  await expect(status).toHaveText("");
  await page.goBack();
  await settledOn(page, "cabins");
  await expect(status).toHaveText("");
  await page.reload();
  await ready(page);
  await expect(status).toHaveText(CANNOT_DRAW);
});
