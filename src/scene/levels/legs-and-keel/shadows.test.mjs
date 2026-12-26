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

    const all = [...paint, ...simple], low = [0, 1].map(k => Math.min(...all.map(c => c[k])) - CELL);
    const [width, height] = [0, 1].map(k => Math.ceil((Math.max(...all.map(c => c[k])) - low[k]) / CELL) + 1);
    const [real, stand] = [paint, simple].map(corners => {
      const picture = { width, height, face: new Int32Array(width * height).fill(-1), near: new Float64Array(width * height) };
      const placed = Float64Array.from(corners.flatMap(([x, z]) => [(x - low[0]) / CELL, (z - low[1]) / CELL, 1]));
      for (let i = 0; i < corners.length; i += 3) fill(picture, placed, i, i + 1, i + 2, 1);
      return picture.face;
    });
    let area = 0, missing = 0, extra = 0;
    for (const [i, face] of real.entries()) {
      area += face > 0;
      missing += face > 0 && stand[i] < 0;
      extra += face < 0 && stand[i] > 0;
    }
    t.diagnostic(`${slug}: ${simple.length / 3} triangles for ${paint.length / 3}, ${(100 * missing / area).toFixed(1)}% of its shadow missing and ${(100 * extra / area).toFixed(1)}% added`);
    assert.ok(missing < 0.04 * area && extra < 0.04 * area, `${slug}: ${missing} cells missing and ${extra} added, of ${area}`);
  }
});
