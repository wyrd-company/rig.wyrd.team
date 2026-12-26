import { BufferGeometry, CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Bm, C, V, beam, box } from "../../../proof/primitives.js";
import { turn } from "../../figures.js";
import { mountAt } from "../../fittings.js";
import { add, flat, group } from "../cabins/cast.js";
import { structure, upperYardHeight, yardHeight } from "./structure.js";

// Each fall is held beside the long yard and passes the bench edge on the
// outboard side of its cabin. The lower line drops beyond the balconies,
// then turns in just above its own roof. Coordinates are relative to the masthead light's outlet.
const head = 65.3;
const hemHeight = 35.6;
const bays = [
  // Roof, outboard side, yard lane and (where floors stack) a separate
  // descent lane. A lower fall passes beside the upper roof's approach.
  ["roof-1", 1, 4.4, 3.2], ["roof-2", 1, 0, -1.2], ["roof-3", 1, -4.85, -3.1],
  ["roof-4", -1, 4.4, 2.3], ["roof-5", -1, 0, -4.4], ["roof-6", 1, 5.2],
  ["roof-7", 1, -5.2, -5.65], ["roof-8", -1, 5.2, 5.55], ["roof-9", -1, 1, 1.85],
  // Take this turn farther out along x to keep the uv hoist and gh shim
  // in sight at the bench while the line passes outside the tower.
  ["roof-10", -1, -4.8, -3.52, -17.68], ["roof-11", 1, 0.85], ["roof-12", 1, -6, -4.4],
  ["roof-13", -1, 6],
];
const falls = bays.map(([name, side, z, descent = z, x = side > 0 ? 8.1 : -16]) => ({
  name, side, to: { at: "cabin", fitting: name },
  // Lead the port bank over the aft half of the yard to clear Wyrwood.
  yard: V(0, yardHeight - head, side < 0 ? -4.8 + z * 0.43 : z + Math.sign(z || 1) * 0.65),
  hem: V(x - 2.2, hemHeight - head, descent),
}));
// The skills wire threads the two overlay rings on this fall. None of the
// lines reaches the container on the crane's hook, which fetches its own skills.
const threaded = falls.find(fall => fall.name === "roof-12");

function atHeight(fall, y) {
  return fall.yard.clone().lerp(fall.hem, (yardHeight - y) / (yardHeight - hemHeight));
}

// Every skill hangs behind the landing it serves. Upstream and Contact are
// between steps. A new skill gets an unassigned spot between the landings.
const stations = {
  designing: [0, 37.7],
  "task-authoring": [3, 42.4], "task-ownership": [4, 43.7],
  "epic-planning": [5, 43.5], "epic-orchestration": [6, 42.5],
  executing: [0, 49], boat: [2, 48.7], "public-assets": [7, 45.95], reporting: [8, 47.5],
  review: [9, 53.4], standards: [12, 53.1],
  upstream: [10, 44.7], contact: [11, 50.4],
};
// The rings of the workspace overlay, and below them those of the projects.
const overlays = [40.5, 36.7];
const baseFoot = 0.62;
// A line leans to one side of its rings where down their middle it would touch
// something. Two lie a hand's breadth from each other's rings, and one passes the
// Deck horn's lip.
const leaning = { "roof-8": V(0, 0, -0.05), "roof-13": V(0, 0, 0.05), "roof-10": V(0.04, 0, -0.025) };

// Each line comes out from under the masthead light's gallery and passes the long
// yard clear of both yards, where an iron saddle holds it. For each, how far round
// the light it comes out, in degrees from +x toward +z, and how far off the yard's
// middle it passes. No two touch, from the gallery down. They were spaced for the
// room there is: 1.4 cm between the closest two, between the mast, the pole's arm,
// a bracket of the skills wire, and Merge's bracket, which its stop has in view.
const paths = {
  "roof-2": [44.5, 0.23], "roof-11": [64, 0.26], "roof-1": [125, -0.215], "roof-6": [148, -0.32],
  "roof-13": [-169.5, -0.24], "roof-8": [-152, -0.24], "roof-4": [-131, -0.24], "roof-9": [-110.5, -0.24], "roof-5": [-89.5, -0.24], "roof-10": [-67.5, -0.24],
  "roof-12": [-29, 0.25], "roof-7": [-9, 0.42], "roof-3": [8.5, 0.24],
};
const outletRadius = 0.395, outletDepth = -0.505;
// Its end is cut level here, 2 cm into the gallery from below. Cut square to the
// rope, one side of it would come up through the gallery's floor.
const cutDepth = -0.52;
// Three of the lines on the crane's side would come down through the ladder, so
// the upper yard holds them out beyond it. It holds the other three beyond those,
// in the order they pass the long yard, so that none has to cross another.
const spread = { "roof-13": -2.7, "roof-8": -2.91, "roof-4": -3.23, "roof-9": -3.54, "roof-5": -3.84, "roof-10": -4.2 };

