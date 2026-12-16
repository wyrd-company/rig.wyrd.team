import test from "node:test";
import assert from "node:assert/strict";
import { BoxGeometry, Group, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { obstacles } from "./clearance.js";
import { apart, bears, clear, meets } from "./solid-geometry.js";

const v = (...xyz) => new Vector3(...xyz);
const frame = new Group();
const box = (position, ...size) => paint(position, new BoxGeometry(...size));
function paint(position, geometry) {
  const world = new Mesh(geometry);
  world.position.copy(position);
  world.updateMatrixWorld();
  return obstacles({ world, motion: new Map([[world, { part: { slug: "block" } }]]) });
}

test("Apart checks the margin, edge crossings and enclosed solids", () => {
  const a = box(v());
  assert.equal(apart(a, box(v(1.02, 0, 0))), undefined);
  assert.ok(apart(a, box(v(1.019, 0, 0))).point.isVector3);
  assert.ok(apart(a, box(v(1.25, 0, 0)), 0.3));
  assert.ok(apart(a, box(v(), 2, 0.2, 0.2)));
  assert.ok(apart(a, box(v(), 3, 3, 3)));
});

test("Meets checks the named seat, centimetre tolerance and far side", () => {
  const joint = { at: v(0.5, 0, 0), direction: v(1, 0, 0) };
  const a = box(v());
  assert.equal(meets(a, box(v(1.01, 0, 0)), joint), undefined);
  assert.match(meets(a, box(v(1, 0, 0)), { ...joint, at: v(2, 0, 0) }).reason, /away/);
  assert.match(meets(a, box(v(1.011, 0, 0)), joint).reason, /gap/);
  assert.match(meets(a, box(v(1, 0, 0)), { ...joint, at: v(0, 1, 0) }).reason, /misses/);
  assert.match(meets(a, box(v(0.2, 0, 0), 0.25, 1, 1), joint).reason, /far side/);
});

test("Bears on needs the entire lowest face, including over a slot", () => {
  const foot = box(v(0, 1, 0));
  assert.equal(bears(foot, box(v(0, -0.01, 0))), undefined);
  assert.ok(bears(foot, box(v(0, 0.011, 0))));
  assert.ok(bears(foot, box(v(0.01, 0, 0))));
  assert.ok(bears(foot, [...box(v(-0.51, 0, 0)), ...box(v(0.51, 0, 0))]));
});

test("Clear space checks box and cylinder interiors and allows only named paint", () => {
  for (const kind of ["box", "cylinder"]) {
    const space = { kind, bottom: v(), width: 1, depth: 1, radius: 0.5, height: 2 };
    const allowed = box(v());
    const rule = other => clear([...allowed, ...other], frame, space, new Set(allowed));
    assert.equal(rule(box(v(1.01, 0, 0))), undefined);
    assert.ok(rule(box(v(0.99, 0, 0))));
    assert.ok(rule(box(v(0, 1, 0), 3, 0.2, 3)));
    assert.ok(rule(box(v(0, 1, 0), 3, 3, 3)));
    assert.equal(Boolean(rule(box(v(0.9, 1, 0.9)))), kind === "box");
  }
});

test("a plate needs contact on both sides of its seat", () => {
  const wall = box(v());
  const plate = box(v(0.65, 0, 0), 0.04, 1, 1);
  const joint = { at: v(0.5, 0, 0), direction: v(-1, 0, 0), through: plate[0].node };
  const seat = (start, end) => box(v((start + end) / 2, 0, 0), end - start, 0.5, 0.5);
  const check = (start, end) => meets([...plate, ...seat(start, end)], wall, joint);
  assert.match(check(0.50, 0.51)?.reason, /gap 0.1200 m/);
  assert.match(check(0.62, 0.63)?.reason, /gap 0.1200 m/);
  assert.equal(check(0.50, 0.63), undefined);
  assert.equal(check(0.51, 0.62), undefined);
  assert.ok(check(0.50, 0.619));
  const offset = box(v(0.65, 2, 0), 0.04, 1, 1);
  const missed = meets([...offset, ...seat(0.50, 0.63)], wall, { ...joint, through: offset[0].node });
  assert.match(missed?.reason, /misses the required mesh/);
});

test("Meets checks the local skin of a hollow wall and preserves the void behind it", () => {
  // Two skins from x = 0 to 0.2 and 0.8 to 1, joined off the measurement line.
  const section = [
    ...box(v(0.1, 0, 0), 0.2, 1, 1),
    ...box(v(0.9, 0, 0), 0.2, 1, 1),
    ...box(v(0.5, 0.45, 0), 0.6, 0.1, 1),
  ];
  const seat = x => ({ at: v(x, 0, 0), direction: v(1, 0, 0) });
  const support = end => box(v(end - 0.5, 0, 0));
  const inside = end => box(v(end - 0.05, 0, 0), 0.1, 0.1, 0.1);
  // The same crossings in a single closed mesh with an inward-facing cavity.
  const cavity = new BoxGeometry(0.6, 0.6, 0.6);
  cavity.index.array.reverse();
  const shell = paint(v(0.5, 0, 0), mergeGeometries([new BoxGeometry(), cavity]));
  for (const wall of [section, shell]) {
    assert.equal(meets(support(0), wall, seat(0)), undefined);
    assert.equal(meets(support(-0.01), wall, seat(0)), undefined);
    assert.match(meets(support(-0.011), wall, seat(0))?.reason, /gap 0.0110 m/);
    assert.match(meets(support(0.3), wall, seat(0))?.reason, /far side/);
    assert.equal(meets(inside(0.8), wall, seat(0.8)), undefined);
    assert.match(meets(inside(0.7), wall, seat(0.8))?.reason, /gap 0.1000 m/);
  }
});
