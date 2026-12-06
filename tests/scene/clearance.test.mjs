import assert from "node:assert/strict";
import test from "node:test";
import { motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { pathGeometry } from "./path-geometry.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { BatchedMesh, BoxGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh, InstancedMesh, SkinnedMesh, LatheGeometry, Raycaster, PlaneGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { convexCasting, fullRank } from "./closed-shells.js";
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

test("a box with a recessed wall cannot certify a convex departure", () => {
  const owner = { part: { slug: "pod" } }, world = new Group();
  const box = new Mesh(new BoxGeometry(3, 1, 1, 6, 1, 1));
  const p = box.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i)) <= 0.5) p.setZ(i, p.getZ(i) + 1);
  }
  world.add(box); world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion: new Map([[box, owner]]) });
  const socket = { socket: owner, position: new Vector3(-1.2, 0, 0) };
  assert.equal(convexCasting(meshes[0].mesh), false);
  assert.deepEqual(intersections(meshes, socket, { position: new Vector3(3, 0, 0) }), ["pod"]);
});

test("a longitudinal gap in a scaled lathe leaves its painted wall unseated", () => {
  for (const rows of [[0, 1, 2], [1]]) {
    const g = new LatheGeometry([-2, 0, 2].map(y => new Vector2(0.00001, y)), 12);
    const p = g.attributes.position;
    for (const row of rows) p.setX(36 + row, p.getX(36 + row) - 0.0000004);
    const world = new Group(), node = new Mesh(g), owner = { part: { slug: "lathe" } };
    node.scale.set(100000, 1, 100000);
    world.add(node); world.updateMatrixWorld(true);
    const meshes = obstacles({ world, motion: new Map([[node, owner]]) });
    const pin = { socket: owner, position: new Vector3(0.15, 0, 0.85) };
    assert.equal(socketCasting(meshes, pin), undefined);
    assert.deepEqual(intersections(meshes, pin, { position: new Vector3(0.15, 3, 1.35) }), ["lathe"]);
  }
});

// All four pins are deliberately just inside their paint. Allow 5 cm of
// depth along the camera ray for the owning surface to cover a fitted pin.
function visibleFitting(meshes, eye, end, requireLid = false) {
  const casting = socketCasting(meshes, end);
  if (!casting) return false;
  const ray = new Raycaster(eye, end.position.clone().sub(eye).normalize());
  let first, face, nearest = Infinity;
  for (const m of meshes) {
    if (!ray.ray.intersectsBox(m.box)) continue;
    const hit = ray.intersectObject(m.mesh, false)[0];
    if (hit && hit.distance < nearest) {
      first = m.node;
      face = hit.face;
      nearest = hit.distance;
    }
  }
  const depth = eye.distanceTo(end.position) - nearest;
  // The tank lid is the upper face of the mustard cylinder in its own frame.
  return first === casting && depth >= -1e-8 && depth <= 0.05 && (!requireLid || face.normal.y > 0.999);
}

test("stock views see the exchange fittings and the tank lid within 5 cm of their pins", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions();
  const { model } = prepared(readSceneParts(), defs);
  model.pose({ cabin: 0, apart: 0, stride: 0 });
  const meshes = obstacles(model);
  const [request, voice, record] = defs.routes.get("model-exchanges").cables;
  const shots = [
    ["model-exchanges", [request.at(-1), voice[0], record[1], record.at(-1)]],
    ["telemetry", [defs.routes.get("telemetry").cables[0].at(-1)]],
  ];
  for (const [wire, pins] of shots) for (const [set, view] of Object.entries(defs.views.get("wire-" + wire))) {
    const eye = new Vector3(...view.eye);
    for (const wp of pins) {
      const end = endpoint(model, defs, wp);
      const label = wire + " " + set + " " + wp.at + "." + wp.fitting;
      assert.ok(visibleFitting(meshes, eye, end, wp.at === "clickhouse"), label);
      const cube = new Mesh(new BoxGeometry(0.3, 0.3, 0.3));
      cube.position.copy(eye).sub(end.position).setLength(3).add(end.position);
      const world = new Group();
      world.add(cube);
      world.updateMatrixWorld(true);
      const blocker = obstacles({ world, motion: new Map([[cube, end.socket]]) });
      assert.ok(!visibleFitting([...meshes, ...blocker], eye, end), label + " behind same-part paint");
    }
  }
});

