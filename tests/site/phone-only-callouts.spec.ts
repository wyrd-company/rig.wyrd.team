import { checkPhoneTags, tagViewports, testTagSpacing } from "./phone-tags.ts";
import { expect, type Page } from "@playwright/test";
import { ready, settledOn, test } from "./helpers.ts";
import { racks, overflow } from "./bench-parts.ts";

const bench = "/levels/workbench/";
const own = "/landings/own/";
const shortRackNames = ["Planning", "Agent tools", "Evidence", "Shell", "Commands"];
const fullRackNames = [
  "Planning, build and release",
  "Agent tools, search and communication",
  "Evidence and publishing",
  "Shell, data and infrastructure",
  "Workspace commands",
];

/** The desk's racks have their full names, or the short one where that would cover
 * something. */
async function deskNames(page: Page) {
  for (const [i, rack] of racks.entries())
    await expect(page.locator(`#callout-${rack}`)).toHaveText(new RegExp(`^(${fullRackNames[i]}|${shortRackNames[i]})$`));
}

test("the bench shows its five phone tags and keeps all other parts in its keyboard disclosure", async ({ page }) => {
  await page.goto("/levels/cabins/");
  await ready(page);
  await page.locator(`a[href="${bench}"]:visible`).first().click();
  await settledOn(page, "bench");
  const tags = page.locator(".callouts .callout:visible");
  const ids = () => tags.evaluateAll(els => els.map(el => el.id.slice("callout-".length)));
  const texts = () => tags.evaluateAll(els => els.map(el => el.textContent));
  expect(await ids()).toEqual(racks);
  expect(await texts()).toEqual(shortRackNames);
  const button = page.locator('button[aria-haspopup="dialog"][aria-controls]');
  await expect(button).toHaveAccessibleName(/more here/);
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
  expect([...links].sort()).toEqual(overflow);
  await expect(button).toHaveText(`${links.length} more here`);
  await page.keyboard.press("Shift+Tab");
  const close = sheet.getByRole("button", { name: "Close" });
  expect(await sheet.evaluate(el => el.contains(document.activeElement))).toBe(true);
  // Firefox also makes the scrollable list a keyboard stop.
  if (await sheet.locator("ul").evaluate(list => list === document.activeElement)) {
    await page.keyboard.press("Shift+Tab");
  }
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(sheet).toHaveJSProperty("open", true);
  expect(await sheet.evaluate(el => el.matches(":modal"))).toBe(true);
  // The browser may move focus to its own chrome at the edge of a modal.
  // Even a direct focus request on the covered invoker must not reach it.
  await button.evaluate(el => el.focus());
  await expect(button).not.toBeFocused();
  await sheet.getByRole("link").last().focus();
  const visibleClose = () => close.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === el;
  });
  expect(await visibleClose()).toBe(true);
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await expect(sheet).toBeHidden();
  await button.press("Space");
  await expect(sheet).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toBeHidden();
  await expect(button).toBeHidden();
  await expect(tags).toHaveCount(7);
  expect((await ids()).sort()).toEqual([...racks, "boat", "beholder"].sort());
  await deskNames(page);
  await page.setViewportSize({ width: 390, height: 844 });
  // During the resize five of the desk tags can still be visible.
  await expect.poll(texts).toEqual(shortRackNames);
  await button.click();
  await sheet.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
  await expect(page.locator("dialog:modal")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/workbench\/$/);
  await expect(sheet.getByRole("link").first()).toBeFocused();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
  await page.goForward();
  await expect(sheet).toBeVisible();
  await close.click();
  await expect(button).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/cabins\/$/);
});

test("More opens after rotation and records only an open sheet", async ({ page }) => {
  await page.addInitScript(() => {
    const push = history.pushState.bind(history);
    const opened: boolean[] = [];
    history.pushState = (state, title, url) => {
      if (state?.more) {
        opened.push(!!document.querySelector("dialog:modal"));
        sessionStorage.setItem("sheet-pushes", JSON.stringify(opened));
      }
      push(state, title, url);
    };
  });
  await page.goto(bench);
  await ready(page);
  const more = page.getByRole("button", { name: /more here/ });
  await page.setViewportSize({ width: 680, height: 390 });
  await expect(page.locator("html")).toHaveAttribute("data-layout", "reading");
  await more.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  const pushes = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("sheet-pushes")!));
  expect(await pushes()).toEqual([true]);
  await page.goBack();
  await expect(more).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await settledOn(page, "bench");
  await more.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await pushes()).toEqual([true, true]);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => page.evaluate(() => !!history.state.more)).toBe(false);
  await page.goForward();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await more.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(await pushes()).toEqual([true, true]);
});

