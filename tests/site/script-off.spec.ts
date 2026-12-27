import { checkPhoneTags, tagViewports, testTagSpacing } from "./phone-tags.ts";
import { copyBuildFixture } from "../build-fixture.mjs";
import { markerSweep, markerViewports } from "./marker-boxes.ts";
import { phoneOverflow } from "./helpers.ts";
import { racks, overflow } from "./bench-parts.ts";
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
  await rigPage(page, "/parts/menagerie-pod/");
  await expect(page.locator('.marks[data-set="phone"] [data-mark="leg-05-workstation"]')).toBeVisible();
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
  expect(await markers.evaluateAll(els => els.map(el => el.firstChild?.textContent))).toEqual(held.map(String));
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
  expect(shots).toEqual(Array.from({ length: 12 }, (_, i) => [`container-step-${i + 1}`, "lazy"]));
  // The step the address names shows the cabin as it stands at that step.
  const step2 = page.locator("#step-2 img[data-frame-img]");
  await expect(step2).toBeInViewport();
  await expect.poll(() => step2.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

test("script off: the container's page brings its twelve pictures once each, inside the limits", async ({ page }) => {
  const sizes = new Map<string, number[]>();
  let rest = 0;
  page.on("requestfinished", async (request) => {
    const { responseBodySize, responseHeadersSize } = await request.sizes();
    if (responseBodySize <= 0) return;
    const shot = /\/frames\/(container-step-\d+)\.phone\.[^/]*\.webp$/.exec(request.url())?.[1];
    if (shot) sizes.set(shot, [...(sizes.get(shot) ?? []), responseBodySize]);
    if (!shot || shot === "container-step-12") rest += responseBodySize + responseHeadersSize;
  });
  await rigPage(page, "/parts/new-cabin/");
  await page.waitForLoadState("networkidle");
  expect([...sizes.keys()].sort()).toEqual(Array.from({ length: 12 }, (_, i) => `container-step-${i + 1}`).sort());
  for (const [shot, bytes] of sizes) {
    expect(bytes, shot).toHaveLength(1);
    expect(bytes[0], shot).toBeLessThan(150_000);
  }
  expect(rest).toBeLessThan(160_000);
  // With nothing to run it, there is no control that plays them.
  await expect(page.locator("[data-play-steps]")).toBeHidden();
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

test("a production build reads and ships the chosen catalog's numbered wire fittings", async ({ page }) => {
  test.setTimeout(120_000);
  const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { execFileSync } = await import("node:child_process");
  const { createHash } = await import("node:crypto");
  // Node strips TypeScript in the fixture's sources only outside node_modules.
  const { tmpdir } = await import("node:os");
  const work = mkdtempSync(join(tmpdir(), "rig-wire-page-"));
  const frames = join(work, "frames"), dist = join(work, "dist");
  try {
    copyBuildFixture(work);
    cpSync("public/frames", frames, { recursive: true });
    const catalog = JSON.parse(readFileSync(join(frames, "index.json"), "utf8"));
    const item = catalog["wire-events.phone.780"];
    const record = JSON.parse(readFileSync(join(frames, item.record), "utf8"));
    for (let i = 1; i <= 5; i++) record.parts["events/" + i] = [0.15 * i, 0.6, 1];
    record.parts["events/1"] = [-0.2, 0.4, 0, [[0.2, 0.4]]];
    const json = JSON.stringify(record) + "\n";
    const hash = createHash("sha256").update(json).digest("hex").slice(0, 12);
    item.record = `wire-events.phone.780.${hash}.json`;
    writeFileSync(join(frames, item.record), json);
    writeFileSync(join(frames, "index.json"), JSON.stringify(catalog));
    const lock = JSON.parse(readFileSync(join(work, "frames.lock.json"), "utf8"));
    lock.files.find((file: { key: string; set: string }) => file.key === "wire-events" && file.set === "phone").record = item.record;
    writeFileSync(join(work, "frames.lock.json"), JSON.stringify(lock));
    execFileSync("node", ["scripts/build.mjs", "--frames", frames, "--out", dist], { cwd: work });
    expect(readFileSync(join(dist, "frames", item.record), "utf8")).toBe(json);
    await page.route("**/wires/events/", route => route.fulfill({ path: join(dist, "wires/events/index.html"), contentType: "text/html" }));
    await page.route("**/_astro/*.css", route => route.fulfill({ path: join(dist, new URL(route.request().url()).pathname), contentType: "text/css" }));
    await page.goto("/wires/events/");
    const pins = page.locator('.marks[data-set="phone"] .step-marker');
    expect(await pins.evaluateAll(els => els.map(el => el.firstChild?.textContent))).toEqual(["1", "2", "3", "4", "5"]);
    await expect(pins.first()).toHaveAttribute("data-direction", "left");
    const picture = (await page.locator("figure picture img").boundingBox())!;
    const edge = pins.first().locator("xpath=preceding-sibling::*[1]");
    const start = await edge.evaluate(el => [parseFloat(getComputedStyle(el).left), parseFloat(getComputedStyle(el).top)]);
    expect(start[0]).toBeCloseTo(0, 1);
    expect(start[1]).toBeCloseTo(picture.height * 0.4, 0);
    await expect(pins.nth(1)).toHaveAttribute("href", "#step-2");
    const pin = (await pins.nth(1).boundingBox())!;
    expect(pin.x + pin.width / 2).toBeCloseTo(picture.x + picture.width * 0.3, 0);
    expect(pin.y + pin.height / 2).toBeCloseTo(picture.y + picture.height * 0.6, 0);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});

test("script off: a rack, a tool and a part of a leg have the five links up the mast, in a desk's window", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ["/parts/rack-plan-build-release/", "/parts/gh/", "/parts/nats/"]) {
    await page.goto(path);
    const links = page.locator(".altimeter a:visible");
    expect(await links.evaluateAll((all) => all.map((el) => el.getAttribute("href"))), path)
      .toEqual(["/", "/levels/legs-and-keel/", "/levels/cabins/", "/levels/workbench/", "/levels/rigging/"]);
    await links.first().click({ trial: true });
  }
});

test("script off: the five bench rack tags and the remaining parts are links", async ({ page }) => {
  // Drop invoker commands before parsing, even on a browser that implements them.
  await page.route("**/levels/workbench/", async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/\scommand(?:for)?="[^"]*"/gi, "");
    await route.fulfill({ response, body });
  });
  await rigPage(page, "/levels/workbench/");
  const tags = page.getByRole("navigation", { name: "Parts in view" }).getByRole("link");
  expect(await tags.evaluateAll(els => els.map(el => el.getAttribute("href")))).toEqual(racks.map(r => `/parts/${r}/`));
  expect(await tags.allTextContents()).toEqual(["Planning", "Agent tools", "Evidence", "Shell", "Commands"]);
  const disclosure = page.locator("[data-phone-callouts]");
  const control = disclosure.locator(":is(summary, button[aria-controls]):visible");
  await expect(control).toHaveText(`${overflow.length} more here`);
  const links = disclosure.getByRole("link");
  await expect(links).toHaveCount(0);
  await control.press("Enter");
  await expect(links.first()).toBeVisible();
  expect(await links.evaluateAll(els => els.map(el => el.getAttribute("href")).sort())).toEqual(overflow);
  await expect(disclosure.getByRole("link", { name: "Beholder", exact: true })).toHaveAttribute("href", "/parts/beholder/");
  await page.keyboard.press("Tab");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
});

