import { expect, type Page, type APIRequestContext, type Locator } from "@playwright/test";
import { fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";
import type { Bounds } from "../../src/rig/marker-layout.ts";
import { slideFor } from "../../src/rig/slide.ts";

export const markerViewports = [
  { width: 320, height: 440 }, { width: 320, height: 501 }, { width: 701, height: 768 },
  { width: 320, height: 568 }, { width: 390, height: 844 },
  { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 1280, height: 720 }, { width: 1280, height: 800 },
];

type Point = { x: number; y: number };
type Box = { left: number; top: number; right: number; bottom: number; width: number; height: number };

/** Read both ends of the painted segment. A hidden CSS box can still
 * have the right bounds and computed width. */
function measure(layer: Element) {
  function box(el: Element): Box { return el.getBoundingClientRect().toJSON(); }
  const bounds = box(layer);
  const staged = layer.classList.contains("callouts");
  const picture = box(document.querySelector(staged ? ".frames-stage .frame-picture" : "figure picture img")!);
  const panel = document.querySelector(".panel:not([hidden])");
  const sheet = panel && box(panel);
  const right = sheet && sheet.left > bounds.left ? Math.min(bounds.right, sheet.left) : bounds.right;
  const bottom = sheet && sheet.left <= bounds.left && sheet.top > 0 ? Math.min(bounds.bottom, sheet.top) : bounds.bottom;
  function line(el: Element) {
    const css = getComputedStyle(el), r = box(el), dot = getComputedStyle(el, "::before");
    const rotation = new DOMMatrix(css.transform);
    const length = parseFloat(css.width);
    const vx = rotation.a * length, vy = rotation.b * length;
    const start = { x: r.left + (r.width - vx) / 2, y: r.top + (r.height - vy) / 2 };
    const end = { x: start.x + vx, y: start.y + vy };
    const painted = css.backgroundColor !== "rgba(0, 0, 0, 0)" && parseFloat(css.height) === 1.5;
    const transform = new DOMMatrix(dot.transform);
    const dotPainted = dot.content !== "none" && dot.display !== "none" && dot.visibility === "visible" && Number(dot.opacity) > 0
      && dot.backgroundColor !== "rgba(0, 0, 0, 0)" && dot.width === "4px" && dot.height === "4px"
      && Math.abs(parseFloat(dot.left) + transform.e + 2) < 0.1
      && Math.abs(parseFloat(dot.top) + transform.f + 2 - parseFloat(css.height) / 2) < 0.1;
    return { start, end, painted, dotPainted };
  }
  const pins = [...layer.querySelectorAll<HTMLElement>(".marker")].map(el => {
    const caption = el.querySelector<HTMLElement>(".marker-label")!;
    const visible = (node: HTMLElement) => node.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });
    const shown = visible(caption);
    // Measure even a name that was omitted; its box may fit an earlier side.
    const probe = caption.cloneNode(true) as HTMLElement;
    probe.hidden = false;
    probe.style.setProperty("display", "block", "important");
    probe.style.visibility = "hidden";
    el.append(probe);
    const text = box(probe);
    probe.remove();
    const head = el.querySelector<HTMLElement>(":scope > .marker-head");
    const css = head && visible(head) ? getComputedStyle(head) : null;
    const edges = ["top", "right", "bottom", "left"] as const;
    const borders = css && edges.map(side => ({
      side,
      width: parseFloat(css.getPropertyValue(`border-${side}-width`)),
      solid: css.getPropertyValue(`border-${side}-style`) === "solid",
      color: css.getPropertyValue(`border-${side}-color`),
    }));
    const dot = getComputedStyle(el, "::before");
    const leader = staged ? document.getElementById("leader-" + el.id) : el.previousElementSibling;
    const captionText = [caption.textContent, getComputedStyle(caption, "::before").content, getComputedStyle(caption, "::after").content].join(" ");
    return {
      name: el.dataset.mark!, numeral: el.firstChild?.textContent, chosen: el.classList.contains("filled"), pin: box(el),
      label: shown ? box(caption) : null, text, captionText,
      head: head && borders ? { box: box(head), borders } : null, color: getComputedStyle(el).color,
      dot: dot.content !== "none" && dot.display !== "none",
      overflow: shown && (caption.scrollWidth > caption.clientWidth + 1 || caption.scrollHeight > caption.clientHeight + 1),
      leader: leader instanceof HTMLElement && leader.matches(".picture-leader") && visible(leader) ? line(leader) : null,
    };
  });
  // What stands over the picture on the desk. A page to read has none of it there.
  const over = staged ? [...document.querySelectorAll("[data-keep-clear], .rig-status:not(:empty)")].filter((el) => el.getClientRects().length).map(box) : [];
  const rig = document.querySelector<import("../../src/rig/the-rig.ts").TheRig>("the-rig") as unknown as { host?: { stage?: { over?: { kept?: { round: Bounds[] } | null } } } } | null;
  const round = rig?.host?.stage?.over?.kept?.round ?? [];
  return { bounds: { ...bounds, right, bottom }, picture, pins, round, over };
}

