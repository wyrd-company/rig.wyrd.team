// The marks of a picture: a marker on each that is seen, an edge marker toward
// each that is out. The view draws each pin; this places them, from the stage's
// `where()`.

import { placeMarkers, placeNames, type NamePlace } from "../marker-layout.ts";
import { edgeSide } from "../frame-fit.ts";
import type { Fitted } from "../frame-fit.ts";
import type { Seen } from "../stage.ts";
import { markLabel } from "../shots.ts";
import type { Layer } from "./layer.ts";
import type { RigData } from "./view.ts";

/** How a view draws its marks. */
export type Pin = {
  /** Its marks are numbered steps. */
  numbered: boolean;
  /** The mark's pin in the layer, up to date. */
  draw(mark: string, label: string, filled: boolean, layer: Layer): HTMLElement;
};

/** A new pin: its text, then its caption and its arrow head. */
export function newPin<K extends "a" | "span">(tag: K, className: string, ...text: string[]): HTMLElementTagNameMap[K] {
  const pin = document.createElement(tag);
  pin.className = className;
  const caption = document.createElement("span");
  caption.className = "marker-label";
  const head = document.createElement("span");
  head.className = "marker-head";
  head.setAttribute("aria-hidden", "true");
  pin.append(...text, caption, head);
  return pin;
}

/** The marks' names, and which of them is filled. */
export type Marks = { names: readonly string[]; filled: number | null };

export class Markers {
  /** What stands over a desk's picture, for the marks to keep clear of. beside.ts
   * puts it here as it comes. Over a phone's nothing stands. */
  static over: ((root: HTMLElement) => DOMRect[]) | null = null;
  private previousNames = new Map<string, NamePlace>();

  constructor(private layer: Layer, private data: RigData) {}

  layout(stage: Seen, { names, filled }: Marks, pin: Pin | null, area: Fitted, sheetMoving: boolean) {
    const visible = !pin ? [] : names.flatMap((name, i) => {
      const fix = stage.where(name);
      if (!fix || fix.seen === "covered") return [];
      const label = markLabel(name, (w) => this.data.wires[w]?.steps, (slug) => this.data.parts[slug]?.name);
      const [x, y] = fix.seen === "off" ? fix.edge! : [fix.x, fix.y];
      const el = pin.draw(name, label, filled === i, this.layer);
      if (fix.edge) el.dataset.direction = edgeSide(fix, area)!;
      else delete el.dataset.direction;
      el.dataset.mark = name;
      el.dataset.seen = fix.seen;
      el.classList.toggle("edge-marker", fix.seen === "off");
      const caption = el.firstElementChild as HTMLElement;
      if (caption.textContent !== label) caption.textContent = label;
      el.hidden = false;
      caption.hidden = false;
      return [{ el, caption, x, y, edge: !!fix.edge, step: pin.numbered, chosen: filled === i }];
    });
    // Finish all DOM writes before reading the intrinsic sizes.
    const sizes = visible.map(m => ({ ...m, pin: m.el.getBoundingClientRect(),
      text: m.caption.getBoundingClientRect() }));
    const over = Markers.over?.(this.layer.root).filter(box => box.right > area.left && box.left < area.right
      && box.bottom > area.top && box.top < area.bottom);
    const positions = placeMarkers(sizes, area, over);
    const labels = placeNames(positions.map(p => p.pin), sizes, area,
      sheetMoving ? visible.map(m => this.previousNames.get(m.el.id) ?? null) : [], over);
    this.previousNames.clear();
    visible.forEach(({ el, caption, x, y }, i) => {
      el.hidden = !positions[i];
      if (el.hidden) return;
      const { pin } = positions[i];
      el.style.left = `${pin.left + pin.width / 2}px`;
      el.style.top = `${pin.top + pin.height / 2}px`;
      const name = labels[i];
      caption.hidden = !name;
      if (name) {
        this.previousNames.set(el.id, name);
        caption.style.left = `${name.box.left - pin.left}px`;
        caption.style.top = `${name.box.top - pin.top}px`;
      }
      // A part arrow touches its target unless another marker pushed it aside.
      const { dx, dy } = positions[i];
      if ((!visible[i].edge || visible[i].step || dx || dy)
        && Math.hypot(pin.left + pin.width / 2 - x, pin.top + pin.height / 2 - y) > 0.1) {
        this.layer.leader(el.id, x, y, pin.left + pin.width / 2, pin.top + pin.height / 2);
      }
    });
  }
}
