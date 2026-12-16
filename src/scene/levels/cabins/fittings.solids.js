import { Vector3 } from "three";

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function fittings({ step, instance }) {
  const cabin = "new-cabin";
  const cases = [{
    id: "C1", kind: "meets", a: { body: cabin, piece: "die" },
    b: { body: cabin, piece: "wall", pick: ({ frame }) =>
      frame.children[0].children.filter(n => n.geometry?.type === "ExtrudeGeometry" && n.position.length() === 0) },
    joint() {
      const { frame, joints } = instance(cabin);
      const stencil = joints.get("die").children[0].children.find(n => n.geometry?.type === "ExtrudeGeometry");
      if (!stencil) throw Error("missing definition plate");
      // The seat alone cannot satisfy a line that misses the stencil.
      return { through: stencil, at: frame.localToWorld(new Vector3(1.24, 0, 1.507)),
        direction: new Vector3(0, 0, -1).transformDirection(frame.matrixWorld) };
    },
  }];
  const body = "wyrwood-roots";
  for (const [i, name] of ["vault", "ssh"].entries()) {
    const id = "C2 " + name;
    const plug = instance(body).joints.get("plug" + i);
    const a = { body, piece: "plug-" + name, pick: () => plug?.children.filter(n => n.geometry?.type === "CylinderGeometry") };
    cases.push(step < 2 ? {
      id, kind: "bears", a, b: { body, piece: "cradle-" + name },
    } : {
      id, kind: "meets", a,
      b: { body, piece: "socket-" + name, pick: () => plug.parent.children.filter(n => n.isMesh) },
      joint: () => ({ at: plug.parent.localToWorld(new Vector3(0, 0, 0.1785)),
        direction: new Vector3(0, 0, -1).transformDirection(plug.parent.matrixWorld) }),
    });
  }
  const dish = { body: "trowel-dish", piece: "dish-and-post", pick({ frame }) {
    const parts = frame.children[0].children;
    return [
      parts.find(n => n.isGroup),
      parts.find(n => n.geometry?.parameters.height === 1.72),
      parts.find(n => n.geometry?.parameters.height === 0.18),
    ];
  } };
  const shell = { body: "cabin-shell", piece: "shell", pick: ({ joints }) => [joints.get("roof"), joints.get("front")] };
  cases.push({ id: "C3", kind: "apart", a: dish, b: shell });
  cases.push({ id: "C4", kind: "apart", a: dish, b: { body: "dagu" } });
  return cases;
}

export const waiting = [
  "C1 closed", "C1 step-1", "C1 step-2", "C1 step-3", "C1 step-4", "C1 step-5",
  "C3 closed", "C3 step-1", "C3 step-2",
];
