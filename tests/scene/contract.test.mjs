import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { load } from "js-yaml";
import { lineWithDefaultCabin, lineWithMissingRoofAlias, registryLineFixture } from "./registry-line.js";
import { KINDS } from "../../src/rig/kinds.ts";
import { WIDTH } from "../../src/rig/shots.ts";
import { assemble, location } from "../../src/scene/assembly.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { cabinFittings, cabinPorts, inspectRoutes, stepWaypoint } from "../../src/scene/routes.js";
import { makeCables } from "../../src/scene/cables.js";
import installTelemetry from "../../src/scene/wires/telemetry.scene.js";
import installEvents from "../../src/scene/wires/events.scene.js";
import { surveyed } from "../../src/scene/fittings.js";
import { fittingNames } from "../../src/scene/defaults.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { definitions, registry, unknownDefinitions } from "../../src/scene/registry.js";
import { motionPaths, pathPose, rest } from "../../src/scene/motion-paths.js";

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
    route.steps.map((_, i) => stepWaypoint(route, i + 1).at),
    wires.events.steps.map((step) => step.at),
  );
  assert.deepEqual(stepWaypoint(route, route.cabin), cabinPorts.events.waypoint);
});

test("the container's six fittings belong to the physical parts named by the written steps", async () => {
  const wires = load(await readFile(new URL("src/content/rig/wires.yml", root), "utf8"));
  assert.deepEqual(Object.keys(cabinPorts).sort(), Object.keys(wires).sort());
  for (const [wire, { step, name, waypoint }] of Object.entries(cabinPorts)) {
    const slug = wires[wire].steps[step - 1].at;
    assert.deepEqual(cabinFittings[name], { at: slug, fitting: waypoint.fitting });
    assert.ok(defs.defaults.get(parts[slug].kind).fittings[waypoint.fitting]);
  }
  const d = definitions([a => {
    a.include(() => true);
    a.defineBody("new-cabin", {
      ...defs.defaults.get("structure"),
      fittings: { ...defs.defaults.get("structure").fittings, ...cabinFittings },
    });
  }]);
  const model = assemble({ "new-cabin": { kind: "structure" }, "trowel-unit": { kind: "module" } }, d);
  const [cabin] = model.instances.get("new-cabin"), [unit] = model.instances.get("trowel-unit");
  unit.frame.position.set(2, 4, 6);
  assert.deepEqual(location(cabin, "trowel"), location(unit, "in"));
});

test("telemetry waits for every endpoint while events remains drawable", () => {
  const telemetry = {
    cables: [
      [{ at: "otel-gateway", fitting: "out" }, { at: "clickhouse", fitting: "in" }],
      [{ at: "cabin", fitting: "collector" }, { open: "loose-end" }],
    ],
    steps: [[1, 1], [1, 2], [2, 2]], cabin: 3,
  };
  const fixture = definitions([({ include, defineRoute, definePoint }) => {
    include(() => true);
    defineRoute("events", { cables: [telemetry.cables[0]], steps: [[1, 1], [1, 2]] });
    defineRoute("telemetry", telemetry);
    definePoint("loose-end", [2, 1, 0]);
  }]);
  const list = { "otel-gateway": { kind: "pod" }, clickhouse: { kind: "pod" } };
  const pending = inspectRoutes({ ...fixture, points: new Map() }, registry(list, fixture));
  assert.deepEqual([...pending.ready.keys()], ["events"]);
  assert.deepEqual(pending.pending.get("telemetry"), ["cabin", "loose-end"]);
  const complete = inspectRoutes(fixture, registry({ ...list, cabin: { kind: "structure" } }, fixture));
  assert.equal(complete.ready.get("telemetry"), telemetry);
  assert.equal(complete.pending.size, 0);
});

