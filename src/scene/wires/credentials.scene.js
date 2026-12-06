import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    cables: [
      // The controller pairs with the host agent.
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "openbao-vault", fitting: "out", offset: [8.85, 15.85, 8.55] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "wyrwood", fitting: "out", offset: [4.45, -0.65, 7.25] },
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-4.4, -1.55, -8.3] },
        { at: "wyrwood", fitting: "out", offset: [-5.15, -14.15, -9.5] },
        { at: "wyrwood", fitting: "out", offset: [-5.49, -13.92, -9.5] },
        { at: "wyrwood", fitting: "out", offset: [-2.54, -27.32, -9.51] },
        { at: "wyrwood-agent", fitting: "in", offset: [11.78, 1.14, -5.3] },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // Lead the cabin branch outside the deck edge before returning to the key rail.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-7.35, 2.75, -7.45] },
        { at: "wyrwood", fitting: "out", offset: [-11, 10.75, -6.65] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "menagerie-crane", fitting: "in", offset: [0.1, 1.05, 0] },
        { at: "wyrwood-roots", fitting: "in", offset: [-4.35, 13.65, -8.35] },
        { at: "wyrwood-roots", fitting: "in", offset: [-2.2, 7.25, -4.4] },
        { at: "wyrwood-roots", fitting: "in", offset: [-0.45, 0.7, -0.2] },
        cabinPorts.credentials.waypoint,
        { at: "identity-keys", fitting: "in", offset: [-4.1, -2.65, 2.65] },
        { at: "identity-keys", fitting: "in", offset: [-0.45, 0, 0.25] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 4], [2, 9], [2, 12]],
    cabin: cabinPorts.credentials.step,
  });
}
