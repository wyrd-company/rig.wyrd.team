// Question 1: a destination's words and its picture. When the navigator and
// the real frames stage run together, the words commit at once and the old
// picture is veiled at once; the new picture and its record swap in together
// when decoded; a picture that fails, or has not come in eight seconds,
// leaves the stage veiled, settled and failed, with the failed message and a
// link in the status line; an overtaken request is dropped; and focus goes
// to the heading, and to a tag over the picture only once it has settled.
// Runs at phone size (the phone set) and desk size (the desk set), and over the
// live stage for what is the visitor's: there a picture is the view it is at,
// and the way to one is a flight and not a fetch.
import { expect, type Page } from "@playwright/test";
import { cuts, FAILED, focused, framesOnly, isLive, openWords, pictureOf, ready, recordOf, setOf, settledOn, shotOf, shown, stage, test } from "./helpers.ts";

const LEVEL = "/levels/cabins/";
const PART = "/parts/new-cabin/";

for (const path of ["/", LEVEL, "/landings/review/", "/parts/xolotl/", "/parts/gh/", "/wires/events/", "/manifest/", `${PART}#step-2`]) {
  test(`a direct link: the stage shows the frame the page was built with (${path})`, async ({ page }) => {
    await page.goto(path);
    await ready(page);
    const shot = await shotOf(page, path);
    await settledOn(page, shot);
    // The page's own picture is the shot of its address without a fragment:
    // a page built ahead cannot choose by step, so the new cabin's page shows
    // it fully open, and the stage, with script, shows the step's own.
    const set = setOf(page);
    const built = path.includes("#") ? await shotOf(page, path.split("#")[0]) : shot;
    expect(await page.locator("img[data-frame-img]").first().getAttribute(`data-shot-${set}`)).toBe(built);
    expect((await stage(page))!.set).toBe(set);
  });
}

