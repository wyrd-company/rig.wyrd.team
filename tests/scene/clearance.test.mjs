import assert from "node:assert/strict";
import test from "node:test";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { BoxGeometry, Group, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clearance, coverage, intersections, margin, obstacles } from "./clearance.js";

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
  for (const omission of result.omissions) t.diagnostic("Pending " + omission);
  const report = [...result.failures].map(([key, poses]) => key + " at [cabin, apart, stride] " + JSON.stringify(poses)).join("\n");
  assert.equal(result.failures.size, 0, report);
});

// A one-metre-deep seat makes this exercise containment, independent of the
// numerical tolerance used to decide whether a triangle is merely touched.
function socketFixture() {
  const world = new Group();
  const motion = new Map();
  function casting(slug, x, owner = { part: { slug } }, geometry = new BoxGeometry(2, 2, 2)) {
    const mesh = new Mesh(geometry);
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

test("only one casting can seat a socket embedded in two meshes of the same part", () => {
  const { hits, casting, seated, free } = socketFixture();
  casting("socket housing", 1, seated.socket, new BoxGeometry(4, 2, 2));
  assert.deepEqual(hits(seated, free), ["socket housing"]);
  assert.deepEqual(hits(free, seated), ["socket housing"]);
});

test("a segment entirely inside overlapping closed shells of one mesh is obstructed", () => {
  const { hits, casting } = socketFixture();
  const box = new BoxGeometry(2, 2, 2);
  casting("two shells", 0, undefined, mergeGeometries([box, box.clone().translate(1, 0, 0)]));
  assert.deepEqual(hits({ position: new Vector3(1.25, 0, 0) }, { position: new Vector3(1.5, 0, 0) }), ["two shells"]);
});

test("a socket's allowance ends after it leaves the connected seat", () => {
  const { hits, casting } = socketFixture();
  const box = new BoxGeometry(1, 1, 1);
  const socket = casting("split seat", 4, undefined, mergeGeometries([box, box.clone().translate(2, 0, 0)]));
  assert.deepEqual(hits({ position: new Vector3(4, 0, 0), socket }, { position: new Vector3(8, 0, 0) }), ["split seat"]);
});

test("a cable within the margin of a sheet fails and a distant cable clears", () => {
  const { hits, casting } = socketFixture();
  casting("sheet", 5, undefined, new BoxGeometry(3, 0, 3));
  for (const [height, expected] of [[margin / 2, ["sheet"]], [margin * 2, []]]) {
    assert.deepEqual(hits({ position: new Vector3(4, height, 0) }, { position: new Vector3(6, height, 0) }), expected);
  }
});

test("the painted span's edge clips a casting its axis clears", () => {
  const world = new Group(), motion = new Map();
  const obstacle = new Mesh(new BoxGeometry(1, 1, 1));
  obstacle.position.y = 0.7;
  const span = new Mesh(new BoxGeometry(1, 1, 4));
  for (const [node, slug] of [[obstacle, "obstacle"], [span, "span"]]) {
    world.add(node);
    motion.set(node, { part: { slug } });
  }
  world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion });
  const a = { position: new Vector3(0, 0, -2) }, b = { position: new Vector3(0, 0, 2) };
  assert.deepEqual(intersections(meshes.filter(m => m.node === obstacle), a, b), []);
  assert.deepEqual(intersections(meshes, a, b, span), ["obstacle"]);
});

test("a full assembly requires all written wires and declared spans, a draft lists missing ones", () => {
  const defs = { routes: new Map() };
  const entries = new Map([["one", { body: { fittings: { pin: new Vector3() }, spans: {
    rod: [{ at: "one", fitting: "pin" }, { at: "one", fitting: "absent" }],
  } } }]]);
  assert.throws(() => coverage({ one: {} }, defs, entries, ["written"]), /written needs a route\none.rod needs one.absent/);
  const draft = { one: {}, two: {} };
  assert.equal(coverage(draft, defs, entries, ["written"]).omissions.length, 3);
  assert.throws(() => coverage(draft, defs, entries, ["written"], true), /unregistered parts: two/);
});
