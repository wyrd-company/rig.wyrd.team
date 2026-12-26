import { geometryForShot } from "./motion-paths.js";
import { CABIN, MANIFEST, STOPS } from "../rig/shots.ts";
import { LANDINGS, LEVELS } from "../rig/routes.ts";

// Each landing paints its own mounted figure through the carrier relationship.
// Include the equipment it names that is carried elsewhere on the mast.
const landingFocus = {
  frame: ["kaizen-locker", "lantern-designing"],
  own: ["lantern-task-authoring", "lantern-task-ownership", "lantern-epic-planning", "lantern-epic-orchestration"],
  prove: [{ part: "boat", joint: "hardware" }, "lantern-executing", "lantern-boat", "lantern-public-assets", "lantern-reporting"],
  review: ["plumb-line", "lantern-review", "lantern-standards"],
  // The lantern lines hang from the light, and would be painted with it.
  merge: ["instruction-pennants", { part: "skills-repository", joint: "light" }],
};

// Allocate these slots once, even in shots that paint the whole body.
export const focusedJoints = Object.values(landingFocus).flat().filter(part => typeof part !== "string");

// What a cabin carries is drawn once, in the container on the crane's hook.
const inContainer = partsList => Object.keys(partsList).filter(slug => partsList[slug].on === "cabin");

export function shotPose(key, camera, set, subject, definitions, partsList) {
  const pose = { camera, set, ...geometryForShot(key) };
  if (key.startsWith("wire-")) {
    const wire = key.slice(5);
    pose.ground = "blueprint";
    pose.focus = definitions.routes.has(wire) ? { wire, step: null } : { parts: [] };
  } else if (key.startsWith("container-step-")) {
    pose.focus = { parts: [CABIN, ...inContainer(partsList)] };
  } else if (key === MANIFEST) {
    return pose;
  } else if (subject) {
    // The crane is seen with its load, whole.
    pose.focus = { parts: [subject, ...(subject === partsList[CABIN]?.on ? inContainer(partsList) : [])] };
  } else {
    const stop = STOPS.indexOf(key);
    if (stop > 0 && stop <= LEVELS.length) pose.focus = { level: LEVELS[stop - 1] };
    if (stop > LEVELS.length) {
      const landing = LANDINGS[stop - LEVELS.length - 1];
      pose.focus = { parts: ["landing-" + landing, ...landingFocus[landing]] };
    }
  }
  return pose;
}
