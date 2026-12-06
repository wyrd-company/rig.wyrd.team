import assert from "node:assert/strict";
import test from "node:test";
import { assemble } from "../../assembly.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";
import { endpoint, intersections, obstacles, socketCasting } from "../../../../tests/scene/clearance.js";

test("cabin sockets occupy their own castings throughout the opening", async t => {
  const ink = { measureText: () => ({ width: 0 }) };
  for (const method of ["fillRect", "strokeRect", "fillText", "arc", "beginPath", "lineTo", "moveTo", "stroke", "fill", "save", "restore", "translate", "scale"])
    ink[method] = () => {};
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });

  const defs = await sceneDefinitions();
  const model = assemble(readSceneParts(), defs);
  const crane = model.instances.get("menagerie-crane")[0];
  const shell = model.instances.get("cabin-shell")[0];
  const shutter = new Set();
  shell.joints.get("front").traverse(node => shutter.add(node));
  const sockets = [
    ["group-agent-sessions", "out"], ["trowel-dish", "in"], ["new-cabin", "collector", "LatheGeometry"],
    ["menagerie-crane", "in"], ["cabin-shell", "lantern"], ["registry-line", "in", "TubeGeometry"],
    ["wyrwood", "out", "TubeGeometry"],
  ];
  for (const cabin of [0, 0.475, 0.515, 0.56, 1]) {
    model.pose({ cabin, apart: 0, stride: 0 });
    if (cabin === 0) {
      const cradle = model.instances.get("crates")[0];
      const spans = Object.entries(cradle.body.spans);
      assert.equal(spans.length, 8);
      for (const [name, [from, to]] of spans) {
        const start = endpoint(model, defs, from).position;
        const end = endpoint(model, defs, to).position;
        assert.equal(start.distanceTo(end), 0, "stowed crate tie " + name);
      }
    }
    const meshes = obstacles(model);
    const panel = meshes.filter(({ node }) => shutter.has(node));
    for (const [at, fitting, expectedCasting] of sockets) {
      const end = endpoint(model, defs, { at, fitting });
      // Probe individual castings before a tie-break can hide a second seat.
      const seats = meshes.filter(mesh => socketCasting([mesh], end));
      assert.equal(seats.length, 1, `${at}.${fitting} at cabin ${cabin}`);
      if (expectedCasting) assert.equal(seats[0].node.geometry.type, expectedCasting, at + "." + fitting);
    }
    for (const [at, fitting] of [["group-agent-sessions", "out"], ["new-cabin", "collector"], ["dagu", "in"], ["trowel-dish", "in"]]) {
      const end = endpoint(model, defs, { at, fitting });
      const probe = end.position.clone();
      probe.x += 0.0001;
      assert.deepEqual(intersections(panel, end, { position: probe }), [], `shutter at ${at}.${fitting}, cabin ${cabin}`);
    }
  }

  const starts = Object.values(crane.body.spans).map(([from]) => endpoint(model, defs, from).position);
  assert.equal(starts.length, 4);
  for (const [i, start] of starts.entries()) {
    for (const other of starts.slice(i + 1))
      assert.ok(start.distanceTo(other) > 0.012, "Each hook attachment must clear one rope width");
  }
});
