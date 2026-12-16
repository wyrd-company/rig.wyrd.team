import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("events", {
    hosts: {
      "trowel-dish.in": ["trowel-dish#0", "trowel-dish#3"],
      "dagu.in": ["dagu#1"],
    },
    cables: [
      // Lead in below the bowl, then round the gear on the way to Dagu.
      [
        // Seen almost end-on, a drop here would read as a second turn.
        { at: "horizon-github", fitting: "line", sag: 0 },
        { at: "xolotl", fitting: "in", offset: [-2.45865, 4.79852, -0.504], foot: [-1.5525, 4.4876, 0.2] },
        { at: "trowel-pod", fitting: "in" },
        { at: "trowel-pod", fitting: "in", offset: [3, -2, -2], foot: [1.35, -2.095, -1.45] },
        { at: "nats-trunk", fitting: "in" },
        { at: "trowel-dish", fitting: "in", offset: [1.85469, -1.381, 1.21683], foot: [0.4277, -0.0456, 0.356] },
        cabinPorts.events.waypoint,
        { at: "dagu", fitting: "in", offset: [0.99769, 0.408, 0.14171], foot: [0.8324, 0.2504, -0.15] },
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.events.step,
  });
}
