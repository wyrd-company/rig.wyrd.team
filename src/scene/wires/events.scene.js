import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("events", {
    cables: [
      // The worker pod feeds NATS, then the keel trunk supplies the roof dish.
      [
        { at: "horizon-github", fitting: "line" },
        { at: "trowel-pod", fitting: "in", offset: [-14.15, 2.8, -26.85] },
        { at: "trowel-pod", fitting: "in" },
        { at: "nats", fitting: "out" },
        { at: "nats-trunk", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [-1.15, 9.55, -11.65] },
        cabinPorts.events.waypoint,
        { at: "trowel-dish", fitting: "in", offset: [-0.08, -0.2, 1.21] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.events.step,
  });
}
