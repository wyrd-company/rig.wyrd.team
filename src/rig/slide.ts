// A part at the side of the view it is shown in: the picture is moved over until
// the part's marker is well inside what its plate leaves, and clear of what stands
// round the picture where that can be. The camera stays where it is and nothing is
// scaled, since the part is in the whole picture. Both stages place a picture by
// this, and so does the page before either is there, in slide-style.ts. What a place keeps
// in sight is kept.ts's to say: the scene has this file, and knows nothing of a page.
// docs/features/a-part-up-close.yml, "a-part-at-the-side-of-its-view".

import { clamp, type Bounds } from "./marker-layout.ts";
import type { Fitted } from "./frame-fit.ts";

/** The room a marker has to the edge of what is left, and to what stands there. */
export const MARGIN = 48, BESIDE = 12;

/** What a picture is to keep in sight: the part, and what stands at the left of
 * the picture that it is to be clear of. */
export type Kept = { part: string; round: readonly Bounds[] };
export type Slide = { x: number; y: number };

/** How far to move a picture that `fit` has placed, for the point `at` in it to be
 * seen. The picture's own edge never comes inside. */
export function slideFor(at: Slide, { x, y, w, h, left, right, top, bottom }: Fitted, round: readonly Bounds[] = []): Slide {
  const down = clamp(y + clamp(at.y, top + MARGIN, bottom - MARGIN) - at.y, bottom - h, top) - y;
  const level = at.y + down, from = Math.max(left + MARGIN, ...round
    .filter((box) => level > box.top - BESIDE && level < box.bottom + BESIDE).map((box) => box.right + BESIDE));
  // In a window with no room beside it the plate comes first.
  const over = clamp(at.x, Math.min(from, right - MARGIN), right - MARGIN) - at.x;
  return { x: clamp(x + over, right - w, left) - x, y: down };
}

/** Whether a part is marked by a name on its leg's or its rack's picture, as a tool
 * is and a pod that stands on one leg alone. The name keeps clear of what stands
 * round the picture by itself, and moving the picture for that would take other
 * names out of it. */
export const named = ({ kind, also_on }: { kind: string; also_on?: string[] }) => kind === "tool" || (kind === "pod" && !also_on?.length);
