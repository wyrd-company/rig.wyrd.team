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
  };
}

export function placeCamera(camera, views, pose, box) {
  const [w, h] = sizes[pose.set];
  const read = (name) => {
    const view = views.get(name)?.[pose.set];
    if (!view) throw Error("Missing " + pose.set + " camera for " + name);
    return orbit(view, w, h);
  };
  const path = pose.camera;
  const a = read(typeof path === "string" ? path : path.from);
  if (typeof path !== "string") {
    const b = read(path.to),
      t = path.t,
      delta = b.az - a.az;
    a.az += Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
    a.target.lerp(b.target, t);
    for (const key of ["distance", "el", "fov"])
      a[key] = MathUtils.lerp(a[key], b[key], t);
    a.focal = a.focal.map((v, i) => MathUtils.lerp(v, b.focal[i], t));
  }
  a.az += pose.yaw;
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
