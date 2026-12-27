// A leg and a rack name what they carry, and choosing one of those keeps the
// view: docs/features/a-leg-or-a-rack.yml, over the live stage and the pictures.
import { expect } from "@playwright/test";
import { cuts, focused, isLive, ready, settledOn, shotOf, shown, stage, test } from "./helpers.ts";
import { fills, LEG, names, noRoom, PLANNING, RACKS, touching } from "./parts.ts";
import type { Page } from "@playwright/test";
import type { TheRig } from "../../src/rig/the-rig.ts";

async function open(page: Page, address: string, size: (page: Page) => Promise<void> = fills) {
  await cuts(page);
  await page.goto(address);
  await ready(page);
  await settledOn(page, await shotOf(page, address));
  await size(page);
  await expect(page.locator('.callouts > [id^="name-"]:visible').first()).toBeVisible();
}
const sorted = (all: string[]) => [...all].sort();

test("each leg names the pods it carries, those that are its alone first, and lists the rest", async ({ page }) => {
  await open(page, LEG(1));
  const want = {
    1: [["actions-runner", "caddy-gate", "pocket-id", "swarm-manager", "wyrwood-controller"], ["wyrwood-agent", "feet"]],
    2: [["clickhouse", "deck-pod", "grafana", "nats", "otel-gateway", "seek-pod", "trowel-pod"], ["arcane-agent", "docker-socket-proxy", "wyrwood-agent", "feet"]],
    3: [["postgresql"], ["wyrwood-agent", "feet"]],
    4: [["arcane-agent", "docker-socket-proxy"], ["wyrwood-agent", "feet"]],
    5: [["docker-agent-project", "menagerie-pod", "wyrwood-agent"], ["feet"]],
  } as const;
  for (const n of [1, 2, 3, 4, 5] as const) {
    await page.evaluate((address) => void document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.navigator.go(address), LEG(n));
    await settledOn(page, `leg0${n}`);
    const { named, listed, more, marks, clear, plate } = await names(page);
    expect(sorted(named.map(({ slug }) => slug)), LEG(n)).toEqual(want[n][0]);
    expect(listed).toEqual(want[n][1]);
    expect(more).toBe(`${listed.length} more here`);
    // The leg has its own marker, as its page's picture has.
    expect(marks).toHaveLength(1);
    expect(touching([...named, ...clear.map((box, i) => ({ slug: `furniture ${i}`, box }))]).filter((pair) => !/^furniture.*furniture/.test(pair))).toEqual([]);
    for (const { slug, box } of named) expect(box[2], slug).toBeLessThanOrEqual(plate);
  }
});

test("each rack tags every tool under it, whole, and no two touch", async ({ page }) => {
  await open(page, PLANNING);
  for (const rack of RACKS) {
    await page.evaluate((address) => void document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.navigator.go(address), rack);
    await settledOn(page, await shotOf(page, rack));
    const carrier = rack.split("/")[2];
    const { tools, landmarks } = await page.evaluate((carrier) => {
      const { parts } = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.data;
      const of = (kind: string) => Object.keys(parts).filter((slug) => parts[slug].on === carrier && parts[slug].kind === kind);
      return { tools: of("tool"), landmarks: of("landmark") };
    }, carrier);
    const { named, listed, plate } = await names(page);
    // A picture's record has a landmark's machine, and not its plate here.
    expect(sorted(named.map(({ slug }) => slug)), rack).toEqual(sorted([...tools, ...(isLive() ? landmarks : [])]));
    expect(sorted(listed)).toEqual(sorted([
      ...(isLive() ? [] : landmarks),
      ...(rack === PLANNING ? ["gh-download", "gh-poi", "gh-pr-review", "gh-stack", "gh-vault-agent-app-token"] : []),
    ]));
    expect(touching(named), rack).toEqual([]);
    for (const { slug, box } of named) {
      expect(box[0], slug).toBeGreaterThanOrEqual(-0.5);
      expect(box[2], slug).toBeLessThanOrEqual(plate + 0.5);
    }
    // Tab takes the upper row from left to right, and then the lower.
    const rows = named.map(({ box }) => [Math.round((box[1] + box[3]) / 2), box[0]]), middle = (Math.min(...rows.map(([y]) => y)) + Math.max(...rows.map(([y]) => y))) / 2;
    const upper = rows.filter(([y]) => y < middle);
    expect(rows).toEqual([...upper.sort((a, b) => a[1] - b[1]), ...rows.filter(([y]) => y >= middle).sort((a, b) => a[1] - b[1])]);
    await expect(page.locator("html.rig-rack")).toHaveCount(1);
  }
});

