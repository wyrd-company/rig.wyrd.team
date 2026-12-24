import { BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, Shape, TubeGeometry, Vector2 } from "three";
import { V, C, M, Bm, add, beam, box, cyl, glow, sph } from "../../../proof/primitives.js";
import { tag } from "../../../proof/catalog.js";
import { ALONG, HANGS, JIB } from "./measures.js";

// The tower origin is at the underside of the overlay deck.
const jibEnd = V(...JIB), jibBack = V(-4.5, 27.2, 3.3);
// The registry supply enters the upper face of the jib near the counterweight.
export const registryFairleads = {
  "fairlead-in": jibBack.clone().lerp(jibEnd, 0.10).add(V(0, 0.35, 0)),
  "fairlead-out": jibBack.clone().lerp(jibEnd, 0.36).add(V(0, -0.35, 0)),
};
export const hoist = V(0, 27, 0).lerp(jibEnd, ALONG);
export const hook = hoist.clone().add(V(0, -6, 0));
/** Where the container hangs, its sill under the hook. */
export const berth = V(hoist.x, HANGS, hoist.z);

const deckTop = 0.12;

function buildPlinth({ frame, joint }) {
  const plinth = add(frame, new Group());
  joint("plinth", plinth);

  // In tower coordinates the cut runs from (-1.5, 0.6) to (5, -2.4).
  const edge = x => 0.6 - (x + 1.5) * 3 / 6.5;
  const rim = new Shape([
    new Vector2(-1.1, edge(-1.1)), new Vector2(1.1, edge(1.1)),
    new Vector2(1.1, -1.1), new Vector2(-1.1, -1.1),
  ]);
  const thickness = 0.1;
  const shelf = new ExtrudeGeometry(rim, { depth: thickness, bevelEnabled: false });
  shelf.rotateX(Math.PI / 2);
  joint("shelf", add(plinth, new Mesh(shelf, M(C.oxide)), 0, deckTop, 0));

  // The web projects normal to the cut. Its top 2 cm bear against the deck edge.
  const web = new Shape([new Vector2(0, 0), new Vector2(0.9, 0), new Vector2(0, -0.65)]);
  const gusset = new ExtrudeGeometry(web, { depth: 0.24, bevelEnabled: false });
  gusset.translate(0, 0, -0.12);
  const bracket = add(plinth, new Mesh(gusset, M(C.dark)), 0, deckTop - thickness, edge(0));
  bracket.rotation.y = Math.atan2(6.5, -3);
  joint("bracket", bracket);
}

