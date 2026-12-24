import type { Fitted, Fix } from "./frame-fit.ts";
import { clamp } from "./marker-layout.ts";

// From each fitting to open sky or ground in its phone picture, in picture
// widths. Keeping offsets relative to the measured fitting preserves the
// leader's destination through changes in crop and scale.
export const phoneTagOffsets: Readonly<Record<string, Readonly<Record<string, readonly [number, number]>>>> = {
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
  rigging: {
    "skills-repository": [0, -0.12],
    "landing-frame": [-0.31, 0.26],
    "plumb-line": [-0.30, -0.15],
    "lantern-lines": [0.06, -0.62],
    "operators-and-agents": [-0.33, 0.21],
  },
};

export function phoneTagBox(fix: Fix, offset: readonly [number, number], area: Fitted, { width, height }: DOMRect, occupied: DOMRect[]) {
  const left = clamp(fix.x + offset[0] * area.w - width / 2, area.left + 2, area.right - width - 2);
  const preferred = clamp(fix.y + offset[1] * area.w - height / 2, area.top, area.bottom - height);
  const tops = [preferred, ...occupied.flatMap(r => [r.top - height - 3, r.bottom + 3])];
  tops.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));
  for (const top of tops) {
    if (top < area.top || top + height > area.bottom) continue;
    if (occupied.every(r => left >= r.right + 2 || left + width <= r.left - 2 || top >= r.bottom + 2 || top + height <= r.top - 2))
      return new DOMRect(left, top, width, height);
  }
  return new DOMRect(left, preferred, width, height);
}
