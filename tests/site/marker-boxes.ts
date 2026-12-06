import { expect, type Page, type APIRequestContext, type Locator } from "@playwright/test";
import { fixFrom, type FrameRecord } from "../../src/rig/frame-fit.ts";

export const markerViewports = [
  { width: 320, height: 501 }, { width: 701, height: 768 },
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
    const painted = el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
      && css.backgroundColor !== "rgba(0, 0, 0, 0)" && parseFloat(css.height) === 1.5;
    const transform = new DOMMatrix(dot.transform);
    const dotPainted = dot.content !== "none" && dot.display !== "none" && dot.visibility === "visible" && Number(dot.opacity) > 0
      && dot.backgroundColor !== "rgba(0, 0, 0, 0)" && dot.width === "4px" && dot.height === "4px"
      && Math.abs(parseFloat(dot.left) + transform.e + 2) < 0.1
      && Math.abs(parseFloat(dot.top) + transform.f + 2 - parseFloat(css.height) / 2) < 0.1;
    return { start, end, painted, dotPainted };
  }
  const pins = [...layer.querySelectorAll<HTMLElement>(".marker")].map(el => {
    const caption = el.querySelector<HTMLElement>(".marker-label")!;
    // In a still the fitting's segment immediately precedes its marker.
    const leader = staged ? document.getElementById("leader-" + el.id) : el.previousElementSibling;
    return {
      name: el.dataset.mark!, pin: box(el), label: caption.checkVisibility() ? box(caption) : null,
      overflow: caption.scrollWidth > caption.clientWidth + 1 || caption.scrollHeight > caption.clientHeight + 1,
      leader: leader?.matches(".picture-leader") ? line(leader) : null,
    };
  });
  return { bounds: { ...bounds, right, bottom }, picture, pins };
}

function markerProblems(read: ReturnType<typeof measure>, record: FrameRecord, names: string[], staged: boolean) {
  const { bounds, picture, pins } = read;
  const placed = { ...bounds, x: picture.left, y: picture.top, w: picture.width, h: picture.height };
  const problems: string[] = [];
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const gap = (a: Box, b: Box) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
  const apart = (a: Box, b: Box, pad: number) => a.right + pad <= b.left || b.right + pad <= a.left || a.bottom + pad <= b.top || b.bottom + pad <= a.top;
  const inside = (box: Box, tolerance = 0.1) => box.left >= bounds.left - tolerance && box.right <= bounds.right + tolerance && box.top >= bounds.top - tolerance && box.bottom <= bounds.bottom + tolerance;
  const expected = names.filter(name => !staged || fixFrom(record.parts[name], placed).seen !== "covered");
  if (JSON.stringify(pins.map(p => p.name)) !== JSON.stringify(expected)) problems.push("marker membership differs from the frame record");
  for (const m of pins) {
    const { name, pin, label, leader } = m;
    const centre = { x: pin.left + pin.width / 2, y: pin.top + pin.height / 2 };
    const fix = fixFrom(record.parts[name], placed);
    const target = fix.edge ? { x: fix.edge[0], y: fix.edge[1] } : fix;
    if (distance(centre, target) > 1 || (leader && distance(leader.start, leader.end) > 1)) {
      if (!leader?.painted || !leader.dotPainted) problems.push(name + " missing painted leader or fitting dot");
      if (leader && distance(leader.start, target) > 1) problems.push(name + " leader misses the fitting");
      if (leader && distance(leader.end, centre) > 1) problems.push(name + " leader misses the marker");
    }
    if (!inside(pin)) problems.push(name + " marker outside uncovered picture");
    if (!label) problems.push(name + " has no visible label");
    if (label && !inside(label)) problems.push(name + " label outside uncovered picture");
    if (m.overflow) problems.push(name + " text overflows its label");
    const others = pins.filter(p => p !== m);
    for (const other of others) {
      if (gap(other.pin, pin) < 7.95) problems.push(name + " within 8px of " + other.name);
      if (label && (!apart(label, other.pin, 0) || (other.label && !apart(label, other.label, 0)))) problems.push(name + " covers " + other.name);
    }
    if (!label) continue;
    const top = Math.max(bounds.top, Math.min(bounds.bottom - label.height, centre.y - label.height / 2));
    const sides = [pin.right + 4, pin.left - 4 - label.width];
    const centred = Math.max(bounds.left, Math.min(bounds.right - label.width, centre.x - label.width / 2));
    const horizontal = sides.some(left => Math.abs(label.left - left) < 0.1 && Math.abs(label.top - top) < 0.1);
    const vertical = Math.abs(label.left - centred) < 0.1 && [pin.top - label.height - 4, pin.bottom + 4].some(y => Math.abs(label.top - y) < 0.1);
    if (!horizontal && !vertical) problems.push(name + " label is detached from its marker");
    for (const left of sides) {
      if (Math.abs(label.left - left) < 0.1 && Math.abs(label.top - top) < 0.1) break;
      const candidate = { ...label, left, right: left + label.width, top, bottom: top + label.height };
      // A hypothetical side must actually fit. The paint tolerance for a
      // rendered box would admit a caption projecting just past the edge.
      if (inside(candidate, 0) && others.every(p => apart(candidate, p.pin, 2.05) && (!p.label || apart(candidate, p.label, 2.05)))) {
        problems.push(name + " skipped an available " + (left === sides[0] ? "right" : "left") + " label");
        break;
      }
    }
  }
  return problems;
}

export async function checkMarkerOverlay(layer: Locator, record: FrameRecord, names: string[], staged: boolean) {
  return markerProblems(await layer.evaluate(measure), record, names, staged);
}

export async function markerSweep(page: Page, request: APIRequestContext, size: {width: number; height: number}, scripts: boolean) {
  await page.setViewportSize(size);
  await page.goto("/");
  const href = await page.locator("the-rig").getAttribute("data-rig");
  const { shots, frames } = await (await request.get(href!)).json();
  const set = size.width <= 700 ? "phone" : "desk";
  const staged = scripts && size.height > 500;
  const addresses = Object.keys(shots);
  expect(addresses).toHaveLength(218);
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
      const problems = await checkMarkerOverlay(layer, records.get(shot)!, names, staged);
      expect.soft(problems, `${size.width}×${size.height} ${address} ${height}`).toEqual([]);
    }
  }
}
