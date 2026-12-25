import { Vector3 } from "three";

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
  }];
}
