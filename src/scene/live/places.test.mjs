// Where a name stands on the live picture: over the real bodies and views, with
// a drawing that says what covers what.
import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { Vector3 } from "three";
import { wholeBox } from "../../rig/frame-fit.ts";
import { CLOSE_VIEWS } from "../../rig/shots.ts";
import { assemble } from "../assembly.js";
import { sceneDefinitions } from "../discover.node.js";
import { readSceneParts } from "../parts.node.js";
import { rest } from "../motion-paths.js";
import { namePlaces, paintedName, watched } from "./places.js";

// Painting the tags and engraving textures needs a canvas, and nothing else does.
const ink = new Proxy({}, { get: (_, key) => key === "measureText" ? () => ({ width: 1 }) : () => {}, set: () => true });
before(() => { globalThis.document = { createElement: () => ({ getContext: () => ink }) }; });
after(() => { delete globalThis.document; });

const parts = readSceneParts(), box = wholeBox({ width: 1280, height: 800 });
let made;
async function rig() {
  if (!made) {
    const defs = await sceneDefinitions(), built = watched(defs);
    made = { defs, built, model: assemble(parts, built.scene) };
    made.model.pose({ apart: 0, stride: 0, container: rest.container, yaw: 0 });
  }
  return made;
}
/** The names over a picture in which `drawn(x, y)` says what is there. */
async function names(t, carrier, drawn) {
  const { defs, built } = await rig(), read = [];
  let now = 1000, yaw = 0, moving = false, all = 0;
  t.mock.method(performance, "now", () => now);
  const places = namePlaces({
    copies: built.copies, views: defs.views, parts, carrier: () => carrier, turned: () => moving || yaw !== 0,
    drawing: { partAt(x, y) { read.push(now); return drawn(x, y); }, where: () => null, fixAll() { all++; } },
  });
  return {
    places, read, whole: () => all,
    /** A picture, a sixtieth of a second on. */
    show(at = yaw, still = true) {
      now += 1000 / 60;
      yaw = at;
      moving = !still;
      return places.drew({ set: "desk", camera: CLOSE_VIEWS.desk[carrier], yaw }, box, box);
    },
  };
}

test("each copy is known by what it stands on, and moves as the scene's does", async () => {
  const { built, model } = await rig();
  for (const [slug, instances] of model.instances) {
    const copies = built.copies.get(slug);
    assert.deepEqual(copies.map(c => c.on), instances.map(i => i.carrier?.part.slug ?? i.part.on ?? null), slug);
    assert.ok(copies.every((c, i) => c.frame === instances[i].frame), slug);
    for (const [i, { joints }] of instances.entries()) assert.deepEqual([...copies[i].joints], [...joints], slug);
  }
});

test("a painted name is where the scene hangs its plate", async () => {
  const { model } = await rig(), racked = Object.keys(parts).filter(slug => parts[parts[slug].on]?.kind === "rack");
  assert.ok(racked.length >= 44);
  for (const slug of racked) {
    const [{ frame, joints }] = model.instances.get(slug), { middle, width, height } = paintedName(slug);
    const plate = [];
    (joints.get("peg") ?? frame).traverse(node => { if (node.geometry?.type === "PlaneGeometry" && node.geometry.parameters.width === width) plate.push(node); });
    assert.equal(plate.length, 1, slug);
    assert.equal(plate[0].geometry.parameters.height, height, slug);
    assert.ok(plate[0].position.distanceTo(middle) < 1e-9, slug);
  }
});

test("a landmark's name is on the rack in view, and nothing is named on a rack that is not", async t => {
  const on = await names(t, "rack-plan-build-release", () => "beholder");
  on.show();
  const { x, y, seen, width, away } = on.places.painted("beholder");
  assert.equal(seen, "seen");
  // Its machine on the deck is at the picture's top right.
  assert.ok(x > 200 && x < 300 && y > 340 && y < 370, `${x} ${y}`);
  assert.ok(width > 90 && width < 120 && away > 3 && away < 12);
  assert.equal(on.places.painted("gh").seen, "covered");
  assert.equal(on.places.painted("ntfy"), null);
  assert.equal(on.places.painted("nats"), null);
});

test("a part that stands on several legs is read where it stands on the leg in view", async t => {
  const four = await names(t, "leg-04-menagerie", () => "arcane-agent");
  four.show();
  const { x, y, seen } = four.places.where("arcane-agent");
  assert.equal(seen, "seen");
  assert.ok(Math.hypot(x / 1280 - 0.467, y / 800 - 0.294) < 0.01);
});

test("in a turn a name goes with its part, and what covers it is asked ten times a second at most", async t => {
  let over = "gh";
  const live = await names(t, "rack-plan-build-release", () => over), name = () => live.places.painted("gh");
  live.show();
  const still = name();
  live.read.length = 0;
  let last = still.x;
  for (let i = 1; i <= 60; i++) {
    live.show(i / 100, false);
    const { x, seen } = name();
    assert.notEqual(x, last);
    assert.equal(seen, "seen");
    last = x;
  }
  const each = new Set(live.read);
  assert.ok(each.size >= 8 && each.size <= 11, `${each.size} pictures of a second were read`);

  // One reading that says otherwise is not believed, and two are.
  over = "gitpr";
  const { changes } = live.places;
  let told = 0;
  live.read.length = 0;
  for (let i = 0; i < 30 && live.show(); i++) told = live.places.changes - changes;
  live.show();
  assert.equal(new Set(live.read).size, 2);
  assert.equal(live.places.changes - changes, 1);
  assert.equal(name().seen, "covered");
  // Nothing more is read while nothing turns.
  for (let i = 0; i < 30; i++) assert.equal(live.show(), false);
  assert.equal(new Set(live.read).size, 2);

  over = "gh";
  live.show(0.5);
  for (let i = 0; i < 30 && live.show(); i++);
  assert.equal(name().seen, "seen", "it comes back with its part");
});

test("a press that just misses is a press on the one part within six pixels", async t => {
  const at = { x: 300, y: 300 };
  const drawn = spots => (x, y) => spots.find(([px, py]) => Math.hypot(x - px, y - py) < 1)?.[2] ?? null;
  const press = async spots => {
    const live = await names(t, "rack-plan-build-release", drawn(spots));
    live.show();
    return [live.places.pressed(at.x, at.y), live.whole()];
  };
  assert.deepEqual(await press([[300, 300, "gh"], [303, 300, "uv"]]), ["gh", 0]);
  assert.deepEqual(await press([[305, 302, "uv"]]), ["uv", 1]);
  assert.deepEqual(await press([[308, 300, "uv"]]), [null, 1]);
  assert.deepEqual(await press([[305, 300, "uv"], [296, 300, "gh"]]), [null, 1]);
});
