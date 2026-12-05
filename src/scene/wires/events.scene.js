import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("events", {
    cables: [
      [
        { at: "horizon-github", fitting: "line" },
        { at: "trowel-pod", fitting: "in" },
        { at: "nats", fitting: "out" },
        { at: "leg-02-worker", fitting: "hip", offset: [0, 0, -0.5] },
        { at: "nats-trunk", fitting: "in", offset: [6.6, 0.6, 1] },
        { at: "nats-trunk", fitting: "in" },
        { at: "nats-trunk", fitting: "in", offset: [-4.8, 0.5, -0.3] },
        { at: "trowel-dish", fitting: "in", offset: [0, -0.6, -3.4] },
        cabinPorts.events.waypoint,
        { at: "trowel-dish", fitting: "in", offset: [0, -0.8, -2.9] },
        { at: "dagu", fitting: "in", offset: [-0.1, 0.1, -1.6] },
        { at: "dagu", fitting: "in", offset: [-0.3, 0.2, -0.2] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [
      [1, 1],
      [1, 2],
      [1, 6],
      [1, 9],
      [1, 13],
    ],
    cabin: cabinPorts.events.step,
  });
}
