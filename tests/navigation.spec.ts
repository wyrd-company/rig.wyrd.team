// The navigation suite: every row of the brief's table, with script on.
// Rows a pointer can do run twice, once by pointer and once by keyboard.
import { test, expect } from "@playwright/test";
import {
  ADDRESSES, P, activate, counts, historyLength, ready, scrollTo, shot, shown, stageOf, type Via,
} from "./helpers.ts";

const VIAS: Via[] = ["pointer", "keyboard"];
const CANNOT_DRAW = "This browser cannot draw the Rig. Every level, wire and plate is here to read.";
const FROM_PICTURES = "The Rig is now shown from pictures; every level, wire and plate still works.";

// --- Direct links ------------------------------------------------------------

for (const [kind, { path, heading }] of Object.entries(ADDRESSES)) {
  test(`direct link: the ${kind} shows its words at its place`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    if (kind === "note") {
      await expect(page.locator("h1").first()).toHaveText(heading);
      await expect(page.locator("the-rig")).toHaveCount(0);
      return;
    }
    await ready(page);
    await shown(page, path);
    const s = await shot(page);
    expect(s.heading).toBe(heading);
    // A part and a wire open in the panel; a level and a landing are the page.
    expect(s.panel).toBe(kind === "part" || kind === "wire");
    expect((await stageOf(page)).stage).toBe("live");
    if (kind === "level") await expect(page.locator(".callout")).toHaveCount(6);
  });
}

test("direct link: a step lights its step and shows it", async ({ page }) => {
  await page.goto(`${ADDRESSES.wire.path}#step-3`);
  await ready(page);
  await shown(page, ADDRESSES.wire.path);
  expect((await shot(page)).step).toBe("step-3");
  await expect(page.locator(".panel #step-3")).toBeInViewport();
});

// --- Select a part from a level, then Close --------------------------------

for (const via of VIAS) {
  test(`select a part from a level, then Close (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    const y = await scrollTo(page, 160);
    const before = await historyLength(page);
    await activate(page, "#callout-new-cabin", via);
    await shown(page, `${P}/parts/new-cabin/`);
    let s = await shot(page);
    expect(s.panel).toBe(true);
    expect(s.focus).toBe("part-new-cabin-heading");
    expect(await historyLength(page)).toBe(before + 1);
    expect(await page.title()).toBe("New cabin — The Rig");

    await activate(page, "#rig-close", via);
    await shown(page, ADDRESSES.level.path);
    s = await shot(page);
    expect(s.panel).toBe(false);
    expect(s.scrollY).toBe(y);
    expect(s.focus).toBe("callout-new-cabin");
  });
}

test("Close on a part opened directly goes to its level", async ({ page }) => {
  await page.goto(`${P}/parts/new-cabin/`);
  await ready(page);
  await activate(page, "#rig-close", "keyboard");
  await shown(page, ADDRESSES.level.path);
  expect((await shot(page)).focus).toBe("level-cabins-heading");
});

test("Escape closes the plate (keyboard)", async ({ page }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  await activate(page, "#callout-identity-keys", "keyboard");
  await shown(page, `${P}/parts/identity-keys/`);
  await page.keyboard.press("Escape");
  await shown(page, ADDRESSES.level.path);
  expect((await shot(page)).focus).toBe("callout-identity-keys");
});

test("Tab reaches a callout and the plate's Close (keyboard only)", async ({ page }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  for (let i = 0; i < 20 && (await shot(page)).focus !== "callout-cabin"; i++) await page.keyboard.press("Tab");
  expect((await shot(page)).focus).toBe("callout-cabin");
  await page.keyboard.press("Enter");
  await shown(page, `${P}/parts/cabin/`);
  expect((await shot(page)).focus).toBe("part-cabin-heading");
  await page.keyboard.press("Shift+Tab");
  expect((await shot(page)).focus).toBe("rig-close");
  await page.keyboard.press("Enter");
  await shown(page, ADDRESSES.level.path);
  expect((await shot(page)).focus).toBe("callout-cabin");
});

// --- Level, part, wire, step, Back four times, Forward four times ------------

for (const via of VIAS) {
  test(`level, part, wire, step, then Back and Forward four times (${via})`, async ({ page }) => {
    await page.goto(`${P}/`);
    await ready(page);
    const left: Awaited<ReturnType<typeof shot>>[] = [];
    const leave = async (selector: string, y: number) => {
      // Scroll, then bring the control into view as a pointer would need it,
      // and record what is on screen as the visitor leaves.
      await page.locator(selector).focus();
      await scrollTo(page, y);
      await page.locator(selector).scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      left.push(await shot(page));
      await activate(page, selector, via);
    };
    await leave("#ground-n-cabins", 40);
    await shown(page, ADDRESSES.level.path);
    await leave("#callout-cabin", 120);
    await shown(page, `${P}/parts/cabin/`);
    await leave("#part-cabin-n-events", 200);
    await shown(page, ADDRESSES.wire.path);
    await leave("#wire-events-s-3", 280);
    await expect.poll(async () => (await shot(page)).step).toBe("step-3");
    await scrollTo(page, 90);
    left.push(await shot(page));
    expect(left.map((s) => s.url)).toEqual([
      `${P}/`, ADDRESSES.level.path, `${P}/parts/cabin/`, ADDRESSES.wire.path, `${ADDRESSES.wire.path}#step-3`,
    ]);

    for (let i = 3; i >= 0; i--) {
      await page.goBack({ waitUntil: "commit" });
      await shown(page, left[i].url.split("#")[0]);
      await expect.poll(() => shot(page)).toEqual(left[i]);
    }
    for (let i = 1; i <= 4; i++) {
      await page.goForward({ waitUntil: "commit" });
      await shown(page, left[i].url.split("#")[0]);
      await expect.poll(() => shot(page)).toEqual(left[i]);
    }
    // One fetch for each selection; Back and Forward reuse the accepted words.
    expect((await counts(page)).pushes).toBe(4);
  });
}

