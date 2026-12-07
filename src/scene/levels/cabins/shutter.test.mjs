import assert from "node:assert/strict";
import test from "node:test";
import { Group, MathUtils, Vector3 } from "three";
import { cutaway } from "./cutaway.js";
import { installShutter, shutterSpeedBounds } from "./shutter.js";

test("every shutter vertex stays within the published speed bounds and returns to the proof poses", t => {
  // The proof draws decals on canvas. Their pixels do not change the shutter vertices.
  const ink = { measureText: () => ({ width: 0 }) };
  for (const method of ["fillRect", "strokeRect", "fillText", "arc", "beginPath", "lineTo", "moveTo", "stroke", "fill", "save", "restore", "translate", "scale"])
    ink[method] = () => {};
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
  const template = cutaway().slides.front;
  const frame = new Group();
  let panel, pose;
  installShutter({ frame, joint: (_, node) => { panel = node; }, onPose: callback => { pose = callback; } }, template);

  // Every vertex sharing the same (y,z) travels at the same speed around X.
  const section = new Map(), point = new Vector3();
  frame.updateMatrixWorld(true);
  panel.traverse(node => {
    if (!node.isMesh) return;
    const vertices = node.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i);
      panel.worldToLocal(node.localToWorld(point));
      section.set(point.y + "," + point.z, new Vector3(0, point.y, point.z));
    }
  });
  assert.ok(section.size > 0);
  function sample(cabin) {
    pose({ cabin });
    panel.updateMatrix();
    return Array.from(section.values(), vertex => vertex.clone().applyMatrix4(panel.matrix));
  }
  let previous = sample(0), last = 0;
  for (const { from, to, maxSpeed } of shutterSpeedBounds) {
    assert.equal(from, last);
    const samples = Math.ceil((to - from) * 10000);
    const delta = (to - from) / samples;
    for (let i = 1; i <= samples; i++) {
      const cabin = from + i * delta;
      const current = sample(cabin);
      const speed = Math.max(...current.map((p, j) => p.distanceTo(previous[j]) / delta));
      assert.ok(speed <= maxSpeed + 1e-8, `shutter speed ${speed} exceeds ${maxSpeed} at ${cabin}`);
      previous = current;
    }
    last = to;
  }
  assert.equal(last, 1);
  for (const cabin of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
    pose({ cabin });
    const expected = template.userData.home.clone().addScaledVector(template.userData.ex, MathUtils.smoothstep(cabin, 0.4, 0.63));
    assert.ok(panel.position.distanceTo(expected) < 1e-12);
    assert.ok(Math.abs(panel.rotation.x) < 1e-12);
  }
});
