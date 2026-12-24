import { places } from "../../proof/places.js";
import { phoneCameras } from "../../proof/shots.js";
import { CLOSE_VIEWS } from "./close-views.ts";
import { containerCameras, containerView } from "../levels/cabins/cameras.js";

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
  // Across the feet from the far quarter, both horizon lines have their near fittings in view.
  stop("legs",
    camera([-45.2, 131.9, -256.4], [0, 16, 0], 8, 77, [0.482, 0.46]),
    camera([31, 11.8, -115.8], [0, 16, 0], 8, 115, [0.56, 0.55]));
  stop("cabins",
    camera([2.5, 35.2, -64.7], [-3, 31, 0], 30, 31, [0.5, 0.45]),
    camera([2.5, 35.2, -64.7], [-3, 31, 0], 30, 48, [0.54, 0.45]));
  stop("bench",
    camera([-10.28, 47.36, -12.74], [-5.5, 45.8, 1.8], 1, 45.5, [0.665, 0.45]),
    { ...camera([-9.6, 45.6, -9.8], [-2.5, 36.8, 0], 4, 58, [0.57, 0.332]), turn: { dragLeft: 15, dragRight: 40 } });
  stop("mast",
    camera([-10.29, 42, -64.01], [1, 50, 0], 2, 22, [0.4, 0.48]),
    camera([-10.29, 42, -64.01], [1, 50, 0], 2, 66, [0.5, 0.48]));

  // Follow the ladder around the mast. Keep the floor near the middle as the horizon drops.
  stop("Frame",
    camera([6.39, 39.9, 5.86], [5.71, 37.7, 1.92], 2, 8, [0.5, 0.48]),
    camera([5.36, 39.7, 13.91], [5.71, 37.7, 1.92], 2, 12, [0.5, 0.48]));
  stop("Own",
    camera([-23.8, 43.55, -7.09], [-1.78, 42.7, 0.37], 2, 8, [0.41, 0.48]),
    { ...camera([-23.8, 43.55, -7.09], [-1.78, 42.7, 0.37], 2, 12.7, [0.59, 0.48]), turn: { dragLeft: 5, dragRight: 0 } });
  stop("Prove",
    camera([9, 48.1, -6.6], [5.3, 47.7, -2.53], 2, 8, [0.48, 0.48]),
    camera([7.57, 48.1, -6.42], [5.3, 47.7, -2.53], 2, 12, [0.5, 0.46]));
  stop("Review",
    camera([4.18, 53.1, 14.82], [-0.69, 53.7, 2.77], 2, 8, [0.46, 0.48]),
    camera([4.18, 53.1, 14.82], [-0.69, 53.7, 2.77], 2, 11.5, [0.5, 0.48]));
  stop("Merge",
    camera([3.1, 60.6, 42], [4.54, 61.7, -3.25], 2, 8.1, [0.66, 0.48]),
    camera([3.1, 60.3, 42], [4.54, 61.7, -3.25], 2, 12.8, [0.58, 0.58]));

  // The workspace container's twelve steps, each where its telling stands.
  for (const [i, view] of containerCameras.entries()) defineView("container-step-" + (i + 1), view);

  // Read the muzzle from below so the sky clears its silhouette.
  const head = places.xolotl.target;
  const landmarks = {
    xolotl: {
      desk: camera([26, 23, 24], head, 32, 12.6, [0.37, 0.46]),
      phone: camera([34, 24, 16], head, 30, 11.3, [0.5, 0.44]),
    },
    // The upright view reads the trunk from its side. The three-quarter desk view separates the crown from the mast.
    wyrwood: {
      desk: camera([2, 44, 32], [-6.5, 35.8, 3], 72, 16, [0.5, 0.56]),
      phone: camera([-9.8, 52, 24], [-6, 36.4, 2.3], 85.91, 8, [0.596, 0.656]),
    },
    // The upright view stands off until the crane's load is in it from end to end.
    // Both are low enough for the lifting bar to hide where the root leads change to line drawing.
    "menagerie-crane": {
      desk: camera([15, 41.5, -43], [-10, 39, -8], 43, 23, [0.47, 0.48]),
      phone: camera([15, 41.5, -43], [-10, 39, -8], 43, 27, [0.55, 0.43]),
    },
    beholder: close([25, 44, -9], [10.1, 40.5, -7.2], 29, 6.5),
    boat: close([-12, 32, 27], [-5.4, 34.4, 9.2], 30, 15.6),
    "deck-horn": close([-7, 37.5, 16.8], [-13.5, 38, 5.5], 36, 7),
    "seek-light": close([13, 39, 8], [3, 37, 6], 38, 6.5),
    // The words on the empty container's back wall.
    "toha-template": {
      desk: containerView([0.72, 1.7, -1.6], 7, 7, 12.6, [0.47, 0.5]),
      phone: containerView([0.72, 1.7, -1.6], 7, 9, 11.4, [0.5, 0.42]),
    },
  };
  for (const [slug, view] of Object.entries(landmarks)) {
    defineView(CLOSE_VIEWS.desk[slug], view);
  }

  // Approach from beside the thigh to show the faces of the housings and keep the foot in frame.
  const thighs = {
    "leg-01-infra": camera([0.4, 30.83, 12.26], [15.91, 23.92, 11.45], 70.28, 4, [0.566, 0.463]),
    "leg-02-worker": camera([8.64, 35.24, -15.31], [15.91, 23.92, -11.45], 59.75, 4, [0.506, 0.578]),
    "leg-03-postgres": camera([-18.96, 31.66, -5.22], [-7.81, 23.68, -15.27], 57.13, 4, [0.459, 0.385]),
    "leg-04-menagerie": camera([-17, 32.24, 14.1], [-22.14, 24.26, 0], 62.65, 4, [0.438, 0.366]),
    "leg-05-workstation": camera([6.06, 31.83, 9.33], [-7.76, 23.85, 15.2], 56.21, 4, [0.433, 0.371]),
  };
  for (const [slug, desk] of Object.entries(thighs))
    defineView(CLOSE_VIEWS.desk[slug], { desk, phone: { ...desk, focal: [0.5, 0.43] } });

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
    phone: camera([6.6, 31.9, -25.4], [2, 28.8, -8.9], 124, 2, [0.51, 0.47]),
  };
  const wires = {
    ingress: {
      desk: camera([54, 42, -48], [13, 18, 6], 24, 56.23, [0.513, 0.596]),
      phone: camera([36, 41, -22], [13, 18, 6], 44, 57.21, [0.454, 0.539]),
    },
    credentials: {
      desk: camera([8, 9, -60], [-7, 25, 1], 40, 81, [0.458, 0.52]),
      // Keep the desk viewpoint and aim lower so the panel clears the unmarked foot.
      phone: camera([8, 9, -60], [-7, 17, 1], 40, 57, [0.45, 0.46]),
    },
    events: {
      desk: camera([36, 36, -81], [-5, 24, -2], 16, 45.55, [0.686, 0.741]),
      phone: camera([7.6, 26.9, -29.4], [2, 27.05, -8.9], 92, 28.72, [0.586, 0.5]),
    },
    // Face the cheek port and keep the near trunk ring clear of the hip.
    "model-exchanges": {
      desk: camera([31, 30, -18], [26.86, 28.2, 0], 47.5, 2, [0.025, 0.376]),
      phone: camera([41, 42, -52], [26.65, 24.45, 0], 35, 17.5, [0.02, 0.5]),
    },
    telemetry: close([4, 35, -45], [8, 25, -10], 33, 28, 26),
    skills: {
      desk: camera([27, 51, -48], [-1, 45, -3], 47, 34, [0.47, 0.48]),
      phone: camera([29, 51, -47], [-1, 36.56, -3], 47, 24.09, [0.38, 0.76]),
    },
  };
  for (const [name, view] of Object.entries(wires)) defineView("wire-" + name, view);
  defineView("events", events); // The contract slice also draws this named camera directly.
  stop("manifest", phoneFromProof("manifest", 68, [0.5, 0.42]));
}
