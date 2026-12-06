import { geometryForShot } from "./motion-paths.js";
import { CABIN, MANIFEST, STOPS } from "../rig/shots.ts";
import { LANDINGS, LEVELS } from "../rig/routes.ts";

// Skills share the lantern lines as their physical carrier. A landing lights
// just the skills used at that step, along with the figure mounted on it.
const landingSkills = {
  frame: ["designing"],
  own: ["task-authoring", "task-ownership", "epic-planning", "epic-orchestration"],
  prove: ["executing", "boat", "public-assets", "reporting"],
  review: ["review", "standards"],
  merge: [],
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
      pose.focus = { parts: ["landing-" + landing, ...landingSkills[landing].map(skill => "lantern-" + skill)] };
    }
  }
  return pose;
}
