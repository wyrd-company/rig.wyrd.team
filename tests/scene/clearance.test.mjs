import assert from "node:assert/strict";
import test from "node:test";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { BoxGeometry, Group, Mesh, Vector3 } from "three";
import { clearance, intersections, obstacles } from "./clearance.js";

test("cables and spans clear the painted geometry at every cabin step and level separation", async t => {
  // Builders paint textures onto canvases. Mesh dimensions and fittings are
  // independent of the pixels, including the dimensions of engraved plates.
  const ink = { measureText: () => ({ width: 0 }) };
  for (const method of ["fillRect", "strokeRect", "fillText", "arc", "beginPath", "lineTo", "moveTo", "stroke", "fill", "save", "restore", "translate", "scale"])
    ink[method] = () => {};
  globalThis.document = { createElement(tag) { assert.equal(tag, "canvas"); return { getContext: () => ink }; } };
  t.after(() => { delete globalThis.document; });
  const result = clearance(readSceneParts(), await sceneDefinitions());
  t.diagnostic(`${result.parts} parts in ${result.levels.join(", ")}; ${result.wires} wires and ${result.spans} spans`);
  const report = [...result.failures].map(([key, poses]) => key + " at [cabin, apart] " + JSON.stringify(poses)).join("\n");
  assert.equal(result.failures.size, 0, report);
});

// A one-metre-deep seat makes this exercise containment, independent of the
// numerical tolerance used to decide whether a triangle is merely touched.
function socketFixture() {
  const world = new Group();
  const motion = new Map();
  function casting(slug, x, owner = { part: { slug } }) {
    const mesh = new Mesh(new BoxGeometry(2, 2, 2));
    mesh.position.x = x;
    world.add(mesh);
    motion.set(mesh, owner);
    return owner;
  }
  const socket = casting("socket housing", 0);
  const seated = { position: new Vector3(0, 0, 0), socket };
  const free = { position: new Vector3(4, 0, 0) };
  function hits(start = seated, end = free) {
    world.updateMatrixWorld(true);
    return intersections(obstacles({ world, motion }), start, end);
  }
  return { casting, hits, seated, free };
}

test("a segment can enter or leave the casting containing its fitted end", () => {
  const { hits, seated, free } = socketFixture();
  assert.deepEqual(hits(seated, free), []);
  assert.deepEqual(hits(free, seated), []);
});

test("an adjacent independent casting still obstructs the same seated segment", () => {
  const { hits, casting } = socketFixture();
  casting("neighbour", 1.5);
  assert.deepEqual(hits(), ["neighbour"]);
});

test("a bend inside a casting has no socket exemption, including for an enclosed segment", () => {
  const { hits } = socketFixture();
  assert.deepEqual(hits({ position: new Vector3(0.3, 0, 0) }, { position: new Vector3(0.7, 0, 0) }), ["socket housing"]);
});

test("a second casting of the socket's own part still obstructs the segment", () => {
  const { hits, casting, seated } = socketFixture();
  casting("socket housing", 1.5, seated.socket);
  assert.deepEqual(hits(), ["socket housing"]);
});