// --- Reload on a part, then Back -------------------------------------------

test("reload on a part, then Back returns to the earlier entry", async ({ page }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  const y = await scrollTo(page, 130);
  await activate(page, "#callout-wyrwood", "pointer");
  await shown(page, `${P}/parts/wyrwood/`);
  const length = await historyLength(page);
  await page.reload();
  await ready(page);
  await shown(page, `${P}/parts/wyrwood/`);
  expect(await historyLength(page)).toBe(length);
  expect((await shot(page)).panel).toBe(true);
  await page.goBack();
  await ready(page);
  await shown(page, ADDRESSES.level.path);
  const s = await shot(page);
  expect(s.panel).toBe(false);
  expect(s.scrollY).toBe(y);
  expect(s.focus).toBe("callout-wyrwood");
});

test("reload on a part opened directly, then Back leaves the site", async ({ page }) => {
  await page.goto("about:blank");
  await page.goto(ADDRESSES.part.path);
  await ready(page);
  await page.reload();
  await ready(page);
  await shown(page, ADDRESSES.part.path);
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
});

// --- Selections faster than their pages ------------------------------------

for (const via of VIAS) {
  test(`three selections faster than their pages: only the last is shown (${via})`, async ({ page }) => {
    await page.route(`**${P}/parts/**`, async (route) => {
      if (route.request().resourceType() === "fetch") await new Promise((r) => setTimeout(r, 700));
      await route.continue();
    });
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    const before = await historyLength(page);
    for (const part of ["menagerie-crane", "group-connection-strip", "identity-keys"]) await activate(page, `#callout-${part}`, via);
    await shown(page, `${P}/parts/identity-keys/`);
    await page.waitForTimeout(1200);
    const s = await shot(page);
    expect(s.url).toBe(`${P}/parts/identity-keys/`);
    expect(s.heading).toBe("Identity keypad");
    expect(await page.locator("article[data-words]").evaluateAll((as) => as.map((a) => a.getAttribute("data-address")))).toEqual([
      ADDRESSES.level.path, `${P}/parts/identity-keys/`,
    ]);
    expect(await historyLength(page)).toBe(before + 1);
    expect(await counts(page)).toMatchObject({ requests: 3, pushes: 1 });
  });
}

