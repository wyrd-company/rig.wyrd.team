// What the desk's wires and its workspace share: names that stand beside places
// in the picture, a list of steps that keeps up with what plays, and what is said
// to a screen reader.

import type { LiveStage } from "../../scene/live/contracts.ts";
import type { Fitted } from "../frame-fit.ts";
import type { Bounds } from "../marker-layout.ts";
import type { Place } from "../routes.ts";
import type { Fix } from "../stage.ts";
import { clear, nearest } from "./desk-callouts.ts";
import type { Layer } from "./layer.ts";
import type { Markers } from "./markers.ts";
import type { Rig } from "./view.ts";
import style from "./beside.css?inline";

/** Astro puts a style that a script imports into every page, a phone's too. As words
 * in a chunk of the desk's it is the desk's alone. */
export function wear(style: string) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets.push(sheet);
}
wear(style);

/** Has a wire's marks, and a part's, keep clear of what stands round the view, and of
 * what the page says while it says it. Each such thing is placed first, as a mark that
 * is where it is and has no name. */
export function keepClear(markers: Markers, root: HTMLElement) {
  /** The room of a corner, so that the first of them all is as small as can be: the
   * room there is for discs is reckoned in its size. */
  const corner = ({ left: x, top: y }: Bounds) => ({ x, y, pin: { width: 0, height: 0 } });
  const over = (area: Bounds) => {
    const { x, y } = root.getBoundingClientRect();
    return [...document.querySelectorAll("[data-keep-clear], .rig-status:not(:empty)")].map((el) => el.getBoundingClientRect())
      .map((box) => new DOMRect(box.x - x, box.y - y, box.width, box.height))
      .filter(({ width, left, right, top, bottom }) => width && right > area.left && left < area.right && bottom > area.top && top < area.bottom);
  };
  const { place, name } = markers;
  let stood: DOMRect[] = [];
  markers.place = (marks, area) => {
    stood = marks.length ? over(area) : [];
    // One that goes on beyond the picture counts as far as its edge. Two marks stand 8
    // pixels apart, and these can be 2: each counts for 3 less all round.
    const boxes = stood.map((box) => {
      const left = Math.max(box.left + 3, area.left), top = Math.max(box.top + 3, area.top);
      const width = Math.max(0, Math.min(box.right - 3, area.right) - left), height = Math.max(0, Math.min(box.bottom - 3, area.bottom) - top);
      return { x: left + width / 2, y: top + height / 2, pin: { width, height } };
    });
    const all = place([corner(area), ...boxes, ...marks], area), placed = all.slice(boxes.length + 1);
    // Without room beside them all, the discs stand as on a picture with nothing over it.
    return all.slice(0, boxes.length + 1).every(({ dx, dy }) => !dx && !dy) && placed.length === marks.length ? placed : place(marks, area);
  };
  const NONE = { text: { width: 0, height: 0 }, edge: false, step: true, chosen: false };
  markers.name = (pins, names, area, prior) => name([...pins, ...stood], [...names, ...stood.map(() => NONE)], area, prior).slice(0, pins.length);
}

/** The step a place names, or null. */
export const stepOf = (place: Place) => ("step" in place ? place.step : null);

/** The live stage, where it is the one that runs. */
export const liveOf = ({ stage }: Rig) => (stage?.kind === "live" ? (stage as unknown as LiveStage) : null);

export type Name = {
  el: HTMLElement;
  fix: Fix | null;
  /** From the place to the middle of its name, in picture widths. */
  spot: readonly [x: number, y: number];
};

/** Names with a leader each, which stand at their spots or as near to them as is
 * clear. A turn moves each with its place. */
export function besides(rig: Rig, layer: Layer) {
  const standing = new Map<string, { dx: number; dy: number }>();
  return (names: Name[], picture: Fitted, taken: DOMRect[] = []) => {
    // The container's picture can be lower than its room, or go on beyond it. The
    // names have the room. A name is as large in a narrow one, and stands as far off.
    const area = { ...picture, top: 0, bottom: layer.root.clientHeight }, off = Math.max(area.w, 560);
    const turned = !!liveOf(rig)?.angle && standing.size > 0;
    // Markers keep clear of these as they do of the rest, and these do not of
    // where they stood themselves.
    for (const { el } of names) delete el.dataset.keepClear;
    if (!turned) standing.clear();
    const occupied = [...clear(rig, layer.root, area, !!liveOf(rig)), ...taken];
    for (const { el, fix, spot } of names) {
      const at = standing.get(el.id), width = el.offsetWidth, height = el.offsetHeight;
      let box: DOMRect | null = null;
      // At a view's own angle the build has held that each place is seen.
      if (fix && fix.seen !== "off" && (!turned || (at && fix.seen === "seen"))) {
        const [dx, dy] = turned ? [at!.dx, at!.dy] : [spot[0] * off, spot[1] * off];
        box = nearest(fix.x + dx - width / 2, fix.y + dy - height / 2, width, height, area, occupied, turned ? 0 : off * 0.25);
      }
      el.style.visibility = box ? "" : "hidden";
      if (!box || !fix) continue;
      if (!turned) standing.set(el.id, { dx: box.x + width / 2 - fix.x, dy: box.y + height / 2 - fix.y });
      occupied.push(box);
      el.dataset.keepClear = "";
      Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, transform: "none" });
      layer.leader(el.id, fix.x, fix.y, Math.min(box.right, Math.max(box.left, fix.x)), Math.min(box.bottom, Math.max(box.top, fix.y)));
    }
  };
}

/** Scrolls the panel, and nothing else, until all of a step can be seen under
 * what stays at the panel's head. */
export function keepInSight(step: Element, head = 0) {
  const panel = step.closest<HTMLElement>(".panel");
  if (!panel) return;
  const top = panel.getBoundingClientRect().top + panel.clientTop, { top: from, bottom: to } = step.getBoundingClientRect();
  const above = from - top - head, below = to - top - panel.clientHeight;
  if (above < 0) panel.scrollTop += above;
  else if (below > 0) panel.scrollTop += Math.min(below, above);
}

/** Says something to a screen reader, politely. It goes with the words. */
export function speaker(words: HTMLElement) {
  const said = document.createElement("p");
  said.className = "said";
  said.setAttribute("role", "status");
  words.append(said);
  return (text: string) => { said.textContent = text.replace(/\s+/g, " ").trim(); };
}
