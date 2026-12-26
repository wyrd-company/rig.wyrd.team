import { Group, Matrix4, Vector3 } from "three";
import { legDefs, poseLeg } from "../../../proof/leg.js";
import { defaultBodies } from "../../defaults.js";
import { mountAt } from "../../fittings.js";
import { buildFoot, footShadow } from "./foot.js";
import { buildHostLeg } from "./leg.js";

// The role that stands on each foot joint, and the way its toes point.
const standing = new WeakMap();
// How far the Rig goes in one stride, toward its prow.
const STRIDE = 9;

// The five standing sockets follow the proof clockwise around the hull.
// A longer inventory shares that ellipse evenly.
function bearing(index, count) {
  return count <= legDefs.length
    ? legDefs[index].th
    : 42 - (360 * index) / count;
}

function legBody(role) {
  return {
    anchor: "shin-plate",
    fittings: {
      hip: new Vector3(),
      thigh: "thigh",
      knee: "knee",
      foot: "foot",
    },
    build({ frame, part, siblings, joint, onPose }) {
      const index = siblings.indexOf(part);
      const rig = new Group();
      frame.add(rig);
      const def = { ...role, th: bearing(index, siblings.length) };
      const step = index % legDefs.length;
      const leg = buildHostLeg(def, step, rig);
      // The feet are a part of their own, on this joint.
      standing.set(leg.foot, def);
      rig.position.copy(leg.hipLocal).negate();
      poseLeg(leg, leg.hipLocal);

      joint("foot", leg.foot);
      joint("thigh", leg.thigh);
      joint("knee", leg.thigh, new Vector3(0, 0, leg.L1));
      joint(
        "shin-plate",
        leg.shin,
        new Vector3(0, 1.25 * (role.thin ? 0.78 : 1), role.thin ? 14.2 : 9),
      );
      const basis = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3();
      const hip = new Vector3();
      onPose(({ stride }) => {
        // A planted foot stays where it is on the ground while the hull goes on
        // over it. So the leg is posed on the ground, and then seen from the hull.
        const travel = STRIDE * stride;
        poseLeg(leg, hip.copy(leg.hipLocal).setX(leg.hipLocal.x + travel), stride, Number(stride !== 0));
        for (const limb of [leg.thigh, leg.shin, leg.foot]) limb.position.x -= travel;
        // The shin plates keep facing out as the ankle passes under the knee.
        // The hip and ankle define the walk plane even when the shin is vertical.
        const foot = leg.foot.position;
        x.set(foot.z - leg.hipLocal.z, 0, leg.hipLocal.x - foot.x).normalize();
        z.copy(foot);
        z.y += 1.6;
        z.sub(leg.shin.position).normalize();
        y.crossVectors(z, x);
        leg.shin.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z));
      });
    },
  };
}

export default function install({
  include,
  defineBody,
  definePlacement,
  placePart,
}) {
  include((p) => p.level === "01" && (p.kind === "leg" || p.slug === "feet"));
  definePlacement("leg", ({ frame, index, count }) => {
    const angle = (bearing(index, count) * Math.PI) / 180;
    frame.position.set(Math.cos(angle) * 15.6, 20.5, Math.sin(angle) * 9.4);
  });
  for (const role of legDefs)
    defineBody("leg-" + role.n + "-" + role.id, legBody(role));

  // The foot stays level as its shin turns.
  placePart("feet", ({ frame, carrier, part }) => mountAt(frame, carrier, "foot", part.slug));
  let role;
  defineBody("feet", {
    anchor: new Vector3(1.85, 0.95, 0.4),
    fittings: {
      in: new Vector3(-2, 1, 0),
      out: new Vector3(2, 1, 0),
      mount: new Vector3(0, 1.5, 0),
      collector: new Vector3(0, 0.6, 2),
    },
    build({ frame }) {
      role = standing.get(frame.parent);
      if (!role) return defaultBodies.structure.build({ frame });
      buildFoot(frame, role);
    },
    // The stage asks for a copy's shadow as soon as it has built that copy.
    shadow: ({ frame }) => footShadow(frame, role),
  });
}
