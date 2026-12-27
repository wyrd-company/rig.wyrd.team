// What a place's picture keeps in sight on the desk, read from the page. How far the
// picture is moved for it is slide.ts's. A phone does not fetch this.

import type { Place, Routes } from "./routes.ts";
import { named, type Keeps } from "./slide.ts";
import { shotOf, type RigData } from "./views/view.ts";

/** How wide the altimeter and the legend are, whatever they mark: a line set in
 * bold is wider. A low window's altimeter has no altitudes. slide-style.ts has the same. */
const WIDE = { altimeter: 240, low: 168, legend: (columns: number) => 48 + 124 * columns };

/** What a place's picture keeps in sight on the desk: the part its marker is on, or
 * what a stop is about. A rack's own page is left out, since its tags are all to be whole. */
export function keptIn(data: RigData, routes: Routes, place: Place): Keeps | null {
  if (place.at === "climb") return { stop: place.station };
  const [shot, [part]] = (place.at === "part" && shotOf(data, routes, place)?.desk) || ["", []];
  if (!part || data.parts[part]?.kind === "rack") return null;
  if (named(data.parts[part])) return { part, round: [] };
  // Where rig.css puts them, and not where they are now: the status line moves the
  // altimeter down for as long as it says something, and the picture stays.
  const sizes = getComputedStyle(document.body), size = (name: string) => parseFloat(sizes.getPropertyValue(name)) || 0;
  const left = size("--view-side"), end = size("--view-end"), foot = document.querySelector("[data-frame]")!.clientHeight - end;
  const low = innerHeight < 640, marks = end + size("--control") + (low ? 12 : 20);
  return { part, round: [
    // A rack's view puts the altimeter away.
    ...(shot.startsWith("rack") ? [] : [{ left, right: left + (low ? WIDE.low : WIDE.altimeter), top: marks, bottom: marks + 5 * (low ? 24 : 32) }]),
    { left, right: left + WIDE.legend(size("--columns")), top: foot - 24 * size("--rows"), bottom: foot },
  ] };
}
