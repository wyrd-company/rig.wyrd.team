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
  for (const part of ["boat", "beholder", "deck-horn", "seek-light"]) {
    const copies = model.instances.get(part);
    assert.equal(copies.length, part === "boat" ? 2 : 1);
    const joint = { part, joint: "hardware" };
    const hardware = batches.focusCopies([joint]);
    const whole = batches.focusCopies([part]);
    assert.equal(hardware.length, copies.length);
    assert.equal(whole.length, copies.length * 2);
    // Level focus selects slots by the part names on the Workbench.
    const level = batches.index.names.flatMap((name, id) => name === part && parts[name].level === "03" ? [id] : []);
    assert.deepEqual(level, whole);
    for (const copy of copies) {
      const rack = copy.carrier.part.slug;
      const ids = whole.filter(id => batches.covers(copy, id));
      assert.equal(ids.length, 2);
      const [machine] = hardware.filter(id => ids.includes(id));
      const plate = batches.index.copyOf(machine);
      assert.ok(machine && machine !== plate && ids.includes(plate));
      assert.deepEqual(batches.focusCopies([rack]).filter(id => batches.index.names[id] === part), [plate]);
      for (const focus of [[rack, part], [rack, joint]])
        assert.ok(batches.focusCopies(focus).includes(machine));
      assert.ok(batches.objects.some(mesh => mesh.geometry.attributes.owner.getX(0) === machine));
      assert.ok(batches.strokes.some(mesh => mesh.userData.owner === machine));
    }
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
