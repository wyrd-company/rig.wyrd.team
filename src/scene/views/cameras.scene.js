import { legDefs } from "../../proof/leg.js";
import { places, landingNames } from "../../proof/places.js";
import { phoneCameras } from "../../proof/shots.js";
import { CLOSE_VIEWS } from "./close-views.ts";

function camera(eye, target, fov, width, focal) {
  return { eye, target, fov, width, focal };
}

function deskFromProof(name) {
  const { eye, target, fov, width, cx = 0.54, cy = 0.45 } = places[name];
  return camera(eye, target, fov, width, [cx, cy]);
}

function phoneFromProof(name, width, focal) {
  return camera(...phoneCameras[name], width, focal);
}

// The same target has an authored position in each composition. A minimum
// width keeps a broad subject (especially Boat and the crane jib) in portrait.
function close(eye, target, fov, width, phoneWidth = width) {
  return {
    desk: camera(eye, target, fov, width, [0.47, 0.48]),
    phone: camera(eye, target, fov, phoneWidth, [0.5, 0.43]),
  };
}

export default function install({ defineView }) {
  function stop(name, phone, desk = deskFromProof(name)) {
    defineView(name, { desk, phone });
  }
  stop("ground", phoneFromProof("ground", 83, [0.5, 0.46]));
  // Level 01 has five feet on a 68 m circle. Look across them from the
  // quarter in the phone storyboard; the level caption sits above the keel.
  stop("legs", camera([-49, 24, -140], [0, 18, 0], 53, 86, [0.5, 0.46]));
  stop("cabins", phoneFromProof("cabins", 24, [0.5, 0.45]));
  // Look down between the rails; the rack tops read separately on a phone.
  stop("bench",
    camera([16, 53, -20], [-4, 36, 0], 44, 30, [0.5, 0.46]),
    camera([20, 55, -26], [-4, 36, 0], 35, 32, [0.52, 0.46]));
  stop("mast", phoneFromProof("mast", 19, [0.5, 0.44]), {
    ...deskFromProof("mast"), target: [1, 50.3, 0], fov: 39,
  });
  // Approach each landing from the sun side, staying clear of Wyrwood.
  for (const [i, name] of landingNames.entries()) {
    const { target } = places[name];
    const angle = ((5 + 20 * i) * Math.PI) / 180;
    const eye = [2.2 + 24 * Math.cos(angle), target[1] + 4, 24 * Math.sin(angle)];
    stop(name, camera(eye, target, 32, 7.2, [0.5, 0.44]));
  }

  // Hold the camera still through the five stages so the separation of
  // shell, modules and crates accounts for all the motion in the picture.
  const cabin = {
    desk: { ...deskFromProof("cabin"), far: places.cabin.far },
    phone: {
      ...camera(places.cabin.eye, places.cabin.target, places.cabin.fov, places.cabin.width, [0.5, 0.5]),
      far: places.cabin.far,
    },
  };
  for (let step = 1; step <= 5; step++) defineView("cabin-step-" + step, cabin);

  // Read the muzzle from below so the sky clears its silhouette.
  const head = places.xolotl.target;
  const landmarks = {
    xolotl: {
      desk: camera([26, 23, 24], head, 32, 12.6, [0.37, 0.46]),
      phone: camera([26, 23, 24], head, 32, 15, [0.5, 0.44]),
    },
    // Look across the trunk from deck height, with the mast clear of the crown.
    wyrwood: close([30.4, 36, 38.4], [-5, 34, 3], 58, 26),
    "menagerie-crane": close([15, 45, -43], [-10, 39, -8], 43, 23),
    beholder: close([25, 44, -9], [10.1, 40.5, -7.2], 29, 6.5),
    boat: close([-12, 32, 27], [-5.4, 34.4, 9.2], 30, 15.6),
    "deck-horn": close([-7, 37.5, 16.8], [-13.5, 38, 5.5], 36, 7),
    "seek-light": close([13, 39, 8], [3, 37, 6], 38, 6.5),
    "toha-template": close([-13, 27, -10.5], [-13, 27.5, -6.7], 28, 4.6),
  };
  for (const [slug, view] of Object.entries(landmarks)) {
    defineView(CLOSE_VIEWS.desk[slug], view);
  }

  // See the leg in profile from the neighbouring bay. Keep the height of
  // the eye above the service pods; aim midway down to include the toes.
  for (const { id, n, th, fr } of legDefs) {
    const a = (th * Math.PI) / 180;
    const x = Math.cos(a), z = Math.sin(a);
    const target = [x * (15.6 + fr) / 2, 17, z * (9.4 + fr) / 2];
    const eye = [target[0] + 41 * z - 7 * x, 36, target[2] - 41 * x - 7 * z];
    defineView(CLOSE_VIEWS.desk["leg-" + n + "-" + id], close(eye, target, 44, 36));
  }

  // Both rails span 6.9 m. Keep the eye inside the neighbouring row.
  // Approach the commands rack from negative Z to clear the Wyrwood trunk.
  const racks = [
    ["rack-plan-build-release", -7.7, -7.7, -4],
    ["rack-agents-search-comms", -9.95, 4.6, 2.5],
    ["rack-evidence-publishing", 1.5, 4.6, 2.6],
    ["rack-shell-data-infra", 1.5, -4.6, 3.7],
    ["rack-workspace-commands", -5, 0.5, -3.5],
  ];
  for (const [slug, x, z, distanceZ] of racks) {
    const target = [x, 36.6, z];
    defineView(CLOSE_VIEWS.desk[slug], close([x, 36.8, z + distanceZ], target, 32, 11.5));
  }

  // Wire cameras frame the run on the machine. A horizon endpoint has an
  // edge marker, so it need not shrink the physical fittings to a speck.
  const events = {
    desk: deskFromProof("events"),
    phone: camera([6.6, 31.9, -25.4], [2, 28.8, -8.9], 124, 2, [0.56, 0.47]),
  };
  const wires = {
    ingress: close([67, 35, -26], [13, 18, 6], 48, 59, 52),
    credentials: {
      desk: camera([22.75, 11.12, -59.25], [0, 24.8, -1.5], 41, 49, [0.5, 0.48]),
      phone: camera([7.56, 3.21, -58.65], [1, 23.7, -10.7], 48, 41, [0.5, 0.48]),
    },
    events,
    // Face the cheek port and keep the near trunk ring clear of the hip.
    "model-exchanges": {
      desk: camera([31, 30, -18], [26.86, 28.2, 0], 47.5, 2, [0.025, 0.376]),
      phone: camera([41, 42, -52], [23.84, 42, 0], 35, 2, [0.111, 0.051]),
    },
    telemetry: close([3, 35, -45], [8, 25, -10], 33, 28, 26),
    skills: close([27, 51, -48], [-1, 45, -3], 47, 34, 22),
  };
  for (const [name, view] of Object.entries(wires)) defineView("wire-" + name, view);
  defineView("events", events); // The contract slice also draws this named camera directly.
  stop("manifest", phoneFromProof("manifest", 68, [0.5, 0.42]));
}