test("Back returns keyboard focus to Zellij inside the visible list", async ({ page }) => {
  await page.goto(bench);
  await ready(page);
  await page.getByRole("button", { name: /more here/ }).click();
  const zellij = page.getByRole("dialog").getByRole("link", { name: "zellij", exact: true });
  await zellij.click();
  await expect(page).toHaveURL(/\/parts\/zellij\/$/);
  await page.goBack();
  await expect(zellij).toBeFocused();
  // A focused link can still be clipped by its list inside the viewport.
  const visible = await zellij.evaluate(link => {
    const rect = link.getBoundingClientRect();
    const list = link.closest("ul")!.getBoundingClientRect();
    return {
      topMargin: rect.top - list.top,
      bottomMargin: list.bottom - rect.bottom,
      hit: document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.id,
    };
  });
  expect(visible.hit).toBe(await zellij.getAttribute("id"));
  expect(visible.topMargin).toBeGreaterThanOrEqual(0);
  expect(visible.bottomMargin).toBeGreaterThanOrEqual(0);
});

// Focus never rests on a control the layout has hidden, nor drops to the page.
const focusShown = (page: import("@playwright/test").Page) => page.evaluate(() => {
  const el = document.activeElement;
  return !!el && el !== document.body && el.getClientRects().length > 0;
});

test("focus on More survives a rotation or resize that hides it", async ({ page }) => {
  const more = page.getByRole("button", { name: /more here/ });
  await page.goto(bench);
  await ready(page);
  await more.focus();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(() => focusShown(page)).toBe(true);
  await page.setViewportSize({ width: 680, height: 390 });
  await expect(page.locator("html")).toHaveAttribute("data-layout", "reading");
  await more.focus();
  await expect(more).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => focusShown(page)).toBe(true);
});

for (const moved of [true, false]) {
  test(`a page loaded again with More open ${moved ? "does not open it over a visitor who has moved meanwhile" : "opens it at the same link"}`, async ({ page }) => {
    const sheet = page.getByRole("dialog"), more = page.getByRole("button", { name: /more here/ });
    const beholder = sheet.getByRole("link", { name: "Beholder", exact: true }), up = page.locator("#level-workbench-n-up");
    const entry = () => page.evaluate(() => [history.state.focus, history.state.more]);
    await page.goto(bench);
    await ready(page);
    await more.press("Enter");
    await beholder.focus();
    let release = () => {};
    const held = new Promise<void>(done => { release = done; });
    await page.route(/\/_astro\/the-rig\..*\.js$/, async route => { await held; await route.continue(); });
    await page.reload();
    if (moved) await up.focus();
    release();
    await ready(page);
    await settledOn(page, "bench");
    if (moved) {
      await expect(sheet).toHaveCount(0);
      await expect(up).toBeFocused();
      expect(await entry()).toEqual(["level-workbench-n-up", false]);
      await more.press("Enter");
    } else {
      await expect(beholder).toBeFocused();
      expect(await entry()).toEqual([await beholder.getAttribute("id"), true]);
    }
    // Back closes it, in the entry before the one it was opened in.
    await expect(sheet).toBeVisible();
    await page.goBack();
    await expect(sheet).toHaveCount(0);
    await expect(more).toBeFocused();
  });
}

test("focus on a name of the page's own picture goes to the same part's name on the stage's, and back", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>(done => { release = done; });
  await page.route(/\/_astro\/the-rig\..*\.js$/, async route => { await held; await route.continue(); });
  await page.goto(bench);
  const own = page.locator("#still-tag-rack-workspace-commands"), tag = page.locator("#callout-rack-workspace-commands");
  await own.focus();
  release();
  await ready(page);
  await settledOn(page, "bench");
  await expect(tag).toBeFocused();
  // On its side and narrow the page has its own picture again.
  await page.setViewportSize({ width: 680, height: 390 });
  await expect(page.locator("html")).toHaveAttribute("data-layout", "reading");
  await expect(own).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await settledOn(page, "bench");
  await expect(tag).toBeFocused();
});

test("a resize after leaving and returning does not pull focus back to More", async ({ page }) => {
  const more = page.getByRole("button", { name: /more here/ });
  await page.goto("/levels/cabins/");
  await ready(page);
  await page.locator(`a[href="${bench}"]:visible`).first().click();
  await settledOn(page, "bench");
  await more.focus();
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/cabins\/$/);
  // Return by a link while focus rests outside the words, so nothing on
  // arrival takes or restores focus.
  await page.locator("header.bar a").first().focus();
  await page.locator(`a[href="${bench}"]:visible`).first().evaluate(link => (link as HTMLAnchorElement).click());
  await settledOn(page, "bench");
  await expect(more).not.toBeFocused();
  await page.locator("header.bar").click({ position: { x: 2, y: 2 } });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.setViewportSize({ width: 390, height: 800 });
  await page.waitForTimeout(300);
  await expect(more).not.toBeFocused();
});

