import type { Fitted, Fix } from "./frame-fit.ts";
import { clamp } from "./marker-layout.ts";

// Centres in the 390 × 844 phone composition. The still and the cropped
// stage share these places. Both draw the leader from the frame record.
type Spot = { x: number; y: number; beside?: { bottom: number; x: number } };
export const landingTagSpots: Readonly<Record<string, Readonly<Record<string, Spot>>>> = {
  frame: {
    "operators-and-agents": { x: 215, y: 290 },
    "lantern-designing": { x: 300, y: 635 },
    "kaizen-locker": { x: 55, y: 550 },
  },
  own: {
    "operators-and-agents": { x: 119, y: 295 },
    "lantern-task-authoring": { x: 346, y: 555 },
    "lantern-epic-planning": { x: 270, y: 210 },
  },
  prove: {
    "operators-and-agents": { x: 210, y: 205 },
    "lantern-executing": { x: 65, y: 290 },
    "lantern-boat": { x: 339, y: 120 },
    // When a short crop cuts off the ground below the lifeboats, stand beside them.
    "lantern-public-assets": { x: 88, y: 715, beside: { bottom: 607, x: 268 } },
    "lantern-reporting": { x: 354, y: 645 },
  },
  review: {
    "operators-and-agents": { x: 214, y: 295 },
    "lantern-review": { x: 340, y: 635 },
    "lantern-standards": { x: 180, y: 550 },
    "plumb-line": { x: 53, y: 210 },
  },
  merge: {
    "operators-and-agents": { x: 290, y: 290 },
    "instruction-pennants": { x: 85, y: 550 },
    "skills-repository": { x: 140, y: 135 },
  },
  rigging: {
    "skills-repository": { x: 136, y: 70 },
    "landing-frame": { x: 75, y: 745 },
    "plumb-line": { x: 330, y: 190 },
    "lantern-lines": { x: 63, y: 275 },
    "operators-and-agents": { x: 305, y: 491 },
  },
};

// From each fitting to open sky or ground in its phone picture, in picture
// widths. Keeping offsets relative to the measured fitting preserves the
// leader's destination through changes in crop and scale.
export const phoneTagOffsets: Readonly<Record<string, Readonly<Record<string, readonly [number, number] | Spot>>>> = {
  "legs-and-keel": {
    "leg-01-infra": [-0.12, -0.19],
    "leg-02-worker": [0.13, 0.16],
    "leg-03-postgres": [0.11, 0.16],
    "leg-04-menagerie": [-0.12, 0.14],
    "leg-05-workstation": [0.13, -0.23],
  },
  cabins: {
    "menagerie-crane": [-0.06, -0.55],
    "new-cabin": [0.10, 0.52],
    cabin: [-0.12, 0.33],
    "group-connection-strip": [-0.08, -0.33],
    wyrwood: [-0.33, -0.30],
  },
  workbench: {
    "rack-plan-build-release": [-0.16, 0.31],
    "rack-agents-search-comms": [0.09, -0.42],
    "rack-evidence-publishing": [0, -0.28],
    "rack-shell-data-infra": [-0.15, 0.01],
    "rack-workspace-commands": [0.02, -0.18],
  },
  ...landingTagSpots,
};

export function phoneTagBox(fix: Fix, offset: readonly [number, number] | Spot, area: Fitted, { width, height }: DOMRect, occupied: DOMRect[]) {
  const x = "x" in offset ? area.x + offset.x / 390 * area.w : fix.x + offset[0] * area.w;
  const y = "y" in offset ? area.y + offset.y / 844 * area.h : fix.y + offset[1] * area.w;
  const preferred = clamp(y - height / 2, area.top, area.bottom - height);
  const beside = "x" in offset && offset.beside;
  const centre = beside && area.bottom - height < area.y + beside.bottom / 844 * area.h ? area.x + beside.x / 390 * area.w : x;
  const left = clamp(centre - width / 2, area.left + 2, area.right - width - 2);
  const tops = [preferred, ...occupied.flatMap(r => [r.top - height - 3, r.bottom + 3])];
  tops.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
  for (const top of tops) {
    if (top < area.top || top + height > area.bottom) continue;
    if (occupied.every(r => left >= r.right + 2 || left + width <= r.left - 2 || top >= r.bottom + 2 || top + height <= r.top - 2)) {
      // Cropping can clamp an authored tag back onto its fitting. Keep
      // the chosen place or list the part, without trying new positions.
      if ("x" in offset) {
        const gap = Math.hypot(fix.x - clamp(fix.x, left, left + width), fix.y - clamp(fix.y, top, top + height));
        if (width > area.right - area.left - 4 || gap < (area.right - area.left) * 0.025) return null;
      }
      return new DOMRect(left, top, width, height);
    }
  }
  return "x" in offset ? null : new DOMRect(left, preferred, width, height);
}
