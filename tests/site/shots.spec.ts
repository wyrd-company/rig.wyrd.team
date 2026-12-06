// Question 2: a frame for every address. `shotFor` over all 185 Rig
// addresses and all 33 steps, in both sets, against the accepted frames:
// how many resolve, and the rest by reason. Then every built page against
// it: the page's picture is the shot `shotFor` gives its address, in each
// set. Node only; runs once, in the phone project.
import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { shotFor, rigAddresses, stepAddresses, calloutProblems, unlistedStandins, markLabel } from "../../src/rig/shots.ts";
import type { ShotData } from "../../src/rig/shots.ts";
import { loadFrames } from "../../src/rig/frames-store.ts";
import { markersIn } from "../../src/rig/site.ts";
import { fit, type FrameRecord } from "../../src/rig/frame-fit.ts";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { refits } from "../../src/scene/views/refit-focal.js";

const root = process.cwd();
const read = (p: string) => yaml.load(readFileSync(join(root, "src/content/rig", p), "utf8")) as Record<string, any>;
const parts = read("parts.yml");
const places = read("places.yml");
const wires = Object.fromEntries(Object.entries(read("wires.yml")).map(([k, w]) => [k, w.steps.map((s: { at: string }) => s.at)]));
const frames = loadFrames(join(root, "public/frames"));
const data = { parts, wires, records: frames.records };
const addresses = rigAddresses(data);
const steps = stepAddresses(data);

test("shotFor runs over every address and step in both sets", () => {
  expect(addresses.length).toBe(185);
  expect(steps.length).toBe(33);
  const summary: Record<string, unknown> = {};
  for (const set of ["phone", "desk"] as const) {
    const unresolved: Record<string, string[]> = {};
    let resolved = 0, byCarrier = 0;
    const byKind: Record<string, [number, number]> = {};
    for (const address of [...addresses, ...steps]) {
      const r = shotFor(address, set, data);
      // Every address gets a shot that is among the accepted frames.
      expect(frames.records[set][r.shot], `${address} ${r.shot}`).toBeTruthy();
      const kind = address.includes("#") ? "step" : address.split("/")[1] || "ground";
      byKind[kind] ??= [0, 0];
      byKind[kind][1] += 1;
      if (r.problem) (unresolved[r.problem.reason] ??= []).push(`${address} — ${r.problem.detail}`);
      else {
        resolved += 1;
        byKind[kind][0] += 1;
        if (r.carrier) byCarrier += 1;
      }
    }
    summary[set] = { resolved, of: addresses.length + steps.length, byCarrier, byKind, unresolved, callouts: calloutProblems(places, set, data) };
  }
  writeFileSync(join(root, "tests/results/shots-summary.json"), JSON.stringify(summary, null, 2) + "\n");
});

test("the phone bench refits around the middle of the five racks when a sheet rises", async () => {
  // Project the racks through the bench camera now, so a camera or rack change
  // fails here until the frames are rendered again.
  const definitions = await sceneDefinitions();
  const { bounds, focal } = refits(definitions, readSceneParts()).phone.bench;
  const record = frames.records.phone.bench;
  expect(record.focal).toEqual(focal);
  const racks = {
    left: bounds.left * record.width, right: bounds.right * record.width,
    top: bounds.top * record.height, bottom: bounds.bottom * record.height,
  };
  const centreX = (racks.left + racks.right) / 2;
  const centreY = (racks.top + racks.bottom) / 2;
  expect(Math.abs(record.focal[0] * record.width - centreX)).toBeLessThan(1);
  expect(Math.abs(record.focal[1] * record.height - centreY)).toBeLessThan(1);

  for (const covered of [1 / 3, 1 / 2, 0.65]) {
    const placed = fit(record, {
      width: record.width,
      height: record.height,
      clear: { left: 0, right: 0, top: 0, bottom: record.height * covered },
    });
    const top = placed.y + racks.top;
    const bottom = placed.y + racks.bottom;
    expect(top).toBeGreaterThanOrEqual(placed.top);
    expect(bottom).toBeLessThanOrEqual(placed.bottom);
    expect(Math.abs((top + bottom) / 2 - (placed.top + placed.bottom) / 2)).toBeLessThan(1);
  }
});