test("Back across the phone width restores focus only to a control still shown", async ({ page }) => {
  const more = page.getByRole("button", { name: /more here/ });
  await page.goto(bench);
  await ready(page);
  await more.click();
  await page.getByRole("dialog").getByRole("link", { name: "Boat", exact: true }).click();
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goBack();
  await expect(page).toHaveURL(/\/levels\/workbench\/$/);
  await expect.poll(() => focusShown(page)).toBe(true);
  await page.goForward();
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
  await page.goBack();
  await expect.poll(() => focusShown(page)).toBe(true);
});

test("an offline link in More leaves its error and recovery link reachable", async ({ page }) => {
  await page.goto(bench);
  await ready(page);
  await page.getByRole("button", { name: /more here/ }).click();
  await page.route("**/parts/boat/", route => route.abort(), { times: 1 });
  await page.getByRole("dialog").getByRole("link", { name: "Boat", exact: true }).click();
  const error = page.getByRole("dialog").getByRole("status");
  await expect(error).toContainText("The selected page did not load");
  const retry = error.getByRole("link", { name: "/parts/boat/" });
  await expect(retry).toBeFocused();
  await expect(retry).toBeInViewport();
  await retry.press("Enter");
  await expect(page).toHaveURL(/\/parts\/boat\/$/);
});

test("resizing across the phone width swaps short and full bench names on reused anchors", async ({ page }) => {
  await page.goto(bench);
  await ready(page);
  await settledOn(page, "bench");
  // Carry each set's decoded bench frame across stage replacement so the new
  // stage settles synchronously on resize and Tour.layout() reuses the existing
  // callout anchors instead of tearing them down while veiled.
  await page.evaluate(() => {
    type StageLike = { set: string; decoded: Map<string, unknown>; dispose(): void };
    type RigLike = HTMLElement & { host: { stage: StageLike; stages: { frames: (c: HTMLElement, s: string) => StageLike; desk: () => Promise<(c: HTMLElement) => StageLike> } } };
    const rig = document.querySelector<RigLike>("the-rig")!;
    const cache = new Map<string, Map<string, unknown>>();
    const wrap = (stage: StageLike) => {
      const prior = cache.get(stage.set);
      if (prior) for (const [k, v] of prior) stage.decoded.set(k, v);
      const dispose = stage.dispose.bind(stage);
      stage.dispose = () => {
        cache.set(stage.set, new Map(stage.decoded));
        dispose();
      };
      return stage;
    };
    wrap(rig.host.stage);
    const { stages } = rig.host, { frames, desk } = stages;
    stages.frames = (container, set) => wrap(frames(container, set));
    stages.desk = async () => {
      const make = await desk();
      return (container) => wrap(make(container));
    };
  });
  // Warm the desk bench frame once so both sets are decoded before checking reuse.
  await page.setViewportSize({ width: 1280, height: 800 });
  await settledOn(page, "bench");
  const tags = page.locator(".callouts .callout:visible");
  await expect(tags).toHaveCount(7);
  await page.evaluate((rackIds) => {
    (window as unknown as { __benchAnchors?: (Element | null)[] }).__benchAnchors =
      rackIds.map(id => document.getElementById(`callout-${id}`));
  }, racks);
  await deskNames(page);
  // Resize to phone: the five rack anchors must be the exact same DOM nodes with short names.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tags).toHaveCount(5);
  const phoneReuse = await page.evaluate((rackIds) => {
    const saved = (window as unknown as { __benchAnchors: (Element | null)[] }).__benchAnchors;
    return rackIds.map((id, i) => {
      const el = document.getElementById(`callout-${id}`);
      return { sameNode: el !== null && el === saved[i], text: el?.textContent ?? null };
    });
  }, racks);
  expect(phoneReuse).toEqual(shortRackNames.map(text => ({ sameNode: true, text })));
  // Resize back to desk: the same five DOM nodes must restore full canonical names.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(tags).toHaveCount(7);
  const deskReuse = await page.evaluate((rackIds) => {
    const saved = (window as unknown as { __benchAnchors: (Element | null)[] }).__benchAnchors;
    return rackIds.map((id, i) => {
      const el = document.getElementById(`callout-${id}`);
      return { sameNode: el !== null && el === saved[i], text: el?.textContent ?? null };
    });
  }, racks);
  expect(deskReuse.map(({ sameNode }) => sameNode)).toEqual(racks.map(() => true));
  await deskNames(page);
});

