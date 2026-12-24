import { Box3, Line3, Ray, Vector3, Vector4 } from "three";
import { centreline } from "../../src/scene/wires/span.js";

export const maxRunBends = 4;

export function excessiveBends(route) {
  const failures = [];
  for (const [index, cable] of route.cables.entries()) {
    const boundaries = new Set([1, cable.length]);
    for (const step of route.steps) if (step[0] === index + 1) boundaries.add(step[1]);
    const pins = [...boundaries].sort((a, b) => a - b);
    for (let i = 1; i < pins.length; i++) {
      const bends = pins[i] - pins[i - 1] - 1;
      if (bends > maxRunBends) failures.push(`cable ${index + 1} waypoints ${pins[i - 1]}–${pins[i]} have ${bends} bends`);
    }
  }
  return failures;
}

function meet(a, b, c, d) {
  const direction = b.clone().sub(a);
  const length = direction.length();
  const closest = new Vector3();
  const ray = new Ray(a, direction.divideScalar(length));
  const distance = ray.distanceSqToSegment(c, d, closest);
  if (closest.distanceToSquared(a) <= length * length) return distance < 1e-10;
  return new Line3(c, d).closestPointToPoint(b, true, closest).distanceToSquared(b) < 1e-10;
}

// Clip to all six planes before dividing by w. A crossing beyond the
// frame or on the extension behind the eye is absent from the picture.
export function screenSegment(a, b, camera) {
  const clip = p => new Vector4(p.x, p.y, p.z, 1)
    .applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  const p = clip(a), q = clip(b);
  let lo = 0, hi = 1;
  for (const axis of ["x", "y", "z"]) for (const sign of [-1, 1]) {
    const u = p.w + sign * p[axis], v = q.w + sign * q[axis];
    if (u < 0 && v < 0) return;
    if (u < 0) lo = Math.max(lo, u / (u - v));
    if (v < 0) hi = Math.min(hi, u / (u - v));
  }
  if (lo >= hi) return;
  return [lo, hi].map(t => {
    const point = p.clone().lerp(q, t);
    return new Vector3(point.x / point.w, point.y / point.w, 0);
  });
}

export function wireCrossings(runs, cables = [], camera) {
  const chords = crossingsOf(runs, cables, camera);
  if (!cables.length) return chords;
  // Keep the original stay and turn checks. Also test the drawn path
  // between the same routing points, including the hanging midsections.
  const samples = runs.map((run, r) => [run[0], ...run.slice(1).flatMap((p, i) =>
    centreline(run[i], p, cables[r][i], cables[r][i + 1]).slice(1))]);
  const pins = samples.map((run, r) => run.map(p => cables[r][runs[r].indexOf(p)]));
  return [...new Set([...chords, ...crossingsOf(samples, pins, camera)])];
}

function crossingsOf(runs, cables, camera) {
  const segments = [], crossings = [];
  for (const [r, run] of runs.entries()) {
    const pin = index => {
      const wp = cables[r]?.[index];
      return wp?.at && !wp.offset ? JSON.stringify([wp.at, wp.fitting]) : [r, index].join("/");
    };
    for (let s = 1; s < run.length; s++) {
      const ends = camera ? screenSegment(run[s - 1], run[s], camera) : [run[s - 1], run[s]];
      if (!ends) continue;
      const [a, b] = ends, pins = [pin(s - 1), pin(s)], name = `run ${r + 1} segment ${s}`;
      if (a.distanceToSquared(b) < 1e-16) {
        if (!camera) crossings.push(name + " has zero length");
        continue;
      }
      const box = new Box3().setFromPoints(ends).expandByScalar(1e-5);
      for (const previous of segments) {
        if (!box.intersectsBox(previous.box)) continue;
        const shared = pins.findIndex(id => previous.pins.includes(id));
        if (shared !== -1) {
          const other = previous.pins.indexOf(pins[shared]);
          const entering = previous.ends[1 - other].clone().sub(previous.ends[other]).normalize();
          const leaving = ends[1 - shared].clone().sub(ends[shared]).normalize();
          if (entering.dot(leaving) > 1 - 1e-10 && meet(a, b, ...previous.ends))
            crossings.push(name + " doubles back on " + previous.name);
        } else if (meet(a, b, ...previous.ends)) crossings.push(name + " crosses " + previous.name);
      }
      segments.push({ ends, pins, name, box });
    }
  }
  return crossings;
}
