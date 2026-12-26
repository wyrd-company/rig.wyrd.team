// Motion bounds in world metres per unit of a canonical path.
import { Vector3 } from "three";
import { pathPose, rest } from "../../src/scene/motion-paths.js";
import { location } from "../../src/scene/fittings.js";
import { localFrame, spanProfile } from "./clearance-distance.js";

export function corners(box) {
  const points = [];
  for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y])
    for (const z of [box.min.z, box.max.z]) points.push(new Vector3(x, y, z));
  return points;
}

// poseHostLeg solves a planar triangle in a vertical plane. On the ground a foot
// changes X by 9*smoothstep(s) and Y by 2.4*sin(pi*s) within 0.22 of a cycle, and
// stays for the rest. The hull goes on by 9 a cycle the whole time, and all of
// this is seen from the hull: a planted foot goes back at 9, and one that swings
// goes forward by 9 less than it does on the ground.
const STRIDE = 9, SWING = 0.22, LIFT = 2.4;
// The foot's furthest places behind and ahead of where it stands, from the hull.
// It turns round just after it lifts and just before it lands.
const BEHIND = -7.1, AHEAD = 6.6;
/** The most a foot moves in a cycle, as seen from the hull, at this phase of it. */
const swinging = Math.hypot(STRIDE * 1.5 / SWING - STRIDE, LIFT * Math.PI / SWING);
export const footSpeed = phase => phase % 1 < 1 - SWING ? STRIDE : swinging;

/** Each walking joint, with how fast it moves and turns for each metre its foot goes. */
export function walkingJoints(model) {
  const joints = new Map();
  let index = 0;
  for (const [slug, [leg]] of model.instances) {
    if (leg.part.kind !== "leg") continue;
    const thigh = leg.joints.get("thigh"), shin = leg.joints.get("shin-plate").parent;
    const at = node => node.getWorldPosition(new Vector3());
    const hip = at(thigh), foot = at(leg.joints.get("foot"));
    const delta = foot.clone().sub(hip);
    const knee = at(shin), ankle = foot.clone().add(new Vector3(0, 1.6, 0));
    const upper = hip.distanceTo(knee), lower = knee.distanceTo(ankle);
    const back = delta.x + BEHIND, front = delta.x + AHEAD;
    const xmin = back * front <= 0 ? 0 : Math.min(Math.abs(back), Math.abs(front));
    const xmax = Math.max(Math.abs(back), Math.abs(front));
    const rmin = Math.hypot(xmin, delta.z);
    const dmin = Math.hypot(rmin, delta.y + 1.6 + LIFT);
    const dmax = Math.hypot(xmax, delta.z, delta.y + 1.6);
    if (dmax >= upper + lower - 0.01 || dmin <= Math.abs(upper - lower))
      throw Error(slug + " reaches the IK clamp; recalculate its motion bound");
    // For a foot at speed v, bearing rate <= v/r and elevation rate <= v/d. Each limb adds its
    // cosine-rule angle. Bound |d acos(c)/dd| over the whole reach interval.
    function angularRate(length, other) {
      const k = length * length - other * other;
      const cos = d => (d + k / d) / (2 * length);
      const critical = Math.sqrt(Math.max(0, k));
      const ds = [dmin, dmax];
      if (critical > dmin && critical < dmax) ds.push(critical);
      const sin = Math.sqrt(1 - Math.max(...ds.map(d => cos(d) ** 2)));
      const slope = Math.max(...ds.map(d => Math.abs(1 - k / (d * d)))) / (2 * length);
      return 1 / rmin + 1 / dmin + slope / sin;
    }
    const thighRate = angularRate(upper, lower), shinRate = angularRate(lower, upper);
    const phase = [0, 0.4, 0.72, 0.2, 0.6][index++ % 5] + 1e-10;
    joints.set(thigh, { origin: hip, linear: 0, angular: thighRate, phase });
    joints.set(shin, { origin: knee, linear: upper * thighRate, angular: shinRate, phase });
    joints.set(leg.joints.get("foot"), { origin: foot, linear: 1, angular: 0, phase });
  }
  return joints;
}

// Along apart and the container's steps every fitted span changes its endpoint difference
// vertically in the span parent's frame. Its two end faces rotate together.
// For d=(x,y,z), shortest-arc quaternion q=normalize(-y,x,0,|d|+z).
// Thus angular speed <= 2*|y'|/sqrt(|d|*(|d|+z)).
export function sectionFactor(model, spans, path) {
  function directions() {
    return spans.flatMap(({ slug, name, from, to }) =>
      model.instances.get(slug).map(instance => {
        const mesh = instance.joints.get(name);
        mesh.parent.updateWorldMatrix(true, false);
        const frame = localFrame(mesh.parent.matrixWorld);
        const p = w => frame.point(location(model.instances.get(w.at)[0], w.fitting));
        return { name, d: p(to).sub(p(from)), radius: Math.max(...spanProfile(mesh).map(v => v.length())) };
      }));
  }
  model.pose(rest);
  const initial = directions();
  model.pose(pathPose(path, path.stops.at(-1) === rest.container.step ? path.stops[0] : path.stops.at(-1)));
  let factor = 0;
  for (const [i, { name, d: b }] of directions().entries()) {
    const { d: a, radius } = initial[i];
    if (Math.hypot(a.x - b.x, a.z - b.z) > 1e-7)
      throw Error(name + " needs a lateral span velocity bound");
    if (Math.abs(a.y - b.y) < 1e-8) continue;
    const y = a.y * b.y < 0 ? 0 : Math.min(Math.abs(a.y), Math.abs(b.y));
    const length = Math.hypot(a.x, y, a.z);
    const spin = Math.abs(a.x) < 1e-12 ? 1 / length : 2 / Math.sqrt(length * (length + a.z));
    factor = Math.max(factor, radius * spin);
  }
  return factor;
}

// Nested grids let different pairs share joint evaluations. Round the count
// up so even the fastest relative displacement stays within the margin.
export function intervalCount(width, relativeSpeed, margin) {
  return 2 ** Math.max(0, Math.ceil(Math.log2(width * relativeSpeed / margin)));
}
