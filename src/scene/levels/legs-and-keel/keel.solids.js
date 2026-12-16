import { Vector3 } from "three";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function keel({ step, instance }) {
  if (step) return [];
  const cases = [];
  const vault = "openbao-vault";
  for (let n = 1; n <= 4; n++) {
    const piece = "support-" + n;
    const a = { body: vault, piece };
    cases.push({ id: "K1 " + piece, kind: "bears", a, b: { body: vault, piece: "ring" } });
    cases.push({
      id: "K2 " + piece, kind: "meets", a,
      b: { body: "keel", piece: "underside" },
      joint: () => ({
        at: instance(vault).joints.get("seat-" + n).getWorldPosition(new Vector3()),
        direction: new Vector3(0, 1, 0),
      }),
    });
    cases.push({ id: "K3 " + piece, kind: "apart", a, b: { body: vault, piece: "sphere" } });
  }
  const body = "nats-trunk";
  const legs = ["infra", "worker", "postgres", "menagerie", "workstation"];
  for (let n = 0; n <= legs.length; n++) {
    const piece = n ? "saddle-" + n : "trunk";
    const a = n ? { body, piece } : { body, piece, pick: ({ frame }) => frame.children.filter(node => node.isMesh) };
    if (n) cases.push({ id: "K4 " + piece, kind: "bears", a, b: { body: "keel" } });
    legs.forEach((name, i) => cases.push({
      id: `K5 ${piece} ${name}`, kind: "apart", gap: 0.2, a, b: { body: `leg-0${i+1}-${name}` },
    }));
  }
  return cases;
}

export const waiting = [
  ...["infra", "worker", "postgres", "menagerie", "workstation"].map(name => `K5 trunk ${name} closed`),
];
