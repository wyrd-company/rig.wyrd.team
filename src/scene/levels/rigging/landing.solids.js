import { Box3, Vector3 } from "three";
import { location } from "../../assembly.js";

const ladder = { body: "mast", piece: "ladder", pick: ({ frame }) =>
  frame.children.filter(n => n.geometry?.parameters.width === 0.12 || n.geometry?.parameters.width === 0.09) };

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function landings({ step, instance }) {
  if (step) return [];
  const cases = [];
  for (const name of ["frame", "own", "prove", "review", "merge"]) {
    const body = "landing-" + name;
    const landing = instance(body);
    const floor = { body, piece: "floor", pick: ({ frame }) =>
      frame.children.filter(n => n.geometry?.type === "CylinderGeometry") };
    const posts = landing.frame.children.filter(n => n.geometry?.parameters.height === 0.92);
    posts.forEach((node, i) => {
      const piece = "post-" + (i + 1);
      cases.push({ id: `L1 ${name} ${piece}`, kind: "bears", a: { body, piece, pick: () => [node] }, b: floor });
    });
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
    const top = Math.max(...floor.pick(landing).map(mesh => bounds(mesh).max.y));
    const bottom = mount.clone().setY(top + 0.02);
    cases.push({
      id: "L5 " + name, kind: "clear", body,
      space: () => ({ kind: "cylinder", radius: 0.4, bottom, height: 1.98 }),
      allow: [{ body: "operators-and-agents", on: body }],
    });

    const treads = ladder.pick(instance("mast")).filter(n => n.geometry.parameters.width === 0.12)
      .map(bounds).sort((a, b) => a.max.y - b.max.y);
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

export const waiting = [
  ...["frame", "own", "prove", "review", "merge"].flatMap(name => [
    ...Array.from({ length: 9 }, (_, i) => `L1 ${name} post-${i+1} closed`),
    `L3 ${name} closed`,
  ]),
  "L4 own on closed", "L4 own off closed", "L4 review on closed", "L4 review off closed",
  "L5 frame closed", "L5 review closed", "L5 merge closed",
];
