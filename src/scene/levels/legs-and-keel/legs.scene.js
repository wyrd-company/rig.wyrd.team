import { Group, Matrix4, Vector3 } from "three";
import { buildLeg, legDefs, poseLeg } from "../../../proof/leg.js";
import { finishWorkerLeg } from "../../../proof/finish.js";
import { tag } from "../../../proof/catalog.js";
import { defaultBodies } from "../../defaults.js";
import { mountAt } from "../../fittings.js";

const footMeshes = new WeakMap();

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
      const leg = buildLeg(
        { ...role, th: bearing(index, siblings.length) },
        index % legDefs.length,
        rig,
        rig,
      );
      rig.position.copy(leg.hipLocal).negate();
      poseLeg(leg, leg.hipLocal);
      if (role.id === "worker") finishWorkerLeg(leg);

      // The foot stays level as its shin rotates. Hand the proof's actual
      // sole and toes to the separately indexed feet body at this fitting.
      const sole = new Group();
      sole.add(...leg.foot.children.slice());
      leg.foot.add(sole);
      footMeshes.set(leg.foot, sole);
      joint("foot", leg.foot);
      joint("thigh", leg.thigh);
      joint("knee", leg.thigh, new Vector3(0, 0, leg.L1));
      joint(
        "shin-plate",
        leg.shin,
        new Vector3(0, 1.25 * (role.thin ? 0.78 : 1), role.thin ? 14.2 : 9),
      );
      const basis = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3();
      onPose(({ stride }) => {
        poseLeg(leg, leg.hipLocal, stride, Number(stride !== 0));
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

  placePart("feet", ({ frame, carrier, part }) => {
    mountAt(frame, carrier, "foot", part.slug);
    const sole = footMeshes.get(frame.parent);
    if (sole) frame.add(sole);
    const thin = carrier.part.slug === "leg-05-workstation";
    tag(
      frame,
      carrier.part.slug === "leg-04-menagerie" ? "MENAGERIE" : "ANSIBLE",
      2.1,
      0.5,
      0,
      0.56,
      thin ? 2.62 : 3.36,
    );
  });
  defineBody("feet", {
    anchor: new Vector3(1.85, 0.95, 0.4),
    fittings: {
      in: new Vector3(-2, 1, 0),
      out: new Vector3(2, 1, 0),
      mount: new Vector3(0, 1.5, 0),
      collector: new Vector3(0, 0.6, 2),
    },
    build({ frame }) {
      if (!footMeshes.has(frame.parent))
        return defaultBodies.structure.build({ frame });
    },
  });
}