test("the installed gate reports a 151-degree Ingress spur across a numbered fitting", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions();
  const radians = 151 * Math.PI / 180;
  const points = new Map(defs.points);
  for (const [i, v] of [[-1, 0, 0], [0, 0, 0], [Math.cos(radians), Math.sin(radians), 0]].entries())
    points.set("test-pin-" + i, new Vector3(...v));
  const cable = [0, 1, 2].map(i => ({ ground: "test-pin-" + i }));
  const routes = new Map(defs.routes).set("ingress", { cables: [cable], steps: [[1, 2]] });
  const view = { eye: [0, 0, 10], target: [0, 0, 0], focal: [0.5, 0.5], width: 4, fov: 40 };
  const views = new Map(defs.views).set("wire-ingress", { desk: view, phone: view });
  const { failures } = clearance(readSceneParts(), { ...defs, points, routes, views });
  for (const where of ["world", "desk", "phone"])
    assert.ok(failures.has("ingress " + where + " cable 1 waypoint 2 turns 151.0 degrees"));
});

test("a socket in a capped turned profile cannot depart through a second painted wall", () => {
  const { casting, hits } = socketFixture();
  const waist = new LatheGeometry([[-2, 1], [-1.5, 1], [-0.5, 0.2], [0.5, 0.2], [1.5, 1], [2, 1]]
    .map(([height, radius]) => new Vector2(radius, height)), 24);
  const socket = casting("turned housing", 8, undefined, waist);
  const seated = { socket, position: new Vector3(8.7, -1.75, 0) };
  const outside = { position: new Vector3(8.7, 3, 0) };
  assert.deepEqual(hits(seated, outside), ["turned housing"]);
  assert.deepEqual(hits(outside, seated), ["turned housing"]);
});

test("two-sided concave and convex sheets cannot seat a socket or certify a departure", () => {
  for (const concave of [true, false]) {
    const outline = [[-1.5, -0.5], [1.5, -0.5], [1.5, 0.5]];
    if (concave) outline.push([0.6, 0.5], [0, -0.2], [-0.6, 0.5]);
    outline.push([-1.5, 0.5]);
    const geometry = new BoxGeometry();
    const positions = [], indices = [];
    for (const [k, z] of [-0.35, -0.45].entries()) {
      const start = positions.length / 3;
      positions.push(0, 0, z);
      for (const [x, y] of outline) positions.push(x, 0, y);
      for (let i = 0; i < outline.length; i++) {
        const a = start + 1 + i, b = start + 1 + (i + 1) % outline.length;
        indices.push(start, k ? b : a, k ? a : b);
      }
    }
    geometry.clearGroups();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    const sheet = new Mesh(geometry), world = new Group(), owner = { part: { slug: "plate" } };
    world.add(sheet);
    world.updateMatrixWorld(true);
    const meshes = obstacles({ world, motion: new Map([[sheet, owner]]) });
    const pin = { socket: owner, position: new Vector3(-1.2, 0, 0) };
    assert.equal(convexCasting(meshes[0].mesh), false);
    assert.equal(socketCasting(meshes, pin), undefined);
    // In the notched plate this line leaves paint and re-enters it. Two
    // incident stays also hit a flat convex plate on arrival and departure.
    for (const other of [new Vector3(3, 0, 0), new Vector3(-1.2, 1, 0)]) {
      const outside = { position: other };
      assert.deepEqual(intersections(meshes, pin, outside), ["plate"]);
      assert.deepEqual(intersections(meshes, outside, pin), ["plate"]);
    }
  }
});

