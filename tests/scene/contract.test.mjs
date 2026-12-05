import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Group, Vector3 } from "three";
import { load } from "js-yaml";
import { KINDS } from "../../src/rig/kinds.ts";
import { WIDTH } from "../../src/rig/shots.ts";
import { assemble, location } from "../../src/scene/assembly.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { fittingNames } from "../../src/scene/defaults.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { definitions, registry, unknownDefinitions } from "../../src/scene/registry.js";

const root = new URL("../../", import.meta.url);
const defs = await sceneDefinitions(),
  parts = readSceneParts();

test("every kind supplies a body, a shadow and the fittings known to route authors", () => {
  assert.deepEqual([...defs.defaults.keys()].sort(), [...KINDS].sort());
  for (const kind of KINDS) {
    const body = defs.defaults.get(kind);
    assert.ok(body.anchor.isVector3);
    assert.equal(typeof body.build, "function");
    assert.equal(typeof body.shadow, "function");
    assert.equal(typeof defs.rules.get(kind), "function");
    assert.deepEqual(Object.keys(body.fittings), fittingNames[kind]);
  }
});

test("only the owning level can replace a single-level kind's body or placement", () => {
  const path = "./levels/cabins/parts.scene.js";
  for (const method of ["defineDefault", "definePlacement"]) {
    const set = kind => ({ [path]: api => api[method](kind, () => {}) });
    for (const kind of ["structure", "landmark"])
      assert.throws(() => definitions(set(kind)), /define its body and placement by slug/);
    assert.throws(() => definitions(set("leg")), /belongs in levels\/legs-and-keel/);
    assert.doesNotThrow(() => definitions(set("module")));
  }
});

test("events follows the five written steps through real fittings", async () => {
  const entries = registry(parts, defs);
  const route = defs.routes.get("events");
  const wires = load(
    await readFile(new URL("src/content/rig/wires.yml", root), "utf8"),
  );
  for (const point of route.cables.flat().filter((p) => p.at))
    assert.ok(
      entries.get(point.at)?.body.fittings[point.fitting],
      point.at + "." + point.fitting,
    );
  assert.deepEqual(
    route.steps.map(([c, i]) => route.cables[c][i].at),
    wires.events.steps.map((step) => step.at),
  );
  assert.equal(route.steps[route.cabin - 1].join(), "0,8");
});

test("on and also_on choose the frames; both copies write one slug's index", () => {
  const fixture = {
    pod: {
      name: "Pod",
      kind: "pod",
      level: "01",
      on: "east",
      also_on: ["west"],
    },
    east: { kind: "leg", level: "01", on: null },
    west: { kind: "leg", level: "01", on: null },
  };
  const d = definitions([({ include }) => include(() => true)]);
  const m = assemble(fixture, d);
  const [east, west] = m.instances.get("pod");
  assert.equal(east.carrier.part.slug, "east");
  assert.equal(west.carrier.part.slug, "west");
  assert.equal(east.id, west.id);
  assert.equal(m.names[east.id], "pod");
  assert.ok(east.frame.children.length > 0);
  assert.notDeepEqual(location(east), location(west));
  assert.ok(m.contains("east", west.id));
  assert.ok(m.contains("west", east.id));
  assert.equal(m.contains("pod", east.carrier.id), false);
});

test("registered builders can anchor and wire a moving joint", () => {
  const d = definitions([
    (api) => {
      api.include(() => true);
      api.defineBody("part", {
        anchor: "moving",
        fittings: { mount: "moving", fixed: new Vector3(0, 10, 0) },
        build({ frame, joint, onPose }) {
          const moving = new Group();
          frame.add(moving);
          joint("moving", moving, new Vector3(1, 0, 0));
          joint("fixed", moving);
          onPose((p) => {
            moving.position.y = p.cabin;
          });
        },
      });
    },
  ]);
  const m = assemble({ part: { kind: "key", level: "02", on: null } }, d);
  m.pose({ apart: 0, cabin: 0.6 });
  const [part] = m.instances.get("part");
  assert.deepEqual(location(part, "mount").toArray(), [1, 0.6, 0]);
  assert.deepEqual(location(part), location(part, "mount"));
  assert.deepEqual(location(part, "fixed").toArray(), [0, 10, 0]);
});

test("a missing carrier fitting names the child, carrier and fitting", () => {
  const d = definitions([({ include }) => include(() => true)]);
  assert.throws(() => assemble({
    leg: { level: "01", kind: "leg" },
    crane: { level: "02", kind: "landmark", on: "leg" },
  }, d), /crane on leg lacks fitting mount/);
});

test("surveyed events fittings and cable bends keep their positions when carriers arrive", () => {
  const slugs = ["nats-trunk", "trowel-dish", "dagu"];
  const subset = Object.fromEntries(slugs.map(s => [s, parts[s]]));
  const before = assemble(subset, defs);
  const carriers = ["keel", "group-workflows-events"];
  const rules = new Map(defs.placements);
  for (const [i, slug] of carriers.entries()) {
    subset[slug] = { ...parts[slug], on: null };
    rules.set(slug, ({ frame }) => {
      frame.position.set(2, i * 8 + 12, -3);
      frame.rotation.y = 0.7;
    });
  }
  const after = assemble(subset, { ...defs, placements: rules,
    includes: [...defs.includes, p => carriers.includes(p.slug)] });
  const route = defs.routes.get("events");
  const read = (m, p) => location(m.instances.get(p.at)[0], p.fitting, p.offset);
  const close = (v, expected) => assert.ok(v.distanceTo(expected) < 1e-10, v + " differs from " + expected);
  for (const p of route.cables.flat().filter(p => slugs.includes(p.at))) {
    close(read(after, p), read(before, p));
    assert.ok(after.instances.get(p.at)[0].carrier);
  }
  const [cable, point] = route.steps[2];
  close(read(after, route.cables[cable][point]), new Vector3(4, 20, -8.8));
});