test("a selection commits the words at once and veils the old picture until the new one is decoded", async ({ page }) => {
  framesOnly();
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const next = await shotOf(page, PART);
  const set = setOf(page);
  await page.route(pictureOf(next, set), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  const before = (await stage(page))!.log.length;
  await page.locator("#callout-new-cabin").click();
  await shown(page, PART);
  // The words, the title and the focus are committed; the picture is veiled.
  expect(await page.title()).toBe("New cabin — The Rig");
  expect(await focused(page)).toBe("part-new-cabin-heading");
  let s = (await stage(page))!;
  expect(s).toMatchObject({ settled: false, shot: null, wanted: next });
  await expect(page.locator(".frames-stage[data-veiled]")).toHaveCount(1);
  await expect(page.locator(".callouts > *")).toHaveCount(0);
  // The new picture and its record swap in together, and nothing in between.
  await settledOn(page, next);
  s = (await stage(page))!;
  expect(s.log.slice(before)).toEqual([next]);
  await expect(page.locator(".frames-stage[data-veiled]")).toHaveCount(0);
});

for (const [what, pattern] of [["picture", pictureOf], ["record", recordOf]] as const) {
  test(`a ${what} that fails leaves the stage veiled, settled and failed, and the words stay`, async ({ page }) => {
    framesOnly();
    await page.goto(LEVEL);
    await ready(page);
    await settledOn(page, await shotOf(page, LEVEL));
    const next = await shotOf(page, PART);
    await page.route(pattern(next, setOf(page)), (route) => route.abort());
    await page.locator("#callout-new-cabin").click();
    await shown(page, PART);
    await expect.poll(async () => (await stage(page))!.failed, { timeout: 10_000 }).toBe(true);
    expect(await stage(page)).toMatchObject({ settled: true, failed: true, shot: null });
    await expect(page.locator(".frames-stage[data-veiled][data-failed]")).toHaveCount(1);
    // The status line: the failed message, and a link that loads the address in full.
    const status = page.locator(".rig-status");
    await expect(status).toContainText(FAILED);
    const link = status.locator("a");
    await expect(link).toHaveAttribute("href", PART);
    await expect(link).toHaveAttribute("data-rig-ignore", "");
    expect(await page.locator(`article[data-words][data-address="${PART}"]`).count()).toBe(1);
    // The link is a full load, where the page's own picture is tried again.
    await page.unroute(pattern(next, setOf(page)));
    await Promise.all([page.waitForEvent("load"), link.click()]);
    await ready(page);
    await settledOn(page, next);
    await expect(page.locator(".rig-status")).not.toContainText(FAILED);
  });
}

test("a picture that has not come in eight seconds fails", async ({ page }) => {
  framesOnly();
  test.setTimeout(40_000);
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const next = await shotOf(page, PART);
  await page.route(pictureOf(next, setOf(page)), () => {}); // never answered
  await page.locator("#callout-new-cabin").click();
  const t0 = Date.now();
  await shown(page, PART);
  await page.waitForTimeout(6_000);
  expect(await stage(page)).toMatchObject({ settled: false, shot: null });
  await expect.poll(async () => (await stage(page))!.failed, { timeout: 6_000 }).toBe(true);
  const waited = Date.now() - t0;
  expect(waited).toBeGreaterThan(7_500);
  expect(waited).toBeLessThan(10_500);
  await expect(page.locator(".rig-status")).toContainText(FAILED);
});

test("a picture fetched ahead that arrives after the timeout does not undo the failure", async ({ page }) => {
  framesOnly();
  test.setTimeout(50_000);
  const from = "/levels/legs-and-keel/", to = "/levels/cabins/";
  await page.goto("/");
  await ready(page);
  await settledOn(page, await shotOf(page, "/"));
  // Hold the picture of the stop after next: once the visitor is on the
  // stop before it, the stage asks for it ahead, and it hangs.
  const next = await shotOf(page, to);
  let release: () => void = () => {};
  const held = new Promise<void>((done) => (release = done));
  let asked = 0;
  await page.route(pictureOf(next, setOf(page)), async (route) => {
    asked += 1;
    await held;
    await route.continue();
  });
  await openWords(page);
  await page.locator(`article[data-words] nav.neighbours a[href="${from}"]`).click();
  await shown(page, from);
  await settledOn(page, await shotOf(page, from));
  await expect.poll(() => asked, { timeout: 8_000 }).toBeGreaterThan(0);
  await openWords(page);
  await page.locator(`article[data-words] nav.neighbours a[href="${to}"]`).click();
  await shown(page, to);
  await expect.poll(async () => (await stage(page))!.failed, { timeout: 12_000 }).toBe(true);
  await expect(page.locator(".rig-status")).toContainText(FAILED);
  // The held picture now arrives. The stage stays failed and veiled.
  release();
  await page.waitForTimeout(2_000);
  expect(await stage(page)).toMatchObject({ settled: true, failed: true, shot: null });
  await expect(page.locator(".rig-status")).toContainText(FAILED);
});

test("a request overtaken by a newer one is dropped: only the last picture is shown", async ({ page }) => {
  framesOnly();
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const slow = await shotOf(page, "/parts/wyrwood/");
  const last = await shotOf(page, "/parts/openbao-vault/");
  expect(slow).not.toBe(last);
  await page.route(pictureOf(slow, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 2500));
    await route.continue().catch(() => {});
  });
  const before = (await stage(page))!.log.length;
  await openWords(page);
  await page.locator('article[data-words] a[data-part="wyrwood"]').click();
  await shown(page, "/parts/wyrwood/");
  expect((await stage(page))!.wanted).toBe(slow);
  // Before the slow picture arrives, select the part that carries Wyrwood.
  await page.locator("#part-wyrwood-n-on-openbao-vault").click();
  await shown(page, "/parts/openbao-vault/");
  await settledOn(page, last);
  await page.waitForTimeout(3_000); // past the slow picture's arrival
  const s = (await stage(page))!;
  expect(s).toMatchObject({ settled: true, failed: false, shot: last });
  expect(s.log.slice(before)).toEqual([last]);
});

