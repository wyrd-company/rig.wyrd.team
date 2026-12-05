import { Vector3 } from "three";
import { roofDish } from "../../../proof/fittings.js";
import { surveyed } from "../../fittings.js";
import { defaultBodies } from "../../defaults.js";

// The standing survey is converted into the carrier's local frame at assembly.
export default function install({ include, defineBody, placePart }) {
  include((p) => p.slug === "trowel-dish" || p.slug === "dagu");
  const dish = new Vector3(0, 1.2, 0);
  defineBody("trowel-dish", {
    anchor: dish,
    fittings: { in: dish, out: dish },
    build({ frame }) {
      roofDish(frame, 0, 0, 0);
    },
  });
  placePart("trowel-dish", surveyed(-1.3, 25.8, -3.4));
  const inlet = new Vector3(2.3, 24, -6.22).sub(defaultBodies.module.fittings.in);
  placePart("dagu", surveyed(inlet.x, inlet.y, inlet.z));
}