// --- The network off ---------------------------------------------------------

for (const via of VIAS) {
  test(`select with the network off: the visitor stays (${via})`, async ({ page, context }) => {
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    const before = await shot(page);
    const length = await historyLength(page);
    await context.setOffline(true);
    await activate(page, "#callout-cabin", via);
    const status = page.locator(".rig-status");
    await expect(status).toContainText("did not load");
    await expect(status.locator("a")).toHaveAttribute("href", new RegExp(`${P}/parts/cabin/$`));
    const after = await shot(page);
    expect(after).toEqual({ ...before, focus: "callout-cabin" });
    expect(await historyLength(page)).toBe(length);
    await context.setOffline(false);
    // The status line's link is the browser's: a full load of the address.
    const load = page.waitForEvent("load");
    await activate(page, status.locator("a"), via);
    await load;
    await expect(page).toHaveURL(new RegExp(`${P}/parts/cabin/$`));
  });
}

// --- An address that is not there, and another build ------------------------

for (const via of VIAS) {
  test(`select an address that is not there: a full load of the 404 page (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    await page.evaluate((href) => {
      const a = Object.assign(document.createElement("a"), { id: "t-missing", href, textContent: "Missing" });
      document.querySelector("article[data-words]")!.append(a);
    }, `${P}/parts/not-a-part/`);
    const doc = page.waitForResponse((r) => r.url().endsWith("/parts/not-a-part/") && r.request().resourceType() === "document");
    await activate(page, "#t-missing", via);
    expect((await doc).status()).toBe(404);
    await expect(page.locator("[data-not-found] h1")).toHaveText("Not on the Rig");
    await expect(page).toHaveURL(new RegExp(`${P}/parts/not-a-part/$`));
  });

  test(`select when the fetched page is from another build: a full load (${via})`, async ({ page }) => {
    await page.route(`**${P}/parts/identity-keys/`, async (route) => {
      if (route.request().resourceType() !== "fetch") return route.continue();
      const response = await route.fetch();
      const body = (await response.text()).replace(/data-build="[^"]+"/g, 'data-build="a-newer-build"');
      await route.fulfill({ response, body });
    });
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    const doc = page.waitForResponse((r) => r.url().endsWith("/parts/identity-keys/") && r.request().resourceType() === "document");
    await activate(page, "#callout-identity-keys", via);
    expect((await doc).status()).toBe(200);
    await ready(page);
    await shown(page, `${P}/parts/identity-keys/`);
  });
}

// --- Left to the browser ------------------------------------------------------

test("a modified click is left to the browser (pointer)", async ({ page, context }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  const length = await historyLength(page);
  const opened = context.waitForEvent("page");
  await page.locator("#callout-cabin").click({ modifiers: ["ControlOrMeta"] });
  const tab = await opened;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe(`${P}/parts/cabin/`);
  expect((await shot(page)).url).toBe(ADDRESSES.level.path);
  expect(await historyLength(page)).toBe(length);
  expect((await counts(page)).requests).toBe(0);
});

test("a modified activation is left to the browser (keyboard)", async ({ page, context }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  const opened = context.waitForEvent("page");
  await page.locator("#callout-cabin").focus();
  await page.keyboard.press("ControlOrMeta+Enter");
  const tab = await opened;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe(`${P}/parts/cabin/`);
  expect((await shot(page)).url).toBe(ADDRESSES.level.path);
  expect((await counts(page)).requests).toBe(0);
});

test("a middle click is left to the browser", async ({ page, context }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  const opened = context.waitForEvent("page");
  await page.locator("#callout-cabin").click({ button: "middle" });
  const tab = await opened;
  await tab.waitForLoadState();
  expect(new URL(tab.url()).pathname).toBe(`${P}/parts/cabin/`);
  expect((await shot(page)).url).toBe(ADDRESSES.level.path);
  expect((await counts(page)).requests).toBe(0);
});

for (const via of VIAS) {
  test(`a link to a note is left to the browser (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.part.path);
    await ready(page);
    const doc = page.waitForResponse((r) => r.url().includes("/notes/homelab/") && r.request().resourceType() === "document");
    await activate(page, "#part-nats-src-0", via);
    expect((await doc).status()).toBe(200);
    await expect(page.locator("h1").first()).toHaveText("Homelab infrastructure");
    await expect(page).toHaveURL(new RegExp(`${P}/notes/homelab/#hosts-and-workloads$`));
  });

  test(`a link out is left to the browser (${via})`, async ({ page }) => {
    await page.route("https://example.org/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Outside</title><h1>Outside</h1>" }));
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    await page.evaluate(() => {
      const a = Object.assign(document.createElement("a"), { id: "t-out", href: "https://example.org/out", textContent: "Out" });
      document.querySelector("article[data-words]")!.append(a);
    });
    await activate(page, "#t-out", via);
    await expect(page).toHaveURL("https://example.org/out");
    await expect(page.locator("h1")).toHaveText("Outside");
  });
}

