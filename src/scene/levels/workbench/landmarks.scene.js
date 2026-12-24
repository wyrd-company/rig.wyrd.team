import { CatmullRomCurve3, CircleGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry, TubeGeometry } from "three";
import { V, C, M, Bm, add, box, cyl, sph, beam } from "../../../proof/primitives.js";
import { seat } from "./deck.scene.js";
import { plateBody } from "./tools.scene.js";
import { landmarkPeg } from "./pegs.js";

function boats(g) {
  for (const x of [-4.6, 0, 4.6]) {
    const hull = add(g, new Mesh(new CylinderGeometry(0.85, 0.85, 3.4, 8, 1, false, 0, Math.PI), M(C.oxide)), x, 0, 0);
    hull.rotation.set(Math.PI, 0, Math.PI / 2);
    box(g, 3.4, 0.12, 1.7, C.pale, x, 0.02, 0);
    box(g, 1.2, 0.5, 1, C.pale, x + 0.2, 0.3, 0);
    for (const dx of [-1.3, 1.3]) {
      const foot = V(x + dx, 1.4, -3.9), elbow = V(x + dx, 2.85, -3.9);
      const tip = V(x + dx, 2.68, 0);
      box(g, 0.32, 0.16, 0.32, C.oxide, foot.x, 1.48, foot.z);
      beam(g, foot, elbow, 0.14, 0.14, C.dark);
      beam(g, foot.clone().add(V(0, 1.05, 0)), elbow.clone().lerp(tip, 0.46), 0.11, 0.11, C.dark);
      beam(g, elbow, tip, 0.14, 0.14, C.dark);
      beam(g, tip, V(x + dx, 0.08, 0), 0.05, 0.05, C.dark);
    }
  }
}

function beholder(g, joint) {
  // The bracket seats on the vertical edge below the continuous handrail.
  const bracket = box(g, 2.5, 0.26, 1.6, C.tealD, -0.05, -0.28, 0);
  joint("bracket", bracket);
  for (const z of [-0.18, 0.62])
    beam(g, V(-1.1, -0.65, z), V(1, -0.3, z), 0.16, 0.16, C.dark);
  joint("platform", box(g, 2.1, 0.15, 1.9, C.oxide, 0, -0.075, 0));
  joint("base", cyl(g, 0.55, 0.72, 0.45, 12, C.dark, 0, 0.225, 0));
  cyl(g, 0.4, 0.55, 0.28, 12, C.brass, 0, 0.59, 0);
  const spine = new CatmullRomCurve3([V(0, 0.6, 0), V(0.4, 3, 0), V(2.4, 5.25, -0.35), V(3.8, 6.4, -0.45)]);
  add(g, new Mesh(new TubeGeometry(spine, 24, 0.32, 8), M(C.tealD)));
  for (const t of [0.25, 0.5, 0.75]) sph(g, 0.45, C.dark, ...spine.getPointAt(t).toArray(), 0);
  const eye = new Group();
  eye.position.set(3.8, 7.2, 0);
  eye.quaternion.setFromUnitVectors(V(0, 0, 1), V(-0.85, -0.59, 1).normalize());
  g.add(eye);
  sph(eye, 1.7, C.pale, 0, 0, 0, 2);
  add(eye, new Mesh(new SphereGeometry(1.82, 20, 10, 0, 2 * Math.PI, 0, Math.PI * 0.4), M(C.tealD)));
  cyl(eye, 1.2, 1.2, 0.4, 32, C.dark, 0, 0, 1.43).rotation.x = Math.PI / 2;
  add(eye, new Mesh(new TorusGeometry(1.06, 0.15, 8, 32), M(C.brass)), 0, 0, 1.64);
  for (const [radius, distance, paint] of [[0.94, 1.71, C.leaf2], [0.45, 1.73, C.dark]])
    add(eye, new Mesh(new CircleGeometry(radius, 32), Bm(paint)), 0, 0, distance);
  for (let i = 0; i < 24; i++) {
    const angle = Math.PI * i / 12, x = Math.sin(angle), y = Math.cos(angle);
    if (i % 4 === 0)
      cyl(eye, 0.1, 0.1, 0.12, 6, C.dark, x * 1.06, y * 1.06, 1.8).rotation.x = Math.PI / 2;
    else
      box(eye, 0.045, 0.15, 0.04, C.bone, x * 0.8, y * 0.8, 1.74).rotation.z = -angle;
  }
}

function horn(g) {
  cyl(g, 0.18, 0.25, 4.5, 6, C.dark, 0, 2.25, 0);
  // The flared lip passes the registry supply when the levels separate.
  const bell = cyl(g, 1.5, 0.2, 2.05, 12, C.brass, -0.86, 4.8, -0.46);
  bell.rotation.set(0, -0.5, 1.15);
}

function searchlight(g) {
  cyl(g, 0.2, 0.3, 3.2, 6, C.dark, 0, 1.6, 0);
  const lamp = new Group();
  lamp.position.set(0, 3.6, 0);
  lamp.rotation.set(0.25, 0.45, 0);
  g.add(lamp);
  cyl(lamp, 1, 0.7, 1.5, 12, C.bone, 0, 0, 0).rotation.x = Math.PI / 2;
  add(lamp, new Mesh(new CircleGeometry(0.9, 16), Bm(C.win)), 0, 0, 0.77);
}

// Seat the plate on the rack, but survey the hardware from the deck.
const hardware = {
  beholder: { build: beholder, offset: [6.8, 0, -7.15], point: [3.8, 7.2, 0] },
  boat: { build: boats, offset: [-1.6, -1.4, 10.85], point: [0.2, 0.3, 0] },
  "deck-horn": { build: horn, offset: [-12.9, 0, -2.7], point: [-0.86, 4.8, -0.46] },
  "seek-light": { build: searchlight, offset: [3.3, 0, -2.75], point: [0, 3.6, 0] },
};

export default function install({ defineBody, placePart }) {
  for (const [slug, { build, offset, point }] of Object.entries(hardware)) {
    placePart(slug, ctx => {
      seat(ctx, "mount");
      ctx.frame.userData.peg = landmarkPeg(ctx);
    });
    defineBody(slug, {
      fixedTo: "bench-deck",
      anchor: "hardware", fittings: { in: "hardware", out: "hardware", mount: "peg" },
      build({ frame, part, joint }) {
        const peg = new Group(), machine = new Group();
        frame.add(peg, machine);
        peg.position.set(...frame.userData.peg);
        plateBody(peg, part, peg.position.y > 2.1);
        joint("peg", peg);
        // Undo the rack's local transform, keeping the deck's lift.
        frame.parent.updateMatrix();
        machine.position.set(...offset);
        machine.applyMatrix4(frame.parent.matrix.clone().invert());
        build(machine, joint);
        joint("hardware", machine, V(...point));
      },
    });
  }
}
