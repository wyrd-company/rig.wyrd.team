import { Vector3 } from "three";
import { buildLoop, loopShadow, trunkHeight } from "./trunk.js";
import { defaultBodies } from "../../defaults.js";
import { surveyed } from "../../fittings.js";

export default function install({ include, defineBody, placePart }) {
  include((p) => p.slug === "nats-trunk");
  const tap = new Vector3(4, 0.1, -8.8);
  const modelRecord = new Vector3(17.27, 0.12, -2.53);
  defineBody("nats-trunk", {
    anchor: tap,
    fittings: { ...defaultBodies.structure.fittings, in: tap, out: tap, "model-record": modelRecord },
    build({ frame, joint }) {
      buildLoop(frame, joint);
    },
    shadow: ({ frame }) => loopShadow(frame),
  });
  placePart("nats-trunk", surveyed(0, trunkHeight, 0));
}
