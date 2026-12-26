import { CylinderGeometry, ExtrudeGeometry, PlaneGeometry, Shape, TorusGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bolts } from "../../shapes.js";
import { V, C, add, box, flat, group } from "../cabins/cast.js";
import { seat } from "./seat.js";

// The cameras read where each rack stands from here.
export { racks } from "./racks.scene.js";

// The lower plate projects 20 cm beyond the walking surface, including
// round the return beside the crane.
function perimeter(lip) {
  return [
    [-11.55 - lip, -7.5 - lip], [5.5 + lip, -7.5 - lip], [5.5 + lip, 7.5 + lip],
    [-13.5 - lip, 7.5 + lip], [-13.5 - lip, -4.15 - lip], [-11.55 - lip, -4.15 - lip],
  ];
}

/** The middles of the two lift-out hatches, each a metre square and level with the deck. */
export const hatches = [[-4.6, 5.2], [4.2, 3.2]];

/** The seams between the deck's panels, as middle and size. Neither hatch lies across one. */
const seams = [
  ...[-10.6, -7.2, -3.8, -0.4, 3].map(x => [x, 0, 0.05, 15]),
  ...[-1.8, 1.2, 4.2].map(z => [-4, z, 19, 0.05]), [-3.025, -4.8, 17.05, 0.05],
];

function lay(parent, strips, paint) {
  flat(add(parent, mergeGeometries(strips.map(([x, z, w, d]) =>
    new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.01, z))), paint));
}

function plate(parent, lip, depth, top, paint) {
  const shape = new Shape(perimeter(lip).map(([x, z]) => new Vector2(x, z)));
  const skin = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  return add(parent, skin.rotateX(Math.PI / 2), paint, 0, top, 0);
}

/** The six sides of the rail, each in a group that runs along its +z from one corner
 * to the next, with the deck on its -x side. */
function railSides(parent) {
  const corners = perimeter(0).map(([x, z]) => V(x, 0, z));
  return corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length], length = a.distanceTo(b), run = group(parent, ...a.toArray());
    run.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    const count = Math.round(length / 2.4);
    return { run, length, posts: Array.from({ length: count }, (_, j) => j * length / count) };
  });
}

function deck({ frame, joint }) {
  joint("deck", plate(frame, 0, 0.5, 0, C.bone));
  plate(frame, 0.2, 0.3, -0.45, C.oxide);
  lay(frame, seams, C.dark);
  for (const [x, z] of hatches) {
    lay(frame, [-0.5, 0.5].flatMap(d => [[x, z + d, 1.05, 0.05], [x + d, z, 0.05, 0.95]]), C.dark);
    bolts(frame, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * 0.38, 0, z + b * 0.38]), 0.1, C.slate, [0, 1, 0], { laid: true });
    // The handle lies in the deck, so it can be walked over.
    add(frame, new TorusGeometry(0.105, 0.02, 5, 14), C.dark, x, 0.01, z).rotation.x = Math.PI / 2;
  }

  const rail = group(frame);
  joint("rail", rail);
  for (const { run, length, posts } of railSides(rail)) {
    for (const z of posts) {
      box(run, 0.1, 0.865, 0.1, C.dark, 0, 0.5075, z);
      // The foot clasps the deck's edge, and the cap holds the bar.
      box(run, 0.14, 0.18, 0.14, C.dark, 0, -0.01, z);
      box(run, 0.14, 0.13, 0.14, C.dark, 0, 1, z);
    }
    add(run, new CylinderGeometry(0.045, 0.045, length, 8, 1, true).rotateX(Math.PI / 2), C.dark, 0, 1, length / 2);
    box(run, 0.03, 0.17, length - 0.1, C.dark, -0.035, 0.055, length / 2);
  }
}

/** The same outline, with plain bars for the rail and nothing laid on the deck. */
function deckShadow({ frame }) {
  plate(frame, 0, 0.5, 0, C.bone);
  plate(frame, 0.2, 0.3, -0.45, C.oxide);
  for (const { run, length, posts } of railSides(frame)) {
    for (const z of posts) box(run, 0.12, 1.1, 0.12, C.dark, 0, 0.5, z);
    box(run, 0.08, 0.08, length, C.dark, 0, 1, length / 2);
    box(run, 0.03, 0.17, length - 0.1, C.dark, -0.035, 0.055, length / 2);
  }
}

export default function install({ include, defineBody, placePart }) {
  include(p => p.level === "03");
  defineBody("bench-deck", {
    anchor: V(-3, -0.22, 7.5),
    fittings: { in: V(-4, -0.5, 0), out: V(-4, 0, 0), mount: V(), collector: V(0, 0, 4), "mast-foot": V(2.2, 0, 0) },
    build: deck, shadow: deckShadow,
  });
  placePart("bench-deck", ctx => seat(ctx, "mount", 0, 12.6, 0));
}
