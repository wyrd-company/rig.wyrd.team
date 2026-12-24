import { Vector3 } from "three";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function crane({ step, instance }) {
  if (step) return [];
  const body = "menagerie-crane";
  const deck = { body: "overlay-deck", piece: "deck" };
  const cases = [];
  for (const side of ["left", "right"]) {
    cases.push({ id: "C6 " + side, kind: "bears", a: { body, piece: "inboard-" + side }, b: deck });
    cases.push({ id: "C7 " + side, kind: "bears", a: { body, piece: "outboard-" + side }, b: { body, piece: "shelf" } });
  }
  cases.push({
    id: "C8", kind: "meets", a: { body, piece: "bracket" }, b: deck,
    joint() {
      const bracket = instance(body).joints.get("bracket");
      return {
        at: bracket.localToWorld(new Vector3(0, -0.01, 0)),
        direction: new Vector3(-1, 0, 0).transformDirection(bracket.matrixWorld),
      };
    },
  });
  cases.push({
    id: "C9", kind: "apart", a: { body, piece: "plinth" },
    b: { body: "nats-trunk", piece: "trunk", pick: ({ frame }) => frame.children.filter(node => node.geometry?.type === "TubeGeometry") },
  });
  cases.push({
    id: "C10", kind: "apart", a: { body, piece: "tower" }, b: { body: "overlay-deck", piece: "rail" },
  });
  return cases;
}
