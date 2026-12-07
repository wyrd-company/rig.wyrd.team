import { Group, Vector3 } from "three";
import { C, box, cyl, glow } from "../proof/primitives.js";
import { mountAt } from "./fittings.js";
import { buildPodHousing } from "../proof/leg.js";

const v = (x, y, z) => new Vector3(x, y, z);

// The vocabulary shared by bodies, placement rules and route authors. All
// coordinates below are relative to the placement origin, in metres (+Y up).
export const fittingNames = {
  leg: ["hip", "thigh", "knee", "foot"],
  pod: ["in", "out"],
  landmark: ["in", "out", "mount"],
  structure: ["in", "out", "mount", "collector"],
  group: ["in", "out", "mount"],
  module: ["in", "out"],
  crate: ["mount"],
  key: ["mount"],
  hoist: ["mount"],
  rack: ["rail", "mount"],
  tool: ["in", "out", "mount"],
  extension: ["mount"],
  landing: ["mount"],
  lantern: ["line"],
  pennant: ["line"],
  light: ["line"],
};

// Width, height, depth and the proof's paint token for each unfinished body.
const housings = {
  leg: [2.4, 18, 2.8, C.bone],
  pod: [2.3, 1.9, 2.3, C.bone],
  landmark: [2, 2.5, 2, C.teal],
  structure: [6, 0.8, 4, C.bone],
  group: [3, 1.2, 2, C.tealD],
  module: [0.8, 1.2, 0.7, C.slate],
  crate: [1.6, 1, 1.2, C.wood],
  key: [0.16, 0.5, 0.12, C.brass],
  hoist: [0.6, 1.8, 0.6, C.oxide],
  rack: [5, 1.8, 1, C.tealD],
  tool: [0.5, 0.7, 0.35, C.bone],
  extension: [0.22, 0.32, 0.2, C.brass],
  landing: [2.2, 0.25, 1.4, C.wood],
  lantern: [0.4, 0.65, 0.4, C.mustard],
  pennant: [1.1, 0.6, 0.06, C.oxide],
  light: [1.6, 1.6, 1.6, C.win],
};

function defaultBody(kind) {
  const [w, h, d, paint] = housings[kind];
  const points = {
    in: v(-w / 2, h / 2, 0),
    out: v(w / 2, h / 2, 0),
    mount: v(0, h, 0),
    hip: v(0, 0, 0),
    thigh: v(0, -h * 0.2, 0),
    knee: v(0, -h * 0.65, 0),
    foot: v(0, -h, 0),
    rail: v(0, h * 0.8, d / 2),
    line: v(0, h, 0),
    collector: v(0, h, d / 3),
  };
  const centreY = kind === "leg" ? -h / 2 : h / 2;
  const solid = () => {
    const g = new Group();
    box(g, w, h, d, paint, 0, centreY, 0);
    return g.children.slice();
  };
  return {
    anchor: v(0, centreY, -d / 2),
    fittings: Object.fromEntries(
      fittingNames[kind].map((name) => [name, points[name]]),
    ),
    shadow: solid,
    build({ frame }) {
      if (kind === "pod") buildPodHousing(frame, "box", paint, 1, 1);
      else if (kind === "lantern" || kind === "light") {
        cyl(frame, w / 2, w / 2, h, 8, paint, 0, h / 2, 0);
        glow(frame, w, h * 0.6, C.win, 0, h / 2, -d / 2, Math.PI);
      } else return solid();
    },
  };
}

export const defaultBodies = Object.fromEntries(
  Object.keys(housings).map((k) => [k, defaultBody(k)]),
);

function rows(spacing, columns, depth, fitting = "mount") {
  return ({ frame, part, carrier, index, count }) => {
    if (carrier) mountAt(frame, carrier, fitting, part.slug);
    frame.position.x +=
      ((index % columns) - (Math.min(columns, count) - 1) / 2) * spacing;
    frame.position.z += Math.floor(index / columns) * depth;
  };
}

function ring(radius, y) {
  return ({ frame, index, count }) => {
    const angle = (2 * Math.PI * index) / count;
    frame.position.set(radius * Math.cos(angle), y, radius * Math.sin(angle));
    frame.rotation.y = -angle;
  };
}

export const defaultPlacements = {
  leg: ring(18, 0),
  light: ring(350, 65),
  pod: rows(2.8, 2, 3.3, "thigh"),
  landmark: rows(3, 3, 3),
  structure: rows(6.5, 3, 4.5),
  group: rows(3.2, 3, 2.2),
  module: rows(1, 4, 0.9),
  crate: rows(1.8, 4, 1.4),
  key: rows(0.32, 3, 0.3),
  hoist: rows(2, 4, 1),
  rack: rows(5.5, 3, 2.4),
  tool: rows(0.65, 8, 0.7, "rail"),
  extension: rows(0.27, 3, 0.25),
  landing: ({ frame, index }) =>
    frame.position.set(Math.cos(index) * 2, 1 + 5 * index, Math.sin(index) * 2),
  lantern: ({ frame, index }) =>
    frame.position.set(
      Math.floor(index / 5) * 0.7,
      -0.8 * (1 + (index % 5)),
      0,
    ),
  pennant: ({ frame, index }) => frame.position.set(0, -0.75 * index, 0),
};
