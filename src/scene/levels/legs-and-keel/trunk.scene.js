import { Vector3 } from "three";
import { buildTrunk } from "../../../proof/fittings.js";
import { defaultBodies } from "../../defaults.js";
import { surveyed } from "../../fittings.js";

export default function install({ include, defineBody, placePart }) {
  include((p) => p.slug === "nats-trunk");
  const tap = new Vector3(4, 0.1, -8.8);
  defineBody("nats-trunk", {
    anchor: tap,
    fittings: { ...defaultBodies.structure.fittings, in: tap, out: tap },
    build({ frame }) {
      buildTrunk(frame, 0);
    },
  });
  placePart("nats-trunk", surveyed(0, 19.9, 0));
}
