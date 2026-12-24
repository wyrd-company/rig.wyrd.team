import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    hosts: {
      "caddy-socket.in": ["caddy-socket#0", "group-connection-strip#0"],
      "caddy-gate.in": ["caddy-gate#5", "caddy-gate#6"],
    },
    cables: [
      // Rise outside the infrastructure leg, then cross the overlay deck and rise to the container's strip.
      [
        { ground: "visitor" },
        { at: "leg-01-infra", fitting: "foot", offset: [4.7015, 1.7, 2.02499], foot: [3.9277, 0.7, 2.6619] },
        { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0], foot: [1.8, 1.5, 0] },
        { at: "caddy-gate", fitting: "in" },
        { at: "caddy-gate", fitting: "in", offset: [-0.83781, 0.16964, -0.65134], foot: [-0.8378, 0.3, -0.35] },
        { at: "pocket-id", fitting: "in" },
        { at: "xolotl", fitting: "in", offset: [-2.58468, 8.0721, -4.28123], foot: [-1.4734, 4.516, 0.1639] },
        { at: "overlay-deck", fitting: "in" },
        { at: "caddy-socket", fitting: "in", offset: [0.43, -8.33, -4.11], foot: [-0.6541, -8.915, -6.34379] },
        { at: "caddy-socket", fitting: "in", offset: [-0.29, -3.43, 1.36], foot: [-0.29, -1.225, -0.14] },
        { at: "caddy-socket", fitting: "in", offset: [0, 0, 0.6], foot: [0.05266, -0.02815, 0.017] },
        cabinPorts.ingress.waypoint,
      ],
    ],
    steps: [[1, 1], [1, 4], [1, 6], [1, 8], [1, 12]],
    cabin: cabinPorts.ingress.step,
  });
}
