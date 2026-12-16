import { Vector3 } from "three";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function keel({ step, instance }) {
  if (step) return [];
  const cases = [];
  const vault = "openbao-vault";
  const ring = { body: vault, piece: "ring", pick: ({ frame }) =>
    frame.children.filter(n => n.geometry?.parameters.radiusTop === 3.42) };
  const sphere = { body: vault, piece: "sphere", pick: ({ frame }) =>
    frame.children.filter(n => n.geometry?.type === "SphereGeometry") };
  const supports = instance(vault).frame.children.filter(n => n.geometry?.type === "BoxGeometry");
  supports.forEach((node, i) => {
    const piece = "support-" + (i + 1);
    const a = { body: vault, piece, pick: () => [node] };
    cases.push({ id: "K1 " + piece, kind: "bears", a, b: ring });
    cases.push({
      id: "K2 " + piece, kind: "meets", a,
      b: { body: "keel", piece: "underside", pick: ({ frame }) =>
        frame.children.filter(n => n.geometry?.parameters.width === 11) },
      joint: () => ({ at: node.localToWorld(new Vector3(0, 0, node.geometry.parameters.depth / 2)),
        direction: new Vector3(0, 0, 1).transformDirection(node.matrixWorld) }),
    });
    cases.push({ id: "K3 " + piece, kind: "apart", a, b: sphere });
  });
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
  ...[1, 2, 3, 4].map(n => `K1 support-${n} closed`),
  ...["infra", "worker", "postgres", "menagerie", "workstation"].map(name => `K5 trunk ${name} closed`),
];
