import { cabinPorts } from "../routes.js";

export default function install({ definePoint, defineRoute }) {
  definePoint("visitor", [33, 1.3, 31]);
  defineRoute("ingress", {
    cables: [[
      { ground: "visitor" },
      { at: "leg-01-infra", fitting: "foot", offset: [1.8, 0, 0] },
      { at: "leg-01-infra", fitting: "knee", offset: [2.2, 1.5, 0] },
      { at: "caddy-gate", fitting: "in" },
      { at: "pocket-id", fitting: "in" },
      { at: "leg-01-infra", fitting: "hip", offset: [1.5, 1.7, 1.5] },
      { at: "overlay-deck", fitting: "in" },
      { at: "caddy-door", fitting: "in", offset: [1.2, -1, 0] },
      cabinPorts.ingress.waypoint,
    ]],
    steps: [[1, 1], [1, 4], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.ingress.step,
  });
}
