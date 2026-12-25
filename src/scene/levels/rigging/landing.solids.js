import { Box3, Vector3 } from "three";
import { location } from "../../assembly.js";
import { mastRadius } from "./structure.js";

const ladder = { body: "mast", piece: "ladder" };
const pole = { body: "mast", piece: "pole", pick: ({ frame }) => frame.children.filter(n => n.geometry?.type === "CylinderGeometry") };

// The later rigging piece leads this line out above or below the clamp, as the
// design lead has decided. Until then it comes out through the clamp's wall.
export const waiting = ["L17 closed"];

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function landings({ step, instance, slugs = [] }) {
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

    // A hand's breadth for the rim, the tub, the beam, the clamp and the rail.
    cases.push({ id: "L14 " + name, kind: "apart", a: { body }, b: ladder, gap: 0.1 });
    // The clamp goes round the mast on every side. Look beside a corner of the
    // mast, where its flats do not fall away from the ring.
    cases.push({
      id: "L8 " + name, kind: "meets", a: { body, piece: "clamp" }, b: pole,
      joint() {
        const { y } = landing.joints.get("clamp").position, radius = mastRadius(body, y), turn = 0.008;
        const at = new Vector3(radius * Math.sin(turn), landing.frame.position.y + y, radius * Math.cos(turn));
        return { at: mast.frame.localToWorld(at), direction: new Vector3(-Math.sin(turn), 0, -Math.cos(turn)).transformDirection(mast.frame.matrixWorld) };
      },
    });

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
  const landing = name => ({ body: "landing-" + name });
  cases.push(
    { id: "L10 project ring", kind: "apart", a: landing("frame"), b: { body: "project-overlays" }, gap: 0.2 },
    { id: "L10 lantern line", kind: "apart", a: landing("frame"), b: { body: "lantern-lines" }, gap: 0.15 },
    { id: "L11", kind: "apart", a: landing("prove"), b: { body: "lantern-lines" }, gap: 0.2 },
    { id: "L12", kind: "apart", a: { ...landing("review"), piece: "floor" }, b: { body: "plumb-line" }, gap: 0.07 },
    { id: "L13 project ring", kind: "apart", a: { body: "lantern-designing" }, b: { body: "project-overlays" }, gap: 0.15 },
    { id: "L13 landing", kind: "apart", a: { body: "lantern-designing" }, b: landing("frame"), gap: 0.25 },
    { id: "L17", kind: "apart", a: { ...landing("merge"), piece: "clamp" }, b: { body: "lantern-lines" } },
  );
  // Each leg alone, since a check of both is met by the lower one.
  for (const [i, side] of ["left", "right"].entries()) {
    const pick = ({ joints }) => [joints.get("board").children.filter(n => n.geometry?.type === "ExtrudeGeometry")[i]];
    cases.push({ id: "L9 " + side, kind: "bears", a: { ...landing("own"), piece: side + " leg", pick }, b: { ...landing("own"), piece: "floor" } });
  }
  for (const body of slugs.filter(slug => slug.startsWith("lantern-") && slug !== "lantern-lines")) {
    const lines = ({ frame }) => frame.children.filter(n => n.isMesh), under = "under-" + body;
    // No line touches a lantern but at its ring and under its base.
    cases.push({
      id: "L15 " + body, kind: "apart",
      a: { body, piece: "housing", pick: ({ frame }) => frame.children.filter(n => n.geometry?.type !== "TorusGeometry") },
      b: { body: "lantern-lines", piece: "other lengths", pick: owner => lines(owner).filter(n => n.name !== under) },
    });
    cases.push({
      id: "L16 " + body, kind: "meets",
      a: { body: "lantern-lines", piece: under, pick: owner => lines(owner).filter(n => n.name === under) },
      b: { body, piece: "base", pick: ({ frame }) => frame.children.filter(n => n.name === "base") },
      joint() {
        const rope = lines(instance("lantern-lines")).find(n => n.name === under);
        // Beside the middle of the rope, where its underside comes out of the base.
        const at = new Vector3(0.01, 0.005, 0.025 - rope.geometry.parameters.depth / 2);
        return { at: rope.localToWorld(at), direction: new Vector3(0, 0, -1).transformDirection(rope.matrixWorld) };
      },
    });
  }
  return cases;
}
