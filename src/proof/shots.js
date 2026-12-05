import { places, levels, landingNames } from "./places.js";

export const stops = [...levels, ...landingNames];
export const cabinSteps = [
  "Define",
  "Provision",
  "Build",
  "Configure",
  "Serve",
];
export const routeKeys = [
  "github",
  "trowelHome",
  "trunkTap",
  "roofDish",
  "daguInCabin",
];
export const wires = [
  "ingress",
  "credentials",
  "events",
  "model-exchanges",
  "telemetry",
  "skills",
];
const landmarks = [
  "xolotl",
  "treeTop",
  "crane",
  "beholder",
  "boat",
  "deckHorn",
  "seek",
  "toha",
];
const lights = ["github", "models", "discord", "registry", "r2"];
export const phoneCameras = {
  ground: [[8, 2.5, -235], [0, 40, 0], 38],
  legs: [[71, 13, -176], [0, 19, 0], 43],
  cabins: [[50, 38, -104], [-3, 33, -2], 30],
  bench: [[-22, 53, -48], [-4, 36, 0], 34],
  mast: [[46, 46, 66], [0, 52, 0], 36],
  events: [[66.5, 44, -95], [6.5, 23, -3], 36],
  manifest: [[190, 175, -240], [-6, 40, 8], 28],
};
export const closeSubjects = {
  treeTop: [23, 33, 16, -41],
  crane: [22, 33, 16, -40],
  beholder: [6, 14, -2, -3],
  boat: [12, 4, 5, 24],
  deckHorn: [6, -15, 6, 13],
  seek: [5, 10, 5, 13],
  toha: [6, 10, 3, -13],
};
export function shotPose(key, set = "phone") {
  let camera = key,
    cabin = 0,
    wire = null;
  if (key.startsWith("cabin-step-")) {
    camera = "cabin";
    cabin = Number(key.slice(-1)) / 5;
  }
  if (key.startsWith("wire-")) {
    wire = key.slice(5);
    camera = "events";
  }
  if (key.startsWith("part-")) camera = key.slice(5);
  if (key.startsWith("light-")) camera = key;
  const place = places[camera];
  return {
    set,
    camera,
    yaw: 0,
    focus: wire
      ? { wire, step: null }
      : {
          level:
            place?.focus ??
            place?.level ??
            (landmarks.includes(camera)
              ? camera === "treeTop" || camera === "crane" || camera === "toha"
                ? 2
                : 3
              : 0),
        },
    ground: wire ? "blueprint" : "dusk",
    cabin,
    pulse: null,
    apart: Number(key === "manifest"),
    stride: 0,
  };
}
export function shotFor({ view, step = 4 }) {
  if (view === "cabin") return "cabin-step-" + (step + 1);
  if (wires.includes(view)) return "wire-" + view;
  if (landmarks.includes(view)) return "part-" + view;
  if (lights.includes(view)) return "light-" + view;
  return view;
}
export const phoneShots = [
  ...stops,
  ...cabinSteps.map((_, i) => "cabin-step-" + (i + 1)),
  ...landmarks.map((n) => "part-" + n),
  ...wires.map((n) => "wire-" + n),
  ...lights.map((n) => "light-" + n),
  "manifest",
];
export const deskShots = [...phoneShots, "leg02", "rack", "masthead"];
