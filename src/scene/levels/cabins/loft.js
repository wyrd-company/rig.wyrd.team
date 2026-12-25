// Round shapes that taper, bend and end: bark, limbs, roots and knots.
import { BufferGeometry, Float32BufferAttribute } from "three";
import { V } from "./cast.js";

/** Rings of points, joined into one skin with one run of normals. Each ring goes
 * the way a right hand's fingers do when its thumb points at the next. Leave out
 * an end that is inside something else. */
export function loft(rings, start = true, end = true) {
  const sides = rings[0].length, last = (rings.length - 1) * sides, corners = rings.flat(), faces = [];
  for (let i = 0; i < last; i += sides) for (let j = 0; j < sides; j++) {
    const a = i + j, b = i + (j + 1) % sides;
    // Cut across the way the trunk winds, so that the cut lies along the skin.
    faces.push(a, b, a + sides, b, b + sides, a + sides);
  }
  for (let j = 1; j + 1 < sides; j++) {
    if (start) faces.push(0, j + 1, j);
    if (end) faces.push(last, last + j, last + j + 1);
  }
  return skin(corners, faces);
}

/** Corners, and three of them to a face. */
export function skin(corners, faces) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners.flatMap(p => p.toArray()), 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

/** The two ways across a line that runs along `along`, the first of them nearest to `toward`. */
export function across(along, toward) {
  const first = toward.clone().addScaledVector(along, -toward.dot(along)).normalize();
  return [first, along.clone().cross(first)];
}

export function ring(centre, along, toward, sides, radius) {
  const [a, b] = across(along, toward);
  return Array.from({ length: sides }, (_, j) => {
    const angle = j / sides * 2 * Math.PI;
    return centre.clone().addScaledVector(a, radius * Math.cos(angle)).addScaledVector(b, radius * Math.sin(angle));
  });
}

/** Rings along a curve at `places`, each from 0 to 1. `radius` and `toward` are asked at each. */
export const along = (curve, places, sides, radius, toward = () => V(1, 0, 0)) =>
  places.map(t => ring(curve.getPointAt(t), curve.getTangentAt(t), toward(t), sides, radius(t)));
export const evenly = lengths => Array.from({ length: lengths + 1 }, (_, i) => i / lengths);

/** A number from 0 to 1 that is the same every time. */
export function chance(n) {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}
