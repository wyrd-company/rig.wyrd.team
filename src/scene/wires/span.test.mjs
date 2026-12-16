import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { centreline, hangs } from "./span.js";

test("support, climb and length decide which spans hang", () => {
  const a = new Vector3(), b = new Vector3(3, 4, 0);
  assert.equal(hangs(a, b, { carrier: "tower" }), false);
  assert.equal(hangs(a, new Vector3(1, 2, 0), {}), false);
  assert.equal(hangs(a, new Vector3(2, 0, 0), {}), false);
  assert.equal(hangs(a, b, {}), true);
  assert.equal(hangs(b, a, {}), true);
});

test("the centreline drops four percent between square 30 cm entries", () => {
  const a = new Vector3(2, 3, 1), b = new Vector3(5, 7, 1);
  for (const sag of [undefined, 0.01]) {
    const path = centreline(a, b, { sag });
    assert.ok(path[1].distanceTo(a.clone().lerp(b, 0.06)) < 1e-9);
    assert.ok(path.at(-2).distanceTo(b.clone().lerp(a, 0.06)) < 1e-9);
    const middle = path[(path.length - 1) / 2];
    assert.equal(middle.y, 5 - 5 * (sag ?? 0.04));
    assert.ok(centreline(b, a, { sag }).reverse().every((p, i) => p.distanceTo(path[i]) < 1e-9));
  }
  assert.deepEqual(centreline(a, b, { sag: 0 }), [a, b]);
});

test("the straight lead continues for 30 cm beyond either horizon core", () => {
  const a = new Vector3(), b = new Vector3(340, 55, 20);
  for (const at of ["horizon-github", "horizon-models"]) {
    const light = { at, fitting: "line" };
    const path = centreline(a, b, light, {});
    assert.ok(path[1].distanceTo(a) > 3.59 + 1.6 + 0.3);
    assert.ok(Math.abs(path.at(-2).distanceTo(b) - 0.3) < 1e-9);
    assert.ok(centreline(b, a, {}, light).reverse().every((p, i) => p.distanceTo(path[i]) < 1e-9));
  }
});
