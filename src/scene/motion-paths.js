// Shared by the frame renderer, the clearance sweep and the live tour. A
// camera flight can run freely. Geometry retraces the current path to its
// planted, closed, assembled pose before starting a different path.
import { CABIN_STEPS, MANIFEST } from "../rig/shots.ts";

export const rest = Object.freeze({ stride: 0, cabin: 0, apart: 0 });
export const motionPaths = Object.freeze({
  // tour.js tick advances gait only at ground. One cycle is shown in rig coordinates.
  walk: { coordinate: "stride", stops: [0, 1] },
  // machine.js frame opens the cabinet at cabin; the baked steps divide its travel.
  cabin: { coordinate: "cabin", stops: Array.from({ length: CABIN_STEPS + 1 }, (_, i) => i / CABIN_STEPS) },
  // machine.js frame separates the four levels on entering the manifest.
  manifest: { coordinate: "apart", stops: [0, 1] },
});

export function pathPose(path, value) {
  return { ...rest, [path.coordinate]: value };
}

export function geometryForShot(key) {
  if (key === MANIFEST) return pathPose(motionPaths.manifest, motionPaths.manifest.stops.at(-1));
  if (key.startsWith("cabin-step-")) {
    const stop = motionPaths.cabin.stops[Number(key.slice("cabin-step-".length))];
    if (stop === undefined) throw Error("Unknown cabin stop " + key);
    return pathPose(motionPaths.cabin, stop);
  }
  return rest;
}
