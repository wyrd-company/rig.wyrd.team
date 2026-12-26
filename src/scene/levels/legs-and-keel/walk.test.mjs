import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { certifyInterval } from "../../../../tests/scene/certify-interval.js";
import { margin, obstacles, prepared } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { pathGeometry } from "../../../../tests/scene/path-geometry.js";
import { wireProbe } from "../../../../tests/scene/wire-clearance.js";
import { apart } from "../../../../tests/scene/solid-geometry.js";
import { sceneDefinitions } from "../../discover.node.js";
import { motionPaths, pathPose } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";

const STRIDE = 9, FEET = 5;

async function walking(t) {
  withoutPixels(t);
  const callbacks = [], defs = await sceneDefinitions(), scene = prepared(readSceneParts(), defs, callbacks);
  const { model } = scene, legs = [...model.instances.values()].flat().filter(it => it.part.kind === "leg");
  return { scene, model, legs, defs, callbacks, at: stride => model.pose(pathPose(motionPaths.walk, stride)) };
}

test("a planted foot stays where it is on the ground while the Rig goes on over it", async t => {
  const { legs, at } = await walking(t), steps = 400;
  const place = leg => leg.joints.get("foot").getWorldPosition(new Vector3());
  at(0);
  const home = legs.map(place), range = [0, 0];
  let before;
  for (let i = 1; i <= steps; i++) {
    const travel = STRIDE * i / steps;
    at(i / steps);
    const now = legs.map(place);
    // The hull has gone on by `travel`, and carries the frame that this is read in.
    const planted = now.filter((p, k) => p.y < 1e-9 && (!before || Math.abs(p.x + travel - before[k]) < 1e-9)).length;
    if (before) assert.ok(planted >= 3, `${planted} feet are planted at ${i / steps}`);
    for (const [k, p] of now.entries()) {
      range[0] = Math.min(range[0], p.x - home[k].x);
      range[1] = Math.max(range[1], p.x - home[k].x);
      assert.ok(Math.abs(p.z - home[k].z) < 1e-9);
      if (p.y < 1e-9) {
        const ground = (p.x + travel - home[k].x) / STRIDE;
        assert.ok(Math.abs(ground - Math.round(ground)) < 1e-9, `leg ${k + 1} slides at ${i / steps}`);
      }
    }
    before = now.map(p => p.x + travel);
  }
  // Seen from the hull. The clearance sweep's bounds take 7.1 behind to 6.6 ahead.
  assert.ok(Math.abs(range[0] + 7.06) < 0.01 && Math.abs(range[1] - 6.52) < 0.01, range.join(" to "));
  assert.equal(legs.length, FEET);
  for (const [k, p] of legs.map(place).entries()) assert.ok(p.distanceTo(home[k]) < 1e-9, "it ends as it began");
});

test("no limb moves faster than the clearance sweep allows it", async t => {
  const { scene, legs, defs, callbacks } = await walking(t);
  const { set, meshes } = pathGeometry(scene, defs, callbacks, motionPaths.walk), step = 1 / 500, p = new Vector3();
  // The furthest corners of each limb, and the foot's.
  const limbs = meshes.filter(m => legs.includes(m.owner) || m.owner.part.slug === "feet");
  const corner = (m, i, matrix) => p.fromBufferAttribute(m.mesh.geometry.attributes.position, i).applyMatrix4(matrix).clone();
  let most = 0;
  for (let k = 0; k < 500; k += 7) {
    const read = value => { set(value); return limbs.map(m => m.update() && m.node.matrixWorld.clone()); };
    const a = read(k * step), b = read(k * step + step / 8);
    for (const [i, m] of limbs.entries()) for (const c of [0, m.mesh.geometry.attributes.position.count - 1]) {
      const speed = corner(m, c, a[i]).distanceTo(corner(m, c, b[i])) * 8 / step;
      const allowed = Math.max(m.speed(k * step + 1e-9), m.speed(k * step + step / 8));
      assert.ok(speed <= allowed * (1 + 1e-6) + 1e-6, `${m.owner.part.slug} at ${k * step}: ${speed} over ${allowed}`);
      if (allowed) most = Math.max(most, speed / allowed);
    }
  }
  assert.ok(most > 0.2, "the bound is far from what moves: " + most);
});