test("the telemetry pulse reaches the tank, resumes at the socket and stops on the loose end", t => {
  const sites = { "otel-gateway": [0, 0, 0], clickhouse: [4, 0, 0], "group-connection-strip": [30, 10, 0], "telemetry-loose-end": [30, 4, 0] };
  const fixture = definitions([installTelemetry, ({ include, placePart }) => {
    include(() => true);
    for (const [slug, position] of Object.entries(sites)) placePart(slug, surveyed(...position));
  }]);
  const list = Object.fromEntries(Object.keys(sites).map(slug => [slug, { kind: parts[slug].kind }]));
  const model = assemble(list, fixture);
  const cables = makeCables(model, fixture);
  t.after(() => cables.dispose());
  const camera = new PerspectiveCamera();
  const head = cables.scene.children.find(mesh => mesh.renderOrder === 2);
  const pose = { focus: { wire: "telemetry" } };
  function pulseAt(pulse) {
    cables.draw({ ...pose, pulse }, camera, 600);
    assert.ok(head.visible);
    return head.position.clone();
  }
  const runs = fixture.routes.get("telemetry").cables.map(cable => cable.map(w =>
    location(model.instances.get(w.at ?? w.open)[0], w.fitting, w.offset)));
  const [gateway, socket] = runs;
  const lines = cables.scene.children.filter(o => o.isLine2);
  assert.equal(lines.length, 2);
  const lengths = runs.map(run => run.slice(1).reduce((n, p, i) => n + p.distanceTo(run[i]), 0));
  const split = lengths[0] / (lengths[0] + lengths[1]);
  const close = (a, b) => assert.ok(a.distanceTo(b) < 1e-5, a.toArray() + " differs from " + b.toArray());
  close(pulseAt(0), gateway[0]);
  close(pulseAt(split - 1e-8), gateway.at(-1));
  close(pulseAt(split + 1e-8), socket[0]);
  close(pulseAt(1), socket.at(-1));
  assert.ok(gateway.at(-1).distanceTo(socket[0]) > 20);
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
            moving.position.y = p.slide;
          });
        },
      });
    },
  ]);
  const m = assemble({ part: { kind: "key", level: "02", on: null } }, d);
  m.pose({ ...rest, slide: 0.6 });
  const [part] = m.instances.get("part");
  assert.deepEqual(location(part, "mount").toArray(), [1, 0.6, 0]);
  assert.deepEqual(location(part), location(part, "mount"));
  assert.deepEqual(location(part, "fixed").toArray(), [0, 10, 0]);
});

test("the registry line spans the independent light and moving roof in each pose", () => {
  const model = assemble(parts, registryLineFixture);
  const [line] = model.instances.get("registry-line");
  const [roof] = model.instances.get("new-cabin");
  const [light] = model.instances.get("horizon-registry");
  const feed = line.joints.get("feed");
  const end = z => feed.localToWorld(new Vector3(0, 0, z));
  for (const apart of [0, 0.5, 0]) {
    model.pose({ ...pathPose(motionPaths.container, 12 - 2 * apart), apart });
    assert.ok(end(-0.5).distanceTo(location(light, "line")) < 1e-10);
    assert.ok(end(0.5).distanceTo(location(roof, "feed")) < 1e-10);
    assert.equal(model.motion.get(feed).id, line.id);
  }
});

test("the registry line hides only segments waiting for a fitting", () => {
  for (const [defs, feedReady] of [[lineWithDefaultCabin(), false], [lineWithMissingRoofAlias(), true]]) {
    const model = assemble(parts, defs);
    const [line] = model.instances.get("registry-line");
    for (const step of [12, 11]) {
      model.pose(pathPose(motionPaths.container, step));
      assert.equal(line.joints.get("feed").visible, feedReady);
      assert.equal(line.joints.get("return").visible, false);
      assert.ok(model.instances.get("new-cabin")[0].frame.visible);
    }
  }
});

