import { Vector3 } from "three";
import { rootSeats } from "./wyrwood.js";

const tree = (...names) => ({ body: "wyrwood", piece: names[0], pick: ({ frame }) => names.map(name => frame.getObjectByName(name)) });

/** Where the tree goes into something, or stands on it. The trunk itself is in rack.solids.js.
 * @type {import("../../contracts.ts").SolidInstaller} */
export default function wyrwood({ step, instance }) {
  if (step) return [];
  const vault = "openbao-vault", roots = rootSeats.map((_, i) => "root-" + (i + 1)), cases = [];
  for (const [i, name] of roots.entries()) cases.push({
    id: "C20 " + name, kind: "meets", a: tree(name), b: { body: vault, piece: "sphere" },
    joint() {
      const { frame } = instance(vault), at = frame.localToWorld(rootSeats[i].clone());
      return { at, direction: frame.getWorldPosition(new Vector3()).sub(at) };
    },
  });
  for (let n = 1; n <= 4; n++) cases.push({
    id: "C21 support-" + n, kind: "apart", a: tree(...roots), b: { body: vault, piece: "support-" + n }, gap: 0.3,
  });
  for (const deck of ["overlay", "bench"]) cases.push({
    id: "C22 " + deck, kind: "bears", a: tree("collar-" + deck), b: { body: deck + "-deck", piece: "deck" },
  });
  cases.push({ id: "C23", kind: "apart", a: tree("collar-overlay"), b: { body: "cabin-rack" }, gap: 0.1 });
  return cases;
}
