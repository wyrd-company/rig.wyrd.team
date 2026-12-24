import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { meshHits, obstacles, socketCasting } from "./clearance.js";
import { pathGeometry } from "./path-geometry.js";
import { interiorVote, touchesSocketFace } from "./clearance-distance.js";
import { measureWeld, seatTopology } from "./seat-castings.js";

function fixture(geometry, scale = 1) {
  const mesh = new Mesh(geometry), world = new Group(), socket = {};
  world.add(mesh); mesh.scale.setScalar(scale); world.updateMatrixWorld(true);
  const rows = obstacles({ world, motion: new Map([[mesh, socket]]) });
  return {
    seat: p => socketCasting(rows, { position: p, socket }),
    crossing: (a, b) => meshHits(rows, { position: a, socket }, { position: b }).length,
    topology: rows[0].topology,
  };
}

test("the generator's radial seams validate without changing any painted vertex", () => {
  for (const g of [new CylinderGeometry(1, 1, 2), new SphereGeometry(), new TorusGeometry()]) {
    const before = g.attributes.position.array.slice();
    const topology = seatTopology(g);
    assert.ok(topology, g.type);
    assert.ok(topology.largestGap > 0 && topology.largestGap <= 4 * topology.step, g.type);
    assert.deepEqual(g.attributes.position.array, before);
  }
  assert.ok(seatTopology(new BoxGeometry().toNonIndexed()));
});

test("a seam wider than four stored steps has no eligible casting", () => {
  const g = new CylinderGeometry(1, 1, 2, 8), p = g.attributes.position;
  const step = 2 ** -23;
  for (const i of [8, 17]) p.setX(i, p.getX(i) + 5 * step);
  assert.equal(fixture(g).topology, undefined);
});

test("open, flipped, nonmanifold, pinched and degenerate triangles cannot seat a pin", () => {
  const box = () => new BoxGeometry(2, 2, 2);
  for (const kind of ["open", "flipped", "duplicate", "pinched", "degenerate", "inward"]) {
    let g = box();
    const ix = Array.from(g.index.array);
    if (kind === "open") ix.splice(0, 3);
    if (kind === "duplicate") ix.push(...ix.slice(0, 3));
    if (kind === "flipped") [ix[0], ix[1]] = [ix[1], ix[0]];
    if (kind === "degenerate") ix[1] = ix[0];
    if (kind === "inward") ix.reverse();
    g.setIndex(ix); g.clearGroups();
    if (kind === "pinched") g = mergeGeometries([g, box().translate(2, 2, 2)]);
    assert.equal(fixture(g).topology, undefined, kind);
  }
});

test("ill-scaled storage and world transforms cannot seat even a regular closed solid", () => {
  for (const [size, scale] of [[1e-7, 1], [1e7, 1], [1, 1e-7], [1, 1e7]]) {
    const g = new BoxGeometry(size, size, size);
    assert.equal(fixture(g, scale).seat(new Vector3()), undefined);
  }
});

test("all three underflow-prone slab entry tiles still report the paint hit", () => {
  const d = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
  const e = d.clone().cross(new Vector3(Math.sqrt(5), -Math.sqrt(7), Math.sqrt(11))).normalize();
  const xs = [-2, 2], zs = [-2, 2];
  for (const v of [d, e, d.clone().cross(e)]) {
    const h = v.clone().multiplyScalar(0.01 / v.y);
    xs.push(h.x - 1e-7, h.x + 1.5e-7); zs.push(h.z - 1.7e-7, h.z + 1.3e-7);
  }
  xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  const positions = [];
  function quad(a, b, c, d) { positions.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const lo = 0.01, hi = 0.02;
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1], b = xs[i];
    for (let j = 1; j < zs.length; j++) {
      const c = zs[j - 1], d = zs[j];
      quad([a,lo,c],[b,lo,c],[b,lo,d],[a,lo,d]);
      quad([a,hi,d],[b,hi,d],[b,hi,c],[a,hi,c]);
    }
    quad([a,lo,-2],[a,hi,-2],[b,hi,-2],[b,lo,-2]);
    quad([a,lo,2],[b,lo,2],[b,hi,2],[a,hi,2]);
  }
  for (let j = 1; j < zs.length; j++) {
    const a = zs[j-1], b = zs[j];
    quad([-2,lo,a],[-2,lo,b],[-2,hi,b],[-2,hi,a]);
    quad([2,lo,a],[2,hi,a],[2,hi,b],[2,lo,b]);
  }
  positions.push(-2,-1,-2, -1,-1,-2, -2,-1,-1);
  for (const scale of [1, 1e75]) {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(Float64Array.from(positions, x => x / scale), 3));
    const f = fixture(g, scale);
    assert.equal(f.seat(new Vector3()), undefined);
    assert.equal(f.crossing(new Vector3(), new Vector3(0, 0.05, 0)), 1);
  }
});

