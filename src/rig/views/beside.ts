// What the desk's wires and its workspace share: names that stand beside places
// in the picture, a list of steps that keeps up with what plays, and what is said
// to a screen reader.

import type { LiveStage } from "../../scene/live/contracts.ts";
import type { Fitted } from "../frame-fit.ts";
import type { Fix } from "../stage.ts";
import { clear, nearest } from "./desk-callouts.ts";
import type { Layer } from "./layer.ts";
import { Markers } from "./markers.ts";
import type { Rig } from "./view.ts";
import style from "./beside.css?inline";

// Astro puts a style that a script imports into every page, a phone's too. As words
// in this chunk it is the desk's alone.
const sheet = new CSSStyleSheet();
sheet.replaceSync(style);
document.adoptedStyleSheets.push(sheet);

// What stands round the view, and what the page says while it says it.
Markers.over = (root) => {
  const { x, y } = root.getBoundingClientRect();
  return [...document.querySelectorAll("[data-keep-clear], .rig-status:not(:empty)")].map((el) => el.getBoundingClientRect())
    .filter(({ width }) => width).map((box) => new DOMRect(box.x - x, box.y - y, box.width, box.height));
};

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
    // The container's picture can go on under the window's edge.
    const area = { ...picture, bottom: Math.min(picture.bottom, layer.root.clientHeight) };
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
        const [dx, dy] = turned ? [at!.dx, at!.dy] : [spot[0] * area.w, spot[1] * area.w];
        box = nearest(fix.x + dx - width / 2, fix.y + dy - height / 2, width, height, area, occupied, turned ? 0 : area.w * 0.2);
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