// --- The stage host ----------------------------------------------------------

test("WebGL refused at load: the picture-only stage, all else unchanged", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error: the test refuses one kind of context
    HTMLCanvasElement.prototype.getContext = function (kind: string, ...rest: unknown[]) {
      return kind === "webgl2" ? null : get.call(this, kind, ...rest);
    };
  });
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  expect(await stageOf(page)).toEqual({ stage: "frames-desk", stages: 1 });
  await expect(page.locator(".rig-status")).toHaveText(CANNOT_DRAW);
  await expect(page.locator(".callout")).toHaveCount(6);
  await activate(page, "#callout-cabin", "keyboard");
  await shown(page, `${P}/parts/cabin/`);
  expect((await shot(page)).focus).toBe("part-cabin-heading");
});

for (const via of VIAS) {
  test(`WebGL context lost with a plate open: the picture-only stage takes over (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    await scrollTo(page, 100);
    await activate(page, "#callout-cabin", via);
    await shown(page, `${P}/parts/cabin/`);
    await page.locator("#part-cabin-n-events").focus();
    const before = await shot(page);
    expect(await stageOf(page)).toEqual({ stage: "live", stages: 1 });
    await page.evaluate(() => {
      const rig = document.querySelector("the-rig") as unknown as { host: { stage: { context: WebGL2RenderingContext } } };
      rig.host.stage.context.getExtension("WEBGL_lose_context")!.loseContext();
    });
    await expect.poll(() => stageOf(page)).toEqual({ stage: "frames-desk", stages: 2 });
    expect(await shot(page)).toEqual(before);
    await expect(page.locator(".rig-status")).toHaveText(FROM_PICTURES);
    await expect(page.locator(".stage canvas")).toHaveCount(0);
  });
}

test("window narrowed past 700 and widened again with a plate open: the stage is replaced each time", async ({ page }) => {
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  await activate(page, "#callout-cabin", "pointer");
  await shown(page, `${P}/parts/cabin/`);
  await page.locator("#part-cabin-n-events").focus();
  const before = await shot(page);
  await page.setViewportSize({ width: 600, height: 720 });
  await expect.poll(() => stageOf(page)).toEqual({ stage: "frames-phone", stages: 2 });
  const narrow = await shot(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(() => stageOf(page)).toEqual({ stage: "live", stages: 3 });
  const wide = await shot(page);
  // Address, plate and focus never change; the scroll position is reported.
  for (const s of [narrow, wide]) expect({ ...s, scrollY: 0 }).toEqual({ ...before, scrollY: 0 });
  test.info().annotations.push({ type: "scrollY", description: `before ${before.scrollY}, narrow ${narrow.scrollY}, wide ${wide.scrollY}` });
  expect(wide.scrollY).toBe(before.scrollY);
});

test("landscape at most 500 CSS pixels tall: the reading layout", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  expect(await stageOf(page)).toEqual({ stage: "reading", stages: 0 });
  await expect(page.locator("img[data-frame-img]")).toBeVisible();
  await expect(page.locator(".stage")).toHaveCount(0);
  const [frame, words] = await Promise.all([
    page.locator("[data-frame]").boundingBox(),
    page.locator("[data-read]").boundingBox(),
  ]);
  expect(words!.x).toBeGreaterThan(frame!.x + frame!.width - 1); // the frame beside its words
});

test("a phone turned on its side with a plate open: stage to reading layout and back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ADDRESSES.level.path);
  await ready(page);
  expect((await stageOf(page)).stage).toBe("frames-phone");
  await activate(page, page.locator("#level-cabins-c-cabin"), "keyboard");
  await shown(page, `${P}/parts/cabin/`);
  const before = await shot(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(async () => (await stageOf(page)).stage).toBe("reading");
  expect({ ...(await shot(page)), scrollY: 0 }).toEqual({ ...before, scrollY: 0 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async () => (await stageOf(page)).stage).toBe("frames-phone");
  expect({ ...(await shot(page)), scrollY: 0 }).toEqual({ ...before, scrollY: 0 });
});

// --- A step is a navigation like any other -------------------------------------

for (const via of VIAS) {
  test(`a step chosen while a page is still arriving wins (${via})`, async ({ page }) => {
    await page.route(`**${P}/parts/**`, async (route) => {
      if (route.request().resourceType() === "fetch") await new Promise((r) => setTimeout(r, 700));
      await route.continue();
    });
    await page.goto(ADDRESSES.wire.path);
    await ready(page);
    const length = await historyLength(page);
    await activate(page, "#wire-events-p-3", via); // the NATS trunk's plate, which is slow to arrive
    await activate(page, "#wire-events-s-3", via); // then a step, at once
    await expect.poll(async () => (await shot(page)).step).toBe("step-3");
    await page.waitForTimeout(1200);
    const s = await shot(page);
    expect(s.url).toBe(`${ADDRESSES.wire.path}#step-3`);
    expect(s.heading).toBe(ADDRESSES.wire.heading);
    expect(s.step).toBe("step-3");
    expect(await historyLength(page)).toBe(length + 1);
  });

  test(`Close after several steps leaves the wire (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.level.path);
    await ready(page);
    await page.evaluate((to) => (document.querySelector("the-rig") as unknown as { navigator: { go(a: string): Promise<string> } }).navigator.go(to), ADDRESSES.wire.path);
    await shown(page, ADDRESSES.wire.path);
    await activate(page, "#wire-events-s-2", via);
    await activate(page, "#wire-events-s-3", via);
    await expect.poll(async () => (await shot(page)).step).toBe("step-3");
    await activate(page, "#rig-close", via);
    await shown(page, ADDRESSES.level.path);
    expect((await shot(page)).panel).toBe(false);
    await page.goForward();
    await shown(page, ADDRESSES.wire.path);
    expect((await shot(page)).step).toBe(null);
  });

  test(`Close after steps on a wire opened directly goes to the ground (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.wire.path);
    await ready(page);
    await activate(page, "#wire-events-s-2", via);
    await activate(page, "#wire-events-s-3", via);
    await expect.poll(async () => (await shot(page)).step).toBe("step-3");
    await activate(page, "#rig-close", via);
    await shown(page, `${P}/`);
  });
}

// --- Steps are fragments --------------------------------------------------------

for (const via of VIAS) {
  test(`a step changes the fragment only (${via})`, async ({ page }) => {
    await page.goto(ADDRESSES.wire.path);
    await ready(page);
    const before = await counts(page);
    const length = await historyLength(page);
    await activate(page, "#wire-events-s-2", via);
    await expect.poll(async () => (await shot(page)).step).toBe("step-2");
    expect((await shot(page)).url).toBe(`${ADDRESSES.wire.path}#step-2`);
    expect(await historyLength(page)).toBe(length + 1);
    expect((await counts(page)).requests).toBe(before.requests);
    await page.goBack();
    await expect.poll(async () => (await shot(page)).step).toBe(null);
    expect((await shot(page)).focus).toBe("wire-events-s-2");
  });
}
