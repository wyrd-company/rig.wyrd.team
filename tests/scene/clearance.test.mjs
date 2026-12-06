import assert from "node:assert/strict";
import test from "node:test";
import { motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { pathGeometry } from "./path-geometry.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { BoxGeometry, CatmullRomCurve3, Group, Mesh, PlaneGeometry, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { certifyInterval } from "./certify-interval.js";
import { clearance, coverage, endpoint, intersections, margin, meshHits, obstacles, socketCasting, seatedIntervalClear, pendingPairs, prepared, stalePairs } from "./clearance.js";

function canvasFixture(t) {
  // Builders paint textures onto canvases. Mesh dimensions and fittings are
  // independent of the pixels, including the dimensions of engraved plates.
  const ink = { measureText: () => ({ width: 0 }) };
  for (const method of ["fillRect", "strokeRect", "fillText", "arc", "beginPath", "lineTo", "moveTo", "stroke", "fill", "save", "restore", "translate", "scale"])
    ink[method] = () => {};
  globalThis.document = { createElement(tag) { assert.equal(tag, "canvas"); return { getContext: () => ink }; } };
  t.after(() => { delete globalThis.document; });
}

test("cables and spans clear the painted geometry at every cabin step and level separation", async t => {
  canvasFixture(t);
  const result = clearance(readSceneParts(), await sceneDefinitions());
  t.diagnostic(`${result.parts} parts in ${result.levels.join(", ")}; ${result.wires} wires and ${result.spans} spans`);
  for (const pair of pendingPairs) t.diagnostic(pair.label);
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


test("the sweep uses the same posed paint and joint coordinates as the assembled scene", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions(), parts = readSceneParts(), callbacks = [];
  const scene = prepared(parts, defs, callbacks);
  const oracle = prepared(parts, defs).model;
  const order = new Map(), nodes = [];
  scene.model.world.traverse(n => { if (n.isMesh) order.set(n, order.size); });
  oracle.world.traverse(n => { if (n.isMesh) nodes.push(n); });
  for (const path of Object.values(motionPaths)) {
    const replay = pathGeometry(scene, defs, callbacks, path.coordinate, []);
    for (const value of [0, 0.125, 0.515, 0.625, 1]) {
      replay.set(value);
      oracle.pose(pathPose(path, value));
      for (const m of replay.meshes) {
        const actual = m.update(), expected = nodes[order.get(m.node)];
        assert.equal(actual.visible, expected.visible, m.owner.part.slug);
        if (expected.visible) {
          assert.ok(expected.matrixWorld.elements.every((x, i) =>
            Math.abs(x - actual.mesh.matrixWorld.elements[i]) < 1e-8), m.owner.part.slug);
        }
      }
      for (const [name, route] of scene.ready) for (const [run, cable] of route.cables.entries()) {
        for (let i = 1; i < cable.length; i++) {
          const seg = replay.segments.find(g => g.name === `${name} cable ${run + 1} segment ${i}`);
          for (const [end, wp] of [[seg.a, cable[i - 1]], [seg.b, cable[i]]])
            assert.ok(end.update().position.distanceTo(endpoint(oracle, defs, wp).position) < 1e-8, seg.name);
        }
      }
    }
  }
});


test("an unresolved casting must still fail on its named wire and exact segment", () => {
  const ready = new Map([["credentials", {}]]);
  for (const pair of pendingPairs) {
    const node = new Mesh();
    const owner = { part: { slug: "wyrwood-agent" }, frame: { children: [null, null, null, null, null, node] } };
    const candidate = { owner, node, mesh: { geometry: { type: "PlaneGeometry" } } };
    assert.ok(pair.matches("final segment", "final segment", candidate));
    assert.ok(!pair.matches("previous segment", "final segment", candidate));
    assert.ok(!pair.matches("final segment", "final segment", { ...candidate, node: new Mesh() }));
    assert.ok(stalePairs(ready, new Set()).includes(pair));
    assert.ok(!stalePairs(ready, new Set([pair])).includes(pair));
  }
});

test("a buried segment in aligned shells survives coincident entry faces in both directions", () => {
  for (const reverse of [false, true]) {
    const { casting, hits } = socketFixture();
    const boxes = [new BoxGeometry(2, 2, 2), new BoxGeometry(4, 2, 2).translate(1, 0, 0)];
    casting("aligned shells", 5, undefined, mergeGeometries(reverse ? boxes.reverse() : boxes));
    const a = { position: new Vector3(6.25, 0, 0) }, b = { position: new Vector3(6.5, 0, 0) };
    assert.deepEqual(hits(a, b), ["aligned shells"]);
    assert.deepEqual(hits(b, a), ["aligned shells"]);
  }
});

test("open radial castings enclose foreign lines and seat their own socket in either direction", () => {
  const { casting, hits } = socketFixture();
  const tube = new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, -3), new Vector3(0, 0, 3)]), 4, 1, 12, false);
  const socket = casting("turned casting", 8, undefined, tube);
  const axial = z => ({ position: new Vector3(8, 0, z) });
  for (const [a, b] of [[axial(-4), axial(4)], [axial(1), axial(-1)]])
    assert.deepEqual(hits(a, b), ["turned casting"]);
  const seated = { socket, position: new Vector3(8, 0, 0) }, outside = { position: new Vector3(10, 0, 0) };
  assert.deepEqual(hits(seated, outside), []);
  assert.deepEqual(hits(outside, seated), []);
});