test("a ray through or within the tolerance of a welded edge cannot vote inside", () => {
  const base = new BoxGeometry(2, 2, 2), g = base.clone(), p = g.attributes.position;
  // Separate the +X paint from its neighbours by one stored step.
  for (let i = 0; i < 4; i++) p.setX(i, 1 + 2 ** -23);
  const cast = fixture(g), control = fixture(base), d = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
  for (const offset of [0, 2 ** -23]) {
    const pin = new Vector3(1, 0.23, 1 - offset).addScaledVector(d, -0.6);
    if (offset) assert.ok(control.seat(pin));
    assert.equal(cast.seat(pin), undefined);
  }
});

test("three signed probes distinguish material from a reverse-wound cavity", () => {
  const outer = new BoxGeometry(4, 4, 4), inner = new BoxGeometry(2, 2, 2);
  inner.index.array.reverse();
  const f = fixture(mergeGeometries([outer, inner]));
  assert.ok(f.topology);
  assert.ok(f.seat(new Vector3(1.4, 0.17, 0.29)));
  assert.equal(f.seat(new Vector3()), undefined);
  assert.equal(f.crossing(new Vector3(), new Vector3(3, 0, 0)), 1);
  assert.equal(f.crossing(new Vector3(), new Vector3(0.2, 0.1, 0.3)), 0); // wholly inside the void
  assert.equal(f.crossing(new Vector3(-1.4, 0.1, 0.2), new Vector3(3, 0.1, 0.2)), 1); // re-entry after the void
  inner.translate(6, 0, 0);
  assert.equal(fixture(mergeGeometries([outer, inner])).topology, undefined);
});

test("winding minus one in a folded corner and plus two in overlapping shells give no seat", () => {
  const folded = new BoxGeometry(2, 2, 2), p = folded.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (p.getX(i) === 1 && p.getY(i) === 1 && p.getZ(i) === 1) p.setXYZ(i, -1.2, -1.2, -1.2);
  const f = fixture(folded), pin = new Vector3(-1.08, -1.08, -1.08);
  assert.ok(f.topology);
  assert.equal(f.seat(pin), undefined);
  assert.equal(f.crossing(pin, new Vector3(-2, -2, -2)), 1);
  const positive = new BoxGeometry(2, 2, 2);
  const doubled = fixture(mergeGeometries([positive, positive.clone().translate(0.6, 0.3, 0.2)]));
  assert.ok(doubled.topology);
  assert.equal(doubled.seat(new Vector3()), undefined);
  assert.ok(doubled.seat(new Vector3(-0.8, 0.1, 0.2)));
});

test("registration reads the current indices and positions even after an earlier successful seat", () => {
  const origin = new Vector3(0.2, 0.3, 0.4);
  for (const change of ["replace index", "edit index", "edit position"]) {
    const g = new BoxGeometry(2, 2, 2);
    assert.ok(fixture(g).seat(origin));
    g.clearGroups();
    if (change === "replace index") g.setIndex(Array.from(g.index.array).slice(0, 6));
    if (change === "edit index") g.index.array[1] = g.index.array[0];
    if (change === "edit position") g.attributes.position.setX(0, 0.5);
    assert.equal(fixture(g).seat(origin), undefined, change);
  }
});

function offsetWall(scale = 1, wallX = 65536) {
  // At storage X = 65536 one Float32 step is 2^-7. Move just the −X
  // wall two steps inward; the four side walls still end at the old X.
  const g = new BoxGeometry(2, 2, 2).translate(wallX + 1, 0, 0);
  const p = g.attributes.position, step = wallX * 2 ** -23;
  for (let i = 4; i < 8; i++) p.setX(i, wallX + 2 * step);
  const mesh = new Mesh(g), world = new Group(), socket = {};
  world.add(mesh);
  mesh.scale.setScalar(scale);
  mesh.position.x = -wallX * scale;
  world.updateMatrixWorld(true);
  return { rows: obstacles({ world, motion: new Map([[mesh, socket]]) }), socket, step };
}

