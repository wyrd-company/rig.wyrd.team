import { heights, landings } from "../../../proof/finish.js";

export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}

// Carry the lantern falls above the headroom at Review.
export const yardHeight = 55.3;
export const upperYardHeight = 60;

// The foot is the origin of the mast. Heights in the concept and proof are
// elevations above ground, so convert them here before building the spiral.
export const deck = 34.6;
export const mastTop = 64.64 - deck;
export const mastFoot = 0.75, mastHead = 0.28;
export const elevations = new Map(landings.map((name, i) => ["landing-" + name.toLowerCase(), heights[i]]));
/** The mast's radius at a height from a landing's floor. */
export function mastRadius(landing, y) {
  return mastFoot + (mastHead - mastFoot) * (elevations.get(landing) - deck + y) / mastTop;
}
