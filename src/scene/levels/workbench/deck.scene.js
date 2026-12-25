import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { V, C, M, box, beam } from "../../../proof/primitives.js";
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

function deck({ frame, joint }) {
  function plate(lip, depth, top, paint) {
    const shape = new Shape(perimeter(lip).map(([x, z]) => new Vector2(x, z)));
    const skin = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    skin.rotateX(Math.PI / 2);
    const slab = new Mesh(skin, M(paint));
    slab.position.y = top;
    frame.add(slab);
    return slab;
  }
  joint("deck", plate(0, 0.5, 0, C.bone));
  plate(0.2, 0.3, -0.45, C.oxide);
  const rail = new Group();
  frame.add(rail);
  joint("rail", rail);
  const corners = perimeter(0).map(([x, z]) => V(x, 0, z));
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length];
    const posts = Math.round(a.distanceTo(b) / 2.4);
    for (let j = 0; j < posts; j++) {
      const p = a.clone().lerp(b, j / posts);
      box(rail, 0.1, 1, 0.1, C.dark, p.x, 0.5, p.z);
    }
    beam(rail, a.clone().setY(1), b.clone().setY(1), 0.09, 0.09, C.dark);
  }
}

export default function install({ include, defineBody, placePart }) {
  include(p => p.level === "03");
  defineBody("bench-deck", {
    anchor: V(-3, -0.22, 7.5),
    fittings: { in: V(-4, -0.5, 0), out: V(-4, 0, 0), mount: V(), collector: V(0, 0, 4), "mast-foot": V(2.2, 0, 0) },
    build: deck,
  });
  placePart("bench-deck", ctx => seat(ctx, "mount", 0, 12.6, 0));
}
