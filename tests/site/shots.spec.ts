// Question 2: a frame for every address. `shotFor` over all 185 Rig
// addresses and all 33 steps, in both sets, against the accepted frames:
// how many resolve, and the rest by reason. Then every built page against
// it: the page's picture is the shot `shotFor` gives its address, in each
// set. Node only; runs once, in the phone project.
import { test, expect } from "@playwright/test";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { shotFor, rigAddresses, stepAddresses, calloutProblems } from "../../src/rig/shots.ts";
import { loadFrames } from "../../src/rig/frames-store.ts";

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

test("nothing is unresolved, unseen or shown by a carrier that the committed lists do not hold", () => {
  // A picture existing for an address is not the test. While the scene is
  // incomplete, frames.unresolved.json lists what may not resolve, and
  // frames.standins.json what a carrier stands in for; anything new fails.
  const known = JSON.parse(readFileSync(join(root, "frames.unresolved.json"), "utf8"));
  const standins = JSON.parse(readFileSync(join(root, "frames.standins.json"), "utf8"));
  for (const set of ["phone", "desk"] as const) {
    const unresolved: string[] = [], unlisted: string[] = [];
    for (const address of [...addresses, ...steps]) {
      const r = shotFor(address, set, data);
      if (r.problem) unresolved.push(address);
      else if (r.carrier && standins[set][address] !== r.carrier) unlisted.push(`${address} by ${r.carrier}`);
    }
    expect(unresolved.filter((a) => !known[set].addresses.includes(a)), `newly unresolved (${set})`).toEqual([]);
    expect(unlisted, `stand-ins not on the list (${set})`).toEqual([]);
    expect(calloutProblems(places, set, data).filter((c) => !known[set].callouts.includes(c)), `callouts newly unseen (${set})`).toEqual([]);
  }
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
  // A wire: its shot, each step's part marked in order, the step filled.
  expect(phone("/wires/events/#step-3")).toMatchObject({ shot: "wire-events", marks: wires.events, filled: 2 });
  // A tool on a phone: no rack view, so its level's stop.
  expect(phone("/parts/gh/")).toMatchObject({ shot: "bench", marks: ["gh"], problem: null });
  // An extension the scene does not name: shown by its carrier, marked there.
  expect(phone("/parts/gh-download/")).toMatchObject({ shot: "bench", marks: ["gh"], carrier: "gh" });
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