test("an explicit definition with a typo survives the strict check's comparison", () => {
  const d = definitions([({ include, defineBody }) => {
    include(() => true);
    defineBody("misspelled-rigging-body", defs.defaults.get("pennant"));
  }]);
  const list = { pennant: { kind: "pennant", level: "04" } };
  assert.equal(registry(list, d).get("pennant").body, d.defaults.get("pennant"));
  assert.deepEqual(unknownDefinitions(list, d), ["misspelled-rigging-body"]);
});

test("the registration check reports partial levels and strict mode names missing slugs", () => {
  const options = { cwd: fileURLToPath(root), encoding: "utf8" };
  const report = execFileSync(
    process.execPath,
    ["scripts/check-rig.mjs"],
    options,
  );
  const entries = registry(parts, defs);
  const missing = Object.keys(parts).filter((s) => !entries.has(s));
  for (const level of new Set(Object.values(parts).map((p) => p.level))) {
    const all = Object.keys(parts).filter((s) => parts[s].level === level);
    assert.ok(
      report.includes(
        level +
          ": " +
          all.filter((s) => entries.has(s)).length +
          " of " +
          all.length,
      ),
    );
  }
  const strict = spawnSync(
    process.execPath,
    ["scripts/check-rig.mjs", "--strict"],
    options,
  );
  assert.equal(strict.status, missing.length ? 1 : 0);
  if (missing.length)
    assert.ok(
      strict.stderr.includes(
        "Missing scene registrations: " + missing.join(", "),
      ),
    );
});

test("frame records accept part slugs and only their own wire's written steps", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "rig-frame-keys-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const write = (file, data) => writeFile(join(dir, file), JSON.stringify(data));
  const recordParts = (names) => Object.fromEntries(names.map((name) => [name, [0.5, 0.5, 1]]));
  const check = () =>
    spawnSync(process.execPath, ["scripts/check-rig.mjs", "--frames", dir], {
      cwd: fileURLToPath(root),
      encoding: "utf8",
    });

  await write("index.json", {
    [`wire-events.phone.${WIDTH.phone}`]: { record: "events.json" },
    [`wire-ingress.desk.${WIDTH.desk}`]: { record: "ingress.json" },
    [`leg01.desk.${WIDTH.desk}`]: { record: "legs.json" },
  });
  await write("events.json", { parts: recordParts(["nats", "events/1", "events/2", "events/5"]) });
  await write("ingress.json", { parts: recordParts(["visitor", "ingress/1"]) });
  await write("legs.json", { parts: recordParts(["leg-02-worker"]) });
  const valid = check();
  assert.equal(valid.status, 0, valid.stderr);

  const invalid = ["events/0", "events/6", "events/02", "events/two", "missing-wire/1", "missing-part", "ingress/1"];
  await write("events.json", { parts: recordParts(invalid) });
  await write("legs.json", { parts: recordParts(["events/2"]) });
  const rejected = check();
  assert.equal(rejected.status, 1, rejected.stderr);
  const diagnostics = rejected.stderr.trim().split("\n");
  for (const key of invalid)
    assert.ok(diagnostics.includes(`phone wire-events: unknown frame key ${key}`), rejected.stderr);
  assert.ok(diagnostics.includes("desk leg01: unknown frame key events/2"), rejected.stderr);
});

async function checkImports(files, readSource) {
  const seen = new Set();
  async function visit(url) {
    if (
      /\/(?:the-rig|(?:frames-)?tour|navigator|Proof)\.(?:js|ts|astro)$/i.test(
        url.pathname,
      )
    )
      throw Error("Scene depends on page navigation: " + url.pathname);
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const source = await readSource(url);
    for (const m of source.matchAll(
      /\b(?:from\s*|import\s*(?:\(\s*)?)["']((?:\.|\/src\/)[^"']+)["']/g,
    )) {
      const spec = m[1].split("?")[0];
      await visit(
        spec.startsWith("/src/")
          ? new URL(spec.slice(1), root)
          : new URL(spec, url),
      );
    }
  }
  for (const file of files) await visit(file);
}

test("the scene's local import graph stays independent of the element, tour and navigator", async () => {
  const dir = new URL("src/scene/", root);
  const files = (await readdir(dir, { recursive: true })).filter((f) =>
    /\.[jt]s$/.test(f),
  );
  await checkImports(
    files.map((f) => new URL(f, dir)),
    (u) => readFile(u, "utf8"),
  );
  const fixture = new URL("src/scene/fixture.js", root);
  for (const dest of ["the-rig.ts", "tour.ts", "navigator.ts"])
    await assert.rejects(
      checkImports([fixture], (u) =>
        u.href === fixture.href
          ? 'export { helper } from "./fixture-helper.js";'
          : 'import("/src/rig/' + dest + '");',
      ),
      /Scene depends on page navigation/,
    );
});
