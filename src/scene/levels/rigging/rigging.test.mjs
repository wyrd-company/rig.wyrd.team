import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Raycaster, Vector3 } from "three";
import cameras from "../../views/cameras.scene.js";
import { assemble, location } from "../../assembly.js";
import { readSceneParts } from "../../parts.node.js";
import { surveyed } from "../../fittings.js";
import { definitions } from "../../registry.js";
import mast from "./mast.scene.js";
import lanterns from "./lanterns.scene.js";
import { rest } from "../../motion-paths.js";

const modules = { "./levels/rigging/mast.scene.js": mast, "./levels/rigging/lanterns.scene.js": lanterns };
const parts = Object.fromEntries(Object.entries(readSceneParts()).filter(([, p]) => p.level === "04"));

function surveyedRigging() {
  return assemble(parts, definitions({ ...modules, fixture({ placeUntilCarried }) {
    placeUntilCarried("mast", surveyed(2.2, 34.6, 0));
    placeUntilCarried("operators-and-agents", surveyed(4.95, 22.66, 5.3));
  } }));
}

test("the five steps climb from the surveyed foot and the figures stand on every named carrier", () => {
  const model = surveyedRigging();
  const positions = ["frame", "own", "prove", "review", "merge"].map(step =>
    location(model.instances.get("landing-" + step)[0]).y);
  assert.deepEqual(positions, [37, 42, 47, 53, 61]);
  const figures = model.instances.get("operators-and-agents");
  assert.deepEqual(figures.map(i => i.carrier?.part.slug), [
    "landing-frame", "landing-own", "landing-prove", "landing-review", "landing-merge", undefined,
  ]);
  assert.deepEqual(figures.at(-1).frame.position.toArray(), [4.95, 22.66, 5.3]);
  assert.equal(model.instances.get("plumb-line")[0].carrier.part.slug, "landing-review");
  const lines = model.instances.get("lantern-lines")[0];
  for (const apart of [0, 0.125, 0.5, 1, 0]) {
    model.pose({ ...rest, apart });
    for (const name of Object.keys(lines.body.spans)) assert.equal(lines.joints.get(name).visible, false, name);
  }
});

test("one floor and rail meet the spiral the same way at all five landings, and each beam ends in its clamp", () => {
  const model = surveyedRigging();
  const treads = model.instances.get("mast")[0].joints.get("treads").children;
  const furniture = { frame: "table", own: "board" };
  let first;
  for (const name of ["frame", "own", "prove", "review", "merge"]) {
    const landing = model.instances.get("landing-" + name)[0];
    const { frame, joints } = landing;
    // Compare the actual paint in landing coordinates. Omit only the named
    // furniture, the clamp and the beam to it, which fit the mast where they
    // stand, and the parts the platform carries (figure and plumb line).
    const omit = new Set([joints.get("clamp"), joints.get("bracket")]);
    for (const copies of model.instances.values())
      for (const copy of copies) if (copy.carrier === landing) omit.add(copy.frame);
    if (furniture[name]) {
      assert.ok(joints.get(furniture[name])?.children.length, name);
      omit.add(joints.get(furniture[name]));
    }
    const paint = [];
    for (const child of frame.children) {
      if (omit.has(child)) continue;
      child.traverse(mesh => {
        if (mesh.isMesh) paint.push([mesh.geometry.attributes.position.array, mesh.material.color, mesh.matrix]);
      });
    }
    assert.ok(paint.length > 2);
    first ??= paint;
    assert.deepEqual(paint, first, name);
    const { max } = new Box3().setFromBufferAttribute(joints.get("floor").geometry.attributes.position);
    const top = max.y;
    // The beam ends in the clamp's wall, which is 8 cm thick, and not in the mast.
    const ring = new Box3().setFromBufferAttribute(joints.get("clamp").children[0].geometry.attributes.position).max.x;
    const depth = joints.get("clamp").position.x + ring - new Box3().setFromBufferAttribute(joints.get("bracket").geometry.attributes.position).min.x;
    assert.ok(depth > 0.02 && depth < 0.06, `${name}: the beam goes ${depth} m into its clamp`);
    const flush = treads.filter(tread => Math.abs(tread.position.y + tread.geometry.parameters.height / 2 - frame.position.y - top) < 1e-7);
    assert.equal(flush.length, 1, name);
    const arrival = frame.worldToLocal(flush[0].getWorldPosition(new Vector3()));
    const gap = -arrival.x - flush[0].geometry.parameters.depth / 2 - max.x;
    assert.ok(Math.abs(arrival.z) < 1e-7 && gap >= 0.1 && gap < 0.2, name);
    assert.equal(flush[0] === treads.at(-1), name === "merge");
  }
});

