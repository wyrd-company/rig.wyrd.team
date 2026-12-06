import { geometryForShot } from "./motion-paths.js";
import { CABIN, MANIFEST, STOPS } from "../rig/shots.ts";
import { LANDINGS, LEVELS } from "../rig/routes.ts";

// Each landing paints its own mounted figure through the carrier relationship.
// Include the equipment it names that is carried elsewhere on the mast.
const landingFocus = {
  frame: ["kaizen-locker", "lantern-designing"],
  own: ["lantern-task-authoring", "lantern-task-ownership", "lantern-epic-planning", "lantern-epic-orchestration"],
  prove: ["lantern-executing", "lantern-boat", "lantern-public-assets", "lantern-reporting"],
  review: ["plumb-line", "lantern-review", "lantern-standards"],
  merge: ["instruction-pennants", "skills-repository"],
};

export function shotPose(key, camera, set, subject, definitions, partsList) {
  const pose = { camera, set, ...geometryForShot(key) };
  if (key.startsWith("wire-")) {
    const wire = key.slice(5);
    pose.ground = "blueprint";
    pose.focus = definitions.routes.has(wire) ? { wire, step: null } : { parts: [] };
  } else if (key.startsWith("cabin-step-")) {
    pose.focus = { parts: [CABIN, ...Object.keys(partsList).filter(slug => partsList[slug].on === "cabin")] };
  } else if (key === MANIFEST) {
    return pose;
  } else if (subject) {
    pose.focus = { parts: [subject] };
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
