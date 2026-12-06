import { Vector3 } from "three";
import { buildTrunk } from "../../../proof/fittings.js";
import { defaultBodies } from "../../defaults.js";
import { surveyed } from "../../fittings.js";

export default function install({ include, defineBody, placePart }) {
  include((p) => p.slug === "nats-trunk");
  const tap = new Vector3(4, 0.1, -8.8);
  const modelRecord = new Vector3(17.27, 0.12, -2.53);
  defineBody("nats-trunk", {
    anchor: tap,
    fittings: { ...defaultBodies.structure.fittings, in: tap, out: tap, "model-record": modelRecord },
    build({ frame }) {
      buildTrunk(frame, 0);
    },
  });
  placePart("nats-trunk", surveyed(0, 19.9, 0));
}
