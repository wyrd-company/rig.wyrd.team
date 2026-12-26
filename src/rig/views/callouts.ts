// A stop's callouts: a tag with a leader on each part the stop names, laid out
// from the stage's `where()`.

import { clamp } from "../marker-layout.ts";
import { landingTagSpots, phoneTagBox, phoneTagOffsets } from "../phone-tag-layout.ts";
import type { Fitted } from "../frame-fit.ts";
import type { LiveStage } from "../../scene/live/contracts.ts";
import type { Seen } from "../stage.ts";
import type { Layer } from "./layer.ts";
import type { More } from "./more.ts";
import type { Rig } from "./view.ts";

// Offsets in picture widths from the measured fitting to open space.
const deskOffsets: Readonly<Record<string, Readonly<Record<string, readonly [number, number]>>>> = {
  workbench: {
    "rack-plan-build-release": [-0.19, 0.04],
    "rack-agents-search-comms": [0.16, -0.035],
    "rack-evidence-publishing": [-0.09, -0.06],
    "rack-shell-data-infra": [-0.17, 0.01],
    "rack-workspace-commands": [0.02, -0.05],
    boat: [0.14, 0.065],
    beholder: [0.13, 0],
  },
  frame: {
    "operators-and-agents": [-0.14, -0.13],
    "lantern-designing": [0.17, 0.02],
    "kaizen-locker": [0.03, 0.09],
  },
  own: {
    "operators-and-agents": [-0.16, -0.13],
    "lantern-task-authoring": [0, 0.09],
    "lantern-task-ownership": [0, -0.09],
    "lantern-epic-planning": [0.08, -0.09],
    "lantern-epic-orchestration": [0.15, -0.02],
  },
  merge: {
    "operators-and-agents": [0.14, -0.14],
    "instruction-pennants": [0, 0.09],
    "skills-repository": [0.17, 0.01],
  },
  prove: {
    "operators-and-agents": [-0.13, -0.17],
    "lantern-executing": [-0.17, 0],
    "lantern-boat": [0.11, -0.05],
    "lantern-public-assets": [0.21, 0.13],
    "lantern-reporting": [0.19, 0.02],
  },
};

/** The landmarks and racks of the desk's bench, which a rack's long name would
 * reach across: left, top, right and bottom, as fractions of its picture. They
 * hang on the place that Boat has in it, since a window can cut the picture. */
const benchBodies = [
  [0.346, 0.485, 0.529, 0.668], [0.574, 0.439, 0.742, 0.611], [0.341, 0.293, 0.459, 0.461], [0.314, 0.381, 0.481, 0.56], [0.518, 0.284, 0.616, 0.424],
  [0.725, 0.09, 0.805, 0.23], [0.67, 0.2, 0.762, 0.39], [0.655, 0.35, 0.71, 0.415],
  [0.255, 0.285, 0.325, 0.39], [0.31, 0.28, 0.335, 0.48], [0.485, 0.53, 0.83, 0.83],
] as const;

/** Where that is in the uncut picture. */
const BOAT = [0.6723, 0.7334] as const;

/** How far from its pin a lantern, a pennant or the skills repository reaches at
 * each landing, in picture widths. */
const landings: Readonly<Record<string, number>> = { frame: 0.035, own: 0.05, prove: 0.035, merge: 0.05 };

/** Two boxes stand two pixels apart, give or take what a sum loses. */
const ROOM = 1.99;
/** Whether two boxes touch, or all but do. */
export const touches = (a: DOMRect, b: DOMRect) =>
  a.left < b.right + ROOM && b.left < a.right + ROOM && a.top < b.bottom + ROOM && b.top < a.bottom + ROOM;

/** How wide the control is that brings a turned view back, with the gap beside it. */
const RESET = 144;
/** Where what stands round the picture is, in the layer's own pixels, and the row
 * of controls in the middle of its foot. Where the view `turns` there is room left
 * for the one that comes then: a name that stood there would go with the turn. */
export function clear(root: HTMLElement, area: Fitted | null, turns: boolean) {
  const { x, y } = root.getBoundingClientRect(), there = (el: Element) => el.getClientRects().length > 0;
  // The status line stands on the picture in a narrow window, and only while it
  // says something.
  const boxes = [...document.querySelectorAll("[data-keep-clear], .rig-status:not(:empty)")].filter(there).map((el) => {
    const box = el.getBoundingClientRect();
    return new DOMRect(box.x - x, box.y - y, box.width, box.height);
  });
  // The tour puts the row there once the names are laid out.
  const row = [...document.querySelectorAll<HTMLElement>(".foot .picture-button")].filter(there);
  const width = row.reduce((sum, el) => sum + el.offsetWidth + 8, turns && !row.some((el) => el.id === "rig-reset") ? RESET : 0);
  if (area && width) {
    const { paddingLeft, bottom } = getComputedStyle(document.querySelector(".foot")!);
    boxes.push(new DOMRect((area.left + parseFloat(paddingLeft) + area.right - width) / 2, area.bottom - parseFloat(bottom) - 44, width, 44));
  }
  return boxes;
}

