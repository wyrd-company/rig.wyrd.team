import { Vector3 } from "three";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function bench({ step, instance }) {
  if (step) return [];
  const cases = [];
  for (const name of ["plan-build-release", "agents-search-comms", "evidence-publishing", "shell-data-infra", "workspace-commands"]) {
    const a = { body: "rack-" + name };
    cases.push({ id: "B1 " + name, kind: "apart", gap: 0.3, a, b: { body: "wyrwood" } });
    cases.push({ id: "B2 " + name, kind: "apart", gap: 0.3, a, b: { body: "mast" } });
  }
  const body = "beholder";
  cases.push({
    id: "B3", kind: "apart", a: { body },
    b: { body: "bench-deck", piece: "rail", pick: ({ frame }) => frame.children.filter(n => n.isMesh && n.position.y > 0) },
  }, {
    id: "B4", kind: "bears",
    a: { body, piece: "base", pick: ({ joints }) =>
      joints.get("hardware").parent.children.filter(n => n.geometry?.type === "TubeGeometry") },
    b: { body, piece: "platform" },
  }, {
    id: "B5", kind: "meets", a: { body, piece: "bracket" },
    b: { body: "bench-deck", piece: "outer-face", pick: ({ frame }) =>
      frame.children.filter(n => n.geometry?.parameters.width === 19) },
    joint() {
      const deck = instance("bench-deck").frame;
      const at = deck.worldToLocal(instance(body).joints.get("bracket").getWorldPosition(new Vector3()));
      at.x = 5.5;
      return { at: deck.localToWorld(at), direction: new Vector3(-1, 0, 0).transformDirection(deck.matrixWorld) };
    },
  });
  return cases;
}

export const waiting = ["B1 workspace-commands closed", "B3 closed"];
