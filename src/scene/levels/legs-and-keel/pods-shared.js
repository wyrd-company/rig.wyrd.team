// The seven services on leg 02. Its camera looks down on them from +x, and the
// legs stop sees them from +z.
import { CircleGeometry, PlaneGeometry } from "three";
import { beam } from "../../../proof/primitives.js";
import { bolts } from "../../shapes.js";
import { C, V, add, box, cyl, flat, glow, group, turned } from "../cabins/cast.js";
import { round, spun, taper } from "./castings.js";
import { PLATE, door, housing, pane, quiet, side, vent } from "./housing.js";

/** The lower housing that a pod's head stands on, which has a door and a vent. */
function pedestal(g, w, top, paint) {
  box(g, w - 0.24, 0.3, w - 0.24, C.dark, 0, PLATE + 0.12, 0);
  box(g, w, top - 0.25, w, paint, 0, (top + 0.25) / 2, 0);
  door(side(g, "x", w / 2), 0.62, 0.6 * top, paint, -0.3, 0.6 * top);
  vent(side(g, "x", w / 2), 0.62, 0.3 * top, 0.46, 0.6 * top);
}

/** A banded drum in a cradle, its axis along the leg. */
export function nats(g) {
  const y = 1.3, r = 1.2, sides = 36;
  const drum = group(g, 0, y, 0);
  drum.rotation.x = Math.PI / 2;
  // The dished ends reach where the flat ones did.
  spun(drum, [[r, -1.3], [r, 1.3]], C.oxide, sides);
  for (const end of [-1, 1]) {
    const dish = group(drum);
    if (end < 0) dish.rotation.x = Math.PI;
    spun(dish, [[r, 1.3], [0.72, 1.6], [0, 1.6]], C.oxideD, sides);
    for (const x of [-0.85, 0.85]) box(g, 0.42, 0.36, 0.34, C.dark, x, PLATE + 0.15, end * 0.5);
  }
  for (const end of [-1, 0, 1]) {
    // An end band covers the seam between the drum and its dished end, and goes
    // down to where that slopes away.
    const z = 1.16 * end, inner = r - (end ? 0.03 : 0.01);
    spun(drum, [[inner, z - 0.15], [1.3, z - 0.15], [1.3, z + 0.15], [inner, z + 0.15]], C.dark, sides);
    // The band's two ends meet in a lug.
    box(g, 0.42, 0.24, 0.26, C.brass, 0, y + 1.38, z);
    bolts(g, [[0.21, y + 1.42, z]], 0.13, C.dark, [1, 0, 0], { laid: true });
  }
  // The manhole is in the end away from the hip.
  const hole = group(g, 0, y, 1.55);
  hole.rotation.x = Math.PI / 2;
  spun(hole, [[0.5, -0.12], [0.5, 0.1], [0, 0.1]], C.dark, 24);
  spun(hole, [[0.3, 0.07], [0.3, 0.16], [0, 0.16]], C.brass, 16);
  bolts(hole, round(6, 0.4, 0.1), 0.1, C.brass, [0, 1, 0], { laid: true });
  // Where the events wire leaves, at 2 o'clock between two bands.
  const nozzle = group(g, 0.6, y + 0.8, -0.4);
  nozzle.rotation.z = -Math.atan2(0.6, 0.8);
  spun(nozzle, [[0.16, 0.1], [0.16, 0.42], [0.25, 0.42], [0.25, 0.52], [0, 0.52]], C.brass, 16);
}

/** A dish with its feed horn, turned out from the leg. */
export function trowelPod(g, facing) {
  pedestal(g, 1.9, 1.3, C.bone);
  pane(side(g, "z", 0.95), 0.8, 0.35, 0, 0.7);
  box(g, 0.6, 0.14, 0.6, C.dark, 0, 1.35, 0);
  // The events wire ends on the post.
  cyl(g, 0.12, 0.12, 1.6, 10, C.dark, 0, 2, 0);
  const head = group(g, 0, 2.9, 0), sides = 37;
  head.rotation.z = -0.9 * facing;
  const bowl = [[0, -0.2], [0.35, -0.16], [0.68, -0.05], [0.96, 0.11], [1.16, 0.27]];
  turned(head, bowl.toReversed(), C.pale, 0, 0, 0, sides);
  // The back is seen against the sky, so its curve is in five.
  turned(head, [[0, -0.3], [0.28, -0.275], [0.55, -0.205], [0.79, -0.1], [1.01, 0.04], [1.2, 0.2]], C.bone2, 0, 0, 0, sides);
  spun(head, [[1.2, 0.2], [1.2, 0.3], [1.13, 0.3]], C.bone2, sides);
  const horn = 0.95;
  for (let i = 0; i < 3; i++) {
    const a = (i + 0.5) * 2 * Math.PI / 3;
    flat(beam(head, V(1.16 * Math.cos(a), 0.26, 1.16 * Math.sin(a)), V(0.1 * Math.cos(a), horn, 0.1 * Math.sin(a)), 0.07, 0.07, C.dark));
  }
  spun(head, [[0.14, horn - 0.22], [0.08, horn + 0.14], [0, horn + 0.14]], C.brass, 10);
  spun(head, [[0, horn - 0.2], [0.13, horn - 0.2]], C.dark, 10);
  // The yoke that turns it, on the post.
  box(head, 0.26, 0.16, 0.5, C.dark, 0, -0.3, 0);
}

