// A stop's callouts: a tag with a leader on each part the stop names, laid out
// from the stage's `where()`. Where the names stand on a desk is desk-callouts.ts's.

import { clamp } from "../marker-layout.ts";
import { landingTagSpots, phoneTagBox, phoneTagOffsets } from "../phone-tag-layout.ts";
import type { Fitted, Fix } from "../frame-fit.ts";
import type { Seen } from "../stage.ts";
import type { DeskCallouts } from "./desk-callouts.ts";
import type { Layer } from "./layer.ts";
import type { More } from "./more.ts";
import type { RigData } from "./view.ts";

type Callout = RigData["places"][string]["callouts"][number];

export class Callouts {
  /** What lays them out on a desk. desk.ts puts it here as it comes. */
  static desk: DeskCallouts | null = null;

  constructor(readonly layer: Layer, private more: More, private data: RigData) {}

  /** The callouts of a stop. */
  at(stop: string | null) {
    return stop ? (this.data.places[stop]?.callouts ?? []) : [];
  }

  /** A callout's tag, on its part. */
  tag({ part, address, line }: Callout, { x, y }: Fix, label: string) {
    const a = this.layer.tag(`callout-${part}`, () => {
      const a = document.createElement("a");
      a.className = "callout";
      a.href = address;
      return a;
    });
    if (a.textContent !== label) a.textContent = label;
    if (a.title !== line) a.title = line;
    a.style.left = `${x}px`;
    a.style.top = `${y}px`;
    return a;
  }

  /** Lays out a stop's callouts, or none: without a stop, or without a stage
   * whose visitor has arrived. `area` is where its picture stands, or null for
   * the navigation spike's stand-ins, whose tags stand where they fall. */
  layout(stage: Seen | null, stop: string | null, phone: boolean, area: Fitted | null) {
    const landing = !!(phone && stop && landingTagSpots[stop]);
    this.layer.root.toggleAttribute("data-landing-tags", landing);
    if (!stage || !stop) return;
    if (area && !phone) return Callouts.desk?.layout(this, stage, stop, area);
    const primary = phone ? this.more.primary : undefined;
    const blocked = new Set<string>();
    const occupied: DOMRect[] = [];
    const offsets = phoneTagOffsets[stop];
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
      const a = this.tag(c, fix, (phone && c.phoneText) || c.text);
      // Every tag of a phone's picture has a place of its own.
      const offset = area && offsets?.[c.part];
      a.toggleAttribute("data-angled", !!offset);
      if (!offset) continue;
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
      const outside = stop === "workbench" && (fix.y < box.top || fix.y > box.bottom);
      const toX = outside && c.part === "rack-plan-build-release" ? box.left + 8
        : outside && c.part === "rack-agents-search-comms" ? box.right - 8
        : clamp(fix.x, box.left, box.right);
      this.layer.leader(a.id, fix.x, fix.y, toX, clamp(fix.y, box.top, box.bottom));
    }
    if (landing) {
      this.more.list(blocked);
      this.more.closeIfEmpty();
    }
  }
}