async function checkFixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "rig-scene-check-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  // Keep the real wire routes and replace the level installers. Include all parts so
  // missing registrations cannot mask the strict result for a segment. Retain the
  // trunk installer for its two distinct wire taps.
  for (const path of ["scripts", "src"])
    await cp(new URL(path, root), join(dir, path), { recursive: true, filter: path => !path.endsWith(".scene.js") || path.includes("/scene/wires/") || path.endsWith("/legs-and-keel/trunk.scene.js") });
  for (const path of ["docs", "design", "node_modules", "package.json"])
    await symlink(fileURLToPath(new URL(path, root)), join(dir, path));
  const installer = join(dir, "src/scene/levels/cabins/line.scene.js");
  const run = (...args) => spawnSync(process.execPath, ["scripts/check-rig.mjs", ...args], { cwd: dir, encoding: "utf8" });
  return { installer, run, dir };
}

test("check-rig requires every span fitting by default and with --strict", async (t) => {
  const { installer, run } = await checkFixture(t);
  const fixture = new URL("./registry-line.js", import.meta.url).href;
  for (const [selection, reports] of [
    ["lineWithDefaultCabin()", [
      "Span registry-line.feed omitted; waiting for new-cabin.feed",
      "Span registry-line.return omitted; waiting for new-cabin.feed, new-cabin.roof",
    ]],
    ["lineWithMissingRoofAlias()", ["Span registry-line.return omitted; waiting for horizon-registry.return-pin"]],
    ["registryLineFixture", []],
  ]) {
    await writeFile(installer, `
      import { lineWithDefaultCabin, lineWithMissingRoofAlias, registryLineFixture } from ${JSON.stringify(fixture)};
      export default function install({ include, defineBody }) {
        include(() => true);
        for (const [slug, body] of ${selection}.bodies) defineBody(slug, body);
      }
    `);
    const draft = run();
    assert.equal(draft.status, reports.length ? 1 : 0, draft.stderr);
    assert.deepEqual(draft.stderr.trim().split("\n").filter(Boolean), reports);
    const strict = run("--strict");
    assert.equal(strict.status, reports.length ? 1 : 0, strict.stderr);
    assert.deepEqual(strict.stderr.trim().split("\n").filter(Boolean), reports);
  }
});

