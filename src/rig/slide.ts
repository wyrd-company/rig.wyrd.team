// A part at the side of the view it is shown in: the picture is moved over until
// the part's marker is well inside what its plate leaves, and clear of what stands
// round the picture where that can be. The camera stays where it is and nothing is
// scaled, since the part is in the whole picture. Both stages place a picture by
// this, and so does the page before either is there, in rig.css.
// docs/features/a-part-up-close.yml, "a-part-at-the-side-of-its-view".

import { clamp, type Bounds } from "./marker-layout.ts";
import type { Fitted } from "./frame-fit.ts";
import type { Place, Routes } from "./routes.ts";
import { shotOf, type RigData } from "./views/view.ts";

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

/** What a place's picture keeps in sight on the desk: the part its marker is on. A
 * rack's own page is left out, since its tags are all to be whole. */
export function keptIn(data: RigData, routes: Routes, place: Place): Kept | null {
  const [part] = place.at === "part" ? shotOf(data, routes, place)?.desk[1] ?? [] : [];
  if (!part || data.parts[part]?.kind === "rack") return null;
  const frame = document.querySelector("[data-frame]")!.getBoundingClientRect();
  const round = [...document.querySelectorAll(".altimeter, .legend")].filter((el) => el.getClientRects().length).map((el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return { left: left - frame.left, top: top - frame.top, right: right - frame.left, bottom: bottom - frame.top };
  });
  return { part, round };
}
