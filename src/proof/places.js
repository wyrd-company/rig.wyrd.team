import { toolNames } from "./tools.js";

// Coordinates are in metres in the standing pose; the camera orbits the target.
export const places = {
  ground: {
    name: "The Rig",
    stack: "Wyrd Company",
    description:
      "A five-legged walking machine carrying the development stack.",
    eye: [49, 16, -143],
    target: [1, 31, 0],
    fov: 31,
    width: 77,
    level: 0,
    cx: 0.68,
    cy: 0.48,
  },
  legs: {
    name: "Legs and keel",
    stack: "Hosts by role",
    description:
      "Hosts by role carry the shared services every workspace depends on.",
    eye: [48, 13, -83],
    target: [0, 16, 0],
    fov: 46,
    width: 68,
    level: 1,
    cx: 0.66,
    cy: 0.42,
    labels: [
      ["Leg 02", "foot:worker", "leg02"],
      ["Xolotl", "xolotlTag", "xolotl"],
      ["Leg 01", "shin:infra"],
      ["OpenBao vault", "vaultFace"],
      ["Leg 03", "knee:postgres"],
      ["Caddy gate", "edge"],
    ],
    alt: "0–22 m",
  },
  cabins: {
    name: "Cabins",
    stack: "Workspaces",
    description:
      "The crane provisions a workspace. Wyrwood brings two roots to its door.",
    eye: [32, 42, -65],
    target: [-4, 30, -2],
    fov: 28,
    width: 40,
    level: 2,
    labels: [
      ["New cabin", "hero:top", "cabin"],
      ["Menagerie crane", "crane"],
      ["Toha template", "toha"],
      ["Wyrwood", "treeTop"],
      ["Cabin", "cab0:door"],
    ],
    alt: "22–34 m",
  },
  bench: {
    name: "Workbench",
    stack: "Tools",
    description: "Five racks hold the tools. Four hoists stock the bench.",
    eye: [-32, 46, -46],
    target: [-4, 36.5, 0],
    fov: 27,
    width: 33,
    level: 3,
    labels: [
      ["Planning, build and release", "rackPlan", "rack"],
      ["Beholder", "beholder"],
      ["Boat", "boat"],
      ["Agent tools, search and communication", "rackAgent"],
      ["Evidence and publishing", "rackEvidence"],
      ["Shell, data and infrastructure", "rackShell"],
      ["Workspace commands", "rackCommands"],
    ],
    alt: "34 m",
  },
  mast: {
    name: "Rigging",
    stack: "Technique",
    description: "A spiral ladder climbs five landings to the masthead.",
    eye: [35, 51, 43],
    target: [1, 49, 0],
    fov: 34,
    width: 34,
    level: 4,
    labels: [
      ["Frame", "Frame"],
      ["Own", "Own"],
      ["Prove", "Prove"],
      ["Review", "Review"],
      ["Merge", "Merge"],
    ],
    alt: "36–65 m",
  },
  leg02: {
    name: "Leg 02",
    stack: "Worker",
    description:
      "Seven service pods share this leg with the Arcane agent and socket proxy.",
    eye: [-7, 36, -46],
    target: [16, 24, -10.7],
    fov: 25,
    width: 20,
    level: 1,
    focus: 6,
    labels: [
      ["NATS", "nats"],
      ["Trowel pod", "trowelHome"],
      ["Deck pod", "deckSvc"],
      ["Seek pod", "seekSvc"],
      ["ClickHouse", "clickhouse"],
      ["OpenTelemetry gateway", "otel"],
      ["Grafana", "grafana"],
    ],
  },
  xolotl: {
    name: "Xolotl",
    stack: "Legs and keel",
    eye: [32.5, 33.5, 23.5],
    target: [20.7, 27.7, 0],
    fov: 29,
    width: 12.6,
    level: 1,
    focus: 5,
    cx: 0.37,
    cy: 0.46,
  },
  cabin: {
    name: "New cabin",
    stack: "Workspaces",
    description: "Define, provision, build, configure, serve.",
    eye: [12.4, 34.9, -8.75],
    target: [-1.82, 32.2, -13.77],
    fov: 46.0,
    // The section ends just beyond the rear roof flange. The near scaffold
    // remains at the margin while ground opens behind the slung stores.
    far: 18.4,
    width: 12,
    cx: 0.58,
    cy: 0.45,
    level: 2,
    focus: 7,
    labels: [
      ["Setup and access", "featureGroup0"],
      ["Agent sessions", "featureGroup1"],
      ["Workflows and events", "featureGroup2"],
      ["Toolchains", "featureGroup3"],
      ["Docker", "featureGroup4"],
      ["Local build", "featureGroup5"],
    ],
  },
  events: {
    name: "Events",
    stack: "Wires",
    eye: [39, 33, -81],
    target: [-5, 24, -2],
    fov: 30,
    width: 54,
    level: 0,
    focus: 9,
    cx: 0.39,
    cy: 0.48,
  },
  rack: {
    name: "Planning, build and release",
    stack: "Workbench",
    description: "Thirteen tools on two rails.",
    eye: [-7.7, 36.77, -20.7],
    target: [-7.7, 36.77, -7.7],
    fov: 29,
    width: 7.4,
    level: 3,
    focus: 8,
    cx: 0.55,
    cy: 0.43,
  },
  manifest: {
    name: "Manifest",
    stack: "The Rig",
    eye: [85, 75, -148],
    target: [0, 49, 0],
    fov: 38,
    width: 78,
    level: 0,
    cx: 0.35,
  },
};
export const landingNames = ["Frame", "Own", "Prove", "Review", "Merge"];
const hs = [37, 42, 47, 53, 61];
for (const [i, name] of landingNames.entries()) {
  const y = hs[i],
    a = (y - 37) * 0.49;
  places[name] = {
    name,
    stack: "Rigging · Technique",
    description: [
      "The operator confirms the goal at the chart table.",
      "An agent takes ownership at the board.",
      "The executor looks down on the lifeboats.",
      "An independent reader reviews the work.",
      "The operator runs the pennant up.",
    ][i],
    eye: [2.2 + 17 * Math.cos(a + 0.22), y + 5.5, 17 * Math.sin(a + 0.22)],
    target: [2.2 + 2.42 * Math.cos(a), y + 1, 2.42 * Math.sin(a)],
    fov: 32,
    width: 11,
    level: 4,
    labels: [[name, name]],
    alt: y + " m",
  };
}
// Approach the Own board from the clear side of Wyrwood.
places.Own.eye = [5.8, 45.8, 11.4];
places.Own.width = 7.5;
places.masthead = {
  name: "Masthead",
  stack: "Rigging · Technique",
  description: "The lantern lines carry shared skills down to the cabins.",
  eye: [10, 72, 12],
  target: [2.2, 64, 0],
  fov: 32,
  width: 12,
  level: 4,
  labels: [
    ["Skills repository", "mastTop"],
    ["Merge", "Merge"],
  ],
  alt: "65 m",
};
export const climb = [
  "ground",
  "legs",
  "cabins",
  "bench",
  "mast",
  ...landingNames,
  "masthead",
];
export const levels = climb.slice(0, 5);
export const steps = [
  ["GitHub light", "GitHub sends a signed webhook."],
  ["Trowel pod", "The shared Trowel accepts and publishes the event."],
  ["NATS trunk", "JetStream carries the event."],
  ["Trowel dish", "Workspace Trowel takes the events for its repositories."],
  ["Dagu", "Dagu queues the job on the shared update queue."],
];
export const manifest = [
  [
    "Legs and keel",
    [
      ["Leg 02", "leg02"],
      ["Xolotl", "xolotl"],
    ],
  ],
  ["Cabins", [["New cabin", "cabin"]]],
  [
    "Workbench",
    [
      ["Planning, build and release", "rack"],
      ...toolNames.map((name) => [name, "rack", name]),
    ],
  ],
  ["Rigging", landingNames.map((n) => [n, n])],
];
