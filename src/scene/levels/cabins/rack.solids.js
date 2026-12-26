import { feet, shelfSeats } from "./scaffold.js";

const named = (body, ...names) => ({ body, piece: names[0], pick: ({ frame }) => names.map(name => frame.getObjectByName(name)) });

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function rack({ step, instance }) {
  if (step) return [];
  const tower = { body: "menagerie-crane", piece: "tower" };
  const trunk = { body: "wyrwood", piece: "trunk" };
  const frame = { body: "cabin-rack" }, cabins = { body: "cabin" };
  const cases = [
    { id: "C13", kind: "apart", a: tower, b: frame, gap: 0.2 },
    { id: "C14", kind: "apart", a: tower, b: cabins, gap: 0.2 },
    { id: "C15", kind: "apart", a: tower, b: { body: "bench-deck" }, gap: 0.2 },
    { id: "C16", kind: "apart", a: tower, b: { body: "lantern-lines" }, gap: 0.1 },
    { id: "C17", kind: "apart", a: trunk, b: frame, gap: 0.1 },
    { id: "C18", kind: "apart", a: trunk, b: cabins, gap: 0.1 },
    { id: "C31 cabins", kind: "apart", a: named("cabin-rack", "rods"), b: cabins, gap: 0.05 },
    { id: "C31 bench-deck", kind: "apart", a: named("cabin-rack", "rods"), b: { body: "bench-deck" }, gap: 0.05 },
  ];
  for (const { name, on } of feet) cases.push({
    id: "C29 " + name, kind: "bears", a: named("cabin-rack", name), b: on === "deck" ? { body: "overlay-deck", piece: "deck" } : named("cabin-rack", on),
  });
  for (const [i, { at, into }] of shelfSeats.entries()) cases.push({
    id: "C32 shelf-" + (i + 1), kind: "meets", a: named("cabin-rack", "shelf-" + (i + 1)), b: { body: "overlay-deck", piece: "deck" },
    joint() {
      const { frame } = instance("cabin-rack");
      return { at: frame.localToWorld(at.clone()), direction: into.clone().transformDirection(frame.matrixWorld) };
    },
  });
  // What is on the deck's edge or near it, and what comes near the rack's ends.
  for (const [what, b] of [["cabins", cabins], ["rack", frame]]) cases.push({ id: "C36 " + what, kind: "apart", a: { body: "overlay-deck", piece: "rail" }, b });
  cases.push({ id: "C37 shelf-1 plinth", kind: "apart", a: named("cabin-rack", "shelf-1"), b: { body: "menagerie-crane", piece: "plinth" }, gap: 0.1 });
  cases.push({ id: "C37 plates cabins", kind: "apart", a: named("cabin-rack", "plates"), b: cabins, gap: 0.2 });
  cases.push({ id: "C37 plates keel", kind: "apart", a: named("cabin-rack", "plates"), b: { body: "keel" }, gap: 0.05 });
  cases.push({ id: "C37 feet cabins", kind: "apart", a: named("cabin-rack", ...feet.map(({ name }) => name)), b: cabins, gap: 0.2 });
  cases.push({ id: "C37 feet keel", kind: "apart", a: named("cabin-rack", ...feet.map(({ name }) => name)), b: { body: "keel" }, gap: 0.05 });
  cases.push({ id: "C37 stair-1 keel", kind: "apart", a: named("cabin-rack", "stair-1-stringers"), b: { body: "keel" }, gap: 0.05 });
  for (const n of [1, 2]) cases.push({
    id: "C30 stair-" + n, kind: "apart", a: named("cabin-rack", `stair-${n}-stringers`, `stair-${n}-rail`), b: cabins, gap: 0.1,
  });
  for (let n = 1; n <= 13; n++) for (const end of ["outer", "aisle"]) {
    const piece = `foot-${n}-${end}`;
    cases.push({ id: "C19 " + piece, kind: "bears", a: { body: "cabin", piece }, b: frame });
  }
  return cases;
}
