// Where each step of a wire is along its cables, as the pulse counts them: from
// 0 at the start of the first cable to 1 at the end of the last, in order, with
// nothing between one and the next. src/scene/cables.js draws the same line.
import { Vector3 } from "three";
import { location } from "../fittings.js";
import { centreline } from "../wires/span.js";

/** Where a cable ends and the next begins at one count, the pulse rests on the
 * first by standing this much before it. cables.js lights what the next run
 * starts at from half of this on. */
const SHORT = 2e-6;

/** `copies` are the parts as they stand in the picture, from places.js.
 * @returns {number[]} one for each step, in the order of the steps */
export function stepPlaces(route, copies, points) {
  function resolve({ at, open, ground, through, fitting, offset }) {
    const name = at ?? open ?? ground, [copy] = copies.get(name) ?? [];
    if (copy) return location(copy, fitting, offset);
    const point = through ?? points.get(name);
    return point.isVector3 ? point : new Vector3(...point);
  }
  let length = 0;
  const cables = route.cables.map(waypoints => {
    const knots = waypoints.map(resolve), pins = [length];
    for (let i = 1; i < knots.length; i++) {
      const line = centreline(knots[i - 1], knots[i], waypoints[i - 1], waypoints[i]);
      for (let j = 1; j < line.length; j++) length += line[j - 1].distanceTo(line[j]);
      pins.push(length);
    }
    return pins;
  });
  return route.steps.map((step, i) => {
    // No cable reaches a step inside the container: it lights as the pulse ends.
    if (i === route.steps.length - 1 || !Array.isArray(step)) return 1;
    const [cable, pin] = step, pins = cables[cable - 1];
    return pins[pin - 1] / length - (pin === pins.length ? SHORT : 0);
  });
}