/** Serves the wire's shot with a fixture record: the accepted record, with
 * the wire's fittings by step added as the renderer will record them. The
 * first step's fitting is off the picture's left edge, as GitHub's is; the
 * rest stand around the focal point. Each step's part keeps its body's entry
 * elsewhere, so a marker placed at the body is caught. */
async function withFittings(page: Page, wire: string, shot: string) {
  const fittings: Record<string, [number, number, 0 | 1]> = {};
  await page.route(recordOf(shot, setOf(page)), async (route) => {
    const response = await route.fetch();
    const record = await response.json();
    const [fx, fy] = record.focal;
    Object.assign(fittings, {
      [`${wire}/1`]: [-0.3, fy, 0],
      [`${wire}/2`]: [fx - 0.06, fy - 0.03, 1],
      [`${wire}/3`]: [fx, fy, 1],
      [`${wire}/4`]: [fx + 0.06, fy + 0.03, 1],
      [`${wire}/5`]: [fx + 0.03, fy - 0.05, 1],
    });
    await route.fulfill({ response, json: { ...record, parts: { ...record.parts, ...fittings } } });
  });
  return fittings;
}

test("a wire's steps are marked from the record's entry for each step: numbered, at the edge for one that is out", async ({ page }) => {
  framesOnly();
  const shot = "wire-events";
  const fittings = await withFittings(page, "events", shot);
  await page.goto("/wires/events/");
  await ready(page);
  expect(await shotOf(page, "/wires/events/")).toBe(shot);
  await settledOn(page, shot);
  const markers = page.locator(".callouts .step-marker");
  await expect(markers).toHaveCount(5);
  const read = await page.evaluate(() => {
    const el = document.querySelector("the-rig") as unknown as { host: { box(): { clear: Record<string, number> } } };
    const pic = document.querySelector(".frames-stage .frame-picture")!.getBoundingClientRect();
    // The box the picture and its tags are placed in: the frame inside its border.
    const frame = document.querySelector(".callouts")!.getBoundingClientRect();
    const { clear } = el.host.box();
    return {
      picture: [pic.left, pic.top, pic.width, pic.height],
      clear: [frame.left + clear.left, frame.top + clear.top, frame.right - clear.right, frame.bottom - clear.bottom],
      markers: [...document.querySelectorAll<HTMLElement>(".callouts .step-marker")].map((m) => {
        const r = m.getBoundingClientRect(), side = m.dataset.direction;
        let x = side === "left" ? r.left : side === "right" ? r.right : r.left + r.width / 2;
        let y = side === "top" ? r.top : side === "bottom" ? r.bottom : r.top + r.height / 2;
        // A crowded marker points to the fitting with the dot at the start
        // of its leader. Read that end of the rendered, rotated segment.
        const leader = document.querySelector<HTMLElement>(`#leader-${m.id}`);
        if (leader) {
          const line = leader.getBoundingClientRect(), style = getComputedStyle(leader);
          const rotation = new DOMMatrix(style.transform), half = parseFloat(style.width) / 2;
          x = line.x + line.width / 2 - rotation.a * half;
          y = line.y + line.height / 2 - rotation.b * half;
          const dot = getComputedStyle(leader, "::before");
          if (!leader.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) || dot.visibility !== "visible" || dot.width !== "4px" || dot.height !== "4px" || style.height !== "1.5px") throw Error("missing leader or endpoint");
        }
        return { id: m.id, mark: m.dataset.mark, seen: m.dataset.seen, text: m.firstChild?.textContent, label: m.getAttribute("aria-label"), edge: m.classList.contains("edge-marker"), at: [x, y] };
      }),
    };
  });
  // Numbered by step, each named by its step and labelled with the part at it.
  expect(read.markers.map((m) => [m.id, m.mark, m.text])).toEqual([1, 2, 3, 4, 5].map((n) => [`marker-step-${n}`, `events/${n}`, String(n)]));
  expect(read.markers[1].label).toBe("Step 2: Trowel pod");
  // The first is out: an edge marker on the clear area's border, on the line
  // from its centre toward the fitting.
  const [l, t, r, b] = read.clear;
  const [px, py, pw, ph] = read.picture;
  const point = (name: string) => [px + fittings[name][0] * pw, py + fittings[name][1] * ph];
  expect(read.markers[0]).toMatchObject({ seen: "off", edge: true });
  const [ex, ey] = read.markers[0].at;
  expect(Math.min(Math.abs(ex - l), Math.abs(ex - r), Math.abs(ey - t), Math.abs(ey - b))).toBeLessThan(1);
  const [ox, oy] = point("events/1");
  const cx = (l + r) / 2, cy = (t + b) / 2;
  expect(Math.abs((ex - cx) * (oy - cy) - (ey - cy) * (ox - cx)) / Math.hypot(ox - cx, oy - cy)).toBeLessThan(1);
  // The others are seen, each on its fitting in the picture.
  for (const m of read.markers.slice(1)) {
    expect(m, m.mark).toMatchObject({ seen: "seen", edge: false });
    const [x, y] = point(m.mark!);
    expect(Math.abs(m.at[0] - x), m.mark).toBeLessThan(1);
    expect(Math.abs(m.at[1] - y), m.mark).toBeLessThan(1);
  }
});

