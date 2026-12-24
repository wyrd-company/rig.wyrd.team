import { Box3, Ray, Triangle, Vector3 } from "three";
import { centreline, fullSag, hangs, lead, radius, steep, straightLead } from "../../src/scene/wires/span.js";
import { surfaceIntervals } from "./clearance-distance.js";
import { meshHits, socketCasting } from "./clearance.js";

const clearance = radius + 0.02;
const resting = 0.05, lifted = 0.07;

// Resolve a named casting by its owner's paint order, including hidden
// children but excluding other bodies mounted on the same frame.
export function wireSpans(model, ready) {
  const paint = new Map(), spans = new Map();
  model.world.traverse(node => {
    if (!node.isMesh) return;
    let parent = node;
    while (!model.motion.has(parent)) parent = parent.parent;
    const owner = model.motion.get(parent);
    if (!paint.has(owner)) paint.set(owner, []);
    paint.get(owner).push(node);
  });
  function casting(key) {
    const [slug, index] = key.split("#");
    const node = paint.get(model.instances.get(slug)?.[0])?.[index];
    if (!node) throw Error("Unknown wire casting " + key);
    return node;
  }
  for (const [wire, route] of ready) for (const [i, run] of route.cables.entries()) {
    const pins = run.map((wp, index) => {
      const key = (wp.at ?? wp.open) + "." + wp.fitting;
      const names = wp.offset ? [] : route.hosts?.[key] ?? [];
      return {
        key, names, hosts: names.map(casting), witnessed: new Set(),
        carrier: wp.carrier && casting(wp.carrier),
        light: (index === 0 || index === run.length - 1) && straightLead(wp) > lead,
        deck: !wp.offset && key === "group-agent-sessions.out" && casting("group-agent-sessions#2"),
      };
    });
    for (let j = 1; j < run.length; j++) {
      const name = `${wire} cable ${i + 1} segment ${j}`;
      const from = run[j - 1];
      if (from.sag != null && !(from.sag >= 0 && from.sag <= fullSag)) throw Error(name + " has invalid sag");
      spans.set(name, { from, to: run[j], start: pins[j - 1], end: pins[j], previous: pins[j - 2]?.carrier });
    }
  }
  return spans;
}

// Keep a witness across the entire sweep. A neighbour may move away for
// part of the opening, but a name that never qualifies is a route error.
export function verifyWireHosts(spans) {
  for (const [name, { start, end }] of spans) for (const pin of [start, end]) {
    for (const [index, node] of pin.hosts.entries()) {
      if (!pin.witnessed.has(node))
        throw Error(name + ": " + pin.names[index] + " never within 0.08 m of " + pin.key);
    }
  }
}

// Only walking joints can rotate both pins relative to gravity.
// A rigid translation preserves even a hanging cable's clearance.
export function sharedMotion(g, m, coordinate) {
  if (g.a.group !== m.group || g.b.group !== m.group) return false;
  if (!g.cable || coordinate !== "stride" || typeof m.group === "symbol") return true;
  // A short span between two pins on the same limb stays straight under
  // every rotation. Longer free spans may change slope or direction of sag.
  return Boolean(g.cable.start.carrier) || g.cable.from.sag === 0 ||
    g.a.base.position.distanceTo(g.b.base.position) <= 2;
}

// Broad phase encloses both the chord and every possible hanging sample.
export function wireReach(a, b, drift) {
  return clearance + drift + fullSag * (a.distanceTo(b) + 2 * drift);
}

function restsOn(m, a, b, drift) {
  const d = b.clone().sub(a), length = d.length();
  const high = lifted - drift;
  if (high < resting || !length) return false;
  const ranges = surfaceIntervals(m.mesh, a, b, d.normalize(), [], high, high);
  let covered = 0;
  for (const [start, end] of ranges.sort((x, y) => x[0] - y[0])) {
    if (start > covered) break;
    covered = Math.max(covered, end);
  }
  return covered >= length;
}

function clear(m, a, b, distance) {
  return !meshHits([m], { position: a }, { position: b }, null, [null, null], [], distance).length;
}

// A moving neighbour can cross exactly 8 cm from the pin. In a cell
// straddling that threshold, the lead may only borrow the pin's clearance
// if every reachable triangle is getting farther away along the lead.
// For the nearest points p and q to the origin on the current and moved
// triangles, the projection inequalities give
// |p-q|² <= drift * (|p| + |q|), with |q| <= |p| + drift.
// The rest of the cable must still clear the expanded margin.
function recedes(m, pin, other, drift) {
  if (!m.topology || m.topology.cap) return false;
  const axis = other.clone().sub(pin), length = axis.length();
  if (length <= lead + 2 * drift) return false;
  axis.normalize();
  const tip = pin.clone().addScaledVector(axis, lead);
  const turn = 2 * drift / (length - 2 * drift);
  const high = clearance + drift + lead * turn;
  const zero = new Vector3(), nearest = new Vector3();
  let away = true, reachable = false;
  surfaceIntervals(m.mesh, pin, tip, axis, [], high, high, ([lo, hi], _, vertices) => {
    if (hi < 0 || lo > lead) return;
    reachable = true;
    new Triangle(...vertices).closestPointToPoint(zero, nearest);
    const d = nearest.length();
    if (!(-nearest.dot(axis) > d * turn + Math.sqrt(drift * (2 * d + drift)))) away = false;
  });
  return reachable && away;
}

