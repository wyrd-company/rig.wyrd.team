import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("events", {
    cables: [
      // The worker pod feeds the keel trunk, which supplies the roof dish.
      [
        { at: "horizon-github", fitting: "line" },
        { at: "trowel-pod", fitting: "in", offset: [-8, 8, -2] },
        { at: "trowel-pod", fitting: "in" },
        { at: "trowel-pod", fitting: "in", offset: [3, -2, -2] },
        { at: "nats-trunk", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [-1.23, 9.31, -11.87] },
        cabinPorts.events.waypoint,
        { at: "trowel-dish", fitting: "in", offset: [-0.3, 0, 0.7] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.events.step,
  });
}