test("a step on a wire fills its marker on the same picture, with no veil", async ({ page }) => {
  await withFittings(page, "events", "wire-events");
  await page.goto("/wires/events/");
  await ready(page);
  const shot = await shotOf(page, "/wires/events/");
  await settledOn(page, shot);
  const before = (await stage(page))!.log.length;
  const markers = page.locator(".callouts .step-marker");
  await expect(markers).toHaveCount(5);
  // Over the live stage the pulse fills them, one after another.
  expect(await page.locator(".callouts .step-marker.filled").count()).toBeLessThanOrEqual(isLive() ? 1 : 0);
  const n = 4;
  await page.locator(`#wire-events-s-${n}`).click();
  await expect(page).toHaveURL(new RegExp(`/wires/events/#step-${n}$`));
  await expect(page.locator(`#marker-step-${n}.filled`)).toHaveCount(1);
  await expect(page.locator(".callouts .step-marker.filled")).toHaveCount(1);
  expect((await stage(page))!.log.length).toBe(before);
  // A marker is a link to its step.
  await expect(page.locator(`#marker-step-${n}`)).toHaveAttribute("href", `/wires/events/#step-${n}`);
});

test("a wire revisited from another wire: its step markers link to its own steps and name its own parts", async ({ page }) => {
  await withFittings(page, "events", "wire-events");
  await withFittings(page, "model-exchanges", "wire-model-exchanges");
  /** Follows a link from wire to wire, as any link on the page is followed. */
  const follow = async (href: string) => {
    await page.evaluate((href) => {
      document.querySelector("#test-follow")?.remove();
      const a = document.createElement("a");
      a.href = href;
      a.id = "test-follow";
      a.textContent = href;
      document.querySelector("header.bar")!.append(a);
    }, href);
    await page.locator("#test-follow").click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  };
  /** The step markers shown, and what each should be from the data file. */
  const check = async (wire: string) => {
    await settledOn(page, `wire-${wire}`);
    await expect(page.locator(".callouts .step-marker")).toHaveCount(5);
    const { shown, want } = await page.evaluate(async (wire) => {
      const el = document.querySelector<HTMLElement>("the-rig")!;
      const data = await (await fetch(el.dataset.rig!)).json();
      const shown = [...document.querySelectorAll<HTMLAnchorElement>(".callouts .step-marker")].map((a) => [a.dataset.mark, a.getAttribute("href"), a.getAttribute("aria-label"), a.firstChild?.textContent]);
      const want = (data.wires[wire].steps as string[]).map((slug, i) => [`${wire}/${i + 1}`, `/wires/${wire}/#step-${i + 1}`, `Step ${i + 1}: ${slug === "visitor" ? "Visitor" : data.parts[slug].name}`, String(i + 1)]);
      return { shown, want };
    }, wire);
    expect(shown, wire).toEqual(want);
  };
  await page.goto("/wires/events/");
  await ready(page);
  await check("events");
  await follow("/wires/model-exchanges/");
  await check("model-exchanges");
  // Back to Events: its picture is already decoded, so it is swapped in at
  // once under the markers Model Exchanges left.
  const before = (await stage(page))!.log.length;
  await follow("/wires/events/");
  await check("events");
  if (!isLive()) expect((await stage(page))!.log.slice(before)).toEqual(["wire-events"]);
});

