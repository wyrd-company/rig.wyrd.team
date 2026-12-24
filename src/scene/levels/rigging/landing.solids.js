import { Box3, Vector3 } from "three";
import { location } from "../../assembly.js";

const ladder = { body: "mast", piece: "ladder" };

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function landings({ step, instance }) {
  if (step) return [];
  const cases = [];
  const mast = instance("mast");
  const steps = mast.joints?.get("treads") ?? mast.frame;
  for (const name of ["frame", "own", "prove", "review", "merge"]) {
    const body = "landing-" + name;
    const landing = instance(body);
    const floor = { body, piece: "floor" };
    for (const piece of landing.joints?.keys() ?? []) {
      if (piece.startsWith("post-"))
        cases.push({ id: `L1 ${name} ${piece}`, kind: "bears", a: { body, piece }, b: floor });
    }
    cases.push({ id: "L3 " + name, kind: "apart", a: ladder, b: floor });

    const local = p => landing.frame.worldToLocal(p);
    const mount = local(location(landing, "mount"));
    const inverse = landing.frame.matrixWorld.clone().invert();
    function bounds(mesh) {
      const transform = inverse.clone().multiply(mesh.matrixWorld);
      const { position } = mesh.geometry.attributes;
      const box = new Box3(), vertex = new Vector3();
      for (let i = 0; i < position.count; i++)
        box.expandByPoint(vertex.fromBufferAttribute(position, i).applyMatrix4(transform));
      return box;
    }
    const slab = landing.joints?.get("floor") ?? landing.frame.children.find(n => n.geometry?.type === "CylinderGeometry");
    const top = bounds(slab).max.y;
    const bottom = mount.clone().setY(top + 0.02);
    cases.push({
      id: "L5 " + name, kind: "clear", body,
      space: () => ({ kind: "cylinder", radius: 0.4, bottom, height: 1.98 }),
      allow: [{ body: "operators-and-agents", on: body }],
    });

    const treads = steps.children.map(bounds).sort((a, b) => a.max.y - b.max.y);
    const arrival = treads.findLastIndex(tread => tread.max.y <= top + 1e-7);
    for (const way of name === "merge" ? ["on"] : ["on", "off"]) {
      cases.push({
        id: `L4 ${name} ${way}`, kind: "clear", body, allow: [ladder],
        space() {
          const start = treads[arrival + Number(way === "off")]?.getCenter(new Vector3()).setY(bottom.y);
          if (!start || arrival < 0) throw Error("missing ladder tread");
          const delta = bottom.clone().sub(start);
          const depth = delta.length() - 0.4;
          return { kind: "box", width: 0.6, height: 1.9, depth, yaw: Math.atan2(delta.x, delta.z),
            bottom: start.addScaledVector(delta.normalize(), depth / 2) };
        },
      });
    }
  }
  return cases;
}
