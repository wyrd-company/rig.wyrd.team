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

/** The wire's cables as they hang in the picture, from `copies`, the parts as they
 * stand there, which places.js keeps. Each has its points, which of them its
 * waypoints are, and how far those are from the start of the first cable. */
function hang(route, copies, points) {
  function resolve({ at, open, ground, through, fitting, offset }) {
    const name = at ?? open ?? ground, [copy] = copies.get(name) ?? [];
    if (copy) return location(copy, fitting, offset);
    const point = through ?? points.get(name);
    return point.isVector3 ? point.clone() : new Vector3(...point);
  }
  let length = 0;
  const cables = route.cables.map(waypoints => {
    const knots = waypoints.map(resolve), line = [knots[0]], pins = [0], far = [length];
    for (let i = 1; i < knots.length; i++) {
      for (const point of centreline(knots[i - 1], knots[i], waypoints[i - 1], waypoints[i]).slice(1)) {
        length += line.at(-1).distanceTo(point);
        line.push(point);
      }
      pins.push(line.length - 1);
      far.push(length);
    }
    return { line, pins, far };
  });
  return { resolve, cables, length };
}

/** @returns {number[]} one for each step, in the order of the steps */
export function stepPlaces(route, copies, points) {
  const { cables, length } = hang(route, copies, points);
  return route.steps.map((step, i) => {
    // No cable reaches a step inside the container: it lights as the pulse ends.
    if (i === route.steps.length - 1 || !Array.isArray(step)) return 1;
    const [cable, pin] = step, { far } = cables[cable - 1];
    return far[pin - 1] / length - (pin === far.length ? SHORT : 0);
  });
}

/** Where each step is in the world, and the way its cable goes on from there, as
 * cables.js gives them for the mark of a step that is outside the picture. */
export function stepSpots(route, copies, points) {
  const { resolve, cables } = hang(route, copies, points);
  return route.steps.map(step => {
    if (!Array.isArray(step)) return { world: resolve(step), way: [] };
    const [cable, pin] = step, { line, pins } = cables[cable - 1], at = pins[pin - 1];
    return { world: line[at], way: pin === pins.length ? line.slice(0, at).reverse() : line.slice(at + 1) };
  });
}