test("a named socket in open air has no departure allowance on its part", () => {
  const { seated, hits } = socketFixture();
  const pin = { socket: seated.socket, position: new Vector3(-2, 0, 0) };
  assert.deepEqual(hits(pin, { position: new Vector3(2, 0, 0) }), ["socket housing"]);
});

test("a rotated parent flattened on one axis cannot seat its box or certify its departure", () => {
  const world = new Group(), parent = new Group(), box = new Mesh(new BoxGeometry(2, 2, 2));
  const socket = { part: { slug: "flattened box" } };
  world.add(parent);
  parent.add(box);
  parent.scale.set(1, 0, 1);
  parent.rotation.set(0.6460046705324203, 0.16028594970703125, 0.20650406903587282);
  box.rotation.set(0.4215799090452492, 0.534171516308561, 0.07925148028880358);
  world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion: new Map([[box, socket]]) });
  const pin = { socket, position: parent.localToWorld(new Vector3(-1, 0, -1)) };
  const end = { position: parent.localToWorld(new Vector3(-2, 0, -1)) };
  assert.equal(convexCasting(meshes[0].mesh), false);
  assert.equal(socketCasting(meshes, pin), undefined);
  // The review segment starts 4.52 cm outside the projected corner.
  assert.deepEqual(intersections(meshes, pin, end), []);
  const painted = { socket, position: parent.localToWorld(new Vector3(-0.8, 0, -1)) };
  assert.equal(socketCasting(meshes, painted), undefined);
  assert.deepEqual(intersections(meshes, painted, end), ["flattened box"]);
});

test("a pin five micrometres outside a box has no face-contact exemption", () => {
  const { seated, hits } = socketFixture();
  const outside = { position: new Vector3(0, 0, -3) };
  const pin = z => ({ socket: seated.socket, position: new Vector3(0, 0, z) });
  for (const z of [-0.999995, -1]) assert.deepEqual(hits(pin(z), outside), []);
  assert.deepEqual(hits(pin(-1.000005), outside), ["socket housing"]);
  assert.deepEqual(hits(outside, pin(-1.000005)), ["socket housing"]);
});

test("one representable Float32 step beyond a box face has no socket allowance", () => {
  const { seated, hits } = socketFixture();
  const outside = { position: new Vector3(0, 0, -3) };
  const pin = { ...seated, position: new Vector3(0, 0, -1 - 2 ** -23) };
  assert.equal(Math.fround(pin.position.z), pin.position.z);
  assert.deepEqual(hits(pin, outside), ["socket housing"]);
});

test("the real mouth and lid lose their allowance five micrometres in front of their paint", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions();
  const { model } = prepared(readSceneParts(), defs);
  model.pose({ cabin: 0, apart: 0, stride: 0 });
  const meshes = obstacles(model);
  const eye = new Vector3(...defs.views.get("wire-model-exchanges").phone.eye);
  for (const wp of [{ at: "xolotl", fitting: "out" }, { at: "clickhouse", fitting: "in" }]) {
    const pin = endpoint(model, defs, wp);
    const node = socketCasting(meshes, pin);
    const casting = meshes.find(m => m.node === node);
    assert.ok(casting, wp.at);
    const direction = pin.position.clone().sub(eye).normalize();
    const surface = new Raycaster(eye, direction).intersectObject(casting.mesh)[0].point;
    const lifted = { ...pin, position: surface.clone().addScaledVector(direction, -0.000005) };
    assert.equal(Boolean(socketCasting(meshes, lifted)), false, wp.at);
    assert.deepEqual(intersections([casting], lifted, { position: eye }), [wp.at]);
  }
});