test("a step of the cabin changes the picture: veiled, then the step's own", async ({ page }) => {
  framesOnly();
  await page.goto(PART);
  await ready(page);
  await settledOn(page, await shotOf(page, PART));
  const step2 = await shotOf(page, `${PART}#step-2`);
  await page.route(pictureOf(step2, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 800));
    await route.continue();
  });
  await page.locator("#part-new-cabin-s-2").click();
  await expect(page).toHaveURL(/#step-2$/);
  expect(await stage(page)).toMatchObject({ settled: false, shot: null, wanted: step2 });
  await settledOn(page, step2);
});

test("Back to a tag: focus goes to the heading, then to the tag once the picture settles", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  const levelShot = await shotOf(page, LEVEL);
  await settledOn(page, levelShot);
  await page.locator("#callout-new-cabin").focus();
  await page.keyboard.press("Enter");
  await shown(page, PART);
  await page.reload();
  await ready(page);
  await page.route(pictureOf(levelShot, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goBack();
  await shown(page, LEVEL);
  expect(await stage(page)).toMatchObject({ settled: false, wanted: levelShot });
  expect(await focused(page)).toBe("level-cabins-heading");
  await settledOn(page, levelShot);
  await expect.poll(() => focused(page)).toBe("callout-new-cabin");
});

test("Back to a tag: a visitor who moves focus meanwhile keeps it", async ({ page }) => {
  await page.goto(LEVEL);
  await ready(page);
  const levelShot = await shotOf(page, LEVEL);
  await settledOn(page, levelShot);
  await page.locator("#callout-new-cabin").focus();
  await page.keyboard.press("Enter");
  await shown(page, PART);
  await page.reload();
  await ready(page);
  await page.route(pictureOf(levelShot, setOf(page)), async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goBack();
  await shown(page, LEVEL);
  await openWords(page);
  await page.locator("#level-cabins-n-up").focus();
  await settledOn(page, levelShot);
  await page.waitForTimeout(200);
  expect(await focused(page)).toBe("level-cabins-n-up");
});

test("every request ends settled: ten selections in a row, some slow, some failing", async ({ page }) => {
  await cuts(page);
  await page.goto(LEVEL);
  await ready(page);
  await settledOn(page, await shotOf(page, LEVEL));
  const set = setOf(page);
  // Every third picture fails, every other is slow.
  let n = 0;
  await page.route(/\/frames\/.+\.webp$/, async (route) => {
    n += 1;
    if (n % 3 === 0) return route.abort();
    if (n % 2 === 0) await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  const climb = ["/", "/levels/legs-and-keel/", LEVEL, "/levels/workbench/", "/levels/rigging/", "/landings/frame/", "/landings/own/", "/manifest/", "/wires/skills/", "/parts/boat/"];
  for (const address of climb) {
    await page.evaluate((a) => (document.querySelector("the-rig") as unknown as { navigator: { go(a: string): Promise<string> } }).navigator.go(a), address);
    await shown(page, address);
    await expect.poll(async () => (await stage(page))!.settled, { timeout: 10_000 }).toBe(true);
    const s = (await stage(page))!;
    // Settled means a picture of this address, or the failed state.
    if (!s.failed) expect(s.shot).toBe(await shotOf(page, address));
    else await expect(page.locator(".rig-status")).toContainText(FAILED);
  }
  expect(set).toBeTruthy();
});