type Side = "right" | "left" | "above" | "below";
type History = Map<string, Side>;
const sides: Side[] = ["right", "left", "above", "below"];

function check(read: ReturnType<typeof measure>, record: FrameRecord, names: string[], staged: boolean, chosen: string | null, previous?: History, of: string | null = null) {
  const { bounds, picture, pins, round, over } = read;
  const problems: string[] = [], history: History = new Map();
  const width = bounds.right - bounds.left, height = bounds.bottom - bounds.top;
  const placed = { left: 0, right: width, top: 0, bottom: height,
    x: picture.left - bounds.left, y: picture.top - bounds.top, w: picture.width, h: picture.height };
  if (staged) {
    // CSS snaps the painted picture to a layout unit. Recover the continuous
    // projection for deciding which side of a crop boundary a fitting is on.
    const scale = Math.max(width / record.width, height / record.height);
    const w = record.width * scale, h = record.height * scale;
    let x = Math.min(0, Math.max(width - w, width / 2 - w * record.focal[0]));
    let y = Math.min(0, Math.max(height - h, height / 2 - h * record.focal[1]));
    // On the desk it is moved over for the part that it is of.
    const kept = record.set === "desk" && of && !of.startsWith("rack-") ? record.parts[of] : null;
    if (kept) {
      const fitted = { ...placed, x, y, w, h }, by = slideFor(fixFrom(kept, fitted), fitted, round);
      x += by.x;
      y += by.y;
    }
    if (Math.max(Math.abs(placed.x - x), Math.abs(placed.y - y), Math.abs(placed.w - w), Math.abs(placed.h - h)) > 0.06)
      problems.push("picture differs from its projected frame");
    Object.assign(placed, { x, y, w, h });
  }
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const apart = (a: Box, b: Box, pad: number) => a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top;
  const inside = (b: Box, tol = 0.05) => b.left >= bounds.left - tol && b.right <= bounds.right + tol && b.top >= bounds.top - tol && b.bottom <= bounds.bottom + tol;
  function candidates(pin: Box, size: Box) {
    const { width, height } = size;
    const midX = (pin.left + pin.right) / 2, midY = (pin.top + pin.bottom) / 2;
    const centred = Math.max(bounds.left, Math.min(midX - width / 2, bounds.right - width));
    return [[pin.right + 4, midY - height / 2], [pin.left - 4 - width, midY - height / 2],
      [centred, pin.top - 4 - height], [centred, pin.bottom + 4]].map(([left, top]) =>
      ({ left, top, right: left + width, bottom: top + height, width, height }));
  }
  const expected = names.filter(name => !staged || fixFrom(record.parts[name], placed).seen !== "covered");
  if (JSON.stringify(pins.map(p => p.name)) !== JSON.stringify(expected)) problems.push("marker membership differs from the frame record");
  const obstacles = [...pins.map(m => m.pin), ...over.filter(b => !apart(b, bounds as Box, 0))];
  for (const m of [...pins].sort((a, b) => Number(b.name === chosen) - Number(a.name === chosen))) {
    const { name, pin, label, leader } = m;
    const centre = { x: pin.left + pin.width / 2, y: pin.top + pin.height / 2 };
    const fix = fixFrom(record.parts[name], placed);
    const target = { x: bounds.left + (fix.edge?.[0] ?? fix.x), y: bounds.top + (fix.edge?.[1] ?? fix.y) };
    const edge = fix.seen === "off";
    const step = name.split("/")[1];
    // A part arrow at the nearest legal centre already reaches the edge.
    // A collision can move it aside, in which case it needs its own leader.
    const clamped = {
      x: Math.max(bounds.left + pin.width / 2, Math.min(bounds.right - pin.width / 2, target.x)),
      y: Math.max(bounds.top + pin.height / 2, Math.min(bounds.bottom - pin.height / 2, target.y)),
    };
    if (edge && !step && distance(centre, clamped) < 1) {
      if (leader) problems.push(name + " paints a leader at its arrow tip");
    } else if (distance(centre, target) > 1 || (leader && distance(leader.start, leader.end) > 1)) {
      if (!leader?.painted || !leader.dotPainted) problems.push(name + " missing painted leader or fitting dot");
      if (leader && distance(leader.start, target) > 1) problems.push(name + " leader misses the fitting");
      if (leader && distance(leader.end, centre) > 1) problems.push(name + " leader misses the marker");
    }
    if (!inside(pin)) problems.push(name + " marker outside uncovered picture");
    if (pins.some(p => p !== m && !apart(p.pin, pin, 7.95))) problems.push(name + " violates 8px marker clearance");
    if (over.some(b => !apart(b, pin, 3.95))) problems.push(name + " marker stands under what is round the view");
    if (step && (m.numeral !== step || m.chosen !== (name === chosen))) problems.push(name + " has the wrong numeral or selection");
    const eligible = !step || name === chosen || edge;
    if (!eligible && label) problems.push(name + " unchosen non-edge step shows a name");
    if (/[\u2190-\u21ff]/u.test(m.captionText)) problems.push(name + " name carries an arrow");
    if (edge) {
      const [x, y] = fix.edge!;
      const direction = Math.abs(x) < 0.01 ? "left" : Math.abs(x - width) < 0.01 ? "right" : Math.abs(y) < 0.01 ? "top" : "bottom";
      const opposite = { top: "bottom", right: "left", bottom: "top", left: "right" }[direction];
      const size = step ? 6 : pin.width;
      const head = m.head;
      // A CSS triangle is formed by one coloured border opposite its tip
      // and two transparent wings. Read its paint and position on the pin.
      const pointsTowardEdge = head && head.borders.every(border => {
        if (border.side === direction) return border.width === 0;
        if (border.side === opposite) return border.solid && border.width === size && border.color === m.color;
        return border.solid && border.width === size / 2 && border.color === "rgba(0, 0, 0, 0)";
      });
      if (!pointsTowardEdge) problems.push(name + " lacks a painted arrowhead toward its fitting");
      if (head) {
        const b = head.box;
        const lip = { top: b.top - pin.top, right: pin.right - b.right, bottom: pin.bottom - b.bottom, left: b.left - pin.left }[direction];
        const offset = direction === "left" || direction === "right" ? (b.top + b.bottom) / 2 - centre.y : (b.left + b.right) / 2 - centre.x;
        if (Math.abs(lip - (step ? 1.5 : 0)) > 0.06 || Math.abs(offset) > 0.06
          || Math.abs(b.width - size) > 0.06 || Math.abs(b.height - size) > 0.06)
          problems.push(name + " arrowhead has the wrong size or position on its marker");
      }
      if (!step && m.dot) problems.push(name + " edge part still paints a dot");
    } else if (m.head) problems.push(name + " on-frame marker paints an arrowhead");
    if (label) {
      if (!inside(label) || obstacles.some(b => !apart(b, label, 1.95))) problems.push(name + " label lacks 2px clearance or escapes the clear area");
      if (m.overflow) problems.push(name + " text overflows its label");
    }
    // Independently try the four places using the measured intrinsic size.
    // The browser snaps CSS boxes to layout units, including exact tangencies.
    if (eligible) {
      const boxes = candidates(pin, m.text);
      const painted = label ? boxes.findIndex(b =>
        Math.abs(label.left - b.left) < 0.06 && Math.abs(label.top - b.top) < 0.06) : -1;
      const old = previous?.get(name);
      const priority = old ? [old, ...sides.filter(s => s !== old)] : sides;
      for (const side of priority) {
        const i = sides.indexOf(side), b = boxes[i];
        if (i === painted) break;
        if (inside(b, 0.0001) && obstacles.every(other => apart(b, other, 2.025))) {
          if (old === side) problems.push(name + " changed place while its old place still fit");
          problems.push(name + " skipped an available " + side + " label");
          break;
        }
      }
      if (painted >= 0) history.set(name, sides[painted]);
      else if (label) problems.push(name + " label is detached from its marker");
    }
    if (label) obstacles.push(label);
  }
  return { problems, history };
}