/** The place nearest to the one asked for that touches nothing, inside the
 * picture and no further off than `reach`. */
export function nearest(left: number, top: number, width: number, height: number, area: Fitted, occupied: readonly DOMRect[], reach: number) {
  for (let far = 0; far <= reach; far += 6) for (let turn = 0; turn < (far ? 16 : 1); turn++) {
    // Up and down before to the sides.
    const angle = Math.PI * (0.5 + (turn % 2 ? 1 : 0) + (turn >> 1) / 8);
    const box = new DOMRect(clamp(left + far * Math.cos(angle), area.left + 2, area.right - width - 2),
      clamp(top + far * Math.sin(angle), area.top + 2, area.bottom - height - 2), width, height);
    if (!occupied.some((other) => touches(box, other))) return box;
  }
  return null;
}

/** The place of a name whose middle is to stand `dx` and `dy` from its part, in
 * picture widths. Where the edge of what is clear pushes it back it goes to the
 * part's other side, and not onto the part: that is in what is `occupied`. */
export function stand({ x, y }: { x: number; y: number }, [dx, dy]: readonly [number, number], { width, height }: { width: number; height: number }, area: Fitted, occupied: readonly DOMRect[], reach: number) {
  const at = (side: number, reach: number) =>
    nearest(x + side * dx * area.w - width / 2, y + dy * area.w - height / 2, width, height, area, occupied, reach * area.w);
  const middle = x + dx * area.w, pushed = middle - width / 2 < area.left || middle + width / 2 > area.right;
  return at(1, 0) ?? (pushed && reach ? at(-1, reach) : null) ?? at(1, reach);
}

/** Puts names in the order Tab takes, from the top of the picture down, where they
 * are not in it. A turn leaves the order. */
