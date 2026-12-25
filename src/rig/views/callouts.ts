// A stop's callouts: a tag with a leader on each part the stop names, laid out
// from the stage's `where()`.

import { clamp } from "../marker-layout.ts";
import { landingTagSpots, phoneTagBox, phoneTagOffsets } from "../phone-tag-layout.ts";
import type { Fitted } from "../frame-fit.ts";
import type { Stage } from "../stage.ts";
import type { Layer } from "./layer.ts";
import type { More } from "./more.ts";
import type { RigData } from "./view.ts";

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
    "lantern-epic-orchestration": [0.02, 0.09],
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

export class Callouts {
  constructor(private layer: Layer, private more: More, private data: RigData) {}

  /** The callouts of a stop. */
  at(stop: string | null) {
    return stop ? (this.data.places[stop]?.callouts ?? []) : [];
  }

  /** Lays out a stop's callouts, or none: without a stop, or without a stage
   * whose visitor has arrived. `area` is where its picture stands, or null for
   * the navigation spike's stand-ins, whose tags stand where they fall. */
  layout(stage: Stage | null, stop: string | null, phone: boolean, area: Fitted | null) {
    const landing = !!(phone && stop && landingTagSpots[stop]);
    this.layer.root.toggleAttribute("data-landing-tags", landing);
    if (!stage || !stop) return;
    const primary = phone ? this.more.primary : undefined;
    const blocked = new Set<string>();
    const occupied: DOMRect[] = [];
    const offsets = (phone ? phoneTagOffsets : deskOffsets)[stop];
    // The full rack names reach across the shelves on a narrow desk.
    const shortNames = phone || (stop === "workbench" && matchMedia("(width < 1024px)").matches);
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
      const label = shortNames && c.phoneText ? c.phoneText : c.text;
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
      const offset = offsets?.[c.part];
      a.toggleAttribute("data-angled", !!offset);
      if (area && offset) {
        const box = phoneTagBox(fix, offset, area, a.getBoundingClientRect(), occupied);
        if (!box) {
          blocked.add(c.part);
          this.layer.drop(a.id);
          continue;
        }
        occupied.push(box);
        a.style.transform = `translate(${box.x - fix.x}px, ${box.y - fix.y}px)`;
        // On a narrow bench the labels span the rack ends. Fan the
        // outer leaders past the hoists and eye.
        const outside = phone && stop === "workbench" && (fix.y < box.top || fix.y > box.bottom);
        const toX = outside && c.part === "rack-plan-build-release" ? box.left + 8
          : outside && c.part === "rack-agents-search-comms" ? box.right - 8
          : clamp(fix.x, box.left, box.right);
        this.layer.leader(a.id, fix.x, fix.y, toX, clamp(fix.y, box.top, box.bottom));
      } else if (area) this.placeLabel(a, fix.x, fix.y, occupied);
    }
    if (landing) {
      this.more.list(blocked);
      this.more.closeIfEmpty();
    }
  }

  /** Keep labels clickable where several visible fittings share a few pixels.
   * The vertical leader still ends at the measured position on the part. */
  private placeLabel(label: HTMLElement, x: number, y: number, occupied: DOMRect[]) {
    const width = label.offsetWidth, height = label.offsetHeight;
    const left = Math.max(0, Math.min(this.layer.root.clientWidth - width, x - width / 2));
    const limit = this.layer.root.clientHeight;
    for (let gap = 10; gap <= limit; gap += height + 3) {
      for (const below of [false, true]) {
        const top = below ? y + gap : y - gap - height;
        if (top < 0 || top + height > limit) continue;
        const box = new DOMRect(left, top, width, height);
        if (occupied.some(b => b.left < box.right + 2 && box.left < b.right + 2 && b.top < box.bottom + 2 && box.top < b.bottom + 2)) continue;
        occupied.push(box);
        label.style.transform = `translate(${left - x}px, ${top - y}px)`;
        label.style.setProperty("--pin", `${x - left}px`);
        label.style.setProperty("--leader", `${gap}px`);
        label.toggleAttribute("data-below", below);
        return;
      }
    }
  }
}
