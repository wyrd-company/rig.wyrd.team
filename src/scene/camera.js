import { MathUtils, Vector3 } from "three";
import { fit } from "../rig/frame-fit.ts";

const sizes = { desk: [1920, 1200], phone: [780, 1688] };

function orbit(view, width, height) {
  const target = new Vector3(...view.target);
  const dir = new Vector3(...view.eye).sub(target);
  const distance = dir.length();
  return {
    target,
    distance,
    az: Math.atan2(dir.x, dir.z),
    el: Math.asin(dir.y / distance),
    fov: Math.max(
      view.fov,
      MathUtils.radToDeg(
        2 * Math.atan((view.width * height) / (2 * distance * width)),
      ),
    ),
    focal: view.focal,
    far: view.far ?? 2400,
  };
}

/** A camera that no view names, as an orbit a pose or a blend can use. */
export const viewOrbit = (view, set) => orbit(view, ...sizes[set]);

export const turnArc = MathUtils.degToRad(40);

// Yaw is relative to a named, stationary view. Authors can shorten
// either side in degrees, but cannot widen the desk arc.
export function boundYaw(views, set, path, yaw) {
  if (set !== "desk" || typeof path !== "string" || path === "manifest") return 0;
  const limits = views.get(path)?.desk.turn;
  const side = degrees => degrees == null ? turnArc : MathUtils.clamp(MathUtils.degToRad(degrees), 0, turnArc);
  // The pointer moves left as the camera's azimuth increases.
  return MathUtils.clamp(yaw, -side(limits?.dragRight), side(limits?.dragLeft));
}

export function cameraOrbit(views, set, path, yaw = 0) {
  const [w, h] = sizes[set];
  const read = (name) => {
    if (typeof name !== "string") return { ...name, target: name.target.clone() };
    const view = views.get(name)?.[set];
    if (!view) throw Error("Missing " + set + " camera for " + name);
    return orbit(view, w, h);
  };
  // A view's name, an orbit itself, or a blend from one of those to another.
  const blend = typeof path !== "string" && !path.target;
  const a = read(blend ? path.from : path);
  if (blend) {
    const b = read(path.to),
      t = path.t,
      delta = b.az - a.az;
    a.az += Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
    a.target.lerp(b.target, t);
    for (const key of ["distance", "el", "fov", "far"])
      a[key] = MathUtils.lerp(a[key], b[key], t);
    a.focal = a.focal.map((v, i) => MathUtils.lerp(v, b.focal[i], t));
  }
  a.az += boundYaw(views, set, path, yaw);
  return a;
}

export function placeCamera(camera, views, pose, box) {
  const [w, h] = sizes[pose.set];
  const a = cameraOrbit(views, pose.set, pose.camera, pose.yaw);
  camera.position
    .set(
      Math.sin(a.az) * Math.cos(a.el),
      Math.sin(a.el),
      Math.cos(a.az) * Math.cos(a.el),
    )
    .multiplyScalar(a.distance)
    .add(a.target);
  camera.lookAt(a.target);
  camera.fov = a.fov;
  camera.far = a.far;
  const pic = { width: w, height: h, focal: a.focal };
  const area = fit(pic, box);
  const scale = area.w / w;
  camera.setViewOffset(
    w,
    h,
    -area.x / scale - (a.focal[0] - 0.5) * w,
    -area.y / scale - (a.focal[1] - 0.5) * h,
    box.width / scale,
    box.height / scale,
  );
  camera.updateMatrixWorld(true);
  return a.focal;
}

// The frame width at the subject includes both the authored minimum and
// the field of view. Read it from the orbit so a redirect can start mid-zoom.
export function flightSeconds(a, b, set, pace) {
  if (!a || !b) return pace.longest;
  const [w, h] = sizes[set];
  const width = o => 2 * o.distance * Math.tan(MathUtils.degToRad(o.fov / 2)) * w / h;
  const direction = o => new Vector3().setFromSphericalCoords(1, Math.PI / 2 - o.el, o.az);
  const turn = MathUtils.radToDeg(direction(a).angleTo(direction(b)));
  const metres = a.target.distanceTo(b.target) + Math.abs(width(a) - width(b)) + turn / 3;
  return MathUtils.lerp(pace.shortest, pace.longest, MathUtils.clamp((metres - 5) / 40, 0, 1));
}

export const curves = { flight: [0.65, 0.35], "plate-enter": [0.2, 0], "plate-exit": [0.3, 1], linear: null };

export function ease(curve, time) {
  if (time === 0 || time === 1 || curve === "linear") return time;
  // All three DESIGN curves have y controls 0 and 1. Solve x(u) for
  // clock time before evaluating y(u).
  const [x1, x2] = curves[curve];
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const u = (lo + hi) / 2, v = 1 - u;
    const x = 3 * v * u * (v * x1 + u * x2) + u ** 3;
    if (x < time) lo = u;
    else hi = u;
  }
  const u = (lo + hi) / 2;
  return u * u * (3 - 2 * u);
}

// A retrace plays the same slice of the original curve backwards, even
// for asymmetric easing. A redirect starts a new path at the drawn orbit.
export function startFlight(views, set, camera, goal, pace, previous, yaw = 0) {
  if (previous?.origin === goal) {
    return {
      ...previous, origin: null, goal, arrivalYaw: previous.originYaw, elapsed: 0,
      duration: Math.max(0.4, previous.elapsed),
      start: previous.elapsed / previous.duration, end: 0,
    };
  }
  const from = cameraOrbit(views, set, camera, yaw);
  const to = cameraOrbit(views, set, goal);
  const duration = flightSeconds(camera === "manifest" ? null : from, goal === "manifest" ? null : to, set, pace);
  return {
    origin: typeof camera === "string" ? camera : null, goal, from, to, duration,
    originYaw: boundYaw(views, set, camera, yaw), arrivalYaw: 0,
    elapsed: 0, start: 0, end: 1, curve: pace.curve,
  };
}

export function advanceFlight(flight, dt) {
  flight.elapsed = Math.min(flight.duration, flight.elapsed + dt);
  if (flight.elapsed === flight.duration) return flight.goal;
  const time = MathUtils.lerp(flight.start, flight.end, flight.elapsed / flight.duration);
  return { from: flight.from, to: flight.to, t: ease(flight.curve, time) };
}
