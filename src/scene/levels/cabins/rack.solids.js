import { Vector3 } from "three";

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
  ];
  for (let n = 1; n <= 13; n++) for (const end of ["outer", "aisle"]) {
    const piece = `foot-${n}-${end}`;
    cases.push({ id: "C19 " + piece, kind: "bears", a: { body: "cabin", piece }, b: frame });
  }
  // The rack holds the finished cabin by its corner: the two castings beside the
  // door are let 5 cm into the post there. cabin.test.mjs holds them to that.
  for (const [name, y] of [["sill", 0.55], ["head", 3.85]]) cases.push({
    id: "C24 " + name, kind: "meets", b: frame,
    a: { body: "cabin", piece: "casting-" + name, pick: ({ frame }) => [frame.getObjectByName(`casting-${name}-door-left`)] },
    joint() {
      const bank = instance("cabin").frame;
      return { at: bank.localToWorld(new Vector3(4.725, y, -6.25)), direction: new Vector3(0, 0, -1).transformDirection(bank.matrixWorld) };
    },
  });
  return cases;
}
