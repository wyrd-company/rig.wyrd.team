import { CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TubeGeometry } from "three";
import { V, C, M, Bm, add, box, cyl, sph, beam } from "../../../proof/primitives.js";
import { seat } from "./deck.scene.js";
import { plateBody } from "./tools.scene.js";

const landmarkPegs = {
  beholder: [-2.7, 3, 0.19], boat: [2.7, 1.52, 0.19],
  "deck-horn": [-2.7, 3, 0.19], "seek-light": [2.7, 1.52, 0.19],
};

function boats(g) {
  for (const x of [-4.6, 0, 4.6]) {
    const hull = add(g, new Mesh(new CylinderGeometry(0.85, 0.85, 3.4, 8, 1, false, 0, Math.PI), M(C.oxide)), x, 0, 0);
    hull.rotation.set(Math.PI, 0, Math.PI / 2);
    box(g, 3.4, 0.12, 1.7, C.pale, x, 0.02, 0);
    box(g, 1.2, 0.5, 1, C.pale, x + 0.2, 0.3, 0);
    for (const dx of [-1.3, 1.3]) {
      const foot = V(x + dx, 1.4, -2), elbow = V(x + dx, 3.2, -1.2);
      const tip = V(x + dx, 3, 0);
      beam(g, foot, elbow, 0.14, 0.14, C.dark);
      beam(g, elbow, tip, 0.14, 0.14, C.dark);
      beam(g, tip, V(x + dx, 0.08, 0), 0.05, 0.05, C.dark);
    }
  }
}

function beholder(g) {
  const spine = new CatmullRomCurve3([V(), V(0.4, 3, -0.3), V(2.2, 6.2, -1.2), V(4.6, 7.4, -1.8)]);
  add(g, new Mesh(new TubeGeometry(spine, 24, 0.32, 8), M(C.tealD)));
  for (const t of [0.25, 0.5, 0.75]) sph(g, 0.45, C.dark, ...spine.getPointAt(t).toArray(), 0);
  const eye = new Group();
  eye.position.set(5.4, 7.2, -2);
  g.add(eye);
  sph(eye, 1.7, C.pale, 0, 0, 0, 2);
  const lid = add(eye, new Mesh(new SphereGeometry(1.82, 16, 10, 0, 2 * Math.PI, 0, Math.PI * 0.42), M(C.tealD)));
  lid.rotation.z = 0.5;
  const dir = V(1.52, -0.72, 0).normalize();
  for (const [radius, distance, paint] of [[0.95, 1.6, C.leaf2], [0.42, 1.63, C.dark]]) {
    const disc = new Mesh(new CircleGeometry(radius, 20), Bm(paint));
    disc.position.copy(dir).multiplyScalar(distance);
    disc.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
    eye.add(disc);
  }
}

function horn(g) {
  cyl(g, 0.18, 0.25, 4.5, 6, C.dark, 0, 2.25, 0);
  const bell = cyl(g, 1.5, 0.2, 2.6, 12, C.brass, -1.1, 4.8, -0.57);
  bell.rotation.set(0, -0.5, 1.15);
}

function searchlight(g) {
  cyl(g, 0.2, 0.3, 3.2, 6, C.dark, 0, 1.6, 0);
  const lamp = new Group();
  lamp.position.set(0, 3.6, 0);
  lamp.rotation.set(0.25, 0.9, 0);
  g.add(lamp);
  cyl(lamp, 1, 0.7, 1.5, 12, C.bone, 0, 0, 0).rotation.x = Math.PI / 2;
  add(lamp, new Mesh(new CircleGeometry(0.9, 16), Bm(C.win)), 0, 0, 0.77);
}

// The rack carries both representations of the command. Its cut plate hangs
// on a peg; the full-size hardware keeps its surveyed offset from that rack.
// Turning or moving the carrier takes both with it. The callout and cables
// land on the large piece of equipment and both shapes write the same index.
const hardware = {
  beholder: { build: beholder, offset: [-12.9, 0, -1.25], angle: Math.PI, point: [5.4, 7.2, -2] },
  boat: { build: boats, offset: [-2.3, -1.4, -15.85], angle: Math.PI, point: [0.2, 0.3, 0] },
  "deck-horn": { build: horn, offset: [-2.25, 0, 1.6], point: [-1.1, 4.8, -0.57] },
  "seek-light": { build: searchlight, offset: [14.55, 0, 1.4], point: [0, 3.6, 0] },
};

export default function install({ defineBody, placePart }) {
  for (const [slug, { build, offset, angle = 0, point }] of Object.entries(hardware)) {
    placePart(slug, ctx => seat(ctx, "mount"));
    defineBody(slug, {
      anchor: "hardware", fittings: { in: "hardware", out: "hardware", mount: "peg" },
      build({ frame, part, joint }) {
        const peg = new Group(), machine = new Group();
        frame.add(peg, machine);
        peg.position.set(...landmarkPegs[slug]);
        plateBody(peg, part, peg.position.y > 2.1);
        joint("peg", peg);
        machine.position.set(...offset);
        machine.rotation.y = angle;
        build(machine);
        joint("hardware", machine, V(...point));
      },
    });
  }
}
