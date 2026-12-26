import { Vector3 } from "three";
import { hatches } from "./deck.scene.js";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function landmarks({ step, instance }) {
  if (step) return [];
  const body = "beholder";
  return [{
    id: "B3", kind: "apart", a: { body },
    b: { body: "bench-deck", piece: "rail" },
  }, {
    id: "B4", kind: "bears",
    a: { body, piece: "base" },
    b: { body, piece: "platform" },
  }, {
    id: "B5", kind: "meets", a: { body, piece: "bracket" },
    b: { body: "bench-deck", piece: "deck" },
    joint() {
      const deck = instance("bench-deck").frame;
      const at = deck.worldToLocal(instance(body).joints.get("bracket").getWorldPosition(new Vector3()));
      at.x = 5.5;
      return { at: deck.localToWorld(at), direction: new Vector3(-1, 0, 0).transformDirection(deck.matrixWorld) };
    },
  }, {
    // The joint is where the horn is called out. The machine is what it is on.
    id: "B13", kind: "apart", gap: 0.15, a: { body: "deck-horn", piece: "machine", pick: ({ joints }) => [joints.get("hardware").parent] }, b: { body: "menagerie-crane", piece: "tower" },
  }, {
    id: "B15 boat", kind: "apart", gap: 0.04, a: { body: "boat" }, b: { body: "bench-deck", piece: "rail" },
  }, {
    id: "B15 deck-horn", kind: "apart", gap: 0.15, a: { body: "deck-horn" }, b: { body: "bench-deck", piece: "rail" },
  }, ...hatches.map(([x, z], i) => ({
    id: "B14 hatch-" + (i + 1), kind: "clear", body: "bench-deck", allow: [{ body: "bench-deck" }],
    space: () => ({ kind: "box", bottom: new Vector3(x, 0, z), height: 2, width: 1, depth: 1, yaw: 0 }),
  }))];
}
