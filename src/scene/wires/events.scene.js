import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("events", {
    hosts: {
      "nats-unit.out": ["nats-unit#0", "nats-unit#6", "nats-unit#7"],
      "trowel-unit.in": ["trowel-unit#0"],
      "dagu.in": ["dagu#8"],
    },
    cables: [
      // The worker pod feeds the keel trunk, and the cable ends there: a
      // workspace's Trowel goes out and takes its events from NATS.
      [
        // Seen almost end-on, a drop here would read as a second turn.
        { at: "horizon-github", fitting: "line", sag: 0 },
        { at: "xolotl", fitting: "in", offset: [-2.45865, 4.79852, -0.504], foot: [-1.5525, 4.4876, 0.2] },
        { at: "trowel-pod", fitting: "in" },
        { at: "trowel-pod", fitting: "in", offset: [5.30824, -2.04117, -0.45773], foot: [1.35, -2.095, -0.45773] },
        { at: "nats-trunk", fitting: "in" },
      ],
      // The lead inside the Automation rack, from unit to unit.
      [
        { at: "nats-unit", fitting: "out", lights: true },
        { at: "nats-unit", fitting: "out", offset: [0.245, 0.043, 0.188], foot: [0.18986, 0.02016, 0.02312] },
        { at: "trowel-unit", fitting: "in", offset: [0.219, -0.14, 0.165], foot: [0.22636, -0.14861, 0.05131] },
        cabinPorts.events.waypoint,
        { at: "trowel-unit", fitting: "in", offset: [0.23, 0.133, 0.16], foot: [0.23618, 0.14023, 0.05131] },
        { at: "dagu", fitting: "in", offset: [-0.205, -0.14, 0.211], foot: [-0.37128, -0.16694, 0.09623] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 5], [2, 4], [2, 7]],
    cabin: cabinPorts.events.step,
  });
}
