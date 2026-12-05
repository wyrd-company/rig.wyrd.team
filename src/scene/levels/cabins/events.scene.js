import { Vector3 } from "three";
import { roofDish } from "../../../proof/fittings.js";
import { defaultBodies } from "../../defaults.js";

// Surveyed at the proof's roof dish and Dagu inlet. Once their carriers are
// registered, these two bodies follow the normal module placement rule.
export default function install({ include, defineBody, placeUntilCarried }) {
  include((p) => p.slug === "trowel-dish" || p.slug === "dagu");
  const dish = new Vector3(0, 1.2, 0);
  defineBody("trowel-dish", {
    anchor: dish,
    fittings: { in: dish, out: dish },
    build({ frame }) {
      roofDish(frame, 0, 0, 0);
    },
  });
  placeUntilCarried("trowel-dish", ({ frame }) => frame.position.set(-1.3, 25.8, -3.4));
  placeUntilCarried("dagu", ({ frame }) =>
    frame.position.set(2.3, 24, -6.22).sub(defaultBodies.module.fittings.in),
  );
}
