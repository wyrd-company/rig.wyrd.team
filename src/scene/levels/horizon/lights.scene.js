import { CircleGeometry, CylinderGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { defaultPlacements } from "../../defaults.js";
import { C, V, add, box, group } from "../cabins/cast.js";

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
 * It is one mesh of flat bands, so that a rim has one line. An end that stands on
 * another piece is left open. `sides` divides by four, so that a closed end meets
 * the sides corner to corner. */
function turned(parent, outline, sides, { top = true, foot = true } = {}) {
  const bands = outline.slice(1).map(([r, y], i) => {
    const [above, from] = outline[i];
    return new CylinderGeometry(above, r, from - y, sides, 1, true).translate(0, (from + y) / 2, 0);
  });
  const end = ([r, y], up) => new CircleGeometry(r, sides).rotateX(up * -Math.PI / 2).translate(0, y, 0);
  if (top) bands.push(end(outline[0], 1));
  if (foot) bands.push(end(outline.at(-1), -1));
  return add(parent, mergeGeometries(bands), C.slate);
}

// What tells one light from another, by day and in outline. None is a logo.
// `stem` has the lengths of the stem that are seen, from the lamp down. The ink
// of a length inside the mark would come through it: at 400 m a line shows
// through 1.3 m of what stands before it. A length to -11 ends in the air.
const marks = {
  "horizon-github": {
    build: g => turned(g, [[3, -5.2], [0.5, -8], [3, -10.8]], 20),
    stem: [[-3.5, -5.2], [-10.8, -11]],
  },
  "horizon-models": {
    build: g => turned(g, [[0.4, -5], [3.4, -8], [0.4, -11]], 20),
    stem: [[-3.5, -5]],
  },
  "horizon-discord": {
    build: g => { for (const y of [-6.2, -10]) add(g, new SphereGeometry(1.8, 16, 8), C.slate, 0, y); },
    stem: [[-3.5, -4.45], [-7.95, -8.25]],
  },
  "horizon-registry": {
    build: g => { for (const y of [-5.6, -8, -10.4]) box(g, 4.4, 1.9, 4.4, C.slate, 0, y, 0); },
    stem: [[-3.5, -4.65], [-6.55, -7.05], [-8.95, -9.45]],
  },
  "horizon-r2": {
    build: g => turned(g, [[3.2, -5.8], [2.5, -10.2]], 20),
    stem: [[-3.5, -5.8], [-10.2, -11]],
  },
};
// A light nobody has given a mark yet.
const plain = { build() {}, stem: [[-3.5, -11]] };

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
      turned(cap, [[0.3, 6.6], [0.3, 5.5]], 8, { foot: false });
      const { build, stem } = marks[part.slug] ?? plain, rod = piece("stem");
      for (const [top, foot] of stem) turned(rod, [[0.35, top], [0.35, foot]], 8, { top: false, foot: foot === -11 });
      build(piece("mark"));
    },
    shadow() {},
  });
}
