import assert from "node:assert/strict";
import test from "node:test";
import { withoutPixels } from "../../tests/scene/paintless.js";
import { makePartIndex } from "../proof/part-index.js";
import { assemble } from "./assembly.js";
import { makeBatches } from "./batches.js";
import { sceneDefinitions } from "./discover.node.js";
import { readSceneParts } from "./parts.node.js";

test("the hardware of each mounted copy paints independently of its peg", async t => {
  withoutPixels(t);
  const parts = readSceneParts();
  parts.boat.also_on = ["rack-evidence-publishing"];
  const model = assemble(parts, await sceneDefinitions());
  const batches = makeBatches(model);
  const copies = model.instances.get("boat");
  const hardware = batches.focusCopies([{ part: "boat", joint: "hardware" }]);
  assert.equal(hardware.length, 2);
  assert.equal(batches.focusCopies(["boat"]).length, 4);
  for (const copy of copies) {
    const ids = batches.focusCopies([copy.carrier.part.slug]).filter(id => batches.index.names[id] === "boat");
    assert.equal(ids.length, 2);
    assert.ok(ids.every(id => batches.covers(copy, id)));
    assert.equal(new Set(ids.map(batches.index.copyOf)).size, 1);
    const [machine] = hardware.filter(id => ids.includes(id));
    assert.ok(machine && machine !== batches.index.copyOf(machine));
    assert.ok(batches.objects.some(mesh => mesh.geometry.attributes.owner.getX(0) === machine));
    assert.ok(batches.strokes.some(mesh => mesh.userData.owner === machine));
  }
  assert.throws(() => batches.focusCopies([{ part: "boat", joint: "missing" }]), /boat.*missing/);
  assert.throws(() => makeBatches(model, [{ part: "boat", joint: "missing" }]), /boat.*missing/);
});

test("a nine-pixel vote combines slots of one copy and preserves the winning surface", async () => {
  const renderer = {
    setRenderTarget() {}, setClearColor() {}, clear() {}, render() {},
    readRenderTargetPixels(target, x, y, w, h, bytes) {
      pixels.forEach((id, i) => { bytes[i * 4] = id; });
    },
    readRenderTargetPixelsAsync(...args) { this.readRenderTargetPixels(...args); },
  };
  const index = makePartIndex(renderer, {}, {}, () => {}, id => id === 2 ? 1 : id);
  index.resize(3, 3);
  let pixels = [1, 1, 2, 2, 3, 3, 3, 3, 2];
  assert.equal(index.at(0.5, 0.5), 2);
  index.readAll();
  assert.equal(index.at(0.5, 0.5), 2);
  assert.deepEqual(await index.sample([{ x: 0.5, y: 0.5 }]), [2]);
  index.invalidate();
  pixels = [1, 2, 1, 2, 3, 3, 3, 3, 0];
  assert.equal(index.at(0.5, 0.5), 3, "the centre breaks a tie between copies");
  index.dispose();
});