test("all destinations resolve, every callout is seen and each stand-in is listed", () => {
  const standins = JSON.parse(readFileSync(join(root, "frames.standins.json"), "utf8"));
  for (const set of ["phone", "desk"] as const) {
    const results = Object.fromEntries([...addresses, ...steps].map((a) => [a, shotFor(a, set, data)]));
    const unresolved = Object.keys(results).filter((a) => results[a].problem);
    expect(unresolved, `unresolved destinations (${set})`).toEqual([]);
    expect(unlistedStandins(results, standins[set]), `stand-ins not on the list (${set})`).toEqual([]);
    expect(calloutProblems(places, set, data), `unseen callouts (${set})`).toEqual([]);
  }
});

test("calloutProblems exempts only explicit off-frame phone callouts and verifies phone tag membership", () => {
  const ownRec = (partsMap: Record<string, [number, number, 0 | 1]>): FrameRecord =>
    ({ key: "Own", set: "phone", file: "Own.webp", width: 780, height: 1688, bytes: 1, focal: [0.5, 0.5], parts: partsMap });
  const ownPlaces = {
    own: {
      kind: "landing",
      callouts: [
        { part: "operators-and-agents" },
        { part: "lantern-task-authoring" },
        { part: "lantern-task-ownership" },
        { part: "lantern-epic-planning" },
        { part: "lantern-epic-orchestration" },
      ],
    },
  };
  const phoneFixture = {
    parts,
    wires,
    records: {
      desk: {
        Own: ownRec({
          "operators-and-agents": [0.5, 0.5, 1],
          "lantern-task-authoring": [0.7, 0.5, 1],
          "lantern-task-ownership": [-0.2, 0.5, 0],
          "lantern-epic-planning": [0.8, 0.5, 1],
          "lantern-epic-orchestration": [0.2, 0.5, 1],
        }),
      },
      phone: {
        Own: ownRec({
          "operators-and-agents": [0.5, 0.5, 1],
          "lantern-task-authoring": [0.7, 0.5, 1],
          "lantern-task-ownership": [-0.2, 0.5, 0],
          "lantern-epic-planning": [0.8, 0.5, 1],
          "lantern-epic-orchestration": [-0.5, 0.5, 0],
        }),
      },
    },
  } as unknown as ShotData;
  // On phone, only Own's explicitly listed off-frame lanterns are exempt.
  expect(calloutProblems(ownPlaces, "phone", phoneFixture)).toEqual([]);
  // On desk, every callout must still be seen.
  expect(calloutProblems(ownPlaces, "desk", phoneFixture)).toEqual(["own: callout lantern-task-ownership is out in Own (desk)"]);
  // A declared phone tag that is not among the place's authored callouts fails the check.
  const missingDeclared = {
    own: {
      kind: "landing",
      callouts: ownPlaces.own.callouts.filter((c) => c.part !== "lantern-epic-planning"),
    },
  };
  expect(calloutProblems(missingDeclared, "phone", phoneFixture)).toEqual(["own: phone callout lantern-epic-planning is not in callouts (phone)"]);
  // If a primary phone callout becomes unseen, phone fails.
  phoneFixture.records.phone.Own!.parts["lantern-epic-planning"] = [1.2, 0.5, 0];
  expect(calloutProblems(ownPlaces, "phone", phoneFixture)).toEqual(["own: callout lantern-epic-planning is out in Own (phone)"]);
});

test("calloutProblems rejects covered Boat or Beholder in the Workbench phone record", () => {
  const benchPhone = frames.records.phone.bench;
  const withCovered = (part: "boat" | "beholder"): ShotData => ({
    parts,
    wires,
    records: {
      desk: frames.records.desk,
      phone: {
        ...frames.records.phone,
        bench: {
          ...benchPhone,
          parts: {
            ...benchPhone.parts,
            [part]: [benchPhone.parts[part][0], benchPhone.parts[part][1], 0],
          },
        },
      },
    },
  });
  expect(calloutProblems({ workbench: places.workbench }, "phone", withCovered("boat"))).toEqual([
    "workbench: callout boat is covered in bench (phone)",
  ]);
  expect(calloutProblems({ workbench: places.workbench }, "phone", withCovered("beholder"))).toEqual([
    "workbench: callout beholder is covered in bench (phone)",
  ]);
});