export async function checkMarkerOverlay(layer: Locator, record: FrameRecord, names: string[], staged: boolean, chosen: string | null = null, of: string | null = null) {
  return check(await layer.evaluate(measure), record, names, staged, chosen, undefined, of).problems;
}

export async function sheetSweep(page: Page, request: APIRequestContext, wire: string, step: number | null, from: number, to: number) {
  const chosen = step ? `${wire}/${step}` : null;
  const address = `/wires/${wire}/` + (step ? "#step-" + step : "");
  await page.setViewportSize({ width: 320, height: 501 });
  await page.goto(address);
  const layer = page.locator(".callouts");
  const { shots, frames } = await (await request.get((await page.locator("the-rig").getAttribute("data-rig"))!)).json();
  const [shot, names] = shots[address].phone;
  await expect(layer.locator(".marker")).toHaveCount(names.length);
  const record = await (await request.get(frames.base + frames.files.phone[shot][1])).json();
  let prior: History | undefined;
  const problems: string[] = [];
  let sawName = false;
  // Reverse direction as well: a formerly preferred side can become free
  // again while the place the reader is following continues to fit.
  const heights = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  for (const h of [...heights, ...heights.slice(0, -1).reverse()]) {
    await page.locator(".panel").evaluate(async (el, height) => {
      el.style.maxHeight = "none";
      el.style.height = height + "px";
      await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    }, h);
    const result = check(await layer.evaluate(measure), record, names, true, chosen, prior);
    problems.push(...result.problems.map(p => h + "px " + p));
    prior = result.history;
    if (prior.size) sawName = true;
  }
  if (!sawName) problems.push(wire + " sweep never exercised a full name");
  if (!problems.length) await expect.poll(() => checkMarkerOverlay(layer, record, names, true, chosen)).toEqual([]);
  return problems;
}

