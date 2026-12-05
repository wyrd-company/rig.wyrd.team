import { toolNames } from "./tools.js";

// One addressable part per row. Routing elbows, tag layout guides and the
// proof's superseded cabin fittings are deliberately absent from records.
export const anchorFor = {
  "leg-01-infra": "shin:infra",
  "leg-02-worker": "foot:worker",
  "leg-03-postgres": "knee:postgres",
  "leg-04-menagerie": "foot:menagerie",
  "leg-05-workstation": "foot:workstation",
  "openbao-vault": "vaultFace",
  "nats-trunk": "trunkTap",
  xolotl: "xolotlTag",
  "swarm-manager": "swarm",
  "caddy-gate": "edge",
  "pocket-id": "pocketid",
  "wyrwood-controller": "wyrwoodCtl",
  "actions-runner": "runner",
  nats: "nats",
  "trowel-pod": "trowelHome",
  "deck-pod": "deckSvc",
  "seek-pod": "seekSvc",
  clickhouse: "clickhouse",
  "otel-gateway": "otel",
  grafana: "grafana",
  postgresql: "postgres",
  "arcane-agent": "arcaneWorker",
  "wyrwood-agent": "wsWyrwood",
  "menagerie-pod": "wsMenagerie",
  "docker-agent-project": "wsDocker",
  "horizon-github": "github",
  "horizon-models": "models",
  "horizon-discord": "discord",
  "horizon-registry": "registry",
  "horizon-r2": "r2",
  cabin: "cab0:door",
  "new-cabin": "hero:top",
  "cabin-shell": "hero:shell",
  "wyrwood-roots": "hero:roots",
  "menagerie-crane": "crane",
  "toha-template": "toha",
  wyrwood: "treeTop",
  "trowel-dish": "roofDish",
  dagu: "daguInCabin",
  "crate-workspace": "hero:crate:workspace",
  "crate-state": "hero:crate:state",
  "crate-repos": "hero:crate:repos",
  "crate-shared-mounts": "hero:crate:shared",
  "group-setup-access": "featureGroup0",
  "group-agent-sessions": "featureGroup1",
  "group-workflows-events": "featureGroup2",
  "group-toolchains": "featureGroup3",
  "group-docker": "featureGroup4",
  "group-local-build": "featureGroup5",
  "rack-plan-build-release": "rackPlan",
  "rack-agents-search-comms": "rackAgent",
  "rack-evidence-publishing": "rackEvidence",
  "rack-shell-data-infra": "rackShell",
  "rack-workspace-commands": "rackCommands",
  beholder: "beholderFace",
  boat: "boat",
  "deck-horn": "deckHorn",
  "seek-light": "seekLens",
  "skills-repository": "mastTop",
  "plumb-line": "plumb",
  "kaizen-locker": "locker",
  "hoist-homebrew": "Homebrew",
  "hoist-npm": "npm",
  "hoist-uv": "uv",
  "hoist-vendor-script": "Boat",
  ...Object.fromEntries(
    ["Frame", "Own", "Prove", "Review", "Merge"].map((n) => [
      "landing-" + n.toLowerCase(),
      n,
    ]),
  ),
  ...Object.fromEntries(
    [
      ...toolNames.filter((n) => !["Beholder", "Boat"].includes(n)),
      "awscli",
    ].map((n) => [n, "tool:" + n]),
  ),
};
const byAnchor = Object.fromEntries(
  Object.entries(anchorFor).map(([slug, anchor]) => [anchor, slug]),
);
export function slugOf(anchor) {
  return (
    { seek: "seek-light", beholder: "beholder" }[anchor] ||
    byAnchor[anchor] ||
    anchor
  );
}