test("shotFor follows the design's rules on known cases", () => {
  const phone = (a: string) => shotFor(a, "phone", data);
  const desk = (a: string) => shotFor(a, "desk", data);
  // A place: its stop, no marks.
  expect(phone("/levels/cabins/")).toMatchObject({ shot: "cabins", marks: [], problem: null });
  expect(phone("/landings/merge/")).toMatchObject({ shot: "Merge", marks: [] });
  // A landmark: its own close view, marked.
  expect(phone("/parts/xolotl/")).toMatchObject({ shot: "part-xolotl", marks: ["xolotl"], problem: null });
  // The new cabin: the step's shot, the last where none is given.
  expect(phone("/parts/new-cabin/#step-2")).toMatchObject({ shot: "cabin-step-2", marks: [] });
  expect(phone("/parts/new-cabin/")).toMatchObject({ shot: "cabin-step-5" });
  // A wire: its shot, each step marked by step in order, the step filled.
  expect(phone("/wires/events/#step-3")).toMatchObject({ shot: "wire-events", marks: ["events/1", "events/2", "events/3", "events/4", "events/5"], filled: 2 });
  expect(phone("/wires/telemetry/")).toMatchObject({ shot: "wire-telemetry", marks: ["telemetry/1", "telemetry/2", "telemetry/3"], filled: null });
  // A tool on a phone: no rack view, so its level's stop.
  expect(phone("/parts/gh/")).toMatchObject({ shot: "bench", marks: ["gh"], problem: null });
  // An extension resolves on the rack. A pod hidden on the far leg uses its host.
  expect(phone("/parts/gh-download/")).toMatchObject({ shot: "bench", marks: ["gh-download"] });
  expect(phone("/parts/menagerie-pod/")).toMatchObject({ shot: "legs", marks: ["leg-05-workstation"], carrier: "leg-05-workstation", problem: null });
  // A desk has a rack's close view; a phone does not.
  expect(desk("/parts/gh/").shot).toBe("rack");
  // A light: from the view of the part its line reaches, marked there, then the light.
  expect(desk("/parts/horizon-github/")).toMatchObject({ shot: "leg02", marks: ["trowel-pod", "horizon-github"] });
});

test("a light takes the first candidate in which the light can also be drawn", () => {
  // Two candidates show the part the light's line reaches. The first covers
  // the light; the second has it off the picture's edge, which can be marked.
  const record = (key: string, light: [number, number, 0 | 1]) =>
    ({ key, set: "phone", file: `${key}.webp`, width: 100, height: 100, bytes: 1, focal: [0.5, 0.5], parts: { "trowel-pod": [0.5, 0.5, 1], "leg-02-worker": [0.4, 0.4, 1], "horizon-github": light } });
  const fixture = {
    parts: {
      "horizon-github": { kind: "light", level: "horizon", on: null, reaches: "trowel-pod" },
      "trowel-pod": { kind: "pod", level: "01", on: "leg-02-worker" },
      "leg-02-worker": { kind: "leg", level: "01", on: null },
    },
    wires: {},
    records: { phone: {}, desk: { leg02: record("leg02", [0.2, 0.2, 0]), legs: record("legs", [-0.3, 0.5, 0]) } },
  } as unknown as typeof data;
  expect(shotFor("/parts/horizon-github/", "desk", fixture)).toMatchObject({ shot: "legs", marks: ["trowel-pod", "horizon-github"], problem: null });
});