/** Where a line is held on its way down to the first lantern, from the light. */
function held({ name, yard }) {
  const [round, x] = paths[name], a = round * Math.PI / 180, places = [V(outletRadius * Math.cos(a), outletDepth, outletRadius * Math.sin(a))];
  if (name in spread) places.push(V(x, upperYardHeight - head, spread[name]));
  return [...places, V(x, yard.y, yard.z)];
}

/** The fixed lengths of a line, from the masthead past the yard to its hem. It is
 * made fast to the ring of a lantern and goes on from under its base, so that it
 * passes through none. The next overlay ring down leads it back to its own lane.
 * `hidden` says which of its ends are inside what holds them. The last length is
 * whole, since the drop to the roof starts in its end. */
function* lengths(fall) {
  const places = held(fall);
  for (let i = 1; i < places.length; i++) yield { from: places[i - 1], to: places[i], hidden: [true, true], top: i === 1, belayed: i === places.length - 1 };
  let from = places.at(-1);
  const hung = Object.entries(stations).filter(([, [line]]) => falls[line] === fall).sort(([, [, a]], [, [, b]]) => b - a);
  for (const [skill, [, y]] of hung) {
    const ring = atHeight(fall, y), guide = atHeight(fall, overlays.find(height => height < y - baseFoot));
    if (leaning[fall.name]) guide.add(leaning[fall.name]);
    yield { from, to: ring, hidden: [true, false] };
    // It starts 2 cm up in the iron of the base, on the side it leans to.
    const lean = fall.hem.clone().sub(fall.yard).setY(0).setLength(0.19);
    yield { from: ring.clone().add(lean).setY(ring.y - baseFoot + 0.02), to: guide, under: "lantern-" + skill };
    from = guide;
  }
  yield { from, to: fall.hem };
}

/** A rope without the ends that are inside something. With `cut`, it starts level
 * at that height. */
function rope(frame, from, to, [start, end] = [], cut) {
  const mesh = beam(frame, from, to, 0.085, 0.085, C.rope);
  mesh.material = Bm(C.rope);
  const hidden = i => i >= 24 && i < 30 && end || i >= 30 && start;
  if (start || end) mesh.geometry.setIndex([...mesh.geometry.index.array].filter((_, i) => !hidden(i)));
  if (cut !== undefined) {
    const { position } = mesh.geometry.attributes, run = to.clone().sub(from).normalize();
    mesh.updateMatrix();
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) > 0) continue;
      const { y } = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrix);
      position.setZ(i, position.getZ(i) + (cut - y) / run.y);
    }
  }
  return mesh;
}
/** The iron saddle that holds a line beside a yard: a bracket that tapers from
 * the yard to beyond the line. */
