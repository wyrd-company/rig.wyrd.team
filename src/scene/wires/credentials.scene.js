import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    cables: [[
      { at: "openbao-vault", fitting: "out" },
      { at: "wyrwood-controller", fitting: "in" },
      { at: "wyrwood", fitting: "out" },
      { at: "wyrwood-agent", fitting: "in" },
      { at: "menagerie-crane", fitting: "in" },
      { at: "wyrwood-roots", fitting: "in", offset: [-2, 1.5, 0] },
      cabinPorts.credentials.waypoint,
      { at: "wyrwood-roots", fitting: "in", offset: [0, -0.4, 2.5] },
      { at: "identity-keys", fitting: "in" },
    ]],
    steps: [[1, 1], [1, 3], [1, 5], [1, 7], [1, 9]],
    cabin: cabinPorts.credentials.step,
  });
}