test("Own shows its three in-frame phone tags and keeps its two off-frame lanterns in its disclosure", async ({ page }) => {
  await page.goto(own);
  await ready(page);
  await settledOn(page, "Own");
  const tags = page.locator(".callouts .callout:visible");
  const ids = () => tags.evaluateAll(els => els.map(el => el.id.slice("callout-".length)));
  expect(await ids()).toEqual(["operators-and-agents", "lantern-task-authoring", "lantern-epic-planning"]);
  const button = page.locator('button[aria-haspopup="dialog"][aria-controls]');
  await expect(button).toHaveText("2 more here");
  await button.click();
  const sheet = page.locator(`#${await button.getAttribute("aria-controls")}`);
  await expect(sheet).toBeVisible();
  const links = await sheet.getByRole("link").evaluateAll(els => els.map(el => [el.textContent, el.getAttribute("href")]));
  expect(links).toEqual([
    ["Task ownership lantern", "/parts/lantern-task-ownership/"],
    ["Epic orchestration lantern", "/parts/lantern-epic-orchestration/"],
  ]);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(sheet).toBeHidden();
  await expect(button).toBeHidden();
  await expect(tags).toHaveCount(5);
  expect((await ids()).sort()).toEqual([
    "lantern-epic-orchestration",
    "lantern-epic-planning",
    "lantern-task-authoring",
    "lantern-task-ownership",
    "operators-and-agents",
  ]);
  // Navigating between landings updates the shared figure tag's tooltip caption.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(tags).toHaveCount(3);
  await expect(page.locator("#callout-operators-and-agents")).toHaveAttribute("title", "Executor claims a kanban-md task and keeps its log");
  await page.locator('article[data-words] nav.neighbours a[href="/landings/frame/"]').click();
  await settledOn(page, "Frame");
  await expect(page.locator("#callout-operators-and-agents")).toHaveAttribute("title", "Operator confirms the problem and what must hold");
  await page.goBack();
  await settledOn(page, "Own");
  await expect(page.locator("#callout-operators-and-agents")).toHaveAttribute("title", "Executor claims a kanban-md task and keeps its log");
});

test("every phone stop shows its required picture tags and discloses the rest", checkPhoneTags);

test("Back keeps the exact scroll position when the narrow More label fits at the bottom edge", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 320 });
  await page.goto("/landings/prove/");
  await ready(page);
  const more = page.locator(".narrow-callouts");
  await more.locator("summary").press("Enter");
  const boat = more.getByRole("link", { name: "Boat lantern" });
  await boat.focus();
  const saved = await boat.evaluate(async link => {
    await document.fonts.ready;
    const label = document.createRange();
    label.selectNodeContents(link);
    // Leave one pixel below the text, with the rest of the hit area below the fold.
    window.scrollBy(0, Math.ceil(label.getBoundingClientRect().bottom - innerHeight) + 1);
    return {
      scroll: scrollY,
      labelVisible: label.getBoundingClientRect().bottom <= innerHeight,
      boxClipped: link.getBoundingClientRect().bottom > innerHeight,
    };
  });
  expect(saved.labelVisible).toBe(true);
  expect(saved.boxClipped).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/parts\/lantern-boat\//);
  await page.goBack();
  await expect(boat).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(saved.scroll);
});

for (const { width, height, beforeScroll } of [
  { width: 390, height: 320, beforeScroll: false },
  { width: 320, height: 319, beforeScroll: false },
  { width: 390, height: 320, beforeScroll: true },
]) {
  const timing = beforeScroll ? " when activated before focus scrolls" : "";
  test(`Back restores the narrow More link at ${width} × ${height}${timing}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/landings/prove/");
    await ready(page);
    const more = page.locator(".narrow-callouts");
    await more.locator("summary").press("Enter");
    const boat = more.getByRole("link", { name: "Boat lantern" });
    if (beforeScroll) {
      // WebKit can activate the link before the viewport follows focus.
      await boat.evaluate(link => {
        window.scrollTo(0, 0);
        link.focus({ preventScroll: true });
      });
      await expect(boat).not.toBeInViewport();
      await page.keyboard.press("Enter");
    } else {
      await boat.press("Enter");
    }
    await expect(page).toHaveURL(/\/parts\/lantern-boat\//);
    await page.goBack();
    await expect(boat).toBeFocused();
    await expect(boat).toBeInViewport();
  });
}

testTagSpacing(tagViewports.phone);
