import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  // A bend of the lead inside, from the middle of the rack's face.
  const inside = ([x, y, z]) => ({ at: "nats-unit", fitting: "out", offset: [x + 0.52, y - 1.26, z - 0.028] });
  defineRoute("events", {
    cables: [
      // The worker pod feeds the keel trunk, and the cable ends there: a
      // workspace's Trowel goes out and takes its events from NATS.
      [
        // Seen almost end-on, a drop here would read as a second turn.
        { at: "horizon-github", fitting: "line", sag: 0 },
        { at: "xolotl", fitting: "in", offset: [-2.45865, 4.79852, -0.504], foot: [-1.5525, 4.4876, 0.2] },
        { at: "trowel-pod", fitting: "in" },
        { at: "trowel-pod", fitting: "in", offset: [3, -2, -2], foot: [1.35, -2.095, -1.45] },
        { at: "nats-trunk", fitting: "in" },
      ],
      // The lead inside the Automation rack, from unit to unit.
      [
        { at: "nats-unit", fitting: "out", lights: true },
        ...[[-0.52, 1.26, 0.17], [-0.77, 1.50, 0.17], [-0.70, 1.99, 0.19], [-0.50, 2.06, 0.19]].map(inside),
        cabinPorts.events.waypoint,
        ...[[-0.36, 2.12, 0.17], [-0.10, 2.29, 0.18]].map(inside),
        { at: "dagu", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 3], [1, 5], [2, 6], [2, 9]],
    cabin: cabinPorts.events.step,
  });
}
