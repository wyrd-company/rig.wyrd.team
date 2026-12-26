import { Box3, Vector3 } from "three";

// The rack holds the cabins of its two outer rows by a corner each: two castings
// there are let 5 cm into a post. Each is named by its cabin, the casting's corner
// and where the post stands in the rack. cabin.test.mjs holds them to that depth.
export const corners = [
  [3, "door-left", 4.7, -6.4],
  [1, "back-right", -2.7, 6.4], [4, "back-left", -5.3, 6.4], [5, "door-right", -11.6, -6.4], [6, "door-right", 4.7, 6.4],
  [7, "back-left", -2.7, -6.4], [8, "back-left", -5.3, 6.4], [10, "door-right", -11.6, -6.4], [12, "door-left", 4.7, -6.4],
  [13, "back-left", -5.3, 6.4],
];
const POST = 0.15;

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function cabin({ step, instance }) {
  if (step) return [];
  return corners.flatMap(([n, corner, x, z]) => ["sill", "head"].map(name => {
    const casting = ({ frame }) => frame.getObjectByName("cabin-" + n).getObjectByName(`casting-${name}-${corner}`);
    return {
      id: n === 3 ? "C24 " + name : `C33 cabin-${n} ${name}`, kind: "meets", b: { body: "cabin-rack" },
      a: { body: "cabin", piece: "casting-" + name, pick: it => [casting(it)] },
      joint() {
        // In the middle of the width that the casting and the post share.
        const post = instance("cabin-rack").frame.localToWorld(new Vector3(x, 0, z)), box = new Box3().setFromObject(casting(instance("cabin")), true), at = box.getCenter(new Vector3());
        at.x = (Math.max(box.min.x, post.x - POST) + Math.min(box.max.x, post.x + POST)) / 2;
        return { at: at.setZ(post.z - Math.sign(z) * POST), direction: new Vector3(0, 0, Math.sign(z)) };
      },
    };
  }));
}
