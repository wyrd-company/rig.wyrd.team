import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { fill } from "../../../../tests/scene/finish/picture.js";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";

const CELL = 0.1; // metres of ground

// The renderer lays a shadow on the plain by carrying each corner along the sun.
const cast = p => [p.x - 2.45 * p.y, p.z - 0.62 * p.y];

/** The triangles under a root as they fall on the ground, two numbers a corner. */
function fallen(root) {
  root.updateWorldMatrix(true, true);
  const corners = [], p = new Vector3();
  root.traverse(({ isMesh, geometry, matrixWorld }) => {
    if (!isMesh) return;
    const { position } = geometry.attributes, count = geometry.index?.count ?? position.count;
    for (let i = 0; i < count; i++) corners.push(cast(p.fromBufferAttribute(position, geometry.index ? geometry.index.getX(i) : i).applyMatrix4(matrixWorld)));
  });
  return corners;
}

/** The most cells side by side that one shadow has and the other has not, and how
 * many there are in all. */
function difference(one, other, width) {
  const left = new Uint8Array(one.length);
  let cells = 0, patch = 0;
  for (let i = 0; i < one.length; i++) if (one[i] > 0 && other[i] < 0) { left[i] = 1; cells++; }
  for (let i = 0; i < left.length; i++) {
    if (!left[i]) continue;
    const together = [i];
    left[i] = 0;
    for (const at of together) for (const next of [at - 1, at + 1, at - width, at + width]) if (left[next]) { left[next] = 0; together.push(next); }
    patch = Math.max(patch, together.length);
  }
  return { cells, patch };
}

/** How the shadow of a body and of its stand-in differ. */
function compare(paint, simple) {
  const all = [...paint, ...simple], low = [0, 1].map(k => Math.min(...all.map(c => c[k])) - CELL);
  const [width, height] = [0, 1].map(k => Math.ceil((Math.max(...all.map(c => c[k])) - low[k]) / CELL) + 2);
  const [real, stand] = [paint, simple].map(corners => {
    const picture = { width, height, face: new Int32Array(width * height).fill(-1), near: new Float64Array(width * height) };
    const placed = Float64Array.from(corners.flatMap(([x, z]) => [(x - low[0]) / CELL, (z - low[1]) / CELL, 1]));
    for (let i = 0; i < corners.length; i += 3) fill(picture, placed, i, i + 1, i + 2, 1);
    return picture.face;
  });
  return { area: real.reduce((sum, face) => sum + (face > 0), 0), missing: difference(real, stand, width), extra: difference(stand, real, width) };
}

// A twenty-fifth of a shadow may differ in all, along its edges, and no more than
// half a square metre in any one place.
const PATCH = Math.round(0.5 / CELL ** 2);
const alike = ({ area, missing, extra }) => [missing, extra].every(({ cells, patch }) => cells <= 0.04 * area && patch <= PATCH);
const supports = { keel: ["ledge-1", "ledge-3-in"], "openbao-vault": ["post"] };

test("the keel, the vault and the trunk cast their own outline in a fraction of their triangles", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  // What stands on a body has a shadow of its own.
  const own = new Set([...model.instances.values()].flat().map(({ frame }) => frame));
  for (const slug of ["keel", "openbao-vault", "nats-trunk"]) {
    const { frame } = model.instances.get(slug)[0], proxy = model.shadows.get(frame);
    assert.ok(proxy, slug + " has no shadow of its own");
    const mounted = [];
    frame.traverse(node => { if (node !== frame && own.has(node)) mounted.push([node, node.parent]); });
    for (const [node, parent] of mounted) parent.remove(node);
    const paint = fallen(frame);
    for (const [node, parent] of mounted) parent.add(node);
    // It is built in a frame of its own, which stands where the body's does.
    proxy.applyMatrix4(frame.matrixWorld);
    const simple = fallen(proxy);
    assert.ok(simple.length < 0.4 * paint.length, `${slug}: ${simple.length / 3} triangles for ${paint.length / 3}`);

    const report = compare(paint, simple), share = cells => (100 * cells / report.area).toFixed(1) + "%";
    t.diagnostic(`${slug}: ${simple.length / 3} triangles for ${paint.length / 3}, ${share(report.missing.cells)} of its shadow missing, ${report.missing.patch} cells together, and ${share(report.extra.cells)} added, ${report.extra.patch} together`);
    assert.ok(alike(report), slug + " does not cast its own outline");
    // Its thinnest supports hardly count in the whole.
    for (const name of supports[slug] ?? []) {
      const piece = proxy.getObjectByName(name), { parent } = piece;
      parent.remove(piece);
      const without = compare(paint, fallen(proxy));
      parent.add(piece);
      t.diagnostic(`  without its ${name}: ${share(without.missing.cells)} missing, ${without.missing.patch} cells together`);
      assert.ok(!alike(without), `${slug} could lose its ${name} unseen`);
    }
  }
});