export function downward(names: HTMLElement[]) {
  const at = new Map(names.map((el) => [el, el.getBoundingClientRect()]));
  inOrder(names.sort((a, b) => at.get(a)!.top - at.get(b)!.top || at.get(a)!.left - at.get(b)!.left));
}
/** Puts elements that stand side by side in this order, where they are not. */
export function inOrder(els: HTMLElement[]) {
  if (els.every((el, i) => !i || els[i - 1].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
  for (const el of els) el.parentElement!.append(el);
}

/** How far a name may stand from its place, in picture widths: a long one, and
 * one that has no shorter form or has taken it. */
const REACH = { long: 0.05, short: 0.2 };
/** Where a name with no spot of its own is looked for first, once it steps aside. */
const ASIDE = [0, -0.04] as const;

export class Callouts {
  /** Where each stood from its part at the view's own angle, in picture widths,
   * and the name it had: a turn moves it with its part, and changes neither. */
  private standing = new Map<string, readonly [x: number, y: number, name: string]>();
  /** The same of a label right above its part or below it: how far, and which. */
  private upright = new Map<string, { gap: number; below: boolean }>();

  constructor(private layer: Layer, private more: More, private rig: Rig) {}

  /** The callouts of a stop. */
  at(stop: string | null) {
    return stop ? (this.rig.data.places[stop]?.callouts ?? []) : [];
  }

  /** Lays out a stop's callouts, or none: without a stop, or without a stage
   * whose visitor has arrived. `area` is where its picture stands, or null for
   * the navigation spike's stand-ins, whose tags stand where they fall. */
  layout(stage: Seen | null, stop: string | null, phone: boolean, area: Fitted | null) {
    const landing = !!(phone && stop && landingTagSpots[stop]);
    this.layer.root.toggleAttribute("data-landing-tags", landing);
    if (!stage || !stop) return;
    const primary = phone ? this.more.primary : undefined;
    const blocked = new Set<string>();
    const { stage: running } = this.rig;
    const turned = running?.kind === "live" && !!(running as unknown as LiveStage).angle && this.standing.size + this.upright.size > 0;
    if (!turned) for (const kept of [this.standing, this.upright]) kept.clear();
    const occupied: DOMRect[] = phone ? [] : clear(this.layer.root, area, false);
    // In a turn a name stays where it is to its part, whatever comes under it. It
    // goes only where it would come over another, or over what stands round.
    const touched = [...occupied];
    const offsets = (phone ? phoneTagOffsets : deskOffsets)[stop];
    // The full rack names reach across the shelves on a narrow desk.
    const shortNames = phone || (stop === "workbench" && matchMedia("(width < 1024px)").matches);
    const boat = area && !phone && stop === "workbench" ? stage.where("boat") : null;
    if (boat) for (const [left, top, right, bottom] of benchBodies)
      occupied.push(new DOMRect(boat.x + (left - BOAT[0]) * area!.w, boat.y + (top - BOAT[1]) * area!.h, (right - left) * area!.w, (bottom - top) * area!.h));
    // A landing's figure and its lanterns are wider than their pins.
    const about = landings[stop];
    if (area && !phone && about) for (const c of this.at(stop)) {
      const pin = stage.where(c.part), [across, up] = c.part === "operators-and-agents" ? [0.03, 0.09] : [about, about];
      if (pin) occupied.push(new DOMRect(pin.x - across * area.w, pin.y - up * area.w, 2 * across * area.w, 2 * up * area.w));
    }
    // Only a permanent More button occupies the corner on every crop.
    const button = phone && offsets ? this.more.permanent : null;
    if (button) {
      const more = button.getBoundingClientRect();
      const layer = this.layer.root.getBoundingClientRect();
      occupied.push(new DOMRect(more.x - layer.x, more.y - layer.y, more.width, more.height));
    }
    for (const c of this.at(stop)) {
      if (primary && !primary.includes(c.part)) continue;
      const fix = stage.where(c.part);
      if (!fix || fix.seen !== "seen") continue;
      const label = (turned && this.standing.get(c.part)?.[2]) || (shortNames && c.phoneText ? c.phoneText : c.text);
      const a = this.layer.tag(`callout-${c.part}`, () => {
        const a = document.createElement("a");
        a.className = "callout";
        a.href = c.address;
        return a;
      });
      if (a.textContent !== label) a.textContent = label;
      if (a.title !== c.line) a.title = c.line;
      a.style.left = `${fix.x}px`;
      a.style.top = `${fix.y}px`;
      let offset = offsets?.[c.part];
      a.toggleAttribute("data-angled", !!offset);
      if (area && !offset && !this.placeLabel(a, c.part, fix, occupied, turned) && !phone) {
        // With no room right above it or below it, a name steps aside.
        offset = ASIDE;
        a.toggleAttribute("data-angled", true);
      }
      if (area && offset) {
        const spot = (reach: number) => {
          const size = a.getBoundingClientRect();
          if (phone) return phoneTagBox(fix, offset, area, size, occupied);
          if (!turned) return stand(fix, offset as readonly [number, number], size, area, occupied, reach);
          const kept = this.standing.get(c.part);
          return kept ? stand(fix, [kept[0], kept[1]], size, area, touched, 0) : null;
        };
        let box = spot(REACH.long);
        if (!box && !turned) {
          // A long name that has no place gives way to the short one.
          if (c.phoneText) a.textContent = c.phoneText;
          box = spot(REACH.short);
        }
        if (!box) {
          blocked.add(c.part);
          this.layer.drop(a.id);
          continue;
        }
        occupied.push(box);
        touched.push(box);
        if (!turned) this.standing.set(c.part, [(box.x + box.width / 2 - fix.x) / area.w, (box.y + box.height / 2 - fix.y) / area.w, a.textContent!]);
        a.style.transform = `translate(${box.x - fix.x}px, ${box.y - fix.y}px)`;
        // On a narrow bench the labels span the rack ends. Fan the
        // outer leaders past the hoists and eye.
        const outside = phone && stop === "workbench" && (fix.y < box.top || fix.y > box.bottom);
        const toX = outside && c.part === "rack-plan-build-release" ? box.left + 8
          : outside && c.part === "rack-agents-search-comms" ? box.right - 8
          : clamp(fix.x, box.left, box.right);
        this.layer.leader(a.id, fix.x, fix.y, toX, clamp(fix.y, box.top, box.bottom));
      }
    }
    const names = this.at(stop).flatMap(({ part }) => this.layer.root.querySelector<HTMLElement>(`#callout-${part}`) ?? []);
    if (phone) inOrder(names);
    else if (!turned) downward(names);
    if (landing) {
      this.more.list(blocked);
      this.more.closeIfEmpty();
    }
  }

  /** Keep labels clickable where several visible fittings share a few pixels.
   * The vertical leader still ends at the measured position on the part. False
   * where there is no room, or a turn has taken it over another. */
  private placeLabel(label: HTMLElement, part: string, { x, y }: { x: number; y: number }, occupied: DOMRect[], turned: boolean) {
    const width = label.offsetWidth, height = label.offsetHeight;
    const left = Math.max(0, Math.min(this.layer.root.clientWidth - width, x - width / 2));
    const limit = this.layer.root.clientHeight;
    const kept = turned && this.upright.get(part);
    if (turned && !kept) return false;
    for (let gap = kept ? kept.gap : 10; gap <= limit; gap += height + 3) {
      for (const below of kept ? [kept.below] : [false, true]) {
        const top = below ? y + gap : y - gap - height;
        if (top < 0 || top + height > limit) continue;
        const box = new DOMRect(left, top, width, height);
        if (occupied.some((other) => touches(box, other))) continue;
        occupied.push(box);
        this.upright.set(part, { gap, below });
        label.style.transform = `translate(${left - x}px, ${top - y}px)`;
        label.style.setProperty("--pin", `${x - left}px`);
        label.style.setProperty("--leader", `${gap}px`);
        label.toggleAttribute("data-below", below);
        return true;
      }
      if (kept) return false;
    }
    return false;
  }
}
