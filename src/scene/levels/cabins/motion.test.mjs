import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { motionPaths, pathPose, rest } from "../../motion-paths.js";
import { readSceneParts } from "../../parts.node.js";
import { obstacles } from "../../../../tests/scene/clearance.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { apart } from "../../../../tests/scene/solid-geometry.js";
import { movers } from "./motion.js";
import { FLOOR, SIDE } from "./measures.js";
import { stay, workspace } from "./sequence.js";

const at = step => pathPose(motionPaths.container, step);
async function built(t) {
  withoutPixels(t);
  return assemble(readSceneParts(), await sceneDefinitions());
}

test("nothing painted moves faster than its published bound, and nothing else in the Rig moves", async t => {
  const model = await built(t), bounds = new Map();
  for (const copies of model.instances.values()) for (const it of copies)
    for (const [name, speed] of movers(it)) bounds.set(it.joints.get(name), speed);
  // The extreme corners of each mover's paint stand for all of it.
  const corners = [];
  model.pose(rest);
  model.world.traverse(node => {
    if (!node.isMesh) return;
    node.geometry.computeBoundingBox();
    const { min, max } = node.geometry.boundingBox, own = [];
    for (let n = node; n; n = n.parent) if (bounds.has(n)) own.push(bounds.get(n));
    for (const p of [min, max, new Vector3(min.x, max.y, min.z), new Vector3(max.x, min.y, max.z)])
      corners.push({ node, own, local: p.clone(), last: new Vector3(), now: new Vector3() });
  });
  const samples = 11 * 60;
  for (let i = 0; i <= samples; i++) {
    const step = 1 + 11 * i / samples, before = step - 11 / samples;
    model.pose(at(step));
    for (const c of corners) {
      c.now.copy(c.local).applyMatrix4(c.node.matrixWorld);
      if (i) {
        const speed = c.now.distanceTo(c.last) * samples / 11;
        const bound = c.own.reduce((n, of) => n + Math.max(of(before), of((before + step) / 2), of(step)), 0);
        if (speed > bound + 1e-6) assert.fail(`${c.node.name || c.node.geometry.type} at step ${step}: ${speed} over ${bound}`);
      }
      c.last.copy(c.now);
    }
  }
});

test("the side comes down in open air, a metre from the rest of the Rig all the way", async t => {
  const model = await built(t), [cabin] = model.instances.get("new-cabin");
  const side = cabin.joints.get("side"), samples = 24;
  const reach = Math.hypot(SIDE.high, 0.2) * (Math.PI / 2) / samples / 2;
  for (let i = 0; i <= samples; i++) {
    // Smoothstep's inverse is not needed: turn the side by hand and hold it.
    model.pose(at(2));
    side.rotation.x = i / samples * Math.PI / 2;
    model.world.updateMatrixWorld(true);
    const meshes = obstacles(model), door = [];
    side.traverse(node => { const item = meshes.find(m => m.node === node); if (item) door.push(item); });
    const own = item => { for (let it = item.owner; it; it = it.carrier) if (["new-cabin", "cabin"].includes(it.part.slug)) return it.part.slug !== "cabin" || item.owner.part.slug !== "cabin"; };
    // The crane's slings and the registry's line are held by the bar over it.
    const rig = meshes.filter(m => !m.isSpan && !own(m));
    assert.ok(door.length && rig.length > 500);
    const hit = apart(door, rig, 1 + reach);
    assert.equal(hit, undefined, `${i}/${samples} ${JSON.stringify(hit)}`);
  }
});

test("what is on the strip is clear of the side and its stays by where it stands", async t => {
  const model = await built(t);
  model.pose(at(2));
  const inverse = model.instances.get("new-cabin")[0].frame.matrixWorld.clone().invert(), point = new Vector3();
  function along(nodes) {
    let low = Infinity, high = -Infinity;
    for (const node of nodes) node.traverse(mesh => {
      if (!mesh.isMesh) return;
      const p = mesh.geometry.attributes.position, m = inverse.clone().multiply(mesh.matrixWorld);
      for (let i = 0; i < p.count; i++) { const { x } = point.fromBufferAttribute(p, i).applyMatrix4(m); low = Math.min(low, x); high = Math.max(high, x); }
    });
    return { low, high };
  }
  const { joints } = model.instances.get("new-cabin")[0];
  // The side and its stays only ever turn about the container's length.
  const moving = along(["side", "stay-head-0", "stay-edge-0"].map(name => joints.get(name)));
  for (const slug of ["group-connection-strip", "caddy-socket", "sshd", "identity-keys", "telemetry-loose-end"]) {
    const { high } = along([model.instances.get(slug)[0].frame]);
    assert.ok(moving.low - high >= 0.02, `${slug} is ${moving.low - high} from the side`);
  }
});