test("script off: Own shows its three in-frame tags and keeps its two off-frame lanterns in its disclosure", async ({ page }) => {
  await rigPage(page, "/landings/own/");
  const tags = page.getByRole("navigation", { name: "Parts in view" }).getByRole("link");
  expect(await tags.evaluateAll(els => els.map(el => [el.textContent, el.getAttribute("href")]))).toEqual([
    ["Operators and agents", "/parts/operators-and-agents/"],
    ["Task authoring lantern", "/parts/lantern-task-authoring/"],
    ["Epic planning lantern", "/parts/lantern-epic-planning/"],
  ]);
  const disclosure = page.locator("[data-phone-callouts]");
  const control = disclosure.locator(":is(summary, button[aria-controls]):visible");
  await expect(control).toHaveText("2 more here");
  await control.press("Enter");
  const links = disclosure.getByRole("link");
  expect(await links.evaluateAll(els => els.map(el => [el.textContent, el.getAttribute("href")]))).toEqual([
    ["Task ownership lantern", "/parts/lantern-task-ownership/"],
    ["Epic orchestration lantern", "/parts/lantern-epic-orchestration/"],
  ]);
});

test("script off: the legs, cabins and mast keep five tags and disclose the others", async ({ page }) => {
  for (const [address, names] of Object.entries(phoneOverflow)) {
    await rigPage(page, address);
    const tags = page.getByRole("navigation", { name: "Parts in view" }).getByRole("link");
    await expect(tags).toHaveCount(5);
    if (address === "/levels/legs-and-keel/") expect(await tags.allTextContents()).toEqual(["Leg 01", "Leg 02", "Leg 03", "Leg 04", "Leg 05"]);
    const disclosure = page.locator("[data-phone-callouts]");
    await disclosure.getByText(`${names.length} more here`, { exact: true }).filter({ visible: true }).click();
    expect(await disclosure.getByRole("link").allTextContents()).toEqual(names);
    const parts = await page.locator("[data-callout-list] a").evaluateAll(els => els.map(a => a.getAttribute("href")));
    const links = await tags.or(disclosure.getByRole("link")).evaluateAll(els => els.map(a => a.getAttribute("href")));
    expect(links.sort(), address).toEqual(parts.sort());
  }
});

test("script off: every phone stop shows its required picture tags and discloses the rest", checkPhoneTags);

testTagSpacing([...tagViewports.phone, ...tagViewports.desk]);

for (const size of markerViewports) {
  test(`marker sweep without script at ${size.width} × ${size.height}`, async ({ page, request }) => {
    test.setTimeout(300_000);
    await markerSweep(page, request, size, false);
  });
}
