// Script off: every Rig page carries its picture and its marks. A part's
// page marks the part (or the carrier it is shown by); a wire's page marks
// each step at its fitting, numbered, whichever step the address names; the new
// cabin's steps carry their own pictures. The markers sit at the recorded
// fractions of the picture, which is shown whole. Run with JavaScript off,
// at phone size, where the phone set shows.
import { test, expect } from "@playwright/test";

const rigPage = async (page: import("@playwright/test").Page, path: string) => {
  const response = await page.goto(path);
  expect(response?.status()).toBe(200);
  await expect(page.locator(`article[data-words][data-address="${path.split("#")[0]}"]`)).toBeVisible();
  const img = page.locator("figure[data-frame] img[data-frame-img]");
  await expect(img).toBeVisible();
  // The phone's picture is the one loaded, and shown whole.
  const src = await img.evaluate((i: HTMLImageElement) => i.currentSrc);
  expect(src).toMatch(/\.phone\.780\.[0-9a-f]{12}\.webp$/);
  const box = (await img.boundingBox())!;
  expect(box.height / box.width).toBeCloseTo(1688 / 780, 2);
  return img;
};

for (const path of ["/", "/levels/cabins/", "/landings/review/", "/manifest/", "/parts/new-cabin/"]) {
  test(`script off: ${path} carries its picture`, async ({ page }) => {
    await rigPage(page, path);
  });
}

test("script off: a part's page marks its part at the recorded position", async ({ page, request }) => {
  const img = await rigPage(page, "/parts/xolotl/");
  const marker = page.locator('.marks[data-set="phone"] [data-mark="xolotl"]');
  await expect(marker).toBeVisible();
  const recordName = (await img.evaluate((i: HTMLImageElement) => i.currentSrc)).replace(/\.webp$/, "");
  // The record is named by its own hash, not the picture's: find it in the data file.
  const dataHref = await page.locator("the-rig").getAttribute("data-rig");
  const data = await (await request.get(dataHref!)).json();
  const shot = await img.getAttribute("data-shot-phone");
  const record = await (await request.get(data.frames.base + data.frames.files.phone[shot!][1])).json();
  const [u, v] = record.parts.xolotl;
  const r = (await img.boundingBox())!;
  const m = (await marker.boundingBox())!;
  expect(Math.abs(m.x + m.width / 2 - (r.x + u * r.width))).toBeLessThan(1);
  expect(Math.abs(m.y + m.height / 2 - (r.y + v * r.height))).toBeLessThan(1);
  expect(recordName).toContain(shot!);
});

test("script off: a part shown by its carrier marks the carrier", async ({ page }) => {
  await rigPage(page, "/parts/gh-download/");
  await expect(page.locator('.marks[data-set="phone"] [data-mark="gh"]')).toBeVisible();
});

test("script off: a wire's page marks each step its record holds, by step, numbered", async ({ page, request }) => {
  const img = await rigPage(page, "/wires/events/#step-3");
  // The record's entries for the wire's steps, `events/1` to `events/5`: its
  // fittings. Until the renderer records them the accepted frames hold none,
  // and the page marks nothing; a step is never marked at its part's body.
  const dataHref = await page.locator("the-rig").getAttribute("data-rig");
  const data = await (await request.get(dataHref!)).json();
  const shot = await img.getAttribute("data-shot-phone");
  const record = await (await request.get(data.frames.base + data.frames.files.phone[shot!][1])).json();
  const held = [1, 2, 3, 4, 5].filter((n) => record.parts[`events/${n}`]);
  const markers = page.locator('.marks[data-set="phone"] .step-marker');
  await expect(markers).toHaveCount(held.length);
  expect(await markers.allTextContents()).toEqual(held.map(String));
  expect(await markers.evaluateAll((as) => as.map((a) => a.getAttribute("data-mark")))).toEqual(held.map((n) => `events/${n}`));
  // Each is a link to its step, and the step the address names is marked.
  expect(await markers.evaluateAll((as) => as.map((a) => a.getAttribute("href")))).toEqual(held.map((n) => `#step-${n}`));
  await expect(page.locator('.marks[data-set="phone"] [data-mark]:not([data-mark*="/"])')).toHaveCount(0);
  expect(await page.locator("#step-3").evaluate((li) => li.matches(":target"))).toBe(true);
});

test("script off: the new cabin's steps carry their own pictures", async ({ page }) => {
  await rigPage(page, "/parts/new-cabin/#step-2");
  const shots = await page.locator("ol.steps > li img[data-frame-img]").evaluateAll((imgs) =>
    imgs.map((i) => [i.getAttribute("data-shot-phone"), i.getAttribute("loading")]));
  expect(shots).toEqual([1, 2, 3, 4, 5].map((n) => [`cabin-step-${n}`, "lazy"]));
  // The step the address names shows the cabin as it stands at that step.
  const step2 = page.locator("#step-2 img[data-frame-img]");
  await expect(step2).toBeInViewport();
  await expect.poll(() => step2.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test("script off: a note has no frame, and its links are the site's", async ({ page }) => {
  const response = await page.goto("/notes/");
  expect(response?.status()).toBe(200);
  await expect(page.locator("img[data-frame-img]")).toHaveCount(0);
  const hrefs = await page.locator("article a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  const inside = hrefs.filter((h) => !/^https?:/.test(h));
  expect(inside.filter((h) => h.startsWith("/spike/") || /\.md(#|$)/.test(h))).toEqual([]);
  expect(hrefs.some((h) => h.startsWith("/notes/"))).toBe(true);
});

test("script off: an address that does not exist is the 404 page", async ({ page }) => {
  const response = await page.goto("/parts/not-a-part/");
  expect(response?.status()).toBe(404);
  await expect(page.locator("[data-not-found] h1")).toHaveText("Not on the Rig");
});
