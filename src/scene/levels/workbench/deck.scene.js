import { V, C, box, beam, cyl } from "../../../proof/primitives.js";
import { mountAt, surveyed } from "../../fittings.js";

export function seat({ frame, carrier, part }, fitting, x = 0, y = 0, z = 0) {
  mountAt(frame, carrier, fitting, part.slug);
  frame.position.add(V(x, y, z));
}

function deck({ frame }) {
  box(frame, 19, 0.5, 15, C.bone, -4, -0.25, 0);
  box(frame, 19.4, 0.3, 15.4, C.oxide, -4, -0.6, 0);
  const corners = [V(-13.5, 0, -7.5), V(5.5, 0, -7.5), V(5.5, 0, 7.5), V(-13.5, 0, 7.5)];
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length];
    const posts = Math.round(a.distanceTo(b) / 2.4);
    for (let j = 0; j < posts; j++) {
      const p = a.clone().lerp(b, j / posts);
      box(frame, 0.1, 1, 0.1, C.dark, p.x, 0.5, p.z);
    }
    beam(frame, a.clone().setY(1), b.clone().setY(1), 0.09, 0.09, C.dark);
  }
}

// Leave the feet and the shelf of each frame inside the proof's perimeter rail.
const racks = {
  "rack-plan-build-release": [-7.7, -6.45, C.oxide, Math.PI],
  "rack-agents-search-comms": [-9.95, 4.6, C.teal, 0],
  "rack-evidence-publishing": [1.5, 4.6, C.mustard, 0],
  "rack-shell-data-infra": [1.5, -4.6, C.slate, 0],
  "rack-workspace-commands": [-5, 0.5, C.tealD, Math.PI],
};

function rack({ frame, part }) {
  const paint = racks[part.slug]?.[2] ?? C.tealD;
  for (const x of [-3.2, 3.2]) {
    box(frame, 0.25, 3.6, 0.25, C.dark, x, 1.8, 0);
    box(frame, 0.2, 0.9, 1.4, C.dark, x * 3 / 3.2, 0.45, 0);
  }
  box(frame, 6.9, 0.3, 0.5, paint, 0, 3.7, 0);
  box(frame, 6.6, 0.12, 0.12, C.dark, 0, 2.1, 0);
  box(frame, 6.9, 0.25, 1.6, C.bone2, 0, 0.9, 0);
}

function hoist({ frame }) {
  beam(frame, V(0, 0, 0), V(0, 1.6, 0.62), 0.13, 0.13, C.oxide);
  cyl(frame, 0.3, 0.3, 0.65, 12, C.brass, 0, 1.6, 0.62).rotation.z = Math.PI / 2;
  box(frame, 0.06, 0.82, 0.06, C.dark, 0, 1.2, 0.92);
}

export default function install({ include, defineBody, defineDefault, placePart, definePlacement, placeUntilCarried }) {
  include(p => p.level === "03" && (p.slug === "bench-deck" || p.kind === "rack" || p.kind === "hoist"));
  defineBody("bench-deck", {
    anchor: V(-3, -0.12, -7.3),
    fittings: { in: V(-4, -0.5, 0), out: V(-4, 0, 0), mount: V(), collector: V(0, 0, 4), "mast-foot": V(2.2, 0, 0) },
    build: deck,
  });
  placePart("bench-deck", ctx => seat(ctx, "mount", 0, 12.6, 0));
  placeUntilCarried("bench-deck", surveyed(0, 34.6, 0));

  defineDefault("rack", {
    anchor: V(0, 3.7, 0), fittings: { rail: V(0, 3.7, 0), mount: V() },
    build: rack, shadow: rack,
  });
  definePlacement("rack", ctx => {
    const [x, z, , angle] = racks[ctx.part.slug] ?? [-5, -2.3, C.tealD, 0];
    seat(ctx, "mount", x, 0, z);
    ctx.frame.rotation.y = angle;
  });
  defineDefault("hoist", {
    anchor: V(0, 1.6, 0.62), fittings: { mount: V(0, 0.79, 0.92) },
    build: hoist, shadow: hoist,
  });
  definePlacement("hoist", ctx => seat(ctx, "mount", -12.8 + 16.8 * ctx.index / Math.max(1, ctx.count - 1), 0, 7));
}