function saddle(frame, at) {
  const side = Math.sign(at.x), inner = 0.04 - Math.abs(at.x);
  const outline = new Shape([[inner, -0.11], [0.18, 0], [inner, 0.11]].map(([x, z]) => new Vector2(side * x, z)));
  const iron = add(frame, new ExtrudeGeometry(outline, { depth: 0.14, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.07, 0), C.dark, at.x, at.y, at.z);
  iron.name = "saddle";
}

// A pulley block where a line turns to its roof: two cheeks and the wheel between
// them, in one casting. Its frame is the bank's, and both ropes run in x and y.
const block = (() => {
  const sides = 10, wheel = new CylinderGeometry(0.17, 0.17, 0.09, sides, 1, true).rotateX(Math.PI / 2);
  // Its two ends, each a fan over the tube's own rim.
  const at = wheel.attributes.position, end = (row, turned) => {
    const rim = Array.from({ length: sides }, (_, i) => new Vector3().fromBufferAttribute(at, row * (sides + 1) + i));
    const fan = new BufferGeometry().setFromPoints(Array.from({ length: sides - 2 }, (_, i) => turned ? [rim[0], rim[i + 2], rim[i + 1]] : [rim[0], rim[i + 1], rim[i + 2]]).flat());
    fan.computeVertexNormals();
    return fan;
  };
  // The cheeks taper to the rope that comes down, and end below the wheel's top,
  // so that a rope that leans as the levels part does not meet them.
  const outline = new Shape([[-0.14, -0.2], [0.14, -0.2], [0, 0.165]].map(([x, y]) => new Vector2(x, y)));
  const cheeks = [0.065, -0.1].map(z => new ExtrudeGeometry(outline, { depth: 0.035, bevelEnabled: false }).translate(0, 0, z));
  const pieces = [wheel.toNonIndexed(), end(0, false), end(1, true), ...cheeks];
  for (const piece of pieces) piece.deleteAttribute("uv");
  return mergeGeometries(pieces);
})();

const banks = new WeakMap();

function lines() {
  const anchor = atHeight(threaded, 48);
  const hems = {}, spans = {};
  for (const { name, hem, to } of falls) {
    hems[name] = hem;
    const start = { at: "lantern-lines", fitting: name };
    for (const seat of ["-arrive", "-depart"]) hems[name + seat] = name + seat;
    spans[name + "-drop"] = [start, { at: "lantern-lines", fitting: name + "-arrive" }];
    spans[name] = [{ at: "lantern-lines", fitting: name + "-depart" }, to];
  }
  const body = structure(({ frame, joint }) => {
    const bank = banks.get(frame);
    for (const fall of falls) {
      const { name, side, hem } = fall;
      if (bank) {
        // Two 85 mm ropes enter the wheel at separate places. Their buried
        // ends have clear space between them inside this one casting.
        const pulley = flat(add(frame, block, C.brass));
        mountAt(pulley, bank, name + "-lead", "lantern-lines");
        joint(name + "-arrive", pulley, V(0, 0.13, 0));
        joint(name + "-depart", pulley, V(-side * 0.13, 0, 0));
      } else {
        // Without the bank the return waits for its roof fitting. Keep the
        // corresponding drop reeled in at its hem until the fairlead exists.
        joint(name + "-arrive", frame, hem);
        joint(name + "-depart", frame, hem);
      }
      for (const { from, to, under, hidden, top, belayed } of lengths(fall)) {
        const length = rope(frame, from, to, hidden, top ? cutDepth : undefined);
        length.name = under ? "under-" + under : name;
        length.userData.line = name;
        // The length that leaves the light, and the one that ends at the long yard,
        // for the solids cases.
        Object.assign(length.userData, { top, belayed });
      }
      for (const at of held(fall).slice(1)) saddle(frame, at);
    }
    for (const name of Object.keys(spans)) {
      const tail = box(frame, 0.085, 0.085, 1, C.rope, 0, 0, 0);
      tail.material = Bm(C.rope);
      if (!bank && name.endsWith("-drop")) tail.visible = false;
      joint(name, tail);
    }
  }, anchor, hems);
  return { ...body, spans };
}

// The rings are square bar on purpose, with a flat side up. A project has a name,
// and the shared ones above do not: its ring is thinner and carries a tag. They
// have no ink of their own, since from the ground and the mast's stop it would
// cover the brass. The anchor is in the rim. The skills wire threads the
// aperture, and one of its brackets stands on the outer side of a project's ring.
const lean = Math.PI * 0.35;
// Frame's phone stop is close to the four forward ones on its side.
const tiers = {
  workspace: { outer: 0.35, bar: 0.10, sides: 22, near: 30 },
  project: { outer: 0.354, bar: 0.06, sides: 24, near: 24, tag: 0.18 },
};
const nearFrame = ({ side, yard }) => side > 0 && yard.z > 0;
function ring(frame, { outer, bar, sides, tag }) {
  const g = group(frame), inner = outer - bar, half = bar / 2;
  const rim = turn(g, [[[outer, -half], [outer, half]], [[outer, half], [inner, half]], [[inner, half], [inner, -half]], [[inner, -half], [outer, -half]]], C.brass, sides);
  flat(rim).rotation.x = lean - Math.PI / 2;
  rim.material = Bm(C.brass);
  if (tag) {
    // It hangs from the lowest point of the rim, on a short bar.
    const middle = outer - half, y = -middle * Math.cos(lean), z = -middle * Math.sin(lean), drop = 0.12;
    flat(box(g, 0.03, drop, 0.03, C.brass, 0, y - drop / 2, z));
    flat(box(g, tag, tag, 0.03, C.brass, 0, y - drop - tag / 2, z));
  }
  return g;
}
// `seen` is the fall whose ring its callout points at, where the mast stop's two
// views both see it.
function rings(y, tier, seen = threaded.name) {
  const origin = atHeight(threaded, y);
  const each = make => ({ frame }) => {
    for (const fall of falls) make(frame, fall).position.copy(atHeight(fall, y)).sub(origin);
  };
  const body = structure(each((frame, fall) => ring(frame, { ...tier, sides: nearFrame(fall) ? tier.near : tier.sides })), atHeight(falls.find(fall => fall.name === seen), y).sub(origin).add(V(0.3, 0, 0)),
    { in: V(), out: V(), mount: V(0.3, 0, 0) });
  body.shadow = each(frame => {
    const rim = add(frame, new TorusGeometry(tier.outer - tier.bar / 2, tier.bar / 2, 3, 12), C.brass);
    rim.rotation.x = lean;
    return rim;
  });
  return [body, ({ frame }) => frame.position.copy(origin)];
}

/** One tier of a lantern. Its six flats are meant, so each has its own tone. */
function tier(frame, top, foot, height, paint, y, open = false) {
  const geometry = new CylinderGeometry(top, foot, height, 6, 1, open).toNonIndexed();
  geometry.computeVertexNormals();
  const mesh = add(frame, geometry, paint, 0, y - height / 2, 0, open);
  mesh.userData.flats = true;
  return mesh;
}
/** The lantern of the container's Skills unit, which hangs by its ring from the
 * line at its origin: six lit panes between iron ribs, a cap and a base. All
 * but the ring is laid on as paint, since from far off its ink would be wider
 * than the panes and put the light out. */
function lantern({ frame }) {
  // The foot of the ring is let into the cap.
  add(frame, new TorusGeometry(0.06, 0.0075, 5, 12), C.dark, 0, -0.0675, 0);
  flat(tier(frame, 0.07, 0.23, 0.13, C.dark, -0.08));
  tier(frame, 0.19, 0.25, 0.36, C.win, -0.21, true);
  for (let i = 0; i < 6; i++) {
    // Each lies along the corner between two panes.
    const corner = group(frame, 0, -0.39, 0);
    corner.rotation.y = i * Math.PI / 3;
    flat(box(corner, 0.015, 0.365, 0.015, C.dark, 0, 0, 0.22)).rotation.x = -Math.atan2(0.06, 0.36);
  }
  flat(tier(frame, 0.28, 0.28, 0.05, C.dark, 0.05 - baseFoot)).name = "base";
}
function lanternShadow({ frame }) {
  tier(frame, 0.07, 0.23, 0.13, C.dark, -0.08);
  tier(frame, 0.19, 0.28, 0.41, C.dark, -0.21);
}
export default function install({ defineBody, placePart, defineDefault, definePlacement }) {
  const structures = {
    "lantern-lines": [lines(), ({ frame, carrier, part }) => {
      mountAt(frame, carrier, "lanterns", part.slug);
      banks.set(frame, carrier.primary("cabin"));
    }],
    "workspace-overlay": rings(overlays[0], tiers.workspace, "roof-9"),
    "project-overlays": rings(overlays[1], tiers.project, "roof-2"),
  };
  for (const [slug, [body, rule]] of Object.entries(structures)) {
    defineBody(slug, body);
    placePart(slug, rule);
  }
  // Its light is at the middle of the panes.
  const body = { build: lantern, shadow: lanternShadow, anchor: V(0, -0.39, 0), fittings: { line: V() } };
  defineDefault("lantern", body);
  // A line passes before the middle of these three, at the stop that names them
  // or at the mast's, which their own pages show. Name them beside it.
  const beside = { designing: V(0, -0.49, -0.02), "epic-planning": V(0.04, -0.46, -0.12), "public-assets": V(0.08, -0.49, 0) };
  for (const [skill, anchor] of Object.entries(beside)) defineBody("lantern-" + skill, { ...body, anchor });
  definePlacement("lantern", ({ frame, part, index }) => {
    const [line, y] = stations[part.slug.slice("lantern-".length)] ?? [index % falls.length, 39 + index % 6];
    frame.position.copy(atHeight(falls[line], y));
  });
}
