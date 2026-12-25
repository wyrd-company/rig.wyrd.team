import assert from "node:assert/strict";
import test from "node:test";
import { Group, Raycaster, Vector3 } from "three";
import { colors } from "../../../proof/tokens.js";
import { sceneDefinitions } from "../../discover.node.js";
import { masses } from "./crown.js";
import { hookAt, TURN } from "./measures.js";
import { bankFittings } from "./rack.js";
import { rootCollars } from "./roots.js";
import { tree } from "./wyrwood.js";

const frame = new Group(), joints = new Map();
tree({ frame, joint: (name, node) => joints.set(name, node) });
frame.updateMatrixWorld(true);
/** From a point in the tree's frame straight in to the trunk's middle: how far off the bark it is. */
function offBark(point) {
  const { geometry } = joints.get("trunk"), at = geometry.attributes.position, sides = 30, middles = [];
  for (let row = 0; row < at.count / sides; row++) {
    const middle = new Vector3();
    for (let i = 0; i < sides; i++) middle.add(new Vector3().fromBufferAttribute(at, row * sides + i));
    middles.push(middle.divideScalar(sides));
  }
  const next = middles.findIndex(p => p.y > point.y), a = middles[next - 1], b = middles[next];
  const middle = a.clone().lerp(b, (point.y - a.y) / (b.y - a.y)), out = point.clone().sub(middle), far = 3;
  const ray = new Raycaster(middle.clone().addScaledVector(out.clone().normalize(), far), out.clone().normalize().negate());
  const [hit] = ray.intersectObject(joints.get("trunk"), false);
  return out.length() - (far - hit.distance);
}

test("the bark is where the credentials wire and the two root collars meet it", () => {
  const collars = rootCollars.map(({ at: [x, y, z] }) => {
    const p = new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), TURN).add(new Vector3(...hookAt));
    return p.sub(new Vector3(1, 10.6, 0));
  });
  for (const point of [new Vector3(-5.437, 21.102, 0.102), ...collars])
    assert.ok(Math.abs(offBark(point)) < 0.1, point.toArray() + " is " + offBark(point) + " m off the bark");
});

test("a lamp hangs for each cabin on the rack and for the workspace on the hook", () => {
  const cabins = Object.keys(bankFittings).filter(name => /^roof-\d+$/.test(name)).length, lit = [];
  // What is lit in the built tree, by its paint and not by its name.
  frame.traverse(node => {
    if (node.isMesh && node.material.isMeshBasicMaterial) lit.push(node);
  });
  assert.equal(lit.length, cabins + 1);
  for (const { geometry, material } of lit) {
    assert.equal("#" + material.color.getHexString(), colors["rig-window"]);
    assert.ok(geometry.index.count, "a lamp has faces");
  }
});

/** How many separate pieces a mesh is in. */
function pieces({ geometry: { index } }) {
  const parent = new Map(), root = i => { while (parent.get(i) !== i) i = parent.get(i); return i; };
  for (let i = 0; i < index.count; i++) parent.set(index.getX(i), index.getX(i));
  for (let i = 0; i < index.count; i += 3) for (const k of [1, 2]) parent.set(root(index.getX(i + k)), root(index.getX(i)));
  return [...parent.keys()].filter(i => root(i) === i).length;
}

test("every leaf mass has eight to ten strokes, and the crown fifty to seventy single leaves", () => {
  for (const i of masses.keys()) {
    const count = pieces(frame.getObjectByName("strokes-" + (i + 1)));
    assert.ok(count >= 8 && count <= 10, "leaf mass " + (i + 1) + " has " + count);
  }
  let leaves = 0;
  frame.traverse(node => { if (/^tufts-/.test(node.name)) leaves += node.geometry.index.count / 12; });
  assert.ok(leaves >= 50 && leaves <= 70, leaves + " leaves");
});

/** The corners of a mesh on an edge that only one of its faces has. */
function rim({ geometry }) {
  const { index } = geometry, edges = new Map();
  for (let i = 0; i < index.count; i += 3) for (let k = 0; k < 3; k++) {
    const pair = [index.getX(i + k), index.getX(i + (k + 1) % 3)], key = Math.min(...pair) + " " + Math.max(...pair);
    edges.set(key, edges.has(key) ? null : pair);
  }
  return [...new Set([...edges.values()].flatMap(pair => pair ?? []))].map(i => new Vector3().fromBufferAttribute(geometry.attributes.position, i));
}

test("no held view, in either set, sees where a leaf mass is left open inside another", async () => {
  const { views } = await sceneDefinitions(), crown = masses.map((_, i) => frame.getObjectByName("leaves-" + (i + 1)));
  const eyes = new Map([...views.values()].flatMap(view => [view.desk, view.phone]).filter(Boolean).map(({ eye }) => [eye.join(), new Vector3(...eye).sub(new Vector3(1, 10.6, 0))]));
  const ray = new Raycaster();
  let looked = 0;
  for (const mesh of crown) for (const corner of rim(mesh)) {
    for (const [name, eye] of eyes) {
      ray.set(eye, corner.clone().sub(eye).normalize());
      ray.far = eye.distanceTo(corner) - 0.02;
      assert.ok(ray.intersectObjects(crown, false).length, mesh.name + " is open at " + corner.toArray() + " to the view from " + name);
      looked++;
    }
  }
  assert.ok(looked, "the masses are left open somewhere");
});

test("each limb forks inside its leaves", () => {
  for (const [i, { at, edge }] of masses.slice(0, 6).entries()) {
    const { position } = frame.getObjectByName("limb-" + (i + 1)).geometry.attributes;
    for (let k = position.count - 16; k < position.count; k++) {
      const p = new Vector3().fromBufferAttribute(position, k), way = p.clone().sub(at).divide(new Vector3(1, 0.72, 1)).normalize();
      assert.ok(p.distanceTo(at) < edge(way).distanceTo(at), "limb " + (i + 1) + " ends in the open");
    }
  }
});

test("no leaf mass is larger than the ball the lines were laid out round", () => {
  for (const [i, { at, size }] of masses.entries()) {
    const { position } = frame.getObjectByName("leaves-" + (i + 1)).geometry.attributes;
    for (let k = 0; k < position.count; k++) {
      const p = new Vector3().fromBufferAttribute(position, k).sub(at);
      assert.ok(Math.hypot(p.x, p.y / 0.72, p.z) < size + 1e-4, "leaf mass " + (i + 1));
    }
  }
});