test("the sweep finds a cable that a planted foot brushes past, which it missed when it took the foot as still", async t => {
  // A short length of cable stands 6 cm off the path of a corner of leg 02's
  // middle toe. A cable is kept 8 cm clear, its own thickness with it. The corner
  // passes while the foot is planted, midway between two of the sweep's stops.
  const { scene, legs, defs, callbacks } = await walking(t), { set, meshes, cuts } = pathGeometry(scene, defs, callbacks, motionPaths.walk);
  const pass = 20.5 / 64, corner = new Vector3(0, 0, Infinity), p = new Vector3();
  const leg = legs.find(({ part }) => part.slug === "leg-02-worker");
  const [, toe] = meshes.filter(m => m.owner.part.slug === "feet" && m.owner.carrier === leg && m.node.geometry.parameters?.width === 2.2);
  set(pass);
  toe.update();
  const position = toe.mesh.geometry.attributes.position;
  for (let i = 0; i < position.count; i++)
    if (p.fromBufferAttribute(position, i).applyMatrix4(toe.node.matrixWorld).z < corner.z) corner.copy(p);
  const [a, b] = [-0.05, 0.05].map(rise => corner.clone().add(new Vector3(0, rise, -0.06)));
  const cable = { from: {}, to: {}, start: { hosts: [] }, end: { hosts: [] } }, seats = [];
  const probe = (value, drift) => { set(value); return wireProbe(cable, toe.update(), a, b, seats, seats, drift); };
  // As clearance-sweep.mjs goes along the walk: what does not move is looked at on
  // each stop, and what does is followed between them.
  const stops = [...new Set([...cuts, ...Array.from({ length: 65 }, (_, i) => i / 64)])].sort((x, y) => x - y);
  function sweep(speedAt) {
    for (let k = 1; k < stops.length; k++) {
      const [left, right] = [stops[k - 1], stops[k]], speed = speedAt((left + right) / 2);
      if (speed) {
        const found = certifyInterval(left, right, speed, probe);
        if (found) return found;
      } else if (probe(left, 0) === "hit") return { value: left, state: "hit" };
    }
  }
  // Leg 02 is 0.4 of a stride on, and its foot is down for the first 0.78 of one.
  const planted = value => (value + 0.4) % 1 < 0.78;
  assert.equal(sweep(value => planted(value) ? 0 : toe.speed(value)), undefined, "taken as still, the foot is seen to touch");
  const found = sweep(value => toe.speed(value));
  assert.equal(found?.state, "hit", "the sweep misses the touch");
  assert.ok(found.value > 20 / 64 && found.value < 21 / 64, "it touches at " + found.value);
});

test("the host agent keeps clear of its own shin through a stride", async t => {
  const { model, legs, at } = await walking(t), agents = model.instances.get("wyrwood-agent");
  /** The legs whose shin comes within 0.1 m of the agent, at any of 48 moments. */
  const touched = () => {
    const near = new Set();
    for (let i = 0; i < 48; i++) {
      at(i / 48);
      const items = obstacles(model);
      for (const agent of agents) {
        const slug = agent.carrier.part.slug;
        if (!near.has(slug) && apart(items.filter(m => m.owner === agent), items.filter(m => m.owner === agent.carrier), 0.1)) near.add(slug);
      }
    }
    return [...near].sort();
  };
  assert.equal(agents.length, legs.length);
  assert.deepEqual(touched(), []);
  // Ten centimetres nearer, leg 01's is clear only while the Rig stands.
  const outer = agents.filter(({ frame }) => frame.position.z < -2.5);
  for (const { frame } of outer) frame.position.z += 0.1;
  assert.deepEqual(touched(), ["leg-01-infra"]);
});

// What each leg passes on its way. The solids cases stand still. Bodies are looked
// at in 32 moments, since each takes about a second, and a touch between two of
// them is not seen. The sweep follows cables and lines the whole way, not bodies.
test("nothing on a leg comes to touch what the hull carries as the Rig walks", async t => {
  const { model, legs, at } = await walking(t);
  // The hip and its bracket do not move, and the solids cases hold them.
  const still = new Set();
  for (const leg of legs) for (const name of ["hip-bracket", "hip-drum"]) leg.frame.getObjectByName(name).traverse(node => still.add(node));
  for (let i = 0; i < 32; i++) {
    at(i / 32);
    const items = obstacles(model);
    // The pods and the feet go with the legs. What stands on the deck does not.
    const moving = items.filter(({ owner, node }) => legs.includes(owner) && !still.has(node) || owner.part.slug === "feet" || (owner.part.kind === "pod" && owner.part.level === "01"));
    for (const slug of ["nats-trunk", "openbao-vault", "owner-marks", "cabin-rack", "new-cabin"]) {
      const near = apart(moving, items.filter(item => item.owner.part.slug === slug), margin);
      assert.equal(near, undefined, `${slug} at ${i / 32}, ${near?.point.toArray().map(x => x.toFixed(2))}`);
    }
  }
});
