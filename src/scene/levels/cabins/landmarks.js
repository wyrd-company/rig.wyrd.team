import { CatmullRomCurve3, Mesh, TubeGeometry } from "three";
import { V, C, M, Bm, beam, box, cyl, glow, sph } from "../../../proof/primitives.js";
import { tag } from "../../../proof/catalog.js";

// All heights are relative to the shoulder of leg 04.
const jibEnd = V(13, 27.2, -9.5), jibBack = V(-4.5, 27.2, 3.3);
export const hoist = V(0, 27, 0).lerp(jibEnd, 0.86);
export const hook = hoist.clone().add(V(0, -6, 0));

export function crane({ frame }) {
  for (const x of [-0.8, 0.8])
    for (const z of [-0.8, 0.8]) box(frame, 0.3, 24, 0.3, C.oxide, x, 12, z);
  for (let y = 1.5; y < 24; y += 2.2) {
    for (const sign of [-1, 1]) {
      beam(frame, V(sign * 0.8, y, sign * 0.8), V(-sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
      beam(frame, V(sign * 0.8, y, -sign * 0.8), V(sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
    }
  }
  box(frame, 2.8, 2.4, 2.8, C.oxide, 0, 25.2, 0);
  glow(frame, 2, 1, C.win, 1.42, 25.4, 0, Math.PI / 2);
  glow(frame, 2, 1, C.win, 0, 25.4, -1.42, Math.PI);
  tag(frame, "MENAGERIE CRANE", 2.7, 0.6, 0, 24.4, -1.42, Math.PI);
  beam(frame, jibBack, jibEnd, 0.9, 0.9, C.oxide);
  for (const tip of [jibEnd, jibBack]) beam(frame, V(0, 31.5, 0), tip, 0.12, 0.12, C.dark);
  box(frame, 0.5, 5, 0.5, C.oxide, 0, 29, 0);
  box(frame, 2.2, 1.8, 2.2, C.dark, jibBack.x, 26.2, jibBack.z);
  beam(frame, hoist, hook, 0.1, 0.1, C.dark);
  box(frame, 0.8, 0.8, 0.8, C.mustard, hook.x, hook.y, hook.z);
}

export function stencil({ frame }) {
  box(frame, 2.9, 2.2, 0.15, C.dark, 0, 0, 0);
  tag(frame, "TOHA\nTEMPLATE", 2.6, 1.9, 0, 0, -0.10, Math.PI);
}

// The survey of Wyrwood's trunk and crown is relative to the vault at (1, 10.6, 0).
export function tree({ frame }) {
  const local = ([x, y, z]) => V(x - 1, y - 10.6, z);
  const spine = new CatmullRomCurve3([
    [1, 13.85, 0], [-4, 21.5, 0.4], [-4.3, 26, 0.2], [-3.8, 31, -0.3], [-4.4, 35.5, 0.6], [-6.2, 40, 2.4], [-7.6, 44.5, 4.2],
  ].map(local));
  const bark = new TubeGeometry(spine, 40, 1, 7);
  const vertices = bark.attributes.position;
  for (let i = 0; i <= 40; i++) {
    const center = spine.getPointAt(i / 40);
    for (let j = 0; j <= 7; j++) {
      const k = i * 8 + j;
      const p = V().fromBufferAttribute(vertices, k).sub(center).multiplyScalar(1.15 - 0.75 * i / 40).add(center);
      vertices.setXYZ(k, p.x, p.y, p.z);
    }
  }
  bark.computeVertexNormals();
  frame.add(new Mesh(bark, M(C.wood)));
  const crown = [
    [-11.5, 47.6, 6.5, 2.7], [-5, 50, 8.4, 2.5], [-9.5, 51.2, 1, 2.9], [-3.4, 46.2, 5.7, 2.1],
    [-11.2, 44.4, 1.4, 2.2], [-7.5, 52.8, 5.3, 3.2], [-8, 48.5, 8.6, 2.2], [-12.5, 50, 3.6, 2],
  ];
  for (const [i, point] of crown.entries()) {
    const tip = local(point), radius = point[3];
    const start = spine.getPointAt(0.81 + (i % 3) * 0.08), dir = tip.clone().sub(start);
    const limb = cyl(frame, 0.2, 0.4, dir.length(), 6, C.wood, 0, 0, 0);
    limb.position.copy(start).lerp(tip, 0.5);
    limb.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    const leaves = sph(frame, radius, i % 3 ? C.leaf : C.leaf2, tip.x, tip.y, tip.z, 1);
    leaves.scale.y = 0.72;
    leaves.rotation.y = i;
    for (let k = 0; k < 3; k++) {
      const angle = i * 2.1 + k * 2.3;
      sph(frame, 0.2, C.win, tip.x + Math.cos(angle) * radius * 0.8, tip.y - radius * 0.62, tip.z + Math.sin(angle) * radius * 0.8, 0).material = Bm(C.win);
    }
  }
}
