import assert from "node:assert/strict";
import test from "node:test";
import { BoxGeometry, Group, Mesh, Vector3 } from "three";
import { obstacles } from "../../../tests/scene/clearance.js";
import { wireHits, wireProbe } from "../../../tests/scene/wire-clearance.js";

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
  assert.equal(departure(0.72, true), 1);
});

test("a light accepts its own line at either end, while an unrelated cable must clear it", () => {
  const m = box(0, 0.5, 4);
  const light = { hosts: [], light: true }, other = { hosts: [] };
  const pin = { position: new Vector3(), socket: m.owner };
  const far = { position: new Vector3(100, 0, 0) };
  const span = { from: {}, start: light, end: other };
  assert.equal(wireHits(span, [m], pin, far).length, 0);
  assert.equal(wireHits({ ...span, start: other, end: light }, [m], far, pin).length, 0);
  assert.equal(wireHits(span, [m], { position: pin.position }, far).length, 1);
  assert.equal(wireHits({ ...span, start: other }, [m], pin, far).length, 1);
});
