// The finish table's measures, on shapes whose answer is known, and the table
// itself on the scene as it stands.
import assert from "node:assert/strict";
import test from "node:test";
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, LatheGeometry, Matrix4, Mesh,
  MeshToonMaterial, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { accepted } from "./finish/accepted.js";
import { LEVELS, readAllowances, readShares } from "./finish/allowances.js";
import { measure, triangles } from "./finish/measure.js";
import { readScene, views } from "./finish/scene.js";
import { curves, solid } from "./finish/solids.js";
import { judge, print } from "./finish/table.js";
import { definitions } from "../../src/scene/registry.js";

const paints = [0xffffff, 0x222222].map(color => new MeshToonMaterial({ color }));
const mesh = (geometry, x = 0, y = 0, z = 0, paint = 0) => {
  const m = new Mesh(geometry, paints[paint]);
  m.position.set(x, y, z);
  return m;
};
const flat = m => { m.userData.plate = true; return m; };

/** Measure one part made of these meshes, seen straight on, at 100 pixels to a
 * metre in the plane of its origin, unless `view` says otherwise. Unpainted, it
 * is seen in line. */
async function seen(meshes, { painted = true, set = "desk", turn = 0, behind = [], view } = {}) {
  const v = new Vector3(), points = { anchor: v, fittings: { in: v, out: v, mount: v } };
  const at = 1000, width = set === "desk" ? 19.2 : 7.8;
  const eye = [at * Math.sin(turn), 0, at * Math.cos(turn)];
  const camera = { eye, target: [0, 0, 0], fov: 0.01, width, focal: [0.5, 0.5], ...view };
  const kind = { kind: "landmark", level: "03", on: null };
  const scene = await readScene({ thing: kind, other: kind }, definitions({ "./levels/workbench/test.scene.js"({ include, defineBody, placePart, defineView }) {
    include(() => true);
    for (const [slug, own] of [["thing", meshes], ["other", behind]]) {
      defineBody(slug, { ...points, build: () => own });
      placePart(slug, () => {});
    }
    defineView("front", { desk: camera, phone: camera });
  } }));
  const shots = function* () {
    yield { key: "front", pose: { camera: "front", set, yaw: 0, container: { step: 12 }, apart: 0, stride: 0 }, painted: () => painted };
  };
  return measure(scene, [set], slug => slug === "thing", shots).get("thing")[set];
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ""} ${a} is not within ${by} of ${b}`);
const facing = geometry => { geometry.rotateX(Math.PI / 2); return geometry; };
const disc = (pixels, sides) => mesh(facing(new CylinderGeometry(pixels / 100, pixels / 100, 1, sides)));

test("the step of a round outline is what its radius and sides make it", async () => {
  // design/briefs/finish-rules.md gives the sides that pass and says what they come from.
  for (const [radius, paint, line] of [[25, 16, 12], [50, 23, 16], [100, 32, 23], [200, 46, 32]])
    for (const [painted, sides, limit] of [[true, paint, 0.5], [false, line, 1]]) {
      const { step } = await seen([disc(radius, sides)], { painted });
      // The near end stands half a metre before the plane the picture is scaled in.
      near(step.step, radius * (1 - Math.cos(Math.PI / sides)), 0.002, `radius ${radius}`);
      near(step.radius, radius, 0.2);
      assert.equal(step.sides, sides);
      assert.equal(step.limit, limit);
      assert.ok(step.step <= limit, `${sides} sides pass at ${radius}`);
    }
  assert.ok((await seen([disc(50, 22)])).step.step > 0.5, "one side fewer does not");
  assert.ok((await seen([disc(50, 15)], { painted: false })).step.step > 1);
});

test("a step off to the side of a wide view is as long as perspective makes it", async () => {
  // Twelve metres to the side of a camera twenty metres away, and turned toward it.
  const radius = 1, sides = 24, across = 12, away = 20, fov = 57, lean = -0.6;
  const round = angle => {
    const x = radius * Math.cos(angle), z = 0.5;
    const depth = away - (z * Math.cos(lean) - x * Math.sin(lean)), scale = 600 / Math.tan(fov * Math.PI / 360) / depth;
    return [(across + x * Math.cos(lean) + z * Math.sin(lean)) * scale, radius * Math.sin(angle) * scale, scale];
  };
  // The furthest any point of the true circle is from the side that stands for it.
  let furthest = 0, middle;
  for (let i = 0; i < sides; i++) {
    const [a, b] = [i, i + 1].map(k => round(2 * Math.PI * k / sides)), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k <= 100; k++) {
      const p = round(2 * Math.PI * (i + k / 100) / sides);
      const off = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / long;
      // The same step at the same distance, in the middle of the picture.
      if (off > furthest) [furthest, middle] = [off, radius * (1 - Math.cos(Math.PI / sides)) * p[2]];
    }
  }
  const drum = disc(100 * radius, sides);
  drum.position.x = across;
  drum.rotation.y = lean;
  const { step } = await seen([drum], { view: { eye: [0, 0, away], fov, width: 0.01 } });
  near(step.step, furthest, 0.01, "the step");
  assert.ok(furthest > 0.5 && middle < 0.5, `perspective decides it: ${furthest} against ${middle}`);
});

test("small curves are not judged, and shapes with flats are not curves", async () => {
  assert.equal((await seen([disc(11.5, 6)])).step, null);
  near((await seen([disc(12.5, 6)])).step.step, 12.5 * (1 - Math.cos(Math.PI / 6)), 0.01);
  assert.equal((await seen([disc(16.5, 10)])).step, null);
  assert.ok((await seen([disc(16.5, 9)])).step);
  assert.ok((await seen([disc(17.5, 10)])).step);
  assert.equal((await seen([mesh(new BoxGeometry(2, 2, 2))])).step, null);
  assert.equal((await seen([disc(100, 5)])).step, null);
  assert.ok((await seen([disc(100, 6)])).step, "six sides shaded round are a poor curve");
  const bolt = disc(100, 6);
  bolt.userData.flats = true;
  assert.equal((await seen([bolt])).step, null, "unless the body says they are meant");
  assert.equal((await seen([bolt], { painted: false })).step, null, "in line as well");
  // The flag is its own mesh's. A poor curve beside it is still found.
  const { step } = await seen([bolt, mesh(facing(new CylinderGeometry(0.5, 0.5, 1, 8)), 3)]);
  assert.equal(step.sides, 8);
});

const polygon = (sides, radius) => new Shape(Array.from({ length: sides }, (_, i) =>
  new Vector2(radius * Math.cos(2 * Math.PI * i / sides), radius * Math.sin(2 * Math.PI * i / sides))));
test("a round shape that is shaded flat is noted until its body says it is meant", async () => {
  const cut = sides => mesh(new ExtrudeGeometry(polygon(sides, 1), { depth: 0.5, bevelEnabled: false }));
  // Turned a little, so that its side is seen.
  const turned = m => { m.rotation.y = 0.3; return m; };
  // Of few sides, it may be the shape it should be. It is noted and not judged.
  const few = await seen([cut(8)]);
  assert.equal(few.step, null);
  assert.equal(few.flat.judged, false);
  near(few.flat.step, 100 * (1 - Math.cos(Math.PI / 8)), 0.01);
  assert.ok((await seen([cut(8)], { painted: false })).flat);
  // Of many, it is a curve. It is judged on its outline, and its shading noted.
  const many = await seen([turned(cut(40))]);
  near(many.step.step, 100 * (1 - Math.cos(Math.PI / 40)), 0.01);
  assert.equal(many.flat.judged, true);
  assert.equal((await seen([turned(cut(40))], { painted: false })).flat, null, "a line has no shading");
  for (const sides of [8, 40]) {
    const meant = turned(cut(sides));
    meant.userData.flats = true;
    const { step, flat } = await seen([meant]);
    assert.deepEqual([step, flat], [null, null], `${sides} sides that are meant`);
  }
  // A cylinder is shaded round, and a disc laid on has no side to shade.
  assert.equal((await seen([turned(disc(100, 40))])).flat, null);
  assert.equal((await seen([mesh(new ShapeGeometry(polygon(40, 1)))])).flat, null);
});

const read = geometry => curves(solid(geometry, new Matrix4()));
test("steps and bevels are not curves, and domes, balls and bends are", () => {
  const lathe = profile => read(new LatheGeometry(profile.map(p => new Vector2(...p)), 32));
  const lengthwise = found => found.filter(e => Math.round(e.sides) !== 32);
  // A drum with a bevelled rim, and one with two steps.
  assert.equal(lengthwise(lathe([[0, 0], [1, 0], [1, 1], [0.9, 1.1], [0, 1.1]])).length, 0);
  assert.equal(lengthwise(lathe([[0, 0], [1, 0], [1, 0.4], [0.8, 0.4], [0.8, 0.8], [0.6, 0.8], [0.6, 1.2], [0, 1.2]])).length, 0);
  const dome = lengthwise(lathe(Array.from({ length: 7 }, (_, i) => [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)])));
  assert.ok(dome.length);
  for (const e of dome) near(e.rise.length(), 1 - Math.cos(Math.PI / 24), 1e-6, "a dome of 24 sides to the circle");

  const worst = geometry => Math.max(...read(geometry).map(e => e.rise.length()));
  near(worst(new SphereGeometry(1, 24, 12)), 1 - Math.cos(Math.PI / 24), 1e-6, "a ball of 24 by 12");
  // Each edge of an icosahedron cut in two is a tenth of the way round at most.
  near(worst(new IcosahedronGeometry(1, 1)), 1 - Math.cos(Math.PI / 10), 0.003, "a ball from an icosahedron");
  const bend = new CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => new Vector3(2 * Math.cos(i * Math.PI / 80), 2 * Math.sin(i * Math.PI / 80), 0)));
  const outer = Math.max(...read(new TubeGeometry(bend, 6, 0.2, 40)).filter(e => e.turn > 0.2).map(e => e.rise.length()));
  near(outer, 2.2 * (1 - Math.cos(Math.PI / 24)), 0.0005, "a quarter bend in six lengths, on its outer side");
});

test("a curve counts only where it is an outline that can be seen", async () => {
  // Edge on, a disc's rim is a straight line.
  const { step } = await seen([mesh(new CylinderGeometry(1, 1, 0.5, 12))]);
  assert.ok(!step || step.step < 0.01, "a drum seen from the side has straight sides");
  const cover = mesh(new BoxGeometry(4, 4, 0.1), 0, 0, 2);
  assert.equal((await seen([disc(100, 12)], { behind: [cover] })).step, null, "a covered curve");
});

test("a bare face is its share of the frame until something at least 1.5 pixels thick breaks it", async () => {
  const plate = () => mesh(new BoxGeometry(8, 6, 1), 0, 0, -0.5);
  const all = 800 * 600 / (1920 * 1200);
  near((await seen([plate()])).bare.share, all, 0.001);
  const seam = wide => flat(mesh(new BoxGeometry(wide / 100, 6, 0.02), 1, 0, 0.01, 1));
  near((await seen([plate(), seam(2)])).bare.share, all * 499 / 800, 0.001, "a seam");
  near((await seen([plate(), seam(1.4)])).bare.share, all, 0.001, "a hair");
  // The same paint laid on shows nothing, whatever its thickness.
  const blind = flat(mesh(new BoxGeometry(0.2, 6, 0.02), 1, 0, 0.01));
  near((await seen([plate(), blind])).bare.share, all, 0.001, "a seam in the face's own paint");
  // Lettering takes out itself and no more.
  const letter = flat(mesh(new PlaneGeometry(1, 1), 0, 0, 0.01, 1));
  near((await seen([plate(), letter])).bare.share, all - 100 * 100 / (1920 * 1200), 0.001, "a letter");
  assert.equal((await seen([plate()], { painted: false })).bare, null, "a face drawn in line");
  const turned = await seen([mesh(new PlaneGeometry(8, 6))], { turn: Math.PI / 3 });
  near(turned.bare.share, all / 2, 0.001, "a face turned away by sixty degrees");
});

test("a row of fixings cuts a face where its gaps are forty pixels or less", async () => {
  // Twelve fixings ten pixels across, as far from the ends of the face as from each other.
  const wide = gap => 12 * (gap + 10) + gap;
  const row = (gap, count = 12, mark = () => new BoxGeometry(0.1, 0.1, 0.1)) => [
    mesh(new BoxGeometry(wide(gap) / 100, 6, 1), 0, 0, -0.5),
    ...Array.from({ length: count }, (_, i) => mesh(mark(), (i - 5.5) * (gap + 10) / 100, 0.5, 0.05, 1)),
  ];
  const bare = async meshes => (await seen(meshes)).bare.share * 1920 * 1200;
  near(await bare(row(36)), wide(36) * 350, 3 * wide(36), "a close row leaves the larger side of it, less the width of the cut");
  const loose = await bare(row(44));
  near(loose, wide(44) * 600 - 12 * 100, 1500, "a loose row takes out only itself");
  near(await bare(row(36, 2)), wide(36) * 600 - 2 * 100, 1500, "two are not a row");
  const letter = () => new ShapeGeometry(new Shape([[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]].map(p => new Vector2(...p))));
  near(await bare(row(36, 12, letter)), wide(36) * 600 - 12 * 100, 1500, "a word is not one either");
  assert.ok(loose > 0.1 * 1920 * 1200 && await bare(row(36)) < 0.1 * 1920 * 1200, "and it decides whether this face passes");
});

test("a part's size is the box round it, inside the frame, in the view that shows it largest", async () => {
  const { nearest, paint } = await seen([mesh(new BoxGeometry(4, 1, 0.01))]);
  near(nearest.size, Math.sqrt(400 * 100), 0.1);
  assert.deepEqual(paint, nearest);
  near((await seen([mesh(new BoxGeometry(100, 100, 0.01))], { set: "phone" })).nearest.size, Math.sqrt(780 * 1688), 0.1);
  assert.equal((await seen([mesh(new BoxGeometry(1, 1, 1))], { painted: false })).paint, null);
  const hidden = await seen([mesh(new BoxGeometry(1, 1, 1))], { behind: [mesh(new BoxGeometry(4, 4, 0.1), 0, 0, 2)] });
  assert.equal(hidden.nearest, null, "a view that hides the part does not draw it");
});

test("the allowances come from the front matter of the briefs that are there", () => {
  const parts = { a: { level: "01" }, b: { level: "03" } };
  const { allowances, problems } = readAllowances(parts, {
    "finish-rules.md": "# The finish rules\n\nNo front matter.\n",
    "finish-legs-and-keel.md": "---\nlevel: legs-and-keel # a note\nallowances:\n  a: 6000 # its triangles\n---\n\n# Legs\n",
  });
  assert.deepEqual([...allowances], [["a", 6000]]);
  assert.deepEqual(problems, []);
  assert.equal(readAllowances(parts, {}).allowances.size, 0);
  const wrong = readAllowances(parts, {
    "finish-workbench.md": "---\nlevel: workbench\nallowances:\n  a: 10\n  c: 10\n  b: lots\n---\n",
    "finish-mast.md": "---\nlevel: mast\n---\n",
  });
  assert.equal(wrong.allowances.size, 0);
  assert.equal(wrong.problems.length, 4);
});

test("the shares come from the plan's table", () => {
  const { levels, rig } = readShares();
  assert.deepEqual(Object.keys(levels), Object.keys(LEVELS));
  assert.equal(Object.values(levels).reduce((a, b) => a + b, 0), rig);
  assert.throws(() => readShares("| Level | Its share |\n|---|---|\n| Cabins | 5 |\n"), /no share for/);
});

const set = (share, step, limit = 0.5) => ({ nearest: null, paint: null, bare: { share, view: "x" }, step: step && { step, limit, view: "x", radius: 50, sides: 20 } });
test("a part is short over any limit, and for want of an allowance never", () => {
  const verdict = (count, allowance, sets, exceptions = {}) => judge("a", count, allowance, sets, exceptions);
  assert.equal(verdict(100, undefined, { desk: set(0.1, 0.5) }).verdict, "ok");
  assert.deepEqual(verdict(100, 99, { desk: set(0) }).missed, ["triangles"]);
  assert.deepEqual(verdict(100, 100, { desk: set(0.101), phone: set(0, 0.51) }).missed, ["bare", "step"]);
  assert.equal(verdict(1, 1, { desk: set(0, 0.9, 1) }).verdict, "ok");
  const once = { a: { bare: { desk: 0.18 } } };
  assert.equal(verdict(1, 1, { desk: set(0.18) }, once).verdict, "accepted");
  assert.equal(verdict(1, 1, { desk: set(0.18) }, once).marks.desk.bare, ", accepted at 18.0%");
  // One more in the last printed figure is rounding, and two are not.
  assert.equal(verdict(1, 1, { desk: set(0.181) }, once).verdict, "accepted");
  assert.equal(verdict(1, 1, { desk: set(0.182) }, once).verdict, "short", "worse than it was accepted at");
  const curve = { a: { step: { desk: 1.96 } } };
  assert.equal(verdict(1, 1, { desk: set(0, 1.97) }, curve).verdict, "accepted");
  assert.equal(verdict(1, 1, { desk: set(0, 1.98) }, curve).verdict, "short");
  assert.equal(verdict(1, 1, { desk: set(0), phone: set(0.18) }, once).verdict, "short", "in another set");
  assert.equal(verdict(1, 1, { desk: set(0.18, 0.6) }, once).verdict, "short", "for another reason");
});

test("the table covers the parts list and passes the workspace container and Xolotl", async () => {
  const scene = await readScene(), { parts } = scene, counts = triangles(scene);
  // The count of docs/technical-designs/frames.yml, `shots`.
  assert.equal([...views(scene, "desk")].length, 47);
  assert.equal([...views(scene, "phone")].length, 37);
  // The bodies read here are the ones the renderer batches, triangle for triangle.
  const batches = new Map();
  for (const { batch, count } of scene.bodies) batches.set(batch, (batches.get(batch) ?? 0) + count);
  for (const [i, count] of batches) assert.equal(count, scene.batches.objects[i].geometry.index.count / 3);

  const results = measure(scene);
  assert.deepEqual([...results.keys()], Object.keys(parts));
  for (const [slug, sets] of results) {
    assert.ok(counts.get(slug) > 0, slug + " has no body");
    // A horizon light has no shot of its own, and some are in none.
    if (parts[slug].kind !== "light") assert.ok(sets.desk.nearest || sets.phone.nearest, slug + " is in no view");
  }
  // All that is painted when the container is open: itself and everything in it.
  const open = [...views(scene, "desk")].find(shot => shot.key === "container-step-11");
  const container = new Set(scene.bodies.filter(body => open.painted(body.batch)).map(body => body.slug));
  assert.ok(container.has("new-cabin") && container.size > 40);
  for (const slug of ["xolotl", ...container])
    assert.deepEqual(judge(slug, counts.get(slug), undefined, results.get(slug)).missed, [], slug);
  // Nobody is excused who no longer needs it, or who was not accepted.
  for (const slug of Object.keys(accepted)) {
    assert.ok(slug === "xolotl" || container.has(slug), slug + " is not of the container or Xolotl");
    assert.equal(judge(slug, 0, undefined, results.get(slug)).verdict, "accepted", slug + " needs no exception");
  }

  const shares = readShares(), { text } = print({ parts, counts, results, ...readAllowances(parts), shares });
  for (const slug of Object.keys(parts)) assert.match(text, new RegExp(`^${slug} +(ok|accepted|short) `, "m"));
  assert.ok(text.includes(` of ${shares.rig.toLocaleString("en-GB")} triangles\n`), "the Rig's total");
  // Xolotl's angular plates are cut from sheets.
  assert.match(text, /^xolotl .* shaded flat: part-xolotl, radius \d+, \d+ sides, [\d.]+ off$/m);
});
