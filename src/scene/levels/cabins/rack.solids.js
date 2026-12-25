/** @type {import("../../contracts.ts").SolidInstaller} */
export default function rack({ step }) {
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
  return cases;
}
