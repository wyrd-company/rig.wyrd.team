import { missingFitting } from "./fittings.js";

// The workspace container has six named fittings, one for each wire. The
// physical end belongs to the part named by the wire's step, so its marker
// retains that part's ID.
export const cabinPorts = {
  ingress: { step: 5, name: "caddy", waypoint: { at: "caddy-socket", fitting: "in" } },
  credentials: { step: 4, name: "roots", waypoint: { at: "wyrwood-roots", fitting: "in" } },
  events: { step: 4, name: "trowel", waypoint: { at: "trowel-unit", fitting: "in" } },
  "model-exchanges": { step: 1, name: "xolotl", waypoint: { at: "t3-code", fitting: "out" } },
  telemetry: { step: 3, name: "loose-end", waypoint: { open: "telemetry-loose-end", fitting: "out" } },
  skills: { step: 5, name: "skills", waypoint: { at: "skills-unit", fitting: "in" } },
};

// Spread these aliases into the new-cabin body's fittings. Each location
// comes from its physical part after that part's joints have been posed.
export const cabinFittings = Object.fromEntries(Object.values(cabinPorts).map(({ name, waypoint }) =>
  [name, { at: waypoint.at ?? waypoint.open, fitting: waypoint.fitting }]));

// A step is a waypoint on a cable, or, with `reached: "inside"`, a fitting in
// the container that no cable reaches.
export function stepWaypoint(route, step) {
  const at = route.steps[step - 1];
  if (at?.reached === "inside") return { at: at.at, fitting: at.fitting };
  const [cable, point] = Array.isArray(at) ? at : [];
  if (!Number.isInteger(cable) || !Number.isInteger(point)) return undefined;
  return route.cables[cable - 1]?.[point - 1];
}

// Both the renderer and the build use this decision. A wire becomes drawable
// as a unit, including its unnumbered bends and its disconnected runs.
export function inspectRoutes(defs, entries) {
  const ready = new Map(), pending = new Map();
  for (const [name, route] of defs.routes) {
    const missing = new Set();
    function requireFitting(at, fitting) {
      const dependency = missingFitting(entries, { at, fitting });
      if (dependency) missing.add(dependency);
    }
    const inside = route.steps.filter(step => step?.reached === "inside");
    for (const wp of [...route.cables.flat(), ...inside]) {
      if (wp.at) requireFitting(wp.at, wp.fitting);
      else if (!wp.through) {
        const slug = wp.open ?? wp.ground;
        if (entries.has(slug) && wp.fitting) requireFitting(slug, wp.fitting);
        else if (!entries.has(slug) && !defs.points.has(slug)) missing.add(slug);
      }
    }
    for (let step = 1; step <= route.steps.length; step++) {
      const wp = stepWaypoint(route, step);
      if (!wp || !(wp.at || wp.open || wp.ground))
        throw Error(name + "/" + step + " must identify a numbered waypoint on a part or named end");
    }
    if (missing.size) pending.set(name, [...missing]);
    else ready.set(name, route);
  }
  return { ready, pending };
}