test("face precision follows the casting at millimetre and hundred-metre scales with a world cap", () => {
  for (const scale of [0.001, 100]) {
    const world = new Group(), box = new Mesh(new BoxGeometry(2, 2, 2));
    const socket = { part: { slug: "scaled box" } };
    // Keep the same world dimensions with linear transforms inside the scene envelope.
    const half = scale < 1 ? 2 ** -7 : 16;
    box.geometry.scale(half, half, half);
    box.scale.setScalar(scale / half);
    world.add(box);
    world.updateMatrixWorld(true);
    const meshes = obstacles({ world, motion: new Map([[box, socket]]) });
    const seat = offset => socketCasting(meshes, { socket, position: new Vector3(0, 0, scale + offset) });
    assert.equal(seat(0), box);
    assert.equal(seat(scale * 2 ** -27), box); // rounds onto the face in less than 1 µm
    assert.equal(seat(scale * 2 ** -23), undefined); // the next local Float32
    assert.equal(seat(0.000005), undefined);
    if (scale === 100) assert.equal(seat(scale * 2 ** -26), undefined); // rounds onto it, but travels 1.49 µm
  }
});

test("the 22 surveyed roof, hem and fallback pins seat on their closed castings", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions();
  const { model } = prepared(readSceneParts(), defs);
  model.pose({ cabin: 0, apart: 0, stride: 0 });
  const meshes = obstacles(model);
  const surveyed = new Map([
    ["wyrwood-agent", ["in"]],
    ["cabin", Array.from({ length: 13 }, (_, i) => "roof-" + (i + 1))],
    ["lantern-lines", [...[3, 4, 5, 6, 9, 11, 13].map(i => "roof-" + i), "slung"]],
  ]);
  let checked = 0;
  for (const [at, fittings] of surveyed) {
    if (!model.entries.has(at)) continue; // draft without this level
    for (const fitting of fittings) {
      const pin = endpoint(model, defs, { at, fitting });
      assert.equal(socketCasting(meshes, pin)?.geometry.type, "BoxGeometry", at + "." + fitting);
      checked++;
    }
  }
  if (process.env.SCENE_CLEARANCE_STRICT === "1") assert.equal(checked, 22);
  t.diagnostic(checked + " surveyed pins present and seated");
});

test("cancellation in a twice-rotated flattened parent cannot seat its box or clear its paint", () => {
  const world = new Group(), parent = new Group(), box = new Mesh(new BoxGeometry(2, 2, 2));
  parent.rotation.set(0.5, 0.5, 0.5);
  parent.scale.set(1, 1e-5, 0);
  box.rotation.set(0.5, 0.5, 0.5);
  world.add(parent);
  parent.add(box);
  world.updateMatrixWorld(true);
  const socket = { part: { slug: "flattened box" } };
  const meshes = obstacles({ world, motion: new Map([[box, socket]]) });
  const pin = { socket, position: new Vector3() };
  const free = { position: parent.localToWorld(new Vector3(-2, 0, 0)) };
  assert.equal(fullRank(box.matrixWorld), false);
  assert.equal(convexCasting(meshes[0].mesh), false);
  assert.equal(socketCasting(meshes, pin), undefined);
  assert.deepEqual(intersections(meshes, pin, free), ["flattened box"]);
});

test("an ill-conditioned solid still obstructs a segment entirely inside it", () => {
  const box = new Mesh(new BoxGeometry(2, 2, 2)), world = new Group();
  box.scale.set(1e7, 1, 1);
  world.add(box); world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion: new Map([[box, { part: { slug: "long box" } }]]) });
  assert.equal(fullRank(box.matrixWorld), false);
  assert.deepEqual(intersections(meshes, { position: new Vector3() }, { position: new Vector3(1, 0, 0) }), ["long box"]);
});

function radialFixture(Storage, interleaved, normalized = false) {
  const geometry = new LatheGeometry([new Vector2(1, -1), new Vector2(1, 1)], 4);
  const source = geometry.attributes.position;
  const array = new Storage(source.count * (interleaved ? 4 : 3)).fill(37);
  const attribute = interleaved
    ? new InterleavedBufferAttribute(new InterleavedBuffer(array, 4), 3, 1, normalized)
    : new BufferAttribute(array, 3, normalized);
  for (let i = 0; i < source.count; i++) attribute.setXYZ(i, source.getX(i), source.getY(i), source.getZ(i));
  geometry.setAttribute("position", attribute);
  const world = new Group(), lathe = new Mesh(geometry), socket = { part: { slug: "turned housing" } };
  world.add(lathe);
  world.updateMatrixWorld(true);
  const meshes = obstacles({ world, motion: new Map([[lathe, socket]]) });
  const pin = z => ({ socket, position: new Vector3(0, 0, z) });
  return {
    seats: z => socketCasting(meshes, pin(z)) === lathe,
    hits: z => intersections(meshes, pin(z), { position: new Vector3(0, 0, 3) }),
  };
}