for (const [width, height] of [[701, 501], [701, 800], [1024, 640], [1280, 800], [1920, 1080]] as const) {
  test(`at ${width} by ${height} no stop's names touch each other or what stands round the picture`, async ({ page }) => {
    // The live stage lays them out by the same rule, and each stop is drawn in software.
    test.skip(isLive() && width === 1920, "drawn in software");
    await cuts(page);
    await page.setViewportSize({ width, height });
    await page.goto("/levels/legs-and-keel/");
    await ready(page);
    for (const stop of ["levels/legs-and-keel", "levels/cabins", "levels/workbench", "levels/rigging", "landings/frame", "landings/own", "landings/prove", "landings/review", "landings/merge"]) {
      const address = `/${stop}/`;
      await page.evaluate((address) => void document.querySelector<TheRig>("the-rig")!.navigator.go(address), address);
      await shown(page, address);
      await settledOn(page, await shotOf(page, address));
      const { boxes, unnamed } = await page.evaluate(() => {
        const there = (el: Element) => el.getClientRects().length > 0;
        const rig = document.querySelector<TheRig>("the-rig")!, { callouts } = Object.values(rig.data.places).find((place) => place.address === location.pathname)!;
        const box = (slug: string) => (el: Element) => { const { left, top, right, bottom } = el.getBoundingClientRect(); return { slug, box: [left, top, right, bottom] as [number, number, number, number] }; };
        return {
          boxes: [
            ...[...document.querySelectorAll(".callouts > .callout")].filter(there).map((el) => box(el.textContent!)(el)),
            ...[...document.querySelectorAll("[data-keep-clear], .rig-status:not(:empty)")].filter(there).map((el) => box(`round ${el.className}`)(el)),
          ],
          unnamed: callouts.filter(({ part }) => rig.stage!.where(part)?.seen === "seen" && !document.getElementById(`callout-${part}`)).map(({ part }) => part),
        };
      });
      expect.soft(touching(boxes).filter((pair) => !/^round .* and round /.test(pair)), address).toEqual([]);
      // Every part in the picture has its name on it, but for those with no room.
      expect.soft(unnamed, address).toEqual(noRoom(width, height, address));
    }
  });
}

test("in a window too narrow for the rack a tag is moved in or listed, and none is lost", async ({ page }) => {
  await open(page, RACKS[3], (page) => fills(page, 1024, 768));
  for (const rack of RACKS) {
    await page.evaluate((address) => void document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.navigator.go(address), rack);
    await settledOn(page, await shotOf(page, rack));
    const { named, listed, plate } = await names(page), { length } = await page.evaluate((carrier) =>
      Object.values(document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!.data.parts).filter(({ on }) => on === carrier), rack.split("/")[2]);
    expect(named.length + listed.filter((slug) => !/^gh-(?!shim)/.test(slug)).length, rack).toBe(length);
    expect(touching(named), rack).toEqual([]);
    for (const { slug, box } of named) expect.soft(box[0] >= -0.5 && box[2] <= plate + 0.5, slug).toBe(true);
  }
});

