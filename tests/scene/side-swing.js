// The container's side and its two stays, held clear of what is round them at
// every moment of their swing and not only at the steps. The cases of
// container.solids.js have the same distances at each step.
import { Box3, Matrix4, Quaternion, Vector3 } from "three";
import { cuts } from "../../src/scene/levels/cabins/sequence.js";
import { movers } from "../../src/scene/levels/cabins/motion.js";
import { motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { certifyInterval } from "./certify-interval.js";
import { obstacles } from "./clearance.js";
import { apart } from "./solid-geometry.js";

const CONTAINER = "new-cabin", STRIP = "group-connection-strip";
const on = (owner, slug) => {
  for (let at = owner; at; at = at.carrier ?? null) if (at.part.slug === slug) return true;
  return false;
};

/** `beside` is the least distance to the strip and what is on it, and `round`
 * the least to every part that is not the container's. Both in metres. `only`
 * is a test for the parts to look at, by slug. */
export function sideSwing(model, { beside = 0.02, round = 1, only = () => true } = {}) {
  const [cabin] = model.instances.get(CONTAINER), [strip] = model.instances.get(STRIP);
  const swings = movers(cabin).map(([name, speed]) => ({ node: cabin.joints.get(name), speed }));
  const speed = t => Math.max(...swings.map(s => s.speed(t)));
  const outer = new Map();   // what else moves on its own, and how fast
  for (const copies of model.instances.values()) for (const it of copies)
    if (it !== cabin) for (const [name, rate] of movers(it)) outer.set(it, [...(outer.get(it) ?? []), rate]);
  const ownSpeed = (owner, t) => (outer.get(owner) ?? []).reduce((n, rate) => Math.max(n, rate(t)), 0);

  let at, moving, others;
  function pose(t) {
    if (at === t) return;
    at = t;
    model.pose(pathPose(motionPaths.container, t));
    moving = [];
    others = new Map();
    for (const item of obstacles(model)) {
      let swung = false;
      for (let node = item.node; node; node = node.parent) if (swings.some(s => s.node === node)) swung = true;
      const { owner } = item;
      if (swung) moving.push(item);
      // What is fixed to the strip counts with it. The rest of the container
      // holds the side, or is behind it.
      else if (owner === strip || owner.body.fixedTo === STRIP || ["caddy-socket", "sshd"].includes(owner.part.slug) || on(owner, "identity-keys")) add("beside", item);
      else if (owner !== cabin && !on(owner, CONTAINER) && !on(owner, STRIP) && owner.body.fixedTo !== CONTAINER && !inside(owner)) add("round", item);
    }
  }
  const inside = owner => {
    for (let it = owner; it; it = it.carrier) if (it.part.slug === "devcontainer-frame" || it.body.fixedTo === "devcontainer-frame" || it.part.slug === "toha-template") return true;
    return false;
  };
  function add(kind, item) {
    if (!only(item.owner.part.slug)) return;
    const key = kind + " " + item.owner.part.slug;
    if (!others.has(key)) others.set(key, []);
    others.get(key).push(item);
  }

  // The hinge and the stays' ends lie along the container. As long as each
  // joint only turns about that line and slides across it, no point of the side
  // moves along it, and a gap along it is the same at every moment. The bodies
  // set those turns and slides alone, and each stretch is checked for it.
  const toCabin = new Matrix4(), local = new Matrix4(), place = new Vector3(), turn = new Quaternion(), size = new Vector3();
  const along = new Map();
  function keepsAlong() {
    toCabin.copy(cabin.frame.matrixWorld).invert();
    for (const { node } of swings) {
      local.multiplyMatrices(toCabin, node.matrixWorld).decompose(place, turn, size);
      if (!along.has(node)) along.set(node, place.x);
      if (Math.abs(turn.y) > 1e-9 || Math.abs(turn.z) > 1e-9 || Math.abs(place.x - along.get(node)) > 1e-9) return false;
    }
    return true;
  }
  const p = new Vector3();
  function extent(items) {
    toCabin.copy(cabin.frame.matrixWorld).invert();
    const box = new Box3();
    for (const { mesh } of items) {
      const points = mesh.geometry.attributes.position;
      for (let i = 0; i < points.count; i++) box.expandByPoint(p.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld).applyMatrix4(toCabin));
    }
    return box;
  }

  const failures = [], checked = new Set(), byGap = new Set();
  const [first, last] = [motionPaths.container.stops[0], motionPaths.container.stops.at(-1)];
  const knots = [...new Set([first, ...cuts, last])].filter(t => t >= first && t <= last).sort((a, b) => a - b);
  for (let k = 1; k < knots.length; k++) {
    const left = knots[k - 1], right = knots[k], middle = (left + right) / 2;
    if (right - left < 1e-12) continue;
    // Visibility changes only at a knot, so the middle has what this stretch has.
    pose(middle);
    const swinging = speed(middle), turns = keepsAlong(), side = extent(moving), names = [...others.keys()];
    for (const name of names) {
      const items = others.get(name), kind = name.startsWith("beside") ? beside : round;
      const still = items.every(({ owner }) => !ownSpeed(owner, middle));
      checked.add(name);
      if (turns && still) {
        const there = extent(items);
        if (Math.max(side.min.x - there.max.x, there.min.x - side.max.x) >= kind) { byGap.add(name); pose(middle); continue; }
      }
      const rate = swinging + Math.max(...items.map(({ owner }) => ownSpeed(owner, middle)));
      const found = certifyInterval(left, right, rate, (t, drift) => {
        pose(t);
        const b = others.get(name);
        if (!b || !apart(moving, b, kind + drift)) return "clear";
        return !drift || apart(moving, b, kind) ? "hit" : "refine";
      });
      if (found) failures.push({ name, ...found });
      pose(middle);
    }
  }
  return { failures, checked: [...checked], byGap: [...byGap] };
}
