// All distances and witnesses are in world metres. Use the same paint and closed
// interiors as the cable check, but only at the six stationary poses.
import { Box3, Matrix4, Ray, Vector3 } from "three";
import { meshHits } from "./clearance.js";

const epsilon = 1e-7;
const contact = 0.01;

function* faces({ mesh }, transform = mesh.matrixWorld) {
  const { index, attributes: { position } } = mesh.geometry;
  const vertex = i => new Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(transform);
  for (let i = 0; i < (index?.count ?? position.count); i += 3)
    yield [vertex(i), vertex(i + 1), vertex(i + 2)];
}

function* edges(points) {
  for (let i = 0; i < points.length; i++) yield [points[i], points[(i + 1) % points.length]];
}

function hits(target, a, b, gap) {
  return meshHits([target], { position: a }, { position: b }, undefined, undefined, [], gap).length > 0;
}

// The closest pair on disjoint triangles includes an edge of at least one.
// Test both directions, including edges wholly inside a closed casting.
function nearEdge(source, target, gap) {
  const bounds = target.box.clone().expandByScalar(gap);
  const segment = new Box3();
  for (const face of faces(source)) {
    for (const [a, b] of edges(face)) {
      if (!segment.setFromPoints([a, b]).intersectsBox(bounds) || !hits(target, a, b, gap)) continue;
      // Keep the obstructed half until the witness is within 0.1 mm.
      let lo = a, hi = b;
      while (lo.distanceTo(hi) > 0.0001) {
        const mid = lo.clone().lerp(hi, 0.5);
        if (hits(target, lo, mid, gap)) hi = mid;
        else lo = mid;
      }
      return hi;
    }
  }
}

export function apart(first, second, gap = 0.02) {
  if (!(gap >= 0.02 && Number.isFinite(gap))) throw Error("Invalid separation margin");
  for (const a of first) for (const b of second) {
    if (!a.box.clone().expandByScalar(gap).intersectsBox(b.box)) continue;
    const point = nearEdge(a, b, gap - epsilon) ?? nearEdge(b, a, gap - epsilon);
    if (point) return { point, reason: `less than ${gap} m apart` };
  }
}

// A directed line through the declared joint, from the first piece into
// the second. Only contact at this seat can satisfy the case.
export function meets(first, second, { at, direction, through }) {
  const axis = direction.clone().normalize();
  if (!axis.lengthSq() || !Number.isFinite(at.length())) throw Error("Invalid meeting line");
  const extent = new Box3();
  for (const item of [...first, ...second]) extent.union(item.box);
  const reach = extent.getSize(new Vector3()).length() + at.distanceTo(extent.min);
  const ray = new Ray(at.clone().addScaledVector(axis, -reach), axis);
  const pointAt = distance => at.clone().addScaledVector(axis, distance);
  function limits(items, required) {
    const crossings = [], hit = new Vector3();
    let found = !required;
    for (const item of items) for (const face of faces(item)) {
      if (!ray.intersectTriangle(...face, false, hit)) continue;
      if (item.node === required) found = true;
      crossings.push(hit.sub(at).dot(axis));
    }
    if (!found) return { failure: { point: at, reason: "misses the required mesh at the joint" } };
    crossings.sort((a, b) => a - b);
    // Between consecutive surfaces the line is entirely in material or
    // entirely in air. Probe the middle, away from the faces at either end.
    // This keeps a seat against the wall from hiding a gap to the plate.
    for (let i = 1; i < crossings.length; i++) {
      const start = crossings[i - 1], gap = crossings[i] - start;
      if (gap <= contact + epsilon) continue;
      const left = pointAt(start + gap / 4), right = pointAt(start + 3 * gap / 4);
      if (!items.some(item => hits(item, left, right, 0)))
        return { failure: { point: pointAt(start), reason: `gap ${gap.toFixed(4)} m inside joint` } };
    }
    return { near: crossings[0], far: crossings.at(-1) };
  }
  const a = limits(first, through), b = limits(second);
  if (a.failure || b.failure) return a.failure ?? b.failure;
  if (!Number.isFinite(a.far + b.near)) return { point: at, reason: "misses the joint" };
  const point = pointAt(a.far);
  if (a.far > b.far + epsilon || b.near < a.near - epsilon)
    return { point, reason: "through the far side" };
  if (b.near - a.far > contact + epsilon)
    return { point, reason: `gap ${(b.near - a.far).toFixed(4)} m` };
  if (a.far < -contact - epsilon || b.near > contact + epsilon)
    return { point: at, reason: "contact away from the joint" };
}

