import { Vector3 } from "three";
import { craneSeats } from "./crane.js";

const named = (body, name) => ({ body, piece: name, pick: ({ frame }) => [frame.getObjectByName(name)] });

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
    b: { body: "nats-trunk", piece: "trunk" },
  });
  cases.push({
    id: "C10", kind: "apart", a: { body, piece: "tower" }, b: { body: "overlay-deck", piece: "rail" },
  });
  for (const n of [1, 2]) cases.push({ id: "C25 seat-" + n, kind: "bears", a: named(body, "seat-" + n), b: named(body, "roof") });
  for (const [above, below, at] of craneSeats) cases.push({
    id: `C26 ${above} ${below}`, kind: "meets", a: named(body, above), b: named(body, below),
    joint: () => ({ at: instance(body).frame.localToWorld(at.clone()), direction: new Vector3(0, -1, 0) }),
  });
  for (const side of ["left", "right"]) {
    cases.push({ id: "C27 winch-" + side, kind: "bears", a: named(body, "winch-" + side), b: named(body, "jib") });
    cases.push({ id: "C28 " + side, kind: "apart", a: { body: "registry-line" }, b: named(body, "pendant-back-" + side), gap: 0.05 });
  }
  return cases;
}