// A fixture: a wire's shot whose record holds the wire's fittings by step,
// as piece 08's renderer will write them. Each step's part also has its body
// in the record, somewhere else, so a marker placed at the body is caught.
// The first step's fitting is out, toward the left edge, as GitHub's is.
const fittings: Record<string, [number, number, 0 | 1]> = {
  "events/1": [-0.25, 0.4, 0],
  "events/2": [0.3, 0.35, 1],
  "events/3": [0.45, 0.5, 1],
  "events/4": [0.6, 0.55, 1],
  "events/5": [0.7, 0.65, 1],
};
const bodies: Record<string, [number, number, 0 | 1]> = {
  "horizon-github": [0.05, 0.05, 1], "trowel-pod": [0.9, 0.1, 1], "nats-trunk": [0.9, 0.9, 1], "trowel-dish": [0.1, 0.9, 1], dagu: [0.5, 0.95, 1],
};
const wireRecord = (parts: Record<string, [number, number, 0 | 1]>): FrameRecord =>
  ({ key: "wire-events", set: "phone", file: "wire-events.webp", width: 780, height: 1688, bytes: 1, focal: [0.5, 0.5], parts });
const wireFixture = (parts: Record<string, [number, number, 0 | 1]>) =>
  ({ parts, wires: { events: wires.events }, records: { phone: { "wire-events": wireRecord(parts) }, desk: {} } }) as unknown as ShotData;

test("a cabin fitting must be visible in an opened step or in its level view", () => {
  const hidden = wireRecord({ "key-operator": [0.4, 0.5, 0] });
  const open = { ...hidden, parts: { "key-operator": [0.4, 0.5, 1] as [number, number, 1] } };
  const phone = Object.fromEntries(["cabins", ...Array.from({ length: 5 }, (_, i) => `cabin-step-${i + 1}`)].map(key => [key, hidden]));
  const fixture = { parts, wires, records: { desk: {}, phone } };
  expect(shotFor("/parts/key-operator/", "phone", fixture).problem?.reason).toBe("not-seen");
  phone["cabin-step-3"] = open;
  expect(shotFor("/parts/key-operator/", "phone", fixture)).toMatchObject({ shot: "cabin-step-3", marks: ["key-operator"], carrier: null, problem: null });
});

test("a wire's marks are its steps, read from the record's entry for each step", () => {
  const withFittings = wireFixture({ ...bodies, ...fittings });
  // Every step resolves at its fitting, the one that is out included.
  expect(shotFor("/wires/events/#step-2", "phone", { ...withFittings, parts })).toMatchObject({
    shot: "wire-events", marks: Object.keys(fittings), filled: 1, problem: null,
  });
  // A record with each step's part at its body and no fittings, as the
  // proof's records are, does not resolve: the body is not the step.
  expect(shotFor("/wires/events/", "phone", { ...wireFixture(bodies), parts })).toMatchObject({
    shot: "wire-events", problem: { reason: "mark-not-in-record", detail: "events/1 is not in wire-events's record" },
  });
  // A fitting another part stands in front of is covered, and fails.
  const covered = { ...bodies, ...fittings, "events/4": [0.6, 0.55, 0] as [number, number, 0 | 1] };
  expect(shotFor("/wires/events/", "phone", { ...wireFixture(covered), parts })).toMatchObject({
    problem: { reason: "mark-covered", detail: "events/4 is covered in wire-events" },
  });
});

test("wire addresses and step links fail with absent, missing or covered fittings", () => {
  const covered = { ...bodies, ...fittings, "events/4": [0.6, 0.55, 0] as [number, number, 0 | 1] };
  const { "events/5": _, ...missing } = { ...bodies, ...fittings };
  for (const address of ["/wires/events/", "/wires/events/#step-2", "/wires/events/#step-3"]) {
    expect(shotFor(address, "phone", { ...wireFixture(bodies), parts }).problem?.reason).toBe("mark-not-in-record");
    expect(shotFor(address, "phone", { ...wireFixture(covered), parts }).problem?.reason).toBe("mark-covered");
    expect(shotFor(address, "phone", { ...wireFixture(missing), parts }).problem?.reason).toBe("mark-not-in-record");
  }
  expect(shotFor("/parts/xolotl/", "phone", { ...wireFixture(bodies), parts }).problem?.reason).toBe("no-picture");
});

