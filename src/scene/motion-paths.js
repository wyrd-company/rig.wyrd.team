// Shared by the frame renderer, the clearance sweep and the live tour. A
// camera flight can run freely. Geometry retraces the current path to its
// planted, closed, assembled pose before starting a different path.
import { CONTAINER_STEPS, INSIDE, MANIFEST } from "../rig/shots.ts";
import { CLOSE_VIEWS } from "./views/close-views.ts";

export const rest = Object.freeze({ stride: 0, container: Object.freeze({ step: CONTAINER_STEPS }), apart: 0 });
export const motionPaths = Object.freeze({
  // tour.js tick advances gait only at ground. One cycle is shown in rig coordinates.
  walk: { coordinate: "stride", stops: [0, 1] },
  // The workspace container, put together in twelve steps.
  container: { coordinate: "container", stops: Array.from({ length: CONTAINER_STEPS }, (_, i) => i + 1) },
  // machine.js frame separates the four levels on entering the manifest.
  manifest: { coordinate: "apart", stops: [0, 1] },
});

export function pathPose(path, value) {
  return { ...rest, [path.coordinate]: path === motionPaths.container ? { step: value } : value };
}

// The empty container, with the template's name on its back wall.
const EMPTY = 2;
/** The geometry a shot is drawn with. A picture of the push has arrows. */
export function geometryForShot(key) {
  if (key === MANIFEST) return pathPose(motionPaths.manifest, motionPaths.manifest.stops.at(-1));
  if (key.startsWith("container-step-")) {
    const step = Number(key.slice("container-step-".length));
    if (!motionPaths.container.stops.includes(step)) throw Error("Unknown container step " + key);
    return { ...rest, container: step === INSIDE ? { step, still: true } : { step } };
  }
  if (key.startsWith("wire-")) return pathPose(motionPaths.container, INSIDE);
  if (key === CLOSE_VIEWS.desk["toha-template"]) return pathPose(motionPaths.container, EMPTY);
  return rest;
}

// The paths a visitor's moves take between places: how far along each a pose
// is, and its speed out and back. The container lowers its side from step 12 to
// step 11 on racks that are already lit. Its other steps are the sequence's,
// which cross-fades between them and is not retraced.
const travels = [
  { read: pose => pose.stride, pose: t => pathPose(motionPaths.walk, t), out: 0.5, back: 1 },
  { read: pose => Math.min(1, CONTAINER_STEPS - pose.container.step), pose: t => pathPose(motionPaths.container, CONTAINER_STEPS - t), out: 0.6, back: 1 },
  { read: pose => pose.apart, pose: t => pathPose(motionPaths.manifest, t), out: 0.5, back: 1 },
];

// Only the requested destination survives an interruption. Retracing to the
// common rest pose is faster than opening, separating or striding out.
export function motionPlayer() {
  let active, value = 0;
  function advance(desired, seconds, instant = false) {
    const next = travels.find(path => path.read(desired) > 0);
    if (instant) {
      active = next;
      value = next ? next.read(desired) : 0;
    } else {
      if (active && active !== next) {
        const elapsed = Math.min(seconds, value / active.back);
        value = Math.max(0, value - elapsed * active.back);
        seconds -= elapsed;
        if (value < 1e-9) { value = 0; active = undefined; }
      }
      if (!active) active = next;
      if (active && active === next) {
        const delta = active.read(desired) - value;
        value += Math.sign(delta) * Math.min(Math.abs(delta), seconds * (delta < 0 ? active.back : active.out));
      }
    }
    return active ? active.pose(value) : rest;
  }
  /** Go on from a pose something else has drawn. */
  advance.from = pose => { advance(pose, 0, true); };
  return advance;
}
