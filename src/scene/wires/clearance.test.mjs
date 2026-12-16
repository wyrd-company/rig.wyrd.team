import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, Group, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { obstacles } from "../../../tests/scene/clearance.js";
import { verifyWireHosts, wireHits, wireProbe } from "../../../tests/scene/wire-clearance.js";

function box(x, y, length = 0.1) {
  const world = new Group(), node = new Mesh(new BoxGeometry(length, 1, 1));
  node.position.set(x, y - 0.5, 0);
  world.add(node);
  world.updateMatrixWorld();
  return obstacles({ world, motion: new Map([[node, {}]]) })[0];
}

function run(part, y, { end = y, length = 1, carrier, previous, host, sag } = {}) {
  const span = { from: { carrier, sag }, start: { carrier, hosts: host ? [host] : [] }, end: { hosts: [] }, previous };
  return wireHits(span, [part], { position: new Vector3(0, y, 0) }, { position: new Vector3(length, end, 0) }).length;
}

test("the jacket keeps two centimetres outside its radius, including at mid-sag", () => {
  const part = box(0.5, 0);
  assert.equal(run(part, 0.079), 1);
  assert.equal(run(part, 0.081), 0);
  assert.equal(run(box(2, 0), 0.22, { length: 4 }), 1);
  assert.equal(run(box(2, 0), 0.22, { length: 4, sag: 0.02 }), 0);
});

test("only the named casting can carry a span, within one centimetre of contact everywhere", () => {
  const part = box(0.5, 0, 2), carrier = part.node;
  assert.equal(run(part, 0.06, { carrier }), 0);
  assert.equal(run(part, 0.049, { carrier }), 1);
  assert.equal(run(part, 0.071, { carrier }), 1);
  assert.equal(run(part, 0.06), 1);
  assert.equal(run(part, 0.06, { carrier: box(0, 0).node }), 1);
  const short = box(0.5, 0);
  assert.equal(run(short, 0.06, { carrier: short.node }), 1);
});

test("the departure must clear the carrier within the lead and cannot sink into it", () => {
  const part = box(0.5, 0, 2), previous = part.node;
  assert.equal(run(part, 0.06, { previous, end: 0.2 }), 0);
  assert.equal(run(part, 0.06, { previous, end: 0.09 }), 1);
  assert.equal(run(part, 0.04, { previous, end: 0.2 }), 1);
});

test("a named neighbour must be close at this pose and cannot excuse a later contact", () => {
  const part = box(0, 0);
  assert.equal(run(part, 0.06, { host: part.node }), 0);
  assert.equal(run(part, 0.06), 1);
  const moved = box(0.2, 0);
  assert.equal(run(moved, 0.06, { host: moved.node }), 1);
  const wide = box(0.2, 0, 0.6);
  assert.equal(run(wide, 0.06, { host: wide.node }), 1);
});

test("a named casting touching the lead qualifies below eight centimetres only", () => {
  // The front face is the stated distance from the pin. Even the larger
  // box contact, including its margin, ends inside the 30 cm lead.
  for (const gap of [0.075, 0.088]) {
    const part = box(gap + 0.05, 0.5);
    assert.equal(run(part, 0, { host: part.node }), gap < 0.08 ? 0 : 1, "gap " + gap);
  }
});

test("a carried span keeps its band and a separate neighbour can touch the lead", () => {
  const post = box(0.5, 0, 2);
  function hits(gap, height) {
    const lip = box(gap + 0.05, 0.5);
    const carrier = post.node, start = { carrier, hosts: [lip.node] };
    const span = { from: { carrier }, start, end: { hosts: [] } };
    const a = { position: new Vector3(0, height, 0) }, b = { position: new Vector3(1, height, 0) };
    return wireHits(span, [post, lip], a, b).map(m => m === post ? "post" : "lip");
  }
  assert.deepEqual(hits(0.075, 0.06), []);
  assert.deepEqual(hits(0.088, 0.06), ["lip"]);
  assert.deepEqual(hits(0.075, 0.071), ["post"]);
  assert.deepEqual(hits(0.088, 0.049), ["post", "lip"]);
});

