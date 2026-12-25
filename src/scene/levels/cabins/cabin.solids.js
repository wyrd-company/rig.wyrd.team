import { Vector3 } from "three";

/** The rack holds the finished cabin by its corner: the two castings beside the
 * door are let 5 cm into the post there. cabin.test.mjs holds them to that.
 * @type {import("../../contracts.ts").SolidInstaller} */
export default function cabin({ step, instance }) {
  if (step) return [];
  return [["sill", 0.55], ["head", 3.85]].map(([name, y]) => ({
    id: "C24 " + name, kind: "meets", b: { body: "cabin-rack" },
    a: { body: "cabin", piece: "casting-" + name, pick: ({ frame }) => [frame.getObjectByName(`casting-${name}-door-left`)] },
    joint() {
      const bank = instance("cabin").frame;
      return { at: bank.localToWorld(new Vector3(4.725, y, -6.25)), direction: new Vector3(0, 0, -1).transformDirection(bank.matrixWorld) };
    },
  }));
}