/** Two trumpets back to back along the leg: what is said in both directions. */
export function deckPod(g) {
  pedestal(g, 1.71, 1.17, C.slate);
  pane(side(g, "z", 0.855), 0.72, 0.315, 0, 0.63);
  // They stand toward the knee, and their mouths are close in, so that on a phone
  // they are clear of where ClickHouse is marked.
  const y = 2.45, x = -0.1, z = 0.42;
  spun(g, [[0.3, 1.14], [0.3, 1.3], [0, 1.3]], C.dark, 18, x, 0, z);
  cyl(g, 0.12, 0.12, y - 1.2, 10, C.dark, x, (y + 1.2) / 2, z);
  box(g, 0.46, 0.46, 0.95, C.slate, x, y, 0.17);
  for (const end of [-1, 1]) {
    const horn = group(g, x, y, z);
    horn.rotation.x = end * Math.PI / 2;
    turned(horn, [[0.13, 0.18], [0.19, 0.52], [0.38, 0.76], [0.75, 0.93]], C.brass, 0, 0, 0, 31);
    turned(horn, [[0.68, 0.99], [0.36, 0.82], [0, 0.6]], C.brass, 0, 0, 0, 31);
    spun(horn, [[0.75, 0.93], [0.75, 1.01], [0.68, 1.01]], C.bone, 31);
    flat(spun(horn, [[0.2, 0.73], [0, 0.73]], C.dark, 15));
  }
}

/** A searchlight in a yoke, on a turntable. Its lens is where it was lit. */
export function seekPod(g) {
  pedestal(g, 1.62, 1.08, C.bone2);
  spun(g, [[0.62, 1.05], [0.62, 1.2], [0, 1.2]], C.dark, 24);
  const y = 2.34, r = 0.8, lamp = group(g, 0, y, 0.3);
  lamp.rotation.x = Math.PI / 2;
  spun(lamp, [[0, -0.62], [0.5, -0.62], [r, -0.3], [r, 0.5]], C.slate, 32).name = "drum";
  // The rim is behind the lens and has no line, or from far off it puts the light out.
  quiet(spun(lamp, [[r, 0.42], [0.88, 0.42], [0.88, 0.67], [0.71, 0.67]], C.brass, 32));
  const lens = add(g, new CircleGeometry(0.73, 32), C.win, 0, y, 0.99, true);
  lens.userData.emissive = true;
  for (const x of [-0.36, 0, 0.36]) quiet(box(g, 0.06, 2 * Math.sqrt(0.53 - x * x), 0.05, C.dark, x, y, 0.985));
  // The arms grip the drum at its two sides, each with the head of its pivot. They
  // are forward of the lamp's middle, clear of the line from the model exchanges
  // view to where that wire ends on ClickHouse.
  for (const side of [-1, 1]) {
    box(g, 0.14, 1.3, 0.24, C.slate, side * 0.87, 1.86, 0.48).name = side < 0 ? "arm -x" : "arm +x";
    bolts(g, [[side * 0.94, y, 0.48]], 0.17, C.brass, [side, 0, 0], { laid: true });
  }
  box(g, 1.88, 0.16, 0.5, C.slate, 0, 1.26, 0.35);
  box(g, 0.3, 0.22, 0.44, C.slate, 0, y + 0.85, 0.2);
}

/** Three discs with bars of five heights round them. The top is clear, where
 * the wires come down. */
