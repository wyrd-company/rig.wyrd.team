import { Mesh, SphereGeometry } from "three";
import { Bm, C, V, WIRE } from "../../../proof/primitives.js";
import { defaultPlacements } from "../../defaults.js";

// Standing endpoints around the horizon. Unknown lights share the
// horizon ring by inventory order until they have a surveyed bearing.
const sites = {
  "horizon-github": [-72, 70, 354],
  "horizon-models": [360, 135, 70],
  "horizon-discord": [-330, 42, -210],
  "horizon-registry": [-205, 62, 320],
  // Keep R2 ahead of both bench lenses so its bearing can be marked at the edge.
  "horizon-r2": [-398.4, 42, -80],
};

export default function install({ include, definePlacement, defineDefault }) {
  include((p) => p.level === "horizon" && p.kind === "light");
  definePlacement("light", (ctx) => {
    const site = sites[ctx.part.slug];
    if (site) ctx.frame.position.set(...site);
    else defaultPlacements.light(ctx);
  });
  // The opaque core has the same apparent radius as the proof sprite's
  // pickable footprint (18 m square, alpha threshold 0.24).
  const radius = 9 * (1 - Math.pow(0.24, 1 / 2.8));
  defineDefault("light", {
    anchor: V(0, 0, 0),
    fittings: { line: V(0, 1.6, 0) },
    build({ frame, part }) {
      const color =
        {
          "horizon-github": WIRE.events,
          "horizon-models": WIRE["model-exchanges"],
        }[part.slug] ?? C.win;
      frame.add(new Mesh(new SphereGeometry(radius, 16, 8), Bm(color)));
    },
    shadow() {},
  });
}
