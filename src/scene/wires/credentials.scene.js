import { cabinPorts } from "../routes.js";

export default function install({ defineRoute }) {
  defineRoute("credentials", {
    cables: [
      // The controller pairs with the host agent.
      [
        { at: "openbao-vault", fitting: "out" },
        { at: "openbao-vault", fitting: "out", offset: [13.85, 18.41, 20.53] },
        { at: "wyrwood-controller", fitting: "in" },
        { at: "wyrwood", fitting: "out", offset: [4.034, -0.121, 8.528] },
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-13.363, 1.298, -2.402] },
        { at: "wyrwood-agent", fitting: "in" },
      ],
      // Lead the workspace's branch outside the deck's edge, up to the crane's cab
      // and down to the head of the container's strip.
      [
        { at: "wyrwood", fitting: "out" },
        { at: "wyrwood", fitting: "out", offset: [-14.728, 2.434, -1.805] },
        { at: "wyrwood", fitting: "out", offset: [-13.733, 14.758, -5.682] },
        { at: "menagerie-crane", fitting: "in" },
        { at: "menagerie-crane", fitting: "in", offset: [0.32, 1.24, -0.48] },
        { at: "wyrwood-roots", fitting: "in", offset: [5.78, 6.27, -2.45] },
        { at: "wyrwood-roots", fitting: "in", offset: [-0.25, 0, 0.93] },
        cabinPorts.credentials.waypoint,
        { at: "identity-keys", fitting: "in", offset: [-0.04, 0.35, 0.59] },
        { at: "identity-keys", fitting: "in", offset: [0, 0.16, 0.12] },
        { at: "identity-keys", fitting: "in" },
      ],
    ],
    steps: [[1, 1], [1, 5], [2, 4], [2, 8], [2, 11]],
    cabin: cabinPorts.credentials.step,
  });
}