test("a stay folds as the side closes and is taut when it is down", () => {
  for (let i = 0; i <= 200; i++) {
    const turn = i / 200 * Math.PI / 2, [head, elbow, edge] = stay(turn);
    const links = [Math.hypot(head[0] - elbow[0], head[1] - elbow[1]), Math.hypot(edge[0] - elbow[0], edge[1] - elbow[1])];
    assert.ok(Math.abs(links[0] - links[1]) < 1e-9);
    assert.ok(elbow[1] > SIDE.z, "the elbow never folds into the container");
    if (i === 200) assert.ok(Math.abs(links[0] + links[1] - Math.hypot(head[0] - edge[0], head[1] - edge[1])) < 1e-9);
  }
});

test("a thing arrives standing on the lowered side, wholly over it, and rolls in along one axis", async t => {
  const model = await built(t), [cabin] = model.instances.get("new-cabin");
  const point = new Vector3();
  for (const [slug, name, k] of [["devcontainer-frame", "frame", 3], ["t3-code", "rack", 4], ["group-automation", "rack", 5], ["group-setup", "rack", 6], ["group-toolchain", "rack", 7], ["group-projects", "rack", 8], ["group-repos", "rack", 9]]) {
    const { joints } = model.instances.get(slug)[0], path = [];
    for (const share of [0.45, 0.6, 0.8, 1]) {
      model.pose(at(k - 1 + share));
      path.push(joints.get(name).position.clone());
      if (share > 0.45) continue;
      const inverse = cabin.frame.matrixWorld.clone().invert();
      const low = new Vector3(Infinity, Infinity, Infinity), high = low.clone().negate();
      for (const { node } of obstacles(model).filter(m => m.owner.part.slug === slug)) {
        if (joints.get("outline").children.includes(node)) continue;
        const p = node.geometry.attributes.position, m = inverse.clone().multiply(node.matrixWorld);
        for (let i = 0; i < p.count; i++) { point.fromBufferAttribute(p, i).applyMatrix4(m); low.min(point); high.max(point); }
      }
      assert.ok(Math.abs(low.y - FLOOR) < 1e-6, `${slug} stands ${low.y - FLOOR} over the side`);
      assert.ok(low.x > SIDE.x - SIDE.wide / 2 && high.x < SIDE.x + SIDE.wide / 2 && low.z > SIDE.z && high.z < SIDE.z + SIDE.high, slug + " overhangs the side");
    }
    for (const p of path) assert.ok(p.x === path[0].x && p.y === path[0].y, slug);
    assert.equal(path.at(-1).z, 0);
  }
});

test("a pose lights only what its step has, and refuses what it cannot be", () => {
  assert.deepEqual(workspace({ step: 1 }).roots.map(r => r.shown), [false, false]);
  assert.deepEqual(workspace({ step: 10 }).roots.map(r => r.home), [true, true]);
  assert.deepEqual(workspace({ step: 9.5, keypad: [3, 7] }).buttons, [3, 7]);
  // While any of the key shows no button does.
  assert.deepEqual(workspace({ step: 9.9, keypad: [3] }).buttons, []);
  assert.throws(() => workspace({ step: 10.5, keypad: [3] }), /outside step 10/);
  assert.throws(() => workspace({ step: 9.5, keypad: [1, 2, 3] }), /Two keypad buttons/);
  assert.throws(() => workspace({ step: 13 }), /no step 13/);
  assert.deepEqual(workspace({ step: 11 }).agents, [true, true, true, true]);
  assert.deepEqual(workspace({ step: 10.5 }).agents, [false, false, false, false]);
  // The racks light from left to right.
  assert.deepEqual([10.05, 10.1, 10.25, 11].map(step => workspace({ step }).powered.filter(Boolean).length), [0, 1, 2, 6]);
  const closed = workspace({ step: 12 }), first = workspace({ step: 1 });
  for (const key of ["windows", "seam", "sockets", "dial"]) assert.notEqual(closed[key], first[key], key);
});
