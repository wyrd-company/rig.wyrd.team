import { CylinderGeometry, Mesh, TorusGeometry } from "three";
import { Bm, C, V, beam, box } from "../../../proof/primitives.js";
import { add, flat, group } from "../cabins/cast.js";
import { mountAt } from "../../fittings.js";
import { structure, yardHeight } from "./structure.js";

// Each fall belays over the long yard and passes the bench edge on the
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

/** The fixed lengths of a line, from the masthead over the yard to its hem. It is
 * made fast to the ring of a lantern and goes on from under its base, so that it
 * passes through none. The next overlay ring down leads it back to its own lane. */
function* lengths(fall) {
  yield { from: V(), to: fall.yard };
  let from = fall.yard;
  const hung = Object.entries(stations).filter(([, [line]]) => falls[line] === fall).sort(([, [, a]], [, [, b]]) => b - a);
  for (const [skill, [, y]] of hung) {
    const ring = atHeight(fall, y), guide = atHeight(fall, overlays.find(height => height < y - baseFoot));
    yield { from, to: ring };
    // It starts 2 cm up in the iron of the base, on the side it leans to.
    const lean = fall.hem.clone().sub(fall.yard).setY(0).setLength(0.19);
    yield { from: ring.clone().add(lean).setY(ring.y - baseFoot + 0.02), to: guide, under: "lantern-" + skill };
    from = guide;
  }
  yield { from, to: fall.hem };
}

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
        // Two 85 mm ropes enter separate faces of a brass fairlead. Their
        // buried ends have clear space between them inside this one casting.
        const block = box(frame, 0.36, 0.36, 0.20, C.brass, 0, 0, 0);
        mountAt(block, bank, name + "-lead", "lantern-lines");
        joint(name + "-arrive", block, V(0, 0.13, 0));
        joint(name + "-depart", block, V(-side * 0.13, 0, 0));
      } else {
        // Without the bank the return waits for its roof fitting. Keep the
        // corresponding drop reeled in at its hem until the fairlead exists.
        joint(name + "-arrive", frame, hem);
        joint(name + "-depart", frame, hem);
      }
      for (const { from, to, under } of lengths(fall)) {
        const rope = beam(frame, from, to, 0.085, 0.085, C.rope);
        rope.material = Bm(C.rope);
        if (under) rope.name = "under-" + under;
      }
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

// The anchor is in the brass rim. The skills wire threads the aperture.
const rim = new TorusGeometry(0.3, 0.065, 5, 12);
// `seen` is the fall whose ring its callout points at, where the mast stop's two
// views both see it.
function rings(y, seen = threaded.name) {
  const origin = atHeight(threaded, y);
  const body = structure(({ frame }) => {
    for (const fall of falls) {
      const ring = new Mesh(rim, Bm(C.brass));
      ring.position.copy(atHeight(fall, y)).sub(origin);
      ring.rotation.x = Math.PI * 0.35;
      frame.add(ring);
    }
  }, atHeight(falls.find(fall => fall.name === seen), y).sub(origin).add(V(0.3, 0, 0)), { in: V(), out: V(), mount: V(0.3, 0, 0) });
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
    "workspace-overlay": rings(overlays[0], "roof-9"),
    "project-overlays": rings(overlays[1], "roof-2"),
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