export function crane({ frame, joint }) {
  buildPlinth({ frame, joint });
  const tower = add(frame, new Group());
  joint("tower", tower);
  for (const [side, x] of [["left", -0.8], ["right", 0.8]]) {
    for (const [row, z] of [["outboard", -0.8], ["inboard", 0.8]]) {
      const post = box(tower, 0.3, 24 - deckTop, 0.3, C.oxide, x, (24 + deckTop) / 2, z);
      joint(row + "-" + side, post);
    }
  }
  for (let y = 1.5; y < 24; y += 2.2) {
    for (const sign of [-1, 1]) {
      const crossBrace = beam(tower, V(sign * 0.8, y, sign * 0.8), V(-sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
      const sideBrace = beam(tower, V(sign * 0.8, y, -sign * 0.8), V(sign * 0.8, y + 2.2, sign * 0.8), 0.14, 0.14, C.oxide);
      // These narrow members already draw a line at the scale of the bank.
      crossBrace.userData.plate = true;
      sideBrace.userData.plate = true;
    }
  }
  box(frame, 2.8, 2.4, 2.8, C.oxide, 0, 25.2, 0);
  glow(frame, 2, 1, C.win, 1.42, 25.4, 0, Math.PI / 2);
  glow(frame, 2, 1, C.win, 0, 25.4, -1.42, Math.PI);
  tag(frame, "MENAGERIE CRANE", 2.7, 0.6, 0, 24.4, -1.42, Math.PI);
  beam(frame, jibBack, jibEnd, 0.9, 0.9, C.oxide);
  for (const tip of [jibEnd, jibBack]) {
    const stay = beam(frame, V(0, 31.5, 0), tip, 0.12, 0.12, C.dark);
    stay.userData.plate = true;
  }
  box(frame, 0.5, 5, 0.5, C.oxide, 0, 29, 0);
  box(frame, 2.2, 1.8, 2.2, C.dark, jibBack.x, 26.2, jibBack.z);
  beam(frame, hoist, hook, 0.1, 0.1, C.dark);
  box(frame, 0.8, 0.8, 0.8, C.mustard, hook.x, hook.y, hook.z);
}

// The survey of Wyrwood's trunk and crown is relative to the vault at (1, 10.6, 0).
export function tree({ frame, joint }) {
  const trunk = add(frame, new Group());
  joint("trunk", trunk);
  const local = ([x, y, z]) => V(x - 1, y - 10.6, z);
  const spine = new CatmullRomCurve3([
    [-4, 21.5, 0.4], [-4.3, 26, 0.2], [-3.8, 31, -0.3], [-4.4, 35.5, 0.6], [-6.2, 40, 2.4], [-7.6, 44.5, 4.2],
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
  trunk.add(new Mesh(bark, M(C.wood)));
  // Extend the first ring down to the vault without resampling the proof trunk.
  const base = spine.getPoint(0), vault = local([1, 13.85, 0]);
  const rootVertices = [], rootFaces = [];
  for (let i = 0; i < 7; i++) {
    const rim = V().fromBufferAttribute(vertices, i);
    const foot = rim.clone().sub(base).add(vault);
    rootVertices.push(...foot.toArray(), ...rim.toArray());
    const a = 2 * i, b = 2 * ((i + 1) % 7);
    rootFaces.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const root = new BufferGeometry();
  root.setAttribute("position", new Float32BufferAttribute(rootVertices, 3));
  root.setIndex(rootFaces);
  root.computeVertexNormals();
  trunk.add(new Mesh(root, M(C.wood)));

  // The falls rise past the crown when the levels separate. Spread the
  // limbs on the far side of their path, leaving the trunk and its sockets fixed.
  const tips = [
    [-11.5, 47, 7.6], [-5, 49.5, 8.2], [-10.2, 50.5, 7.2],
    [-3.6, 45.5, 5.5], [-8.2, 45.2, 5.2], [-7.5, 52, 6.2],
  ];
  for (const [i, point] of tips.entries()) {
    const tip = local(point), start = spine.getPointAt(0.78 + (i % 3) * 0.09);
    const dir = tip.clone().sub(start);
    const limb = cyl(frame, 0.2, 0.4, dir.length(), 6, C.wood, 0, 0, 0);
    limb.position.copy(start).lerp(tip, 0.5);
    limb.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
  }
  const crown = [
    [-11.5, 47.6, 7.6, 2.7], [-5, 50, 8.4, 2.5], [-10.2, 51.2, 7.2, 2.9], [-3.4, 46.2, 5.7, 2.1],
    [-8.4, 45.6, 5.3, 2.2], [-7.5, 52.8, 6.2, 3.2], [-8, 48.5, 8.6, 2.2], [-11.7, 50, 6.9, 2],
  ];
  for (const [i, point] of crown.entries()) {
    const tip = local(point), radius = point[3];
    const leaves = sph(frame, radius, i % 3 ? C.leaf : C.leaf2, tip.x, tip.y, tip.z, 1);
    leaves.scale.y = 0.72;
    leaves.rotation.y = i;
    for (let k = 0; k < 3; k++) {
      const angle = i * 2.1 + k * 2.3;
      sph(frame, 0.2, C.win, tip.x + Math.cos(angle) * radius * 0.8, tip.y - radius * 0.62, tip.z + Math.sin(angle) * radius * 0.8, 0).material = Bm(C.win);
    }
  }
}
