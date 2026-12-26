import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { withoutPixels } from "../../../../tests/scene/paintless.js";
import { assemble } from "../../assembly.js";
import { makeBatches } from "../../batches.js";
import { sceneDefinitions } from "../../discover.node.js";
import { readSceneParts } from "../../parts.node.js";
import { shotPose } from "../../shot-pose.js";
import { CLOSE_VIEWS } from "../../views/close-views.ts";

const landmarks = ["beholder", "boat", "deck-horn", "seek-light"];

test("a machine on the deck and its plate on the rack each cast in their own focus", async t => {
  withoutPixels(t);
  const parts = readSceneParts(), defs = await sceneDefinitions(), model = assemble(parts, defs), batches = makeBatches(model);
  model.pose({ yaw: 0, ground: "dusk", container: { step: 12 }, apart: 0, stride: 0, pulse: null });
  // What the shadow pass is given, by slot.
  for (const mesh of batches.objects) mesh.material = { uniforms: { shadow: { value: true } } };
  batches.sync();
  batches.selectShadowMeshes();
  const shadows = batches.objects.filter(mesh => mesh.visible), slot = mesh => mesh.geometry.attributes.owner.getX(0), cast = shadows.map(slot);
  const slots = Object.fromEntries(landmarks.map(slug => {
    const [machine] = batches.focusCopies([{ part: slug, joint: "hardware" }]), plate = batches.index.copyOf(machine);
    assert.notEqual(machine, plate, slug);
    for (const id of [machine, plate]) assert.equal(cast.filter(own => own === id).length, 1, `${slug} slot ${id}`);
    // Either is drawn wherever the other is, or a machine out of the picture would lose the shadow it throws into it.
    const [a, b] = [machine, plate].map(id => shadows.find(mesh => slot(mesh) === id).geometry);
    assert.ok(a.boundingSphere.equals(b.boundingSphere), slug);
    const corner = new Vector3();
    for (const { attributes: { position } } of [a, b]) for (let i = 0; i < position.count; i++)
      assert.ok(a.boundingSphere.distanceToPoint(corner.fromBufferAttribute(position, i)) < 1e-3, `${slug} corner ${i}`);
    return [slug, { machine, plate }];
  }));
  /** How strongly a slot casts in a view, as the renderer sets it: whole in focus, half on what carries the subject, else a quarter. */
  function strengths(key, subject) {
    const { focus } = shotPose(key, key, "desk", subject, defs, parts);
    const focused = batches.focusCopies(focus.parts), carriers = batches.carriers(focus.parts[0], () => true);
    return id => focused.includes(id) ? 1 : carriers.includes(id) ? 0.5 : 0.25;
  }

  const prove = strengths("Prove");
  assert.deepEqual([prove(slots.boat.machine), prove(slots.boat.plate)], [1, 0.25]);
  for (const slug of landmarks) {
    const rack = parts[slug].on, strength = strengths(CLOSE_VIEWS.desk[rack], rack);
    assert.deepEqual([strength(slots[slug].machine), strength(slots[slug].plate)], [0.25, 1], `${slug} in the view of ${rack}`);
    const own = strengths(CLOSE_VIEWS.desk[slug], slug);
    assert.deepEqual([own(slots[slug].machine), own(slots[slug].plate)], [1, 1], slug);
  }

  // The masthead light casts by its joint alone, and not for the lines on it.
  const [light] = batches.focusCopies([{ part: "skills-repository", joint: "light" }]);
  assert.equal(cast.filter(own => own === light).length, 1);
  assert.ok(!cast.includes(batches.index.copyOf(light)));
  for (const [key, strength] of [["Merge", 1], ["Frame", 0.25], ["Review", 0.25]]) assert.equal(strengths(key)(light), strength, "the light at " + key);
});

test("a shadow that names a joint without a slot of its own fails the build", async t => {
  withoutPixels(t);
  const model = assemble(readSceneParts(), await sceneDefinitions());
  const [plate, machine] = model.shadows.get(model.instances.get("boat")[0].frame).children;
  assert.deepEqual([plate.userData.casts, machine.userData.casts], [undefined, "hardware"]);
  // The plate's joint is there, and no focus asks for it apart.
  for (const name of ["missing", "peg"]) {
    machine.userData.casts = name;
    assert.throws(() => makeBatches(model), new RegExp(`boat lacks focus joint ${name}`));
  }
});
