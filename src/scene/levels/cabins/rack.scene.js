import { V } from "../../../proof/primitives.js";
import { surveyed } from "../../fittings.js";
import { bankFittings, cabins, overlay, scaffold } from "./rack.js";
import { crane, hook, hoist, stencil, tree } from "./landmarks.js";
import { pin, roofCorners, rope, seat, structure } from "./fittings.js";

export default function install({ include, defineBody, placePart }) {
  const fixed = {
    "overlay-deck": [overlay, V(0, 0.11, -6.95), surveyed(0, 22, 0), { mount: V(0, 0, 0) }],
    "cabin-rack": [scaffold, V(4.7, 10, -6.4), seat("mount"), { mount: V(0, 0, 0) }],
    cabin: [cabins, V(1.3, 10.5, -6.29), seat("mount"), {
      ...bankFittings, mount: pin("new-cabin", "mount"), "key-rail": pin("group-setup-access", "seats"), collector: pin("otel-collector", "out"),
    }],
    "toha-template": [stencil, V(0, 0, -0.07), seat("stencil")],
    wyrwood: [tree, V(-5.3, 24.4, 0.5), surveyed(1, 10.6, 0), { in: V(0, 3.25, 0), out: V(-4.8, 20.4, -0.3) }],
  };
  // Use one seat in each quadrant of the hook block's underside. The cabin
  // hangs a quarter turn from the crane, with roof +X toward crane -Z.
  const hookSeats = Object.fromEntries(roofCorners.map(([x, z], i) => [
    "sling" + i, hook.clone().add(V(Math.sign(z) * 0.24, -0.4, -Math.sign(x) * 0.24)),
  ]));
  const slings = Object.fromEntries(roofCorners.map((_, i) => [
    "sling" + i, [pin("menagerie-crane", "sling" + i), pin("cabin-shell", "sling" + i)],
  ]));
  const derrick = structure(ctx => {
    crane(ctx);
    for (const name of Object.keys(slings)) rope(ctx, name, 0.012);
  }, V(0.8, 13.6, -0.8), {
    in: V(0, 25.98, -1.39), out: V(0, 25.98, -1.39), mount: V(hoist.x, 7.5, hoist.z),
    ...hookSeats, hook: hook.clone().add(V(0, -0.4, 0)),
    "fairlead-in": V(-0.14, 31.48, 0.21), "fairlead-out": V(-0.2, 31.38, -0.16), stencil: V(0, 5.5, -0.95),
  });
  defineBody("menagerie-crane", { ...derrick, spans: slings });
  placePart("menagerie-crane", surveyed(-13, 22, -5.6));
  include(p => p.slug === "menagerie-crane" || Object.hasOwn(fixed, p.slug));
  for (const [slug, [build, anchor, placement, fittings]] of Object.entries(fixed)) {
    defineBody(slug, structure(build, anchor, fittings));
    placePart(slug, placement);
  }
}