function pinGap(m, pin, other) {
  const zero = new Vector3(), nearest = new Vector3();
  let gap = Infinity;
  const axis = other.clone().sub(pin).normalize();
  surfaceIntervals(m.mesh, pin, other, axis, [], clearance, clearance, ([lo, hi], _, vertices) => {
    if (lo > 0 || hi < 0) return;
    new Triangle(...vertices).closestPointToPoint(zero, nearest);
    gap = Math.min(gap, nearest.length());
  });
  return gap;
}

function clearsPath(span, m, a, b, seats, drift, hanging, segment) {
  const { start, end, previous, from } = span, node = m.node;
  if (start.carrier === node) {
    if (!restsOn(m, a, b, drift) || !clear(m, a, b, resting + drift)) return false;
    for (const pin of [start, end]) if (pin.hosts.includes(node)) pin.witnessed?.add(node);
    return true;
  }

  const points = centreline(a, b, from, span.to, hanging);
  // The first chord extends through the whole core and its exterior
  // lead. Beyond it every chord must clear the sphere in full.
  if ((start.light && seats[0] === node) || (end.light && seats[1] === node)) {
    if (end.light) points.reverse();
    if (drift || meshHits([m], { position: points[0] }, { position: points[1] },
      null, [node, null], [], clearance).length) return false;
    points.shift();
  }
  const length = a.distanceTo(b);
  // The outlet is recessed into the machine deck. Only a continuous
  // departure through that one casting gets the longer straight entry.
  const recessed = start.deck === node && seats[0] === node;
  if (recessed && (drift || hanging || meshHits([m], { position: a }, { position: b }, null, seats, [], clearance).length))
    return false;
  const entryLength = recessed ? 0.43 : lead;
  // Trim the free span separately for each named obstruction. A socket
  // can never exempt the whole casting along a long cable.
  function entry(i, pin) {
    if (pin.light) return false;
    if (seats[i] === node) {
      pin.witnessed?.add(node);
      return true;
    }
    if (!pin.hosts.includes(node)) return false;
    const [p, q] = i ? [b, a] : [a, b];
    const joint = i ? segment?.b : segment?.a;
    const travel = joint && joint.group === m.group ? 0 : drift;
    const gap = pinGap(m, p, q);
    if (gap < clearance) pin.witnessed?.add(node);
    return gap + travel < clearance || travel > 0 && travel < clearance && recedes(m, p, q, travel);
  }
  const leave = previous === node, arrive = end.carrier === node;
  const trimStart = leave || entry(0, start), trimEnd = arrive || entry(1, end);
  // Each inset point is an endpoint plus 0.3 times the unit direction.
  // The direction changes by at most 2d / minLength. The drop changes
  // by at most 0.04 * 2d. Never certify across a collapsed segment.
  const minLength = length - 2 * drift;
  if (minLength <= 0) return false;
  const inset = Math.max(entryLength, straightLead(from), straightLead(span.to));
  const movement = drift * (1 + 2 * inset / minLength + 2 * fullSag);
  if (leave || arrive) {
    if (!hanging && !clear(m, a, b, resting + movement)) return false;
    if (hanging && leave && !clear(m, a, points[1], resting + movement)) return false;
    if (hanging && arrive && !clear(m, points.at(-2), b, resting + movement)) return false;
  }
  if (hanging) {
    if (trimStart) points.shift();
    if (trimEnd) points.pop();
  } else if (trimStart || trimEnd) {
    if (minLength < entryLength * Number(trimStart) + lead * Number(trimEnd)) return false;
    if (trimStart) points[0] = a.clone().lerp(b, entryLength / length);
    if (trimEnd) points[1] = b.clone().lerp(a, lead / length);
  }
  for (let i = 1; i < points.length; i++)
    if (!clear(m, points[i - 1], points[i], clearance + movement)) return false;
  return true;
}

export function wireProbe(span, m, a, b, seats, stable, drift, segment) {
  const hanging = hangs(a, b, span.from);
  if (drift || seats !== stable) {
    const length = a.distanceTo(b), rise = Math.abs(a.y - b.y);
    // If the interval can cross a classification boundary, certify both
    // shapes or split. Never interpolate between a sag and a straight line.
    const changing = !span.start.carrier && span.from.sag !== 0 &&
      length + 2 * drift > 2 && rise - 2 * drift <= steep * (length + 2 * drift) &&
      (length - 2 * drift <= 2 || rise + 2 * drift > steep * (length - 2 * drift));
    if (clearsPath(span, m, a, b, stable, drift, hanging, segment) &&
        (!changing || clearsPath(span, m, a, b, stable, drift, !hanging, segment))) return "clear";
  }
  if (!clearsPath(span, m, a, b, seats, 0, hanging)) return "hit";
  return drift || seats !== stable ? "refine" : "clear";
}

export function wireHits(span, meshes, a, b) {
  const seats = [socketCasting(meshes, a), socketCasting(meshes, b)];
  const ray = new Ray(a.position, b.position.clone().sub(a.position).normalize());
  const line = new Box3().setFromPoints([a.position, b.position]);
  const box = new Box3(), pad = wireReach(a.position, b.position, 0);
  return meshes.filter(m => {
    box.copy(m.box).expandByScalar(pad);
    return (m.node === span.start.carrier || line.intersectsBox(box) && ray.intersectsBox(box)) &&
      wireProbe(span, m, a.position, b.position, seats, seats, 0) === "hit";
  });
}
