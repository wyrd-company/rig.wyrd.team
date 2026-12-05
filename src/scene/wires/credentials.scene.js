import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    cables: [
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "wyrwood-controller", fitting: "in", offset: [-1.6, -3.3, -3.1] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "wyrwood", fitting: "out", offset: [9.3, -6, 3] },
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [0, -12.7, -12.7] },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // The host agent's run ends there. The crane binds the cabin's sockets.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "menagerie-crane", fitting: "in", offset: [4.4, -8, 3.1] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "wyrwood-roots", fitting: "in", offset: [-3.5, 2.5, -3] },
        { at: "wyrwood-roots", fitting: "in", offset: [-1.9, 1.5, -1.7] },
        cabinPorts.credentials.waypoint,
        { at: "wyrwood-roots", fitting: "in", offset: [0, -0.4, 2.5] },
        { at: "identity-keys", fitting: "in", offset: [-0.3, -0.3, 0] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 3], [2, 6], [2, 9]],
    cabin: cabinPorts.credentials.step,
  });
}
