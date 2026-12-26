import { Vector3 } from "three";
import { cradle, craneSeats, held } from "./crane.js";

const named = (body, ...names) => ({ body, piece: names[0], pick: ({ frame }) => names.map(name => frame.getObjectByName(name)) });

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
  const joints = [
    ...craneSeats.map(it => ["C26", ...it]), ...held.map(it => ["C34", ...it]), ...cradle.map(it => ["C35", ...it]),
  ];
  for (const [id, from, to, at, into = new Vector3(0, -1, 0)] of joints) cases.push({
    id: `${id} ${from} ${to}`, kind: "meets", a: named(body, from), b: named(body, to),
    joint() {
      const { frame } = instance(body);
      return { at: frame.localToWorld(at.clone()), direction: into.clone().transformDirection(frame.matrixWorld) };
    },
  });
  for (const side of ["left", "right"]) {
    cases.push({ id: "C27 winch-" + side, kind: "bears", a: named(body, "winch-" + side), b: named(body, "jib") });
    cases.push({ id: "C28 " + side, kind: "apart", a: { body: "registry-line" }, b: named(body, "pendant-back-" + side), gap: 0.05 });
  }
  // The Deck horn's rim is in one of the tower's posts, which its own piece mends.
  // What is on the posts is clear of it.
  const fittings = named(body, "tower-plates", "tower-bolts-inboard", "tower-bolts-outboard", "tower-braces", "tower-rings", "ladder");
  cases.push({ id: "C38 fittings deck-horn", kind: "apart", a: fittings, b: { body: "deck-horn" }, gap: 0.05 });
  cases.push({ id: "C38 fittings workspace-overlay", kind: "apart", a: fittings, b: { body: "workspace-overlay" }, gap: 0.05 });
  cases.push({ id: "C38 ladder keel", kind: "apart", a: named(body, "ladder"), b: { body: "keel" }, gap: 0.05 });
  cases.push({ id: "C38 chords registry-line", kind: "apart", a: named(body, "lower-chords"), b: { body: "registry-line" }, gap: 0.05 });
  return cases;
}
