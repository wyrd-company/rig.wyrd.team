// Where the controls at the foot of the desk's picture stand. They are in the middle of
// what the words leave of the foot, or closer to the legend, and never under a plate.
// Where that has no room for them in one row, or for the list that More opens, they
// stand at the right on what is at the left of the foot: the legend, and a stop's name
// where that is there. The legend keeps the columns of the last stop, so the room is
// measured and not told from the window's width.

import type { Fitted } from "../frame-fit.ts";
import type { Rig } from "./view.ts";

/** Between two controls, and at an edge. */
const GAP = 8, EDGE = 12;

/** Does something with an element that is hidden as if it were not. */
function unhidden<Result>(el: HTMLElement | null, look: () => Result) {
  const { hidden } = el ?? {};
  if (hidden) el!.hidden = false;
  try { return look(); } finally { if (hidden) el!.hidden = true; }
}

/** How wide the controls are in one row, with the one that a turn brings, and the list. */
function needed(rig: Rig) {
  const list = rig.foot.querySelector<HTMLElement>("#rig-more-list"), reset = rig.foot.querySelector<HTMLElement>("#rig-reset");
  const row = unhidden(rig.stage?.kind === "live" ? reset : null, () => [...rig.foot.querySelectorAll<HTMLElement>("button")]
    .filter((el) => el.offsetWidth).reduce((sum, el) => sum + el.offsetWidth + GAP, -GAP));
  const lines = unhidden(list, () => {
    list?.style.setProperty("max-width", "none");
    const width = list?.offsetWidth ?? 0;
    list?.style.removeProperty("max-width");
    return width;
  });
  return Math.max(row, lines);
}

/** Puts them there, in the picture's `area` where that is given. True where they stand
 * elsewhere now. */
export function placeFoot(rig: Rig, area?: Fitted) {
  const { foot } = rig, frame = document.querySelector(".callouts")!.getBoundingClientRect();
  if (area) Object.assign(foot.style, { left: `${area.left}px`, right: `${frame.width - area.right}px` });
  const boxes = (selector: string) => [...document.querySelectorAll(selector)].map((el) => el.getBoundingClientRect()).filter((box) => box.width && box.height);
  const block = boxes(".legend, .names"), { left: start, right: end } = foot.getBoundingClientRect();
  const plate = Math.min(end, ...boxes(".panel, .stop-plate").map((box) => box.left));
  const sizes = getComputedStyle(document.body), size = (name: string) => parseFloat(sizes.getPropertyValue(name));
  // Beside a plate in a narrow window rig.css has the words fill what is left, and their
  // width is no number then.
  const fills = Number.isNaN(size("--words"));
  const beside = Math.max(start, ...block.map((box) => box.right)), width = needed(rig);
  const from = fills ? undefined : [start + size("--view-side") + size("--words"), beside + EDGE].find((from) => from >= beside && plate - from >= width);
  const over = from === undefined && block.length > 0;
  const places = {
    "--from": `${over ? size("--view-side") : (from ?? beside + EDGE) - start}px`,
    "--to": `${end - plate + (over ? EDGE : 0)}px`,
    "--up": over ? `${frame.bottom - Math.min(...block.map((box) => box.top)) + GAP}px` : "var(--view-end)",
  };
  const moved = Object.entries(places).filter(([name, value]) => foot.style.getPropertyValue(name) !== value);
  for (const [name, value] of moved) foot.style.setProperty(name, value);
  foot.toggleAttribute("data-over", over);
  return moved.length > 0;
}
