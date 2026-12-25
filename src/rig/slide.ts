// A part cut off by its own plate: the picture slides sideways, just far enough
// for the part's marker to stand in what the plate leaves. The camera stays where
// it is, since the part is in the whole picture. Both stages place a picture by
// it, and so does the page before either is there.

import { clamp } from "./marker-layout.ts";
import type { Fitted } from "./frame-fit.ts";
import type { Place, Routes } from "./routes.ts";
import { shotOf, type RigData } from "./views/view.ts";

/** The room a marker has to the edge of what is left, in pixels. */
export const MARGIN = 24;

/** How far to move a picture that `fit` has placed, for the point at `x` in it to
 * be seen. Its own edge never comes inside. */
export function slideFor(x: number, { x: at, w, left, right }: Fitted) {
  const over = clamp(x, left + MARGIN, right - MARGIN) - x;
  return clamp(at + over, right - w, left) - at;
}

/** The part a place's picture is to keep in sight on the desk: the one its marker
 * is on. A rack is seen whole, with a name for each tool, and its own marker is
 * past its end. */
export function keptPart(data: RigData, routes: Routes, place: Place) {
  const [mark] = place.at === "part" ? shotOf(data, routes, place)?.desk[1] ?? [] : [];
  return mark && data.parts[mark]?.kind !== "rack" ? mark : null;
}