test("a change of span class during a sweep must also clear the hanging path", () => {
  const part = box(1, 0);
  const span = { from: {}, start: { hosts: [] }, end: { hosts: [] } };
  const seats = [null, null], a = new Vector3(0, 0.12, 0), b = new Vector3(2, 0.12, 0);
  assert.equal(wireProbe(span, part, a, b, seats, seats, 0), "clear");
  assert.equal(wireProbe(span, part, a, b, seats, seats, 0.001), "refine");
});

test("crossing the host threshold only certifies a lead directed away from the body", () => {
  const part = box(-0.13, 0.5);
  const span = { from: {}, start: { hosts: [part.node] }, end: { hosts: [] } };
  const seats = [null, null], p = new Vector3(), away = new Vector3(1, 0, 0);
  assert.equal(wireProbe(span, part, p, away, seats, seats, 0.001), "clear");
  const along = new Vector3(0, 1, 0);
  assert.notEqual(wireProbe(span, part, p, along, seats, seats, 0.001), "clear");
});

test("a recessed outlet's connected departure stays within its own limit", () => {
  const seats = { position: new Vector3(1, 0, 0) };
  function departure(width, recessed) {
    const m = box(0, 0.5, width);
    const pin = { position: new Vector3(), socket: m.owner };
    const start = { hosts: [], deck: recessed && m.node };
    return wireHits({ from: {}, start, end: { hosts: [] } }, [m], pin, seats).length;
  }
  assert.equal(departure(0.64, false), 1);
  assert.equal(departure(0.64, true), 0);
  // The pin is centred, so the first full gap is half the width plus 8 cm.
  assert.equal(departure(0.69, true), 0); // 0.425 m
  assert.equal(departure(0.71, true), 1); // 0.435 m
  assert.equal(departure(0.72, true), 1);

  // Both contacts end before 43 cm, but the second follows open air.
  const slab = new BoxGeometry(0.04, 1, 1);
  const node = new Mesh(mergeGeometries([slab, slab.clone().translate(0.28, 0, 0)]));
  const world = new Group();
  world.add(node);
  world.updateMatrixWorld();
  const [m] = obstacles({ world, motion: new Map([[node, {}]]) });
  const span = { from: {}, start: { deck: node, hosts: [] }, end: { hosts: [] } };
  const mounted = [node, null];
  assert.equal(wireProbe(span, m, new Vector3(), seats.position, mounted, mounted, 0), "hit");
});

test("a light accepts its own line at either end, while an unrelated cable must clear it", () => {
  const m = box(0, 0.5, 4);
  const light = { hosts: [], light: true }, other = { hosts: [] };
  const pin = { position: new Vector3(), socket: m.owner };
  const far = { position: new Vector3(100, 0, 0) };
  const span = { from: { at: "horizon-github", fitting: "line" }, start: light, end: other };
  assert.equal(wireHits(span, [m], pin, far).length, 0);
  assert.equal(wireHits({ from: {}, to: span.from, start: other, end: light }, [m], far, pin).length, 0);
  assert.equal(wireHits(span, [m], { position: pin.position }, far).length, 1);
  assert.equal(wireHits({ from: {}, start: other, end: other }, [m], pin, far).length, 1);
});

test("a named neighbour must have at least one qualifying pose across the sweep", () => {
  const m = box(0, 0);
  const start = { key: "outlet", names: ["stand#0"], hosts: [m.node], witnessed: new Set() };
  const span = { from: {}, start, end: { hosts: [] } };
  const spans = new Map([["cable", span]]);
  const seats = [null, null];
  const check = y => wireProbe(span, m, new Vector3(0, y, 0), new Vector3(1, y, 0), seats, seats, 0);
  assert.equal(check(0.4), "clear");
  assert.throws(() => verifyWireHosts(spans), /stand#0 never within/);
  assert.equal(check(0.04), "clear");
  assert.equal(check(0.4), "clear");
  verifyWireHosts(spans);
});