test("a locally admissible weld moving a wall 15.625 mm cannot register a seat", () => {
  const { rows, socket, step } = offsetWall();
  const pin = { socket, position: new Vector3(step, 0.23, 0.17) };
  const free = { position: new Vector3(3, 0.23, 0.17) };
  assert.ok(seatTopology(rows[0].mesh.geometry)); // passes the four-step local cap
  assert.equal(meshHits(rows, pin, free).length, 1);
  assert.equal(rows[0].topology, undefined);
  assert.equal(socketCasting(rows, pin), undefined);
});

test("the physical weld limit follows each instance's linear transform", () => {
  const geometry = offsetWall(1, 32).rows[0].node.geometry, world = new Group(), motion = new Map();
  // The gap is along X. Stretching Y cannot enlarge it. Sharing the same
  // geometry between differently scaled or sheared instances must be safe.
  for (const xScale of [0.125, 0.25]) {
    const mesh = new Mesh(geometry);
    mesh.scale.set(xScale, 4, 1);
    motion.set(mesh, {}); world.add(mesh);
  }
  const sheared = new Mesh(geometry);
  sheared.matrixAutoUpdate = false;
  sheared.matrix.set(0.125, 0, 0, 0, 0.125, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  motion.set(sheared, {}); world.add(sheared);
  world.updateMatrixWorld(true);
  const [small, large, shear] = obstacles({ world, motion });
  assert.equal(small.topology.weldDisplacement, 2 ** -20);
  assert.equal(large.topology, undefined);
  assert.equal(shear.topology, undefined);
});

test("the displaced face still reports its paint hit if only the registration cap is bypassed", () => {
  const { rows, socket, step } = offsetWall(), row = rows[0];
  assert.equal(row.topology, undefined);
  const local = seatTopology(row.mesh.geometry), weld = measureWeld(local, row.mesh.matrixWorld);
  assert.equal(weld.displacement, 2 * step);
  // Inject the measured, over-budget proxy at the registration boundary;
  // the normal socket selector and narrow phase still have to refuse it.
  row.topology = { ...local, weldDisplacement: weld.displacement };
  const pin = { socket, position: new Vector3(step, 0.23, 0.17) };
  assert.equal(meshHits(rows, pin, { position: new Vector3(3, 0.23, 0.17) }).length, 1);
  assert.equal(socketCasting(rows, pin), undefined);
});

test("a sub-micrometre weld keeps a pin just beyond the ordinary guard out of the seat", () => {
  const scale = 0.125, { rows, socket } = offsetWall(scale, 32), row = rows[0];
  const displacement = row.topology.weldDisplacement;
  assert.equal(displacement, 2 ** -20); // 0.95367431640625 µm
  // The 0.25 m box has a 1 µm ordinary guard. The painted wall is
  // at +displacement; the proxy wall is at zero. Exercise both sides.
  const pin = x => ({ socket, position: new Vector3(x, 0.23 * scale, 0.17 * scale) });
  const exterior = pin(-1.05e-6);
  assert.equal(interiorVote(row.mesh, row.topology, exterior.position), undefined);
  assert.equal(socketCasting(rows, exterior), undefined);
  assert.equal(meshHits(rows, exterior, pin(3 * scale)).length, 1);
  const nearInterior = pin(displacement + 1.05e-6);
  assert.equal(socketCasting(rows, nearInterior), undefined);
  assert.equal(socketCasting(rows, pin(displacement + 2.1e-6)), row.node);
});

test("the applied displacement extends the seam exclusion independently of the boundary guard", () => {
  const g = new BoxGeometry(2, 2, 2), mesh = new Mesh(g), world = new Group(), socket = {};
  const p = g.attributes.position, step = 2 ** -23;
  for (let i = 0; i < 4; i++) p.setX(i, 1 + step);
  world.add(mesh); world.updateMatrixWorld(true);
  const [row] = obstacles({ world, motion: new Map([[mesh, socket]]) });
  const d = new Vector3(1, Math.sqrt(2), Math.sqrt(3)).normalize();
  // The pin is deep inside the box. Its first probe passes the welded
  // vertical edge at 13 steps, between the old and expanded seam radii.
  const pin = new Vector3(1, 0.23, 1 - 26 * step).addScaledVector(d, -0.6);
  assert.equal(interiorVote(row.mesh, { ...row.topology, weldDisplacement: 0 }, pin), "inside");
  assert.equal(interiorVote(row.mesh, row.topology, pin), undefined);
});

// A path of one authored slide, for a machine whose engine moves by itself.
const sliding = { coordinate: "slide", stops: [0, 1] };
const engineSlides = () => [["engine", t => t >= 0.4 && t < 0.63 ? 2 * 1.5 / 0.23 : 0]];

test("a swept parent scale revokes and restores the weld allowance on the same carrier", () => {
  const geometry = offsetWall(1, 32).rows[0].node.geometry;
  for (const reverse of [false, true]) {
    const world = new Group(), frame = new Group(), engine = new Group(), pin = new Group();
    const mesh = new Mesh(geometry);
    world.add(frame); frame.add(engine); engine.add(mesh, pin);
    mesh.position.x = -32;
    pin.position.set(0.5, 0.23, 0.17);
    const owner = { frame, part: { slug: "machine", kind: "machine" },
      body: { fittings: { out: "pin" } }, joints: new Map([["engine", engine], ["pin", pin]]) };
    const motion = new Map([[frame, owner]]), instances = new Map([["machine", [owner]]]);
    function apply({ slide = 0 }) { engine.scale.setScalar(0.125); engine.scale.x *= 1 + (reverse ? 1 - slide : slide); }
    const model = { world, motion, instances, pose(pose) { apply(pose); world.updateMatrixWorld(true); } };
    const cable = [{ at: "machine", fitting: "out" }, { through: [1, 0, 0] }];
    const ready = new Map([["wire", { cables: [cable] }]]);
    const path = pathGeometry({ model, ready, spans: [] }, { points: new Map() }, [{ frame, apply }], sliding, engineSlides);
    const [segment] = path.segments, [row] = path.meshes;
    for (const t of [0, 1, 0.02, 0]) {
      path.set(t);
      assert.equal(path.deformedCarrier(), t === 0 ? undefined : engine);
      const a = segment.a.update(), b = segment.b.update();
      const seat = a.seat(), swept = row.update();
      world.updateMatrixWorld(true);
      const fresh = obstacles(model), expected = socketCasting(fresh, a);
      const allowed = (reverse ? 1 - t : t) < 0.04;
      assert.equal(expected === mesh, allowed);
      assert.equal(seat === mesh, allowed, "sweep seat at  " + t);
      assert.equal(swept.topology?.weldDisplacement, fresh[0].topology?.weldDisplacement);
      assert.equal(meshHits([swept], a, b, undefined, [seat, undefined]).length, allowed ? 0 : 1);
    }
  }
});

const distantFaces = [
  { Storage: Float32Array, rotation: [0.5, 0.7, 0.3], origin: [1e13, 0.7e13, -0.3e13],
    point: [10000000000000.74, 7000000000000.547, -3000000000000.399], gap: 0.003 },
  { Storage: Float64Array, rotation: [0, 0, 0.5], origin: [1e13, 1e13, 0],
    point: [10000000000000.875, 10000000000000.488, 0], gap: 0.00197 },
  { Storage: Float32Array, rotation: [0.5, 0.7, 0.3], origin: [1e10, 0.7e10, -0.3e10],
    point: [10000000000.73068, 7000000000.554409, -3000000000.3984256], gap: 3e-6 },
];

function distantBox({ Storage, rotation, origin, point, gap }) {
  const geometry = new BoxGeometry(2, 2, 2);
  geometry.setAttribute("position", new BufferAttribute(new Storage(geometry.attributes.position.array), 3));
  const world = new Group(), mesh = new Mesh(geometry), socket = {};
  mesh.rotation.set(...rotation); mesh.position.set(...origin);
  world.add(mesh); world.updateMatrixWorld(true);
  const [row] = obstacles({ world, motion: new Map([[mesh, socket]]) });
  const pin = { socket, position: new Vector3(...point) };
  const normal = new Vector3(1, 0, 0).applyQuaternion(mesh.quaternion);
  assert.ok(pin.position.clone().sub(mesh.position).dot(normal) - 1 > gap);
  const end = { position: pin.position.clone().addScaledVector(normal, -5) };
  return { row, pin, end };
}

for (const spec of distantFaces) {
  test(spec.Storage.name + " face at offset " + spec.origin[0] + " rejects an exterior pin independently of registration", () => {
    const { row, pin, end } = distantBox(spec);
    // Supply validated local topology directly so a registration limit cannot mask an arithmetic error.
    const admitted = { ...row, topology: { ...row.localTopology, weldDisplacement: 0 } };
    assert.ok(admitted.topology.geometry);
    assert.equal(meshHits([admitted], pin, end, undefined, [null, null]).length, 1);
    assert.equal(socketCasting([admitted], pin), undefined);
    assert.equal(meshHits([admitted], pin, end).length, 1);
  });
}

test("the world-origin limit independently disqualifies every distant casting", () => {
  for (const spec of distantFaces) {
    const { row, pin, end } = distantBox(spec);
    assert.ok(row.localTopology);
    assert.equal(row.topology, undefined); // registration, before either point predicate
    assert.equal(meshHits([row], pin, end).length, 1);
  }
});

function slidingBox(apply) {
  const world = new Group(), frame = new Group(), engine = new Group();
  const mesh = new Mesh(new BoxGeometry(2, 2, 2));
  world.add(frame); frame.add(engine); engine.add(mesh);
  const owner = { frame, part: { slug: "machine", kind: "machine" },
    body: { fittings: { out: "engine" } }, joints: new Map([["engine", engine]]) };
  const motion = new Map([[frame, owner]]), instances = new Map([["machine", [owner]]]);
  const callback = { frame, apply: ({ slide = 0 }) => apply(engine, slide) };
  const model = { world, motion, instances, pose(pose) { callback.apply(pose); world.updateMatrixWorld(true); } };
  const ready = new Map([["wire", { cables: [[{ at: "machine", fitting: "out" }, { at: "machine", fitting: "out", offset: [3, 0, 0] }]] }]]);
  return { engine, mesh, path: pathGeometry({ model, ready, spans: [] }, { points: new Map() }, [callback], sliding, engineSlides) };
}

test("shared translation can revoke a seat during an otherwise rigid cable departure", () => {
  const { mesh, path } = slidingBox((engine, t) => {
    const u = Math.max(0, Math.min(1, (t - 0.4) / 0.23));
    engine.position.set(6000 + 2 * u * u * (3 - 2 * u), 7999.8, 0);
  });
  const [{ a, b }] = path.segments, [row] = path.meshes;
  path.set(0.4);
  assert.ok(a.prepareSeat(0.4, 0.515, 0.23) > 0);
  assert.equal(a.seat(), mesh);
  assert.equal(a.stableSeat(undefined, 0.515, 0.115), undefined);
  for (const [t, valid] of [[0.5, false], [1, false], [0, true]]) {
    path.set(t);
    const seat = a.seat();
    assert.equal(!!row.update().topology, valid);
    assert.equal(seat === mesh, valid);
    assert.equal(meshHits([row], a.update(), b.update(), undefined, [seat, null]).length, valid ? 0 : 1);
  }
});

test("switching to a manual carrier matrix during motion requires a new bound", () => {
  const { engine, path } = slidingBox((node, t) => { node.matrixAutoUpdate = t < 0.5; });
  for (const t of [0, 0.75, 0]) {
    path.set(t);
    assert.equal(path.deformedCarrier(), t < 0.5 ? undefined : engine);
  }
});


test("world roundoff alone can exhaust the face budget with zero reconstruction residual", () => {
  for (const Storage of [Float32Array, Float64Array]) {
    for (const x of [1e5, 1e10]) {
      const { row } = distantBox({ Storage, rotation: [0, 0, 0], origin: [x, 0, 0], point: [x + 2, 0, 0], gap: 0.5 });
      const { faces, shells } = row.localTopology;
      const face = new Vector3(x + 1, 0, 0);
      assert.equal(touchesSocketFace(row.mesh, faces, shells, face), x === 1e5);
    }
  }
});

const cancellingFaces = [
  { Storage: Float64Array, u: 180000.22363281343, center: [989970.8750000002, -989962.3, -989996.5999999999],
    w: 2 ** -19, h: 2 ** -18, point: [0.000244140625, -2969886.9000000004, -2969989.8] },
  { Storage: Float32Array, u: 180000.01638436667, center: [989003.125, -989000.0625, -989012.3125],
    w: 1, h: 1, point: [0.000091552734375, -2967000.1875, -2967036.9375] },
];

function cancellingBox({ Storage, u, center: [x, y, z], w, h, point }) {
  const geometry = new BoxGeometry(2, 2, 2), signs = geometry.attributes.position;
  const vertices = [];
  for (let i = 0; i < signs.count; i++) {
    const sx = signs.getX(i), sy = signs.getY(i), sz = signs.getZ(i);
    vertices.push(x + sx*w, y + sy*w, z + (sz > 0 ? 0 : -h) - 4*sx*w - 3*sy*w);
  }
  geometry.setAttribute("position", new BufferAttribute(new Storage(vertices), 3));
  const mesh = new Mesh(geometry), world = new Group(), socket = {};
  mesh.matrixAutoUpdate = false;
  mesh.matrix.set(4*u, 3*u, u, 0, 0, 3, 0, 0, 0, 0, 3, 0, 0, 0, 0, 1);
  world.add(mesh); world.updateMatrixWorld(true);
  const [row] = obstacles({ world, motion: new Map([[mesh, socket]]) });
  const pin = { socket, position: new Vector3(...point) };
  const end = { position: pin.position.clone().sub(new Vector3(10, 0, 0)) };
  return { row, pin, end };
}

for (const spec of cancellingFaces) {
  test(spec.Storage.name + " linear cancellation at zero translation cannot seat an exterior pin", () => {
    const { row, pin, end } = cancellingBox(spec);
    // Admit the intrinsic closed shell directly to isolate the arithmetic from the eligibility envelope.
    const topology = { ...seatTopology(row.mesh.geometry), weldDisplacement: 0 };
    assert.ok(topology.geometry);
    assert.equal(meshHits([row], pin, end, undefined, [null, null]).length, 1);
    assert.equal(touchesSocketFace(row.mesh, topology.faces, topology.shells, pin.position), false);
    assert.equal(interiorVote(row.mesh, topology, pin.position), undefined);
    assert.equal(meshHits([{ ...row, topology }], pin, end).length, 1);
  });
}

test("projective or non-finite painted matrices fail registration before seating or foreign collisions", () => {
  for (const [name, index, value] of [["tapered socket", 3, 0.5], ["doubled foreign box", 15, 0.5],
    ["projective Y", 7, 1e-20], ["projective Z", 11, 1e-20], ["non-finite origin", 12, Infinity],
    ["non-finite linear entry", 2, NaN]]) {
    const mesh = new Mesh(new BoxGeometry(2, 2, 2)), world = new Group();
    mesh.name = name; mesh.matrixAutoUpdate = false; mesh.matrix.elements[index] = value;
    world.add(mesh); world.updateMatrixWorld(true);
    assert.throws(() => obstacles({ world, motion: new Map([[mesh, {}]]) }), new RegExp(name + ".*finite affine"));
  }
});

test("a painted world matrix must remain finite and affine at every replay pose", () => {
  for (const [index, value] of [[3, 0.5], [15, 0.5], [12, Infinity]]) {
    const { mesh, path } = slidingBox((node, t) => {
      node.matrixAutoUpdate = false;
      node.matrix.identity();
      if (t === 0.5) node.matrix.elements[index] = value;
    });
    mesh.name = "swept paint";
    path.set(0.5);
    assert.throws(() => path.deformedCarrier(), /swept paint.*finite affine/);
    assert.throws(() => path.meshes[0].update(), /swept paint.*finite affine/);
    path.set(1);
    assert.equal(path.deformedCarrier(), undefined);
    assert.ok(path.meshes[0].update().topology);
  }
});

test("the scene envelope alone denies both linear-cancellation castings", () => {
  for (const spec of cancellingFaces) assert.equal(cancellingBox(spec).row.topology, undefined);
});

const domainCases = [
  ["world translation", mesh => mesh.position.set(6001, 8000, 0)],
  ["smallest singular value", mesh => mesh.scale.setScalar(0.099)],
  ["largest singular value", mesh => mesh.scale.setScalar(10.01)],
  ["rank ratio", mesh => mesh.scale.set(0.105, 9.9, 9.9)],
  ["local coordinate magnitude", mesh => mesh.geometry.translate(1000, 0, 0)],
  ["smallest local axis extent", mesh => mesh.geometry.scale(0.00049, 1, 1)],
  ["largest local axis extent", mesh => mesh.geometry.scale(501, 1, 1)],
];
for (const [limit, change] of domainCases) {
  test("seat eligibility enforces the " + limit + " limit", () => {
    const world = new Group(), mesh = new Mesh(new BoxGeometry(2, 2, 2)), socket = {};
    world.add(mesh);
    const model = { world, motion: new Map([[mesh, socket]]) };
    world.updateMatrixWorld(true);
    assert.ok(obstacles(model)[0].topology);
    change(mesh); world.updateMatrixWorld(true);
    const [row] = obstacles(model);
    assert.equal(row.topology, undefined);
    const a = row.box.getCenter(new Vector3()), b = a.clone(); b.x = row.box.max.x + 1;
    assert.equal(meshHits([row], { position: a, socket }, { position: b }).length, 1);
  });
}