test("a wire's page places each step's marker at its fitting, numbered, with an edge marker for one that is out", () => {
  const record = wireRecord({ ...bodies, ...fittings });
  const shot = shotFor("/wires/events/#step-2", "phone", { ...wireFixture(record.parts), parts });
  const names = (slug: string) => (parts[slug] as { name?: string } | undefined)?.name;
  const markers = markersIn(record, shot, (m) => markLabel(m, (w) => wires[w], names));
  expect(markers.map((m) => [m.name, m.n, m.seen, m.filled])).toEqual([
    ["events/1", 1, "off", false],
    ["events/2", 2, "seen", true],
    ["events/3", 3, "seen", false],
    ["events/4", 4, "seen", false],
    ["events/5", 5, "seen", false],
  ]);
  // Each seen step's marker is at its fitting's fractions of the picture,
  // not at its part's body.
  for (const m of markers.slice(1)) {
    const [u, v] = fittings[m.name];
    expect(m.x).toBeCloseTo(100 * u, 6);
    expect(m.y).toBeCloseTo(100 * v, 6);
  }
  // The step that is out sits on the picture's left edge, on the line from
  // its centre toward the fitting.
  const out = markers[0];
  expect(out.x).toBeCloseTo(0, 6);
  expect(out.y).toBeCloseTo(50 + (40 - 50) * (50 / 75), 6);
  // Each is labelled with the part at its step.
  expect(markers.map((m) => m.label)).toEqual(wires.events.map((slug: string) => names(slug)));
  // The ingress wire's first step is the visitor, which has no part.
  expect(markLabel("ingress/1", (w) => wires[w], names)).toBe("Visitor");
});

test("a destination shown by a carrier that frames.standins.json does not list fails", () => {
  const results = {
    "/parts/gh-download/": { carrier: "gh", problem: null },
    "/parts/gh-copilot/": { carrier: "gh", problem: null },
    "/parts/xolotl/": { carrier: null, problem: null },
    "/parts/not-seen/": { carrier: null, problem: { reason: "not-seen" as const, detail: "" } },
  };
  // Listed with its carrier: held. Not listed, or listed with another
  // carrier, or no list for the set at all: reported.
  expect(unlistedStandins(results, { "/parts/gh-download/": "gh", "/parts/gh-copilot/": "gh" })).toEqual([]);
  expect(unlistedStandins(results, { "/parts/gh-download/": "gh" })).toEqual([{ address: "/parts/gh-copilot/", carrier: "gh" }]);
  expect(unlistedStandins(results, { "/parts/gh-download/": "bench-rack", "/parts/gh-copilot/": "gh" })).toEqual([{ address: "/parts/gh-download/", carrier: "gh" }]);
  expect(unlistedStandins(results, undefined)).toHaveLength(2);
  // And on the accepted frames, a stand-in taken off the committed list is reported.
  const standins = JSON.parse(readFileSync(join(root, "frames.standins.json"), "utf8"));
  const [first] = Object.keys(standins.phone);
  const { [first]: _, ...shorter } = standins.phone;
  const phoneResults = Object.fromEntries([...addresses, ...steps].map((a) => [a, shotFor(a, "phone", data)]));
  expect(unlistedStandins(phoneResults, shorter)).toEqual([{ address: first, carrier: standins.phone[first] }]);
});

test("every built page shows the shot shotFor gives its address, in both sets", () => {
  const dist = join(root, "node_modules/.rigsite/dist");
  test.skip(!existsSync(dist), "no build");
  let checked = 0;
  for (const address of addresses) {
    const html = readFileSync(join(dist, address.slice(1), "index.html"), "utf8");
    const img = /<img[^>]*data-frame-img[^>]*>/.exec(html)![0];
    for (const set of ["phone", "desk"] as const) {
      const shot = new RegExp(`data-shot-${set}="([^"]+)"`).exec(img)![1];
      expect(shot, `${address} ${set}`).toBe(shotFor(address, set, data).shot);
      checked += 1;
    }
  }
  expect(checked).toBe(370);
  expect(readdirSync(join(dist, "parts")).length).toBe(168);
});