// Sutherland-Hodgman clipping. Keep the part with signed distance >= 0.
function clip(polygon, distance) {
  const out = [];
  for (const [a, b] of edges(polygon)) {
    const x = distance(a), y = distance(b);
    if (x >= 0) out.push(a);
    if ((x >= 0) !== (y >= 0)) out.push(a.clone().lerp(b, x / (x - y)));
  }
  return out;
}

const side = (a, b, p) => (b.z - a.z) * (p.x - a.x) - (b.x - a.x) * (p.z - a.z);

// Subtract each upward triangle from the footprint. Testing only the corners
// would accept a foot straddling a hatch or bridging two separate supports.
function subtract(polygon, triangle) {
  const outside = [];
  for (const [a, b] of edges(triangle)) {
    const part = clip(polygon, p => -side(a, b, p));
    if (part.length >= 3 && Math.abs(part.reduce((s, p, i) => s + side(part[0], p, part[(i+1) % part.length]), 0)) > 1e-12)
      outside.push(part);
    polygon = clip(polygon, p => side(a, b, p));
    if (!polygon.length) break;
  }
  return outside;
}

export function bears(foot, support) {
  const paint = foot.flatMap(item => [...faces(item)]);
  const lowest = paint.flat().reduce((a, b) => a.y < b.y ? a : b);
  let uncovered = paint.filter(face => face.every(p => p.y <= lowest.y + epsilon) && side(...face) < -1e-12);
  if (!uncovered.length) return { point: lowest, reason: "no level bottom face" };
  for (const item of support) for (const face of faces(item)) {
    if (side(...face) <= 0 || face.some(p => Math.abs(p.y - lowest.y) > contact + epsilon)) continue;
    uncovered = uncovered.flatMap(poly => subtract(poly, face));
    if (!uncovered.length) return;
  }
  const point = uncovered[0].reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(uncovered[0].length);
  return { point, reason: "foot outside bearing face or over 1 cm from it" };
}

function inSpace(face, space) {
  let polygon = clip(clip(face, p => p.y), p => space.height - p.y);
  if (space.kind === "box") {
    for (const [key, half] of [["x", space.width / 2], ["z", space.depth / 2]]) {
      polygon = clip(clip(polygon, p => half + p[key]), p => half - p[key]);
    }
    return polygon[0];
  }
  // The vertical axis pierces the polygon, or the closest point to it
  // lies on an edge of the height-clipped polygon.
  const ray = new Ray(new Vector3(), new Vector3(0, 1, 0));
  const hit = ray.intersectTriangle(...face, false, new Vector3());
  if (hit && hit.y <= space.height) return hit;
  for (const [a, b] of edges(polygon)) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = -(a.x * dx + a.z * dz) / (dx * dx + dz * dz || 1);
    const p = a.clone().lerp(b, Math.max(0, Math.min(1, t)));
    if (Math.hypot(p.x, p.z) <= space.radius) return p;
  }
}

export function clear(items, frame, space, allowed) {
  const { kind, bottom, height, radius, width, depth, yaw = 0 } = space;
  const sizes = kind === "box" ? [width, depth] : [2 * radius, 2 * radius];
  if (!["box", "cylinder"].includes(kind) || ![...sizes, height].every(x => x > 0 && Number.isFinite(x)) ||
      !Number.isFinite(bottom.length() + yaw)) throw Error("Invalid clear space");
  const world = new Matrix4().makeRotationY(yaw).setPosition(bottom).premultiply(frame.matrixWorld);
  const local = world.clone().invert();
  const centre = new Vector3(0, height / 2, 0);
  const bounds = new Box3().setFromCenterAndSize(centre, new Vector3(sizes[0], height, sizes[1])).applyMatrix4(world);
  centre.applyMatrix4(world);
  for (const item of items) {
    if (allowed.has(item) || !bounds.intersectsBox(item.box)) continue;
    const reason = item.owner.part.slug + " in clear space";
    for (const face of faces(item, local.clone().multiply(item.mesh.matrixWorld))) {
      const p = inSpace(face, space);
      if (p) return { point: p.applyMatrix4(world), reason };
    }
    // With no boundary crossing, a solid can still enclose the whole space.
    if (hits(item, centre, new Vector3().applyMatrix4(world), 0)) return { point: centre, reason };
  }
}
