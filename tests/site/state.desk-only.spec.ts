// `reduce`, the one function that changes the state: each event the design
// names, in docs/technical-designs/the-scene.yml, `state`, and the one for a
// visitor who asks their system for reduced motion. Needs no browser.
import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import { opening, reduce, type State } from "../../src/rig/state.ts";
import { site, type Place } from "../../src/rig/routes.ts";

const at = (address: string): Place => site.placeFromAddress(new URL(address, "https://rig.wyrd.team"))!;
const ground: State = opening(at("/"), false);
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

test("a state cannot be written in, nor its place, the first one or any that an event makes", () => {
  const wire = at("/wires/events/#step-2");
  const states = [
    opening(at("/"), false),
    reduce(ground, { type: "go", place: wire }), reduce(ground, { type: "turn", yaw: 1 }), reduce(ground, { type: "walk" }),
    reduce({ ...ground, walking: true }, { type: "stand-still" }), reduce(ground, { type: "reduced-motion", reduced: true }),
    reduce({ ...ground, place: at("/manifest/") }, { type: "filter", filter: "a" }),
    // One that an event leaves as it was.
    reduce({ ...ground }, { type: "stand-still" }),
  ] as unknown as Record<string, unknown>[];
  for (const state of states) {
    const { place } = state as { place: Record<string, unknown> }, before = JSON.stringify(state);
    for (const field of ["place", "yaw", "walking", "reducedMotion"]) expect(() => { state[field] = 0; }, field).toThrow(TypeError);
    for (const field of Object.keys(place)) expect(() => { place[field] = 7; }, field).toThrow(TypeError);
    expect(JSON.stringify(state)).toBe(before);
  }
});

/** Each place in `source` that gives a state, a field of one or anything in its
 * place another value, by any operator. */
const writes = (source: string) => [
  ...source.matchAll(/^.*\bstate(?:\??\.\w+|\[[^\]]+\])*\s*(?:(?:[-+*/%&|^?]{1,3}|<<|>>>?)?=(?![=>])|\+\+|--).*$/gm),
  ...source.matchAll(/^.*\bplace(?:\??\.\w+|\[[^\]]+\])+\s*(?:(?:[-+*/%&|^?]{1,3}|<<|>>>?)?=(?![=>])|\+\+|--).*$/gm),
].map(([line]) => line.trim());

test("reduce is the only code that makes a state after the first", () => {
  // The guard sees a second writer, whichever way it writes.
  for (const line of ["this.state.yaw = 0;", "this.state = { ...this.state, yaw: 0 };", "rig.state.place.step = 3", "state.yaw += 0.1;", "place.step++;", "state['walking'] = true", "rig.state.reducedMotion ||= true"])
    expect(writes(line), line).not.toEqual([]);
  for (const line of ["if (state.yaw === 0) return;", "const { place } = rig.state;", "state: () => this.state,", "const same = state.yaw == yaw;", "this.place = place;"])
    expect(writes(line), line).toEqual([]);
  const written = readdirSync("src/rig", { recursive: true, encoding: "utf8" }).filter((file) => /\.ts$/.test(file))
    .flatMap((file) => writes(readFileSync(`src/rig/${file}`, "utf8")).map((line) => `${file}: ${line}`));
  expect(written).toEqual([
    "the-rig.ts: this.state = opening(place, motion.matches);",
    "the-rig.ts: this.state = next;",
  ]);
});
