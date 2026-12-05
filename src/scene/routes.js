// The cabin assembly exposes six named fittings. The physical end belongs to
// the part named by the wire's step, so its marker retains that part's ID.
export const cabinPorts = {
  ingress: { step: 5, name: "caddy-door", waypoint: { at: "caddy-door", fitting: "in" } },
  credentials: { step: 4, name: "roots", waypoint: { at: "wyrwood-roots", fitting: "in" } },
  events: { step: 4, name: "roof-dish", waypoint: { at: "trowel-dish", fitting: "in" } },
  "model-exchanges": { step: 1, name: "harness-out", waypoint: { at: "group-agent-sessions", fitting: "out" } },
  telemetry: { step: 3, name: "loose-end", waypoint: { open: "telemetry-loose-end", fitting: "out" } },
  skills: { step: 5, name: "lantern-in", waypoint: { at: "group-agent-sessions", fitting: "in" } },
};

// Spread these aliases into the new-cabin body's fittings. Each location
// comes from its physical part after that part's joints have been posed.
export const cabinFittings = Object.fromEntries(Object.values(cabinPorts).map(({ name, waypoint }) =>
  [name, { at: waypoint.at ?? waypoint.open, fitting: waypoint.fitting }]));

export function stepWaypoint(route, step) {
  const [cable, point] = route.steps[step - 1] ?? [];
  if (!Number.isInteger(cable) || !Number.isInteger(point)) return undefined;
  return route.cables[cable - 1]?.[point - 1];
}

// Both the renderer and the build use this decision. A wire becomes drawable
// as a unit, including its unnumbered bends and its disconnected runs.
export function inspectRoutes(defs, entries) {
  const ready = new Map(), pending = new Map();
  for (const [name, route] of defs.routes) {
    const missing = new Set();
    function requireFitting(slug, fitting, path = new Set()) {
      const entry = entries.get(slug);
      const key = slug + "." + fitting;
      if (!entry) missing.add(slug);
      else if (!Object.hasOwn(entry.body.fittings, fitting)) missing.add(key);
      else {
        const point = entry.body.fittings[fitting];
        if (typeof point.at !== "string") return;
        if (path.has(key)) throw Error("Fitting alias cycle at " + key);
        requireFitting(point.at, point.fitting, new Set([...path, key]));
      }
    }
    for (const wp of route.cables.flat()) {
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
