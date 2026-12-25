// PostgreSQL, on leg 03: a tank that stands level on a girder that slopes.
// design/briefs/finish-legs-and-keel.md, "PostgreSQL", has the figures. Heights
// are above the pod's origin, 5 cm over the girder.
import { Group } from "three";
import { bolts } from "../../shapes.js";
import { C, V, box, cyl, group, prism } from "../cabins/cast.js";
import { round, spun } from "./castings.js";

const PLATE = [1.05, 1.25], TOP = 4.02, HIGH = 0.82;
const middles = [1.66, 2.635, 3.61];
const SIDES = 44;

/** Two wedges that take up the girder's slope, level on top. */
function cheeks(parent, slope) {
  const reach = 1.8 * Math.cos(slope), girder = z => (z * Math.sin(slope) - 0.05) / Math.cos(slope);
  for (const x of [-0.8, 0.8]) {
    const cheek = group(parent, x + 0.1, 0, 0);
    // Its outline is drawn along the girder and pushed across it.
    cheek.rotation.y = -Math.PI / 2;
    prism(cheek, [[-reach, girder(-reach)], [reach, girder(reach)], [reach, PLATE[0]], [-reach, PLATE[0]]], 0.2, C.dark, 0, 0, 0);
  }
}

export const tank = {
  anchor: V(0, 2.1, 0),
  fittings: { in: V(0, 3.3, 0), out: V(0, 3.3, 0.15) },
  build({ frame }) {
    const cradle = group(frame), body = group(frame);
    cradle.name = "cradle";
    body.name = "tank";
    cheeks(cradle, frame.rotation.x);
    spun(body, [[0, PLATE[0]], [2.25, PLATE[0]], [2.25, PLATE[1]], [0, PLATE[1]]], C.dark, SIDES);
    for (const [i, middle] of middles.entries()) {
      const low = middle - HIGH / 2, high = middle + HIGH / 2;
      // Each lip slopes back to the wall, so that its rim is the only line on it.
      const outline = [[2.03, low], [2.03, low + 0.08], [2, low + 0.12], [2, high - 0.12], [2.03, high - 0.08], [2.03, high], [0, high]];
      // The lowest stands on the plate, and the others show their undersides.
      spun(body, i ? [[0, low], ...outline] : outline, i % 2 ? C.bone : C.teal, SIDES);
      if (i < 2) spun(body, [[1.75, high], [1.75, high + 0.155]], C.dark, SIDES);
    }
    for (let i = 0; i < 4; i++) {
      const corner = group(body);
      corner.rotation.y = (i + 0.5) * Math.PI / 2;
      cyl(corner, 0.07, 0.07, 3.96 - PLATE[1], 8, C.dark, 2.12, (3.96 + PLATE[1]) / 2, 0);
      box(corner, 0.26, 0.06, 0.2, C.dark, 2.11, 3.99, 0);
      cyl(corner, 0.07, 0.07, 0.04, 6, C.brass, 2.12, 4.04, 0).userData.flats = true;
    }
    // The ladder is on the side that the leg's own view is taken from.
    for (const z of [-0.275, 0.275]) box(body, 0.07, TOP - PLATE[1], 0.07, C.dark, 2.15, (TOP + PLATE[1]) / 2, z);
    for (let i = 0; i < 7; i++) box(body, 0.05, 0.05, 0.5, C.dark, 2.15, PLATE[1] + 0.3 + 0.37 * i, 0);
    spun(body, [[0.6, TOP], [0.6, TOP + 0.28], [0, TOP + 0.28]], C.dark, 24);
    bolts(body, round(8, 0.46, TOP + 0.28), 0.12, C.brass, [0, 1, 0], { laid: true });
    const valve = group(body, 1.05, TOP, 0.62);
    spun(valve, [[0.1, 0], [0.1, 0.18], [0.19, 0.18], [0.19, 0.28], [0, 0.28]], C.brass, 12);
  },
  shadow() {
    const g = new Group();
    cyl(g, 2.1, 2.1, TOP - PLATE[0], 24, C.dark, 0, (TOP + PLATE[0]) / 2, 0);
    cyl(g, 0.6, 0.6, 0.3, 12, C.dark, 0, TOP + 0.13, 0);
    for (const x of [-0.8, 0.8]) box(g, 0.2, 1.5, 3, C.dark, x, 0.4, 0);
    return [g];
  },
};
