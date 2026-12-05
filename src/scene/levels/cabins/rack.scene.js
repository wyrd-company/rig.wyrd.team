import { V } from "../../../proof/primitives.js";
import { surveyed, mountAt } from "../../fittings.js";
import { cabins, overlay, scaffold } from "./rack.js";
import { crane, hook, hoist, stencil, tree } from "./landmarks.js";

export const pin = (at, fitting) => ({ at, fitting });
export const seat = (name) => ({ frame, carrier, part }) => mountAt(frame, carrier, name, part.slug);

export function structure(build, anchor, fittings = {}) {
  return { build, anchor, fittings: { in: anchor, out: anchor, mount: anchor, collector: anchor, ...fittings } };
}

export default function install({ include, defineBody, placePart }) {
  const fixed = {
    "overlay-deck": [overlay, V(10, 0.1, -5.7), surveyed(0, 22, 0), { mount: V(0, 0, 0) }],
    "cabin-rack": [scaffold, V(4.7, 10, -6.4), seat("mount"), { mount: V(0, 0, 0) }],
    cabin: [cabins, V(1.3, 10.5, -6.29), seat("mount"), {
      mount: pin("new-cabin", "mount"), collector: pin("otel-collector", "out"),
    }],
    "menagerie-crane": [crane, V(0, 25.4, -1.4), surveyed(-13, 22, -5.6), {
      mount: V(hoist.x, 7.5, hoist.z), hook, stencil: V(0, 5.5, -0.95),
    }],
    "toha-template": [stencil, V(0, 0, -0.07), seat("stencil")],
    wyrwood: [tree, V(-10.5, 40.6, 1), surveyed(1, 10.6, 0), { in: V(0, 3.25, 0), out: V(-4.8, 20.4, -0.3) }],
  };
  include(p => Object.hasOwn(fixed, p.slug));
  for (const [slug, [build, anchor, placement, fittings]] of Object.entries(fixed)) {
    defineBody(slug, structure(build, anchor, fittings));
    placePart(slug, placement);
  }
}