test("a tool chosen from its rack changes the plate and leaves the picture, and closing it comes back to its name", async ({ page }) => {
  await open(page, PLANNING);
  const before = await names(page), { created } = (await stage(page))!;
  await page.evaluate(() => {
    const seen: unknown[] = ((window as unknown as { left: unknown[] }).left = []);
    const rig = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig")!;
    rig.on("arrive", () => seen.push("arrived"));
  });
  // Along the rack by keyboard alone.
  await page.locator("#name-gitpr").focus();
  await page.keyboard.press("Tab");
  expect(await focused(page)).toBe("name-intentional");
  await page.keyboard.press("Enter");
  await shown(page, "/parts/intentional/");
  expect(await focused(page)).toBe("part-intentional-heading");
  const after = await names(page);
  expect(after.named.map(({ slug, box }) => [slug, box])).toEqual(before.named.map(({ slug, box }) => [slug, box]));
  expect(after.named.filter(({ current }) => current).map(({ slug, current }) => [slug, current])).toEqual([["intentional", "page"]]);
  // Its name is there already, so it has no marker.
  expect(after.marks).toEqual([]);
  expect((await stage(page))!).toMatchObject({ created, shot: "rack", settled: true });
  expect(await page.evaluate(() => (window as unknown as { left: unknown[] }).left)).toEqual([]);
  await expect(page.locator('.panel a[href="/parts/rack-plan-build-release/"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await shown(page, PLANNING);
  expect(await focused(page)).toBe("name-intentional");
  expect((await names(page)).marks).toEqual(before.marks);
});

test("a rack has the altimeter's room before its Rig is there, and gives it back where none will come", async ({ page }) => {
  let fail = () => {};
  const held = new Promise<void>((done) => { fail = done; });
  await page.route(/\/_astro\/the-rig\.[^/]+\.js$/, async (route) => { await held; await route.abort(); });
  await page.goto(PLANNING, { waitUntil: "commit" });
  await expect(page.locator(".still img[data-frame-img]")).toBeVisible();
  await expect(page.locator(".altimeter a:visible")).toHaveCount(0);
  fail();
  await expect(page.locator("html.rig-failed")).toBeAttached();
  await expect(page.locator(".altimeter a:visible")).toHaveCount(5);
});

test("a tool opened from its address shows its rack, with its own name marked", async ({ page }) => {
  await open(page, "/parts/kanban-md/");
  const { named, marks } = await names(page);
  expect(named.length).toBeGreaterThan(5);
  expect(named.filter(({ current }) => current).map(({ slug }) => slug)).toEqual(["kanban-md"]);
  expect(marks).toEqual([]);
});

test("what has no name is listed by the control at the foot, for the pointer and the keyboard", async ({ page }) => {
  await open(page, PLANNING);
  const control = page.locator("#rig-more"), list = page.locator("#rig-more-list");
  await expect(list).toBeHidden();
  await control.focus();
  await page.keyboard.press("Enter");
  await expect(list).toBeVisible();
  await expect(control).toHaveAttribute("aria-expanded", "true");
  // Escape closes the list first, and the plate is still there.
  await page.locator("#rig-more-gh-poi").focus();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
  expect(await focused(page)).toBe("rig-more");
  await expect(page.locator(".panel")).toBeVisible();
  // Another press outside closes it too.
  await control.click();
  await page.locator(".panel h1").click();
  await expect(list).toBeHidden();
  // One of gh's extensions opens in this view, with a marker.
  await control.click();
  await page.locator("#rig-more-gh-poi").click();
  await shown(page, "/parts/gh-poi/");
  await settledOn(page, "rack");
  const { marks, named } = await names(page);
  expect(marks).toEqual(["gh-poi"]);
  expect(named.some(({ current }) => current)).toBe(false);
  await expect(page.locator("#rig-more-gh-poi")).toHaveAttribute("aria-current", "page");
  await page.locator("#rig-close").click();
  await shown(page, PLANNING);
  expect(await focused(page)).toBe("rig-more");
});

test("a landmark opens in its own view, and what named its rack goes", async ({ page }) => {
  await open(page, PLANNING);
  if (isLive()) await page.locator("#name-beholder").click();
  else {
    await page.locator("#rig-more").click();
    await page.locator("#rig-more-beholder").click();
  }
  await settledOn(page, "part-beholder");
  const { named, more, marks } = await names(page);
  expect({ named, more, marks }).toEqual({ named: [], more: null, marks: ["beholder"] });
  await expect(page.locator("html.rig-rack")).toHaveCount(0);
});

test("a pod that stands on several legs keeps the leg it was chosen at, and its address has its own view", async ({ page }) => {
  await open(page, LEG(4));
  await page.locator("#name-arcane-agent").click();
  await shown(page, "/parts/arcane-agent/");
  await settledOn(page, "leg04");
  const { named, marks } = await names(page);
  expect(named.filter(({ current }) => current).map(({ slug }) => slug)).toEqual(["arcane-agent"]);
  expect(marks).toEqual([]);
  // The next one along stays there too.
  await page.locator("#name-docker-socket-proxy").click();
  await shown(page, "/parts/docker-socket-proxy/");
  await settledOn(page, "leg04");
  // An address says which part, and not where it was seen.
  await page.goBack();
  await shown(page, "/parts/arcane-agent/");
  await settledOn(page, "leg02");
  await page.goBack();
  await settledOn(page, "leg04");
  await page.goForward();
  await settledOn(page, "leg02");
  await page.reload();
  await ready(page);
  await settledOn(page, "leg02");
});
