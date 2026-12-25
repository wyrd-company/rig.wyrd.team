import { CircleGeometry, CylinderGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { defaultPlacements } from "../../defaults.js";
import { C, V, add, box, cyl, group } from "../cabins/cast.js";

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

/** A turned body from its outline, a list of [radius, height] from the top down.
 * It is one mesh of flat bands, so that a rim has one line. `sides` divides by
 * four, so that the ends meet the sides corner to corner. */
function turned(parent, outline, sides) {
  const bands = outline.slice(1).map(([r, y], i) => {
    const [above, top] = outline[i];
    return new CylinderGeometry(above, r, top - y, sides, 1, true).translate(0, (top + y) / 2, 0);
  });
  const end = ([r, y], up) => new CircleGeometry(r, sides).rotateX(up * -Math.PI / 2).translate(0, y, 0);
  return add(parent, mergeGeometries([...bands, end(outline[0], 1), end(outline.at(-1), -1)]), C.slate);
}

// What tells one light from another, by day and in outline. None is a logo.
const marks = {
  "horizon-github": g => turned(g, [[3, -5.2], [0.5, -8], [3, -10.8]], 20),
  "horizon-models": g => turned(g, [[0.4, -5], [3.4, -8], [0.4, -11]], 20),
  "horizon-discord": g => { for (const y of [-6.2, -10]) add(g, new SphereGeometry(1.8, 16, 8), C.slate, 0, y); },
  "horizon-registry": g => { for (const y of [-5.6, -8, -10.4]) box(g, 4.4, 1.9, 4.4, C.slate, 0, y, 0); },
  "horizon-r2": g => turned(g, [[3.2, -5.8], [2.5, -10.2]], 20),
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
    // A lamp, with a cap over it and a mark under it. It hangs in the air.
    build({ frame, part }) {
      const piece = name => {
        const g = group(frame);
        g.name = name;
        return g;
      };
      add(piece("lamp"), new SphereGeometry(radius, 20, 10), C.win, 0, 0, 0, true);
      const cap = piece("cap");
      turned(cap, [[0.6, 5.5], [3.8, 2.9]], 20);
      cyl(cap, 0.3, 0.3, 1.2, 8, C.slate, 0, 6, 0);
      // It runs to the foot of the mark, and ends inside the one that ends level with it.
      const foot = part.slug === "horizon-models" ? -10.9 : -11;
      cyl(piece("stem"), 0.35, 0.35, -3 - foot, 8, C.slate, 0, (foot - 3) / 2, 0);
      marks[part.slug]?.(piece("mark"));
    },
    shadow() {},
  });
}
