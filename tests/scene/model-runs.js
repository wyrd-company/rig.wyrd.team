import { Line3, Ray, Vector3 } from "three";

// Named intermediate fittings count, too. A run with four bends consists
// of at most five straight stays, independent of which level is installed.
export const maxModelBends = 4;

function meet(a, b, c, d) {
  const direction = b.clone().sub(a);
  const length = direction.length();
  const closest = new Vector3();
  const ray = new Ray(a, direction.divideScalar(length));
  const distance = ray.distanceSqToSegment(c, d, closest);
  if (closest.distanceToSquared(a) <= length * length) return distance < 1e-10;
  return new Line3(c, d).closestPointToPoint(b, true, closest).distanceToSquared(b) < 1e-10;
}

export function modelCrossings(runs) {
  const segments = [];
  const crossings = [];
  for (const [r, run] of runs.entries()) {
    for (let s = 1; s < run.length; s++) {
      const a = run[s - 1], b = run[s], name = `run ${r + 1} segment ${s}`;
      if (a.distanceToSquared(b) < 1e-10) {
        crossings.push(name + " has zero length");
        continue;
      }
      for (const previous of segments) {
        if (previous.r === r && previous.s === s - 1) {
          // Consecutive stays share a pin, but cannot double back along one another.
          const entering = previous.a.clone().sub(a).normalize();
          if (entering.dot(b.clone().sub(a).normalize()) > 1 - 1e-10)
            crossings.push(name + " doubles back on " + previous.name);
        } else if (meet(a, b, previous.a, previous.b)) {
          crossings.push(name + " crosses " + previous.name);
        }
      }
      segments.push({ r, s, a, b, name });
    }
  }
  return crossings;
}