export function clickhouse(g) {
  const s = 1.1, sides = 56, high = 0.85 * s;
  // The brackets of the wires stand on the rim, 1.4852 m from the middle.
  const rim = 1.4852 / Math.cos(Math.PI / sides), wall = rim - 0.07;
  box(g, 3.36, 0.12, 3.36, C.dark, 0, PLATE + 0.02, 0);
  for (let k = 0; k < 3; k++) {
    const low = k ? (0.45 + 0.95 * k) * s - high / 2 : PLATE, top = (0.45 + 0.95 * k) * s + high / 2;
    // The upper two stand on the necks under them. The wires are held in the
    // highest, so that one is closed. It has the rim.
    const disc = k === 2 ? [[0, low], [wall, low], [wall, top - 0.16], [rim, top - 0.16], [rim, top], [0, top]] : [[wall, low], [wall, top], [1.2, top]];
    if (k === 1) disc.unshift([0, low]);
    spun(g, disc, k % 2 ? C.bone : C.mustard, sides);
    if (k < 2) spun(g, [[1.25, top - 0.02], [1.25, top + 0.13]], C.dark, sides);
  }
  const top = 2.35 * s + high / 2;
  // No wider, or it hides where the wires end from the model exchanges view.
  spun(g, [[0.2, top], [0.2, top + 0.5], [0, top + 0.5]], C.dark, 16);
  const heights = [1.5, 2.3, 1.1, 2.7, 1.9];
  for (let i = 0; i < 20; i++) {
    const bar = group(g), h = heights[i % 5];
    bar.rotation.y = (i + 0.5) * Math.PI / 10;
    quiet(box(bar, 0.17, h - PLATE, 0.2, i % 2 ? C.brass : C.bone, 1.53, (h + PLATE) / 2, 0));
  }
}

/** Three funnels, for what comes in. The fourth corner and the middle are the
 * telemetry wire's. */
export function otelGateway(g) {
  const s = 0.85, lid = 1.95 * s + 0.125, sides = 22;
  housing(g, s, C.teal, { front: "x", vents: ["z"] });
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6]]) {
    const funnel = group(g, x, lid, z);
    spun(funnel, [[0.13, -0.03], [0.13, 0.26], [0.42, 0.66]], C.bone2, sides);
    spun(funnel, [[0.42, 0.65], [0.42, 0.76]], C.dark, sides);
    spun(funnel, [[0.42, 0.76], [0, 0.34]], C.bone2, sides);
    spun(funnel, [[0.15, 0.48], [0, 0.48]], C.dark, 8).userData.flats = true;
  }
}

/** A chart on a screen, on a desk that slopes. */
export function grafana(g) {
  const s = 0.8, y = 2.3 * s;
  box(g, 1.5, 0.2, 1.1, C.slate, 0, PLATE + 0.07, 0);
  const desk = group(g);
  desk.rotation.x = -Math.PI / 2;
  // Its far side is upright and the near one leans, for the hands.
  taper(desk, { z: 0.24, w: 2.2 * s, h: 1.6 * s }, { z: 1.5 * s, w: 2.2 * s, h: 0.8 * s, y: -0.1 * s }, C.dark);
  const lean = Math.atan2(0.5 * s, 1.5 * s - 0.24);
  const knobs = group(g, 0, 0.72, -0.44);
  knobs.rotation.set(-(Math.PI / 2 - lean), 0, 0);
  for (const x of [-0.45, 0, 0.45]) spun(knobs, [[0.1, -0.12], [0.1, 0.1], [0, 0.1]], C.brass, 8, x, 0, 0).userData.flats = true;
  box(g, 0.9, 0.2, 0.36, C.slate, 0, 1.5 * s, 0);
  // The two screens are 1 cm off its faces, and their charts a little more.
  box(g, 2 * s, 1.5 * s, 0.22, C.dark, 0, y, 0);
  for (const x of [-1, 1]) quiet(box(g, 0.1, 1.5 * s, 0.32, C.dark, x * (s - 0.05), y, 0));
  for (const h of [-1, 1]) quiet(box(g, 2 * s, 0.1, 0.32, C.dark, 0, y + h * (0.75 * s - 0.05), 0));
  quiet(box(g, 2 * s + 0.2, 0.12, 0.5, C.slate, 0, y + 0.75 * s + 0.05, 0));
  for (const face of [side(g, "z", 0), side(g, "-z", 0)]) {
    const mark = (w, h, paint, px, py, pz) => flat(add(face, new PlaneGeometry(w, h), paint, px, py, pz));
    glow(face, 1.7 * s, 1.2 * s, C.win, 0, y, 0.12);
    [0.16, 0.26, 0.2, 0.36, 0.3].forEach((h, i) => mark(0.13, h, C.teal, (i - 2) * 0.24, y - 0.4 + h / 2, 0.129));
    const line = [[-0.56, -0.08], [-0.28, 0.1], [0, 0.02], [0.28, 0.32], [0.56, 0.22]];
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], long = Math.hypot(bx - ax, by - ay);
      const run = mark(long + 0.04, 0.07, C.oxide, (ax + bx) / 2, y + (ay + by) / 2, 0.129);
      run.rotation.z = Math.atan2(by - ay, bx - ax);
    }
  }
}