test("a changing axial cable can depart a virtual rim while its painted side stays clear", () => {
  const world = new Group(), owner = { part: { slug: "tube" } };
  const tube = new Mesh(new TubeGeometry(new CatmullRomCurve3(
    [new Vector3(0, 0, -2), new Vector3(0, 0, 2)]), 4, 1, 12, false));
  world.add(tube);
  world.updateMatrixWorld(true);
  const [m] = obstacles({ world, motion: new Map([[tube, owner]]) });
  const pin = { socket: owner, position: new Vector3(0, 0, 2) };
  const outside = { position: new Vector3(0, 0, 4) };
  assert.equal(socketCasting([m], pin), tube);
  assert.ok(seatedIntervalClear(m, pin, outside, [tube, null], [], 0.001));
  assert.ok(seatedIntervalClear(m, outside, pin, [null, tube], [], 0.001));
});

test("a sheet or a tube with a broken rim cannot seat a socket", () => {
  const tube = new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, -2), new Vector3(0, 0, 2)]), 4, 1, 12, false);
  tube.setIndex(Array.from(tube.index.array).slice(6));
  for (const geometry of [new PlaneGeometry(2, 2), tube]) {
    const world = new Group(), node = new Mesh(geometry), owner = { part: { slug: "open" } };
    world.add(node); world.updateMatrixWorld(true);
    const meshes = obstacles({ world, motion: new Map([[node, owner]]) });
    const end = { socket: owner, position: new Vector3() };
    assert.equal(socketCasting(meshes, end), undefined);
  }
});

test("joining spans cannot use another span's end cap as a socket casting", () => {
  const world = new Group(), owner = { part: { slug: "ropes" }, joints: new Map(), body: { spans: { a: [], b: [] } } };
  const motion = new Map(), ends = [new Vector3(0, 0, 4), new Vector3(0.1, 0, 4)];
  for (const [i, key] of ["a", "b"].entries()) {
    const node = new Mesh(new BoxGeometry(0.1, 0.1, ends[i].length()));
    node.position.copy(ends[i]).multiplyScalar(0.5);
    node.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), ends[i].clone().normalize());
    world.add(node); owner.joints.set(key, node); motion.set(node, owner);
  }
  world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion, instances: new Map([["ropes", [owner]]]) });
  const start = { socket: owner, position: new Vector3() };
  for (const [i, self] of [...owner.joints.values()].entries()) {
    assert.equal(socketCasting(meshes, start, self), undefined);
    assert.deepEqual(intersections(meshes, start, { position: ends[i] }, self), ["ropes"]);
  }
});

test("removing an authored sling and its paint fails strict inventory", () => {
  const parts = { "menagerie-crane": {} }, defs = { routes: new Map() };
  const pin = { at: "menagerie-crane", fitting: "eye" };
  const body = { fittings: { eye: new Vector3() }, spans: Object.fromEntries(
    [1, 2, 3].map(i => ["sling" + i, [pin, pin]])) };
  assert.throws(() => coverage(parts, defs, new Map([["menagerie-crane", { body }]]), [], true),
    /menagerie-crane.sling0 needs a span declaration/);
});

test("the Events stay catches a one-millimetre deck casting between two clear samples", () => {
  // The deck's standing origin is (0,22,0); its manifest lift is 9 m.
  // Freeze the reviewed trunk stay so a reroute cannot silence the fixture.
  const world = new Group(), cube = new Mesh(new BoxGeometry(0.001, 0.001, 0.001));
  world.add(cube);
  const motion = new Map([[cube, { part: { slug: "deck" } }]]);
  const a = { position: new Vector3(4, 20, -8.8) }, b = { position: new Vector3(2.85, 29.55, -20.45) };
  function hits(apart, distance) {
    cube.position.set(3.444803748584252, 22 - 0.7142578125 + 9 * apart, -14.62695487646969);
    world.updateMatrixWorld(true);
    return meshHits(obstacles({ world, motion }), a, b, undefined, [], [], distance).length > 0;
  }
  const left = 198 / 512, right = 199 / 512;
  assert.ok(!hits(left, margin) && !hits(right, margin));
  const result = certifyInterval(left, right, 9, (t, drift) =>
    hits(t, margin) ? "hit" : hits(t, margin + drift) ? "refine" : "clear");
  assert.deepEqual(result, { value: 198.5 / 512, state: "hit" });
});