export async function markerSweep(page: Page, request: APIRequestContext, size: {width: number; height: number}, scripts: boolean) {
  await page.setViewportSize(size);
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const { shots, frames } = await (await request.get(href!)).json();
  const set = size.width <= 700 ? "phone" : "desk";
  const staged = scripts && !(size.width > size.height && size.height <= 500);
  const addresses = Object.keys(shots);
  expect(addresses).toHaveLength(229);
  const records = new Map<string, FrameRecord>();
  for (const address of addresses) {
    const [shot, names] = shots[scripts ? address : address.split("#")[0]][set];
    if (address.includes("#")) await page.goto("about:blank");
    await page.goto(address);
    if (scripts) await page.locator("the-rig[data-ready]").waitFor({ state: "attached" });
    if (staged) await page.waitForFunction(shot => document.querySelector(".frames-stage")?.getAttribute("data-shot") === shot, shot);
    const layer = page.locator(staged ? ".callouts" : `figure .marks[data-set="${set}"]`);
    if (!names.length) {
      await expect(layer.locator(".marker")).toHaveCount(0);
      continue;
    }
    await expect(layer).toBeVisible();
    if (!records.has(shot)) records.set(shot, await (await request.get(frames.base + frames.files[set][shot][1])).json());
    const panel = page.locator(".panel:not([hidden])");
    const heights = ["natural"];
    if (staged && set === "phone" && await panel.count()) {
      const resting = await panel.evaluate(el => el.getBoundingClientRect().height);
      const raised = size.height * 0.45;
      for (const fraction of [1 / 3, 2 / 3]) heights.push(`${resting + (raised - resting) * fraction}px`);
      heights.push("45vh", "30vh");
    }
    for (const height of heights) {
      if (height !== "natural") await panel.evaluate(async (el, height) => {
        el.style.maxHeight = "none";
        el.style.height = height;
        await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      }, height);
      const step = scripts && address.match(/^\/wires\/([^/]+)\/#step-(\d+)$/);
      // These are resting pictures. A real sheet transition may retain its
      // old side until the final fresh placement; sheetSweep checks motion.
      // A pod or a tool whose name is on its leg's or its rack's picture has that
      // for its mark, and no marker beside it.
      const named = () => layer.locator('[id^="name-"][aria-current]:visible').evaluateAll((all) => all.map((el) => el.id.slice(5)));
      await expect.poll(async () => {
        const own = staged ? await named() : [];
        return checkMarkerOverlay(layer, records.get(shot)!, names.filter((name: string) => !own.includes(name)), staged, step ? step[1] + "/" + step[2] : null,
          address.startsWith("/parts/") ? names[0] : null);
      },
        { message: `${size.width}×${size.height} ${address} ${height}` }).toEqual([]);
    }
  }
}
