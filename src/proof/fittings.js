import * as THREE from "three";
import { V, C, M, add, cyl } from "./primitives.js";

export const outline = [
  [17, 0],
  [12, 6.2],
  [-8, 8],
  [-14.5, 5],
  [-14.5, -5],
  [-8, -8],
  [12, -6.2],
];

export function buildTrunk(body, height = 19.9) {
  const ringPts = outline.map(([x, z]) => V(x * 1.07, height, z * 1.13));
  const ringCurve = new THREE.CatmullRomCurve3(
    ringPts,
    true,
    "catmullrom",
    0.15,
  );
  const trunk = add(
    body,
    new THREE.Mesh(
      new THREE.TubeGeometry(ringCurve, 160, 0.5, 8, true),
      M(C.slate),
    ),
  );
  for (let i = 0; i < 28; i++) {
    const t = i / 28,
      p = ringCurve.getPointAt(t),
      tg = ringCurve.getTangentAt(t);
    const c = cyl(
      body,
      0.62,
      0.62,
      0.35,
      8,
      i % 4 === 0 ? C.oxide : C.dark,
      p.x,
      p.y,
      p.z,
    );
    c.quaternion.setFromUnitVectors(V(0, 1, 0), tg);
  }
  return { trunk, ringCurve };
}

export function roofDish(g, x, y, z) {
  cyl(g, 0.1, 0.1, 1.0, 6, C.dark, x, y + 0.6, z);
  cyl(g, 0.55, 0.12, 0.3, 10, C.pale, x, y + 1.15, z).rotation.z = 0.6;
}