test("the lantern falls and yards leave Own’s landing and Merge’s bracket in view", () => {
  const model = surveyedRigging();
  const { views } = definitions({ cameras });
  const first = slug => model.instances.get(slug)[0];
  const lines = first("lantern-lines").frame;
  const yards = first("mast").joints;
  const falls = lines.children.filter(node => node.isMesh && node.visible);
  const obstacles = [yards.get("long-yard"), yards.get("upper-yard"), ...falls];
  const own = first("landing-own");
  const figure = model.instances.get("operators-and-agents").find(copy => copy.carrier === own);
  const merge = first("landing-merge").frame;

  // An anchor can stay visible while a rope crosses the rest of the coat.
  // Sample at less than half a rope’s width, stopping the ray at the subject.
  function check(key, a, b) {
    const steps = Math.ceil(a.distanceTo(b) / 0.04);
    for (const set of ["desk", "phone"]) {
      const eye = new Vector3(...views.get(key)[set].eye);
      for (let i = 0; i <= steps; i++) {
        const point = a.clone().lerp(b, i / steps);
        const ray = new Raycaster(eye, point.clone().sub(eye).normalize(), 0, eye.distanceTo(point));
        assert.equal(ray.intersectObjects(obstacles, false).length, 0, key + " " + set + " at " + point.toArray());
      }
    }
  }
  // Fan out from the coat to every mesh on Own. A fall can clear the
  // figure and still pass in front of the board, handrail or floor.
  // One ray serves the points of a curve that fall within a rope's width.
  const coat = location(figure), points = new Map();
  own.frame.traverse(mesh => {
    if (!mesh.isMesh) return;
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const point = mesh.localToWorld(new Vector3().fromBufferAttribute(vertices, i));
      points.set(point.toArray().map(x => Math.round(x / 0.04)).join(), point);
    }
  });
  for (const point of points.values()) check("Own", coat, point);
  // Follow the strut from where it leaves the mast to under the floor.
  check("Merge", merge.localToWorld(new Vector3(-3.5, -1.40, 0)), merge.localToWorld(new Vector3(-0.4, -0.49, 0)));
});

test("a fitted deck carries the mast and each lower line reaches its own cabin fitting across poses", () => {
  const external = ["bench-deck", "cabin"];
  const defs = definitions({ ...modules, fixture({ include, defineBody, placePart }) {
    include(p => external.includes(p.slug));
    for (const slug of external) {
      const point = new Vector3();
      const fittings = { in: point, out: point, mount: point, collector: point };
      if (slug === "bench-deck") fittings["mast-foot"] = new Vector3(2.2, 0, 0);
      if (slug === "cabin") {
        fittings.balcony = new Vector3(4, 1, 2);
        for (let i = 1; i <= 13; i++) {
          fittings["roof-" + i] = new Vector3(i, 3.4, i % 3);
          fittings["roof-" + i + "-lead"] = new Vector3(i + 2.9, 3.45, i % 3);
        }
      }
      defineBody(slug, { build() {}, anchor: point, fittings });
      placePart(slug, ({ frame }) => { frame.position.set(6, slug === "bench-deck" ? 40 : 24, 5); frame.rotation.y = 0.7; });
    }
  } });
  const model = assemble({ ...parts, ...Object.fromEntries(external.map(slug =>
    [slug, { level: slug === "bench-deck" ? "03" : "02", kind: "structure" }])) }, defs);
  const first = slug => model.instances.get(slug)[0];
  const same = (a, b) => assert.ok(a.distanceTo(b) < 1e-9);
  const lines = first("lantern-lines");
  assert.equal(Object.keys(lines.body.spans).length, 26);
  for (const apart of [0, 0.5, 1, 0]) {
    model.pose({ ...rest, apart });
    const top = location(first("bench-deck"), "mast-foot");
    top.y += 12 * apart;
    same(first("mast").frame.getWorldPosition(new Vector3()), top);
    for (const passenger of model.instances.get("operators-and-agents")) {
      const seat = passenger.carrier.part.slug === "cabin" ? "balcony" : "mount";
      const feet = location(passenger.carrier, seat);
      same(location(passenger, "mount"), feet);
      same(passenger.joints.get("feet").getWorldPosition(new Vector3()), feet);
      same(location(passenger), passenger.joints.get("feet").localToWorld(new Vector3(0, 0.728, 0)));
    }
    function ends(name, start, end) {
      const joint = lines.joints.get(name);
      assert.ok(joint.visible, name);
      same(joint.localToWorld(new Vector3(0, 0, -0.5)), start);
      same(joint.localToWorld(new Vector3(0, 0, 0.5)), end);
    }
    for (let i = 1; i <= 13; i++) {
      const roof = "roof-" + i;
      const lead = location(first("cabin"), roof + "-lead");
      const paintedEnd = lines.joints.get(roof + "-drop").localToWorld(new Vector3(0, 0, 0.5));
      const paintedStart = lines.joints.get(roof).localToWorld(new Vector3(0, 0, -0.5));
      assert.ok(paintedEnd.distanceTo(paintedStart) > 0.15, roof + " shares a seat between two 85 mm ropes");
      const arrive = location(lines, roof + "-arrive");
      const depart = location(lines, roof + "-depart");
      const casting = lines.joints.get(roof + "-arrive").parent;
      assert.equal(lines.joints.get(roof + "-depart").parent, casting);
      same(casting.getWorldPosition(new Vector3()), lead);
      casting.geometry.computeBoundingBox();
      const interior = casting.geometry.boundingBox.clone().expandByScalar(-0.02);
      for (const point of [arrive, depart]) assert.ok(interior.containsPoint(casting.worldToLocal(point.clone())));
      ends(roof + "-drop", location(lines, roof), arrive);
      ends(roof, depart, location(first("cabin"), roof));
    }
    assert.ok(location(first("skills-repository"), "out").distanceTo(location(first("skills-repository"), "lanterns")) > 0.2);
  }
});
