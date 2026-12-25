// `reduce`, the one function that changes the state: each event the design
// names, in docs/technical-designs/the-scene.yml, `state`, and the one for a
// visitor who asks their system for reduced motion. Needs no browser.
import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { reduce, type State } from "../../src/rig/state.ts";
import { site, type Place } from "../../src/rig/routes.ts";

const at = (address: string): Place => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"))!;
const ground: State = { place: at("/"), yaw: 0, walking: false, reducedMotion: false };
const cabins: State = { ...ground, place: at("/levels/cabins/") };

test("go takes the new place, leaves the turn behind and ends the walk", () => {
  const place = at("/parts/xolotl/");
  expect(reduce({ ...cabins, yaw: 0.4 }, { type: "go", place })).toEqual({ ...cabins, place });
  expect(reduce({ ...ground, walking: true }, { type: "go", place }).walking).toBe(false);
});

test("go to the place that is shown is a new choice and brings the view back; the same place given twice is not", () => {
  const turned = { ...cabins, yaw: 0.4 }, again = at("/levels/cabins/");
  const state = reduce(turned, { type: "go", place: again });
  expect(state.yaw).toBe(0);
  expect(state.place).toBe(again);
  expect(reduce(turned, { type: "go", place: turned.place })).toBe(turned);
});

test("go to a place between two stops keeps the part of the way", () => {
  expect(reduce(cabins, { type: "go", place: { at: "climb", station: 2.4 } }).place).toEqual({ at: "climb", station: 2.4 });
});

test("turn sets how far the view is turned, and 0 brings it back", () => {
  const turned = reduce(cabins, { type: "turn", yaw: -0.3 });
  expect(turned).toEqual({ ...cabins, yaw: -0.3 });
  expect(turned.place).toBe(cabins.place);
  expect(reduce(turned, { type: "turn", yaw: 0 })).toEqual(cabins);
  expect(reduce(turned, { type: "turn", yaw: -0.3 })).toBe(turned);
});

test("walk sets the Rig walking at the ground, and nowhere else, and not under reduced motion", () => {
  expect(reduce(ground, { type: "walk" })).toEqual({ ...ground, walking: true });
  const still = { ...ground, reducedMotion: true };
  for (const state of [cabins, still, { ...ground, place: at("/manifest/") }, { ...ground, walking: true }])
    expect(reduce(state, { type: "walk" })).toBe(state);
});

test("stand still ends the walk and changes nothing else", () => {
  const walking = { ...ground, walking: true, yaw: 0.2 };
  expect(reduce(walking, { type: "stand-still" })).toEqual({ ...walking, walking: false });
  expect(reduce(ground, { type: "stand-still" })).toBe(ground);
});

test("filter narrows the manifest, and is nothing anywhere else", () => {
  const manifest = { ...ground, place: at("/manifest/") };
  const narrowed = reduce(manifest, { type: "filter", filter: "nats" });
  expect(narrowed.place).toEqual({ at: "manifest", filter: "nats" });
  expect(reduce(narrowed, { type: "filter", filter: "nats" })).toBe(narrowed);
  expect(reduce(cabins, { type: "filter", filter: "nats" })).toBe(cabins);
});

test("a visitor who asks for reduced motion has the walk ended, and can take it back", () => {
  const asked = reduce({ ...ground, walking: true }, { type: "reduced-motion", reduced: true });
  expect(asked).toEqual({ ...ground, reducedMotion: true });
  expect(reduce(asked, { type: "reduced-motion", reduced: true })).toBe(asked);
  expect(reduce(asked, { type: "reduced-motion", reduced: false })).toEqual(ground);
});

test("no event changes the state it is given", () => {
  const state = Object.freeze({ ...ground, place: Object.freeze(at("/manifest/")) }) as State;
  for (const event of [
    { type: "go", place: at("/") }, { type: "turn", yaw: 1 }, { type: "walk" }, { type: "stand-still" },
    { type: "filter", filter: "a" }, { type: "reduced-motion", reduced: true },
  ] as const) expect(() => reduce(state, event)).not.toThrow();
});

test("reduce is the only code that makes a state after the first", () => {
  const written = readdirSync("src/rig", { recursive: true, encoding: "utf8" }).filter((file) => /\.ts$/.test(file))
    .flatMap((file) => [...readFileSync(`src/rig/${file}`, "utf8").matchAll(/\bstate\s*=[^=>].*/g)].map(([line]) => `${file}: ${line}`));
  expect(written).toEqual([
    "the-rig.ts: state = { place, yaw: 0, walking: false, reducedMotion: motion.matches };",
    "the-rig.ts: state = next;",
  ]);
});
