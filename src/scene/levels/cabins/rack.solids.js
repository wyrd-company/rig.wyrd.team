import { shelfSeats } from "./scaffold.js";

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
    { id: "C29", kind: "bears", a: named("cabin-rack", "feet"), b: { body: "overlay-deck", piece: "deck" } },
    { id: "C31 cabins", kind: "apart", a: named("cabin-rack", "rods"), b: cabins, gap: 0.05 },
    { id: "C31 bench-deck", kind: "apart", a: named("cabin-rack", "rods"), b: { body: "bench-deck" }, gap: 0.05 },
  ];
  for (const [i, { at, into }] of shelfSeats.entries()) cases.push({
    id: "C32 shelf-" + (i + 1), kind: "meets", a: named("cabin-rack", "shelf-" + (i + 1)), b: { body: "overlay-deck", piece: "deck" },
    joint() {
      const { frame } = instance("cabin-rack");
      return { at: frame.localToWorld(at.clone()), direction: into.clone().transformDirection(frame.matrixWorld) };
    },
  });
  for (const n of [1, 2]) cases.push({
    id: "C30 stair-" + n, kind: "apart", a: named("cabin-rack", `stair-${n}-stringers`, `stair-${n}-rail`), b: cabins, gap: 0.1,
  });
  for (let n = 1; n <= 13; n++) for (const end of ["outer", "aisle"]) {
    const piece = `foot-${n}-${end}`;
    cases.push({ id: "C19 " + piece, kind: "bears", a: { body: "cabin", piece }, b: frame });
  }
  return cases;
}