test("check-rig binds the registered cables to the written steps and gap", async t => {
  const { dir, installer, run } = await checkFixture(t);
  await writeFile(installer, "export default ({ include }) => include(() => true);");
  const path = join(dir, "src/scene/wires/telemetry.scene.js");
  const production = new URL("../../src/scene/wires/telemetry.scene.js", import.meta.url).href;
  async function change(statement) {
    await writeFile(path, `
      import telemetry from ${JSON.stringify(production)};
      export default function install({ defineRoute }) {
        telemetry({ defineRoute(name, source) {
          const route = structuredClone(source);
          ${statement}
          defineRoute(name, route);
        } });
      }
    `);
  }
  await change("");
  const valid = run("--strict");
  assert.equal(valid.status, 0, valid.stderr);

  for (const [mutation, message] of [
    ["route.steps.pop();", "telemetry has 2 scene steps for 3 written steps"],
    ["route.steps[1] = [1, 42];", "telemetry/2 needs a waypoint at clickhouse"],
    ["route.steps[0] = [1, route.cables[0].length];", "telemetry/1 needs a waypoint at otel-gateway"],
    ["route.cables[0].reverse(); route.steps[0] = [1, route.cables[0].length]; route.steps[1] = [1, 1];", "telemetry/2 must follow the preceding step along the cables"],
    ["route.cabin = 1;", "telemetry must meet its cabin fitting loose-end at step 3"],
    ["route.cables[1].reverse();", "telemetry cable 2 continues past open end telemetry-loose-end"],
    ['route.cables[1].splice(-1, 1, { at: "telemetry-loose-end", fitting: "out" });', "telemetry needs exactly one open cable end at telemetry-loose-end"],
    ['route.cables[0][1].at = "missing-part";', "telemetry cable 1 names unknown part missing-part"],
    ['route.cables[0][0] = { ground: "otel-gateway" };', "telemetry cable 1 names unknown ground point otel-gateway"],
    ["return;", "Missing scene route: telemetry"],
  ]) {
    await change(mutation);
    const failed = run();
    assert.equal(failed.status, 1, mutation);
    assert.ok(failed.stderr.split("\n").includes(message), failed.stderr);
  }
  for (const extra of ["caddy-socket", "telemetry-loose-end"]) {
    await change(`route.cables[0].push({ open: "${extra}", fitting: "in" });`);
    const surplus = run("--strict");
    assert.equal(surplus.status, 1, surplus.stdout);
    assert.equal(surplus.stderr.trim(), "telemetry needs exactly one open cable end at telemetry-loose-end");
  }
  await change('route.cables[0][1].fitting = "missing-socket";');
  const pending = "Wire telemetry omitted; waiting for otel-gateway.missing-socket";
  const draft = run(), strict = run("--strict");
  assert.equal(draft.status, 1);
  assert.equal(draft.stderr.trim(), pending);
  assert.equal(strict.status, 1);
  assert.equal(strict.stderr.trim(), pending);

  // Make a connected wire end open, preserving the part and fitting of its step.
  await change("");
  const events = new URL("../../src/scene/wires/events.scene.js", import.meta.url).href;
  await writeFile(join(dir, "src/scene/wires/events.scene.js"), `
    import events from ${JSON.stringify(events)};
    export default api => events({ defineRoute(name, route) {
      route.cables[1].splice(-1, 1, { open: "dagu", fitting: "in" });
      api.defineRoute(name, route);
    } });
  `);
  const unexpectedGap = run();
  assert.equal(unexpectedGap.status, 1);
  assert.equal(unexpectedGap.stderr.trim(), "events has an open cable end without a written gap");
});

test("a missing carrier fitting names the child, carrier and fitting", () => {
  const d = definitions([({ include }) => include(() => true)]);
  assert.throws(() => assemble({
    leg: { level: "01", kind: "leg" },
    crane: { level: "02", kind: "landmark", on: "leg" },
  }, d), /crane on leg lacks fitting mount/);
});

test("surveyed events fittings and cable bends keep their positions when carriers arrive", () => {
  const children = {
    "nats-trunk": { kind: "structure", on: "keel" },
    "trowel-unit": { kind: "module", on: "new-cabin" },
    dagu: { kind: "module", on: "group-automation" },
  };
  const fixture = definitions([installEvents, ({ include, placePart }) => {
    include(() => true);
    placePart("nats-trunk", surveyed(7, 19.6, -8.8));
    placePart("trowel-unit", surveyed(-1.3, 25.8, -3.4));
    placePart("dagu", surveyed(2.7, 23.4, -6.22));
    for (const [i, { on }] of Object.values(children).entries()) {
      placePart(on, ({ frame }) => {
        frame.position.set(2, i * 8 + 12, -3);
        frame.rotation.y = 0.7;
      });
    }
  }]);
  const carriers = Object.fromEntries(Object.values(children).map(({ on }) => [on, { kind: "structure" }]));
  const before = assemble(children, fixture), after = assemble({ ...children, ...carriers }, fixture);
  const route = fixture.routes.get("events");
  const read = (m, p) => location(m.instances.get(p.at)[0], p.fitting, p.offset);
  const close = (v, expected) => assert.ok(v.distanceTo(expected) < 1e-10, v + " differs from " + expected);
  for (const p of route.cables.flat().filter(p => Object.hasOwn(children, p.at))) {
    close(read(after, p), read(before, p));
    assert.equal(after.instances.get(p.at)[0].carrier.part.slug, children[p.at].on);
  }
  close(read(after, stepWaypoint(route, 3)), new Vector3(4, 20, -8.8));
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