for (const Storage of [Float32Array, Float64Array]) for (const interleaved of [false, true]) {
  test("completed lathe uses " + Storage.name + (interleaved ? " stride four" : " packed positions"), () => {
    const { seats, hits } = radialFixture(Storage, interleaved);
    for (const z of [0, 1]) {
      assert.equal(seats(z), true);
      assert.deepEqual(hits(z), []);
    }
    const nearRim = 1 + 2 ** -26;
    assert.equal(seats(nearRim), Storage === Float32Array);
    assert.deepEqual(hits(nearRim), Storage === Float32Array ? [] : ["turned housing"]);
    assert.equal(seats(1 + 2 ** -23), false);
  });
}

test("normalized and integer positions cannot seat centre or radial face pins", () => {
  for (const [Storage, normalized] of [[Float32Array, true], [Int16Array, true], [Int16Array, false]]) {
    const { seats, hits } = radialFixture(Storage, false, normalized);
    assert.equal(seats(0), false);
    assert.equal(seats(1), false);
    assert.deepEqual(hits(1), ["turned housing"]);
  }
});

test("a near-tangent ray cannot turn a sheared Int16 face into a strict interior", () => {
  const geometry = new BoxGeometry(2, 2, 2);
  geometry.setAttribute("position", new BufferAttribute(Int16Array.from(geometry.attributes.position.array), 3));
  const box = new Mesh(geometry), world = new Group();
  box.matrixAutoUpdate = false;
  box.matrix.set(1, 0.7071067811865366, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  world.add(box);
  world.updateMatrixWorld(true);
  const socket = { part: { slug: "sheared box" } };
  const meshes = obstacles({ world, motion: new Map([[box, socket]]) });
  for (const x of [1, 1 - 1e-7]) {
    const pin = { socket, position: new Vector3(x, 0, 0) };
    const free = { position: new Vector3(3, 0, 0) };
    assert.equal(socketCasting(meshes, pin) === box, false);
    assert.deepEqual(intersections(meshes, pin, free), ["sheared box"]);
  }
});

test("a grazing triangle invalidates any one of the three interior probes", () => {
  const first = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
  const second = first.clone().cross(new Vector3(Math.sqrt(5), -Math.sqrt(7), Math.sqrt(11))).normalize();
  const directions = [first, second, first.clone().cross(second)];
  for (const [i, direction] of directions.entries()) {
    const box = new BoxGeometry(2, 2, 2).toNonIndexed();
    const positions = Array.from(box.attributes.position.array);
    // A separate open triangle intersects only this probe, half a metre
    // from the pin. The other two rays still cleanly exit the closed box.
    const center = direction.clone().multiplyScalar(0.5);
    const width = directions[(i + 1) % 3].clone().multiplyScalar(0.05);
    const length = direction.clone().multiplyScalar(0.1).addScaledVector(directions[(i + 2) % 3], 1e-9);
    for (const [x, y] of [[-1, -1], [1, -1], [0, 1]])
      positions.push(...center.clone().addScaledVector(length, x).addScaledVector(width, y).toArray());
    box.setAttribute("position", new BufferAttribute(Float64Array.from(positions), 3));
    const node = new Mesh(box), world = new Group();
    world.add(node);
    world.updateMatrixWorld(true);
    const socket = { part: { slug: "housing" } };
    const meshes = obstacles({ world, motion: new Map([[node, socket]]) });
    assert.equal(socketCasting(meshes, { socket, position: new Vector3() }) === node, false, "grazing probe " + i);
  }
});

test("each released tie eye follows its bin at a fixed offset", async t => {
  canvasFixture(t);
  const defs = await sceneDefinitions();
  const { model, spans } = prepared(readSceneParts(), defs);
  const ties = spans.filter(s => s.slug === "crates");
  if (!ties.length) return t.skip("Cabins is absent from this draft");
  const attached = new Map();
  for (let k = 0; k <= 128; k++) {
    model.pose({ cabin: k / 128, apart: 0, stride: 0 });
    for (const tie of ties) {
      const pin = endpoint(model, defs, tie.to), bin = pin.socket.joints.get("bin");
      if (!attached.has(tie.name)) attached.set(tie.name, { soffit: pin.node.position.y });
      const state = attached.get(tie.name);
      if (pin.node.position.y >= state.soffit) {
        assert.equal(state.offset, undefined, tie.name + " returned to its clamp");
        continue;
      }
      const offset = bin.worldToLocal(pin.position.clone());
      state.offset ??= offset;
      assert.ok(offset.distanceTo(state.offset) < 1e-12, tie.name + " changed offset after release");
    }
  }
  for (const { offset } of attached.values()) assert.ok(offset);
});

for (const kind of ["SkinnedMesh", "InstancedMesh", "morph attributes"]) {
  test("clearance registration rejects a hidden mesh with " + kind, () => {
    const geometry = new BoxGeometry();
    let mesh;
    if (kind === "SkinnedMesh") mesh = new SkinnedMesh(geometry);
    else if (kind === "InstancedMesh") mesh = new InstancedMesh(geometry, undefined, 2);
    else {
      geometry.morphAttributes.position = [geometry.attributes.position.clone()];
      mesh = new Mesh(geometry);
    }
    mesh.name = "test-casting";
    mesh.visible = false;
    const world = new Group();
    world.add(mesh);
    assert.throws(() => obstacles({ world, motion: new Map([[mesh, { part: { slug: "fixture" } }]]) }),
      new RegExp("test-casting.*" + kind));
  });
}

test("a batch with translated paint and an unknown Mesh subclass cannot register as rigid paint", () => {
  const batch = new BatchedMesh(1, 24, 36);
  const instance = batch.addInstance(batch.addGeometry(new BoxGeometry(2, 2, 2)));
  batch.setMatrixAt(instance, batch.matrix.clone().makeTranslation(4, 0, 0));
  class CustomMesh extends Mesh {}
  for (const mesh of [batch, new CustomMesh(new BoxGeometry())]) {
    mesh.name = "moving-paint";
    const world = new Group();
    world.add(mesh);
    assert.throws(() => obstacles({ world, motion: new Map([[mesh, {}]]) }),
      new RegExp("moving-paint.*" + mesh.constructor.name));
  }
});

test("partial draw ranges and incomplete material groups cannot supply missing walls for a seat", () => {
  for (const kind of ["range", "group gap", "group overlap", "missing material"]) {
    const g = new BoxGeometry(2, 2, 2), node = new Mesh(g), world = new Group(), socket = {};
    if (kind === "range") g.setDrawRange(0, 6); // only +X is painted
    if (kind === "group gap") g.groups.pop();
    if (kind === "group overlap") g.groups.push({ ...g.groups[0] });
    if (kind === "missing material") node.material = [node.material];
    world.add(node); world.updateMatrixWorld(true);
    const meshes = obstacles({ world, motion: new Map([[node, socket]]) });
    const pin = { socket, position: new Vector3(0.99, 0.1, 0.2) };
    assert.equal(socketCasting(meshes, pin), undefined, kind);
    assert.equal(meshHits(meshes, pin, { position: new Vector3(3, 0.1, 0.2) }).length, 1, kind);
    if (kind === "range" || kind === "missing material")
      assert.equal(meshHits(meshes, { position: new Vector3() }, { position: new Vector3(-2, 0, 0) }).length, 0, kind);
  }
});
