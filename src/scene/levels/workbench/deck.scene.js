import { ExtrudeGeometry, Group, Mesh, Shape, Vector2 } from "three";
import { V, C, M, box, beam, cyl } from "../../../proof/primitives.js";
import { mountAt } from "../../fittings.js";

export function seat({ frame, carrier, part }, fitting, x = 0, y = 0, z = 0) {
  mountAt(frame, carrier, fitting, part.slug);
  frame.position.add(V(x, y, z));
}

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

// The two shorter racks fit behind the trunk and mast. Step the shelves
// up towards the back so a low camera can see both rows of tools.
export const racks = {
  "rack-plan-build-release": { x: -9.3, z: 5.5, rise: -0.3, width: 6.9, paint: C.oxide },
  "rack-agents-search-comms": { x: 0.1, z: 5.5, rise: -0.3, width: 6.9, paint: C.teal },
  "rack-evidence-publishing": { x: -8.6, z: -6.3, rise: 0.6, width: 5.3, paint: C.mustard },
  "rack-shell-data-infra": { x: -9.8, z: -0.4, rise: 0.16, width: 6.9, paint: C.slate },
  "rack-workspace-commands": { x: -0.15, z: -6.4, rise: 0, width: 4.6, paint: C.tealD },
};

function rack({ frame, part }) {
  const { paint, width, rise } = racks[part.slug];
  const end = width / 2 - 0.25;
  for (const x of [-end, end]) {
    box(frame, 0.25, 3.6 + rise, 0.25, C.dark, x, 1.8 - rise / 2, 0);
    box(frame, 0.2, 0.9 + rise, 1.4, C.dark, x - Math.sign(x) * 0.2, 0.45 - rise / 2, 0);
  }
  box(frame, width, 0.3, 0.5, paint, 0, 3.7, 0);
  box(frame, width - 0.3, 0.12, 0.12, C.dark, 0, 2.1, 0);
  box(frame, width, 0.25, 1.6, C.bone2, 0, 0.85, 0);
}

function hoist({ frame }) {
  beam(frame, V(0, 0, 0), V(0, 1.6, 0.62), 0.13, 0.13, C.oxide);
  cyl(frame, 0.3, 0.3, 0.65, 12, C.brass, 0, 1.6, 0.62).rotation.z = Math.PI / 2;
  box(frame, 0.06, 0.82, 0.06, C.dark, 0, 1.2, 0.92);
}

export default function install({ include, defineBody, defineDefault, placePart, definePlacement }) {
  include(p => p.level === "03");
  defineBody("bench-deck", {
    anchor: V(-3, -0.22, 7.5),
    fittings: { in: V(-4, -0.5, 0), out: V(-4, 0, 0), mount: V(), collector: V(0, 0, 4), "mast-foot": V(2.2, 0, 0) },
    build: deck,
  });
  placePart("bench-deck", ctx => seat(ctx, "mount", 0, 12.6, 0));

  const shelf = {
    anchor: V(0, 3.7, 0), fittings: { rail: V(0, 3.7, 0), mount: V() },
    build: rack, shadow: rack,
  };
  defineDefault("rack", shelf);
  // Lead out from the exposed end rather than across the shelf behind it.
  for (const [slug, side] of [["rack-plan-build-release", -1], ["rack-shell-data-infra", -1], ["rack-agents-search-comms", 1]]) {
    const end = racks[slug].width / 2 - 0.18;
    defineBody(slug, { ...shelf, anchor: V(side * end, 3.7, 0) });
  }
  definePlacement("rack", ctx => {
    const { x, z, rise } = racks[ctx.part.slug];
    seat(ctx, "mount", x, rise, z);
  });
  defineDefault("hoist", {
    anchor: V(0, 1.6, 0.62), fittings: { mount: V(0, 0.79, 0.92) },
    build: hoist, shadow: hoist,
  });
  definePlacement("hoist", ctx => seat(ctx, "mount", [-12.5, -9.2, -3.9, 0.7][ctx.index], 0, 6.9));
}
