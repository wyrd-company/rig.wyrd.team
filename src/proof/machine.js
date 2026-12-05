import * as T from "three";
import { buildRig, poseRig, V } from "./rig.js";
import { prepareBatches } from "./batches.js";
import { makeRenderer } from "./render.js";
import { makeWires } from "./wires.js";
import { places, climb } from "./places.js";

import { anchorFor } from "./frame-parts.js";
import { fix } from "./frame-fit.js";
import { makePartIndex } from "./part-index.js";
import { phoneCameras, closeSubjects } from "./shots.js";

const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp;
const smooth = (t) => t * t * (3 - 2 * t);
function blend(a, b, t) {
  let delta = Math.atan2(Math.sin(b.az - a.az), Math.cos(b.az - a.az));
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    az: a.az + delta * t,
    el: mix(a.el, b.el, t),
    r: mix(a.r, b.r, t),
    fov: mix(a.fov, b.fov, t),
    far: 1 / mix(1 / a.far, 1 / b.far, t),
    cx: mix(a.cx, b.cx, t),
    cy: mix(a.cy, b.cy, t),
  };
}
function pose(key, w, h, set, anchors) {
  let p = places[key];
  const phone = set ? set === "phone" : w <= 700;
  const preset = phone && phoneCameras[key];
  if (preset)
    p = {
      ...p,
      eye: preset[0],
      target: preset[1],
      fov: preset[2],
      width: 0.01,
    };
  if (key.startsWith("light-")) {
    const light = anchors[key.slice(6)]();
    const centre = V(0, 26, 0).lerp(light, 0.48);
    const axis = V(light.z, 0, -light.x)
      .normalize()
      .multiplyScalar(light.length() * 2.5);
    p = {
      target: centre.toArray(),
      eye: centre
        .clone()
        .add(axis)
        .add(V(0, 28, 0))
        .toArray(),
      fov: 55,
      width: 1,
    };
  } else if (closeSubjects[key]) {
    const target = anchors[key](),
      [size, dx, dy, dz] = closeSubjects[key];
    p = {
      target: target.toArray(),
      eye: target
        .clone()
        .add(V(dx, dy, dz))
        .toArray(),
      fov: 32,
      width: size,
    };
  }
  const eye = V(...p.eye),
    target = V(...p.target),
    dir = eye.sub(target),
    r = dir.length();
  const fov = Math.max(
    p.fov,
    (2 * Math.atan((p.width || 35) / ((2 * r * w) / h)) * 180) / Math.PI,
  );
  const sheet = ["manifest", "events", "xolotl"].includes(key);
  return {
    x: target.x,
    y: target.y,
    z: target.z,
    az: Math.atan2(dir.x, dir.z),
    el: Math.asin(dir.y / r),
    r,
    fov,
    far: p.far ?? 2400,
    cx: phone ? 0.5 : (p.cx ?? 0.54),
    cy:
      set === "phone"
        ? 0.5
        : phone
          ? sheet
            ? 0.345
            : key === "ground"
              ? 0.4
              : 0.38
          : (p.cy ?? 0.45),
  };
}
export function machine(canvas, contourInk, load = 1) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: contourInk,
    powerPreference: "high-performance",
  });
  const R = buildRig(new T.Scene());
  poseRig(R);
  const wire = makeWires(R);
  const batches = prepareBatches(R, contourInk, load),
    render = makeRenderer(canvas, batches, renderer, contourInk),
    index = makePartIndex(renderer, render.scene, render.cam, () =>
      wire.drawIndex(renderer, render.cam, batches.index),
    );
  const cam = render.cam,
    layoutCamera = new T.PerspectiveCamera(32, 1, 0.5, 2400);
  let width = 0,
    height = 0,
    want2x = false,
    current,
    drawnCamera,
    blue = 0,
    night = 0,
    explode = 0,
    opening = false,
    separate = 0,
    previousWalk = NaN,
    previousGait = -1,
    previousPhase = NaN;
  const bodyRoots = [...batches.layers];
  function setCamera(camera, t) {
    camera.position.set(
      t.x + t.r * Math.sin(t.az) * Math.cos(t.el),
      t.y + t.r * Math.sin(t.el),
      t.z + t.r * Math.cos(t.az) * Math.cos(t.el),
    );
    camera.lookAt(t.x, t.y, t.z);
    camera.fov = t.fov;
    camera.far = t.far;
    camera.setViewOffset(
      width,
      height,
      -(t.cx - 0.5) * width,
      -(t.cy - 0.5) * height,
      width,
      height,
    );
    camera.updateMatrixWorld(true);
  }
  function placeCabin(t) {
    const definition = smooth(clamp(t / 0.2, 0, 1));
    const provisioning = smooth(clamp((t - 0.2) / 0.2, 0, 1));
    R.define.position.z = mix(2.65, -1.76, definition);
    R.provision.position.y = mix(0.45, 3.82, provisioning);
    for (const [i, plug] of R.rootPlugs.entries())
      plug.position.z = mix(2.15 + i * 0.48, 0, provisioning);
    // Define and provision precede the opening. All pieces slide on one axis.
    for (const [name, g] of Object.entries(R.parts)) {
      if (!name.startsWith("hero:")) continue;
      const id = name.slice(5),
        home = g.userData.home ?? g.userData.base;
      if (!home) continue;
      let when = 0.4;

      if (["s6", "ansible", "chezmoi"].includes(id)) when = 0.55;
      if (["t3", "dagu", "vector", "caddy"].includes(id)) when = 0.76;
      g.position
        .copy(home)
        .addScaledVector(g.userData.ex, smooth(clamp((t - when) / 0.23, 0, 1)));
    }
  }
  function resize(w, h, double, cap) {
    width = w;
    height = h;
    want2x = double;
    current = null;
    const size = render.resize(w, h, double, cap);
    index.resize(size.width, size.height);
    return size;
  }
  function frame({
    key,
    position,
    detail,
    yaw,
    dt,
    reduced,
    travel,
    gait,
    dark,
    focusInstant,
    pulse,
    measure,
    hold,
  }) {
    const p = places[key],
      fraction = clamp(position, 0, climb.length - 1),
      i = Math.floor(fraction);
    const target =
      detail || reduced
        ? pose(key, width, height)
        : blend(
            pose(climb[i], width, height),
            pose(climb[Math.min(i + 1, climb.length - 1)], width, height),
            smooth(fraction - i),
          );
    if (!detail && !reduced && i >= 5 && i < climb.length - 1) {
      const a = pose(climb[i], width, height),
        b = pose(climb[i + 1], width, height);
      target.az =
        a.az +
        ((b.az - a.az + Math.PI * 2) % (Math.PI * 2)) * smooth(fraction - i);
    }
    target.az += yaw;
    // The ground camera watches the arrival from the plain. On the climb it
    // follows the bolted parts, including a machine stopped mid-stride.
    target.x += key === "ground" ? Math.max(0, travel) * 0.7 : travel;
    const camRate =
      reduced || focusInstant ? 1 : 1 - Math.exp(-dt * (detail ? 5.5 : 9.5));
    current = current ? blend(current, target, camRate) : target;
    const k = reduced || focusInstant ? 1 : 1 - Math.exp(-dt * 8);
    const focus = p.focus ?? p.level;
    const e = key === "cabin" ? 1 : 0;
    let cabin = explode;
    if (explode !== e || opening !== Boolean(e)) {
      cabin =
        reduced || hold
          ? e
          : explode +
            Math.sign(e - explode) *
              Math.min(
                Math.abs(e - explode),
                opening === Boolean(e) &&
                  (!e || Math.abs(current.r - target.r) < 1.2)
                  ? dt / 2.3
                  : 0,
                0.085,
              );
      opening = Boolean(e);
    }
    const apart = mix(separate, Number(key === "manifest"), k);
    return drawPose({
      camera: key,
      resolved: current,
      travel,
      gait,
      cabin,
      apart:
        Math.abs(Number(key === "manifest") - apart) < 0.002
          ? Number(key === "manifest")
          : apart,
      ground: key === "events" ? "blueprint" : dark ? "night" : "dusk",
      focus: key === "events" ? { wire: "events" } : { level: focus },
      pulse: null,
      wireDistance: pulse,
      stillWire: reduced,
      ease: k,
      measure,
      detailLevel: detail ? focus : p.level,
    });
  }
  let hasDrawn = false;
  function drawPose(state) {
    const {
      camera,
      set,
      cabin = 0,
      travel = 0,
      stride = 0,
      apart = 0,
      ease = 1,
      yaw = 0,
    } = state;
    const key = typeof camera === "string" ? camera : camera.from;
    const view = (name) => pose(name, width, height, set, R.anchors);
    const level = state.focus?.level;
    const levelIndex =
      { "legs-and-keel": 1, cabins: 2, workbench: 3, rigging: 4 }[level] ??
      places[level]?.level ??
      level;
    const focus = state.focus?.parts
      ? -1
      : Number(levelIndex ?? (state.focus?.wire ? 9 : 0));
    render.focusParts(state.focus?.parts?.map((k) => anchorFor[k] || k));
    blue = mix(blue, Number(state.ground === "blueprint"), ease);
    night = mix(night, Number(state.ground === "night"), ease);
    for (let n = 0; n < 10; n++)
      render.weights[n] = mix(render.weights[n], Number(n === focus), ease);
    const phase = state.gait === undefined ? stride : travel / 9,
      gait = state.gait ?? Number(stride !== 0);
    let changed =
      travel !== previousWalk ||
      gait !== previousGait ||
      phase !== previousPhase;
    if (changed) {
      poseRig(R, { travel, gait, phase });
      previousWalk = travel;
      previousGait = gait;
      previousPhase = phase;
    }
    if (cabin !== explode || !hasDrawn) {
      explode = cabin;
      placeCabin(cabin);
      changed = true;
    }
    if (apart !== separate) {
      separate = apart;
      bodyRoots.forEach((g, j) => (g.position.y = [0, 9, 20, 32][j] * apart));
      changed = true;
    }
    hasDrawn = true;
    if (changed) {
      R.world.updateMatrixWorld(true);
      batches.sync();
      wire.update();
    }
    const target =
      state.resolved ||
      (typeof camera === "string"
        ? view(key)
        : blend(view(camera.from), view(camera.to), camera.t));
    if (!state.resolved) target.az += yaw;
    setCamera(cam, target);
    drawnCamera = target;
    batches.paintedTags.visible = key !== "rack";
    wire.show(
      width,
      height,
      blue,
      state.detailLevel ?? focus,
      state.wireDistance ?? (state.pulse ?? 1) * wire.events.stops.at(-1),
      state.stillWire ?? state.pulse == null,
      state.focus?.wire,
    );
    index.invalidate();
    return {
      ...render.draw(blue, night, wire.scene, state.measure),
      cabinProgress: explode,
    };
  }
  function projected(key, camera = cam) {
    const v = R.anchors[key]?.();
    if (!v) return null;
    v.project(camera);
    return {
      x: ((v.x + 1) * width) / 2,
      y: ((1 - v.y) * height) / 2,
      visible: v.z >= -1 && v.z <= 1,
    };
  }
  function where(key) {
    const p = projected(key);
    if (!p?.visible) return null;
    const body = projected("body:" + key),
      read = body?.visible ? body : p;
    const id = index.at(read.x / width, read.y / height);
    return fix(p.x, p.y, batches.index.contains(key, id), {
      left: 0,
      top: 0,
      right: width,
      bottom: height,
    });
  }
  return {
    frame,
    drawPose,
    get focal() {
      return [drawnCamera.cx, drawnCamera.cy];
    },
    where(key) {
      return where(anchorFor[key] || key);
    },
    sampleIndex(points, frame) {
      // sample submits the index draw before its first asynchronous pixel read.
      const reading = index.sample(points);
      const counts = renderer.info.render;
      frame.passes.index = {
        calls: counts.calls - frame.calls,
        triangles: counts.triangles - frame.triangles,
      };
      frame.calls = counts.calls;
      frame.triangles = counts.triangles;
      return reading;
    },
    async visibility(keys) {
      const points = keys.map((k) => {
        const body = projected("body:" + k);
        return body?.visible ? body : projected(k);
      });
      const ids = await index.sample(
        points.map((p) =>
          p?.visible ? { x: p.x / width, y: p.y / height } : null,
        ),
      );
      return Object.fromEntries(
        keys.map((k, i) => [k, batches.index.contains(k, ids[i])]),
      );
    },
    fixAll() {
      index.readAll();
      return Object.fromEntries(
        Object.entries(anchorFor)
          .map(([slug, key]) => [slug, where(key)])
          .filter(([, v]) => v),
      );
    },
    resize,
    setLoad: batches.setLoad,
    samples: render.samples,
    events: wire.events,
    routeKeys: wire.routeKeys,
    costs: batches.costs,
    gpu: render.gpu,
    layoutView(key) {
      const p = pose(key, width, height);
      p.x += R.body.position.x;
      setCamera(layoutCamera, p);
    },
    project(key, layout = false) {
      return projected(key, layout ? layoutCamera : cam);
    },
    pick(x, y) {
      return batches.index.names[index.at(x / width, y / height)];
    },
    get double() {
      return want2x;
    },
    dispose() {
      index.dispose();
      render.dispose();
      wire.dispose();
      const mats = new Set();
      R.world.traverse((o) => {
        if (o.material) mats.add(o.material);
      });
      for (const m of mats) {
        m.map?.dispose();
        m.gradientMap?.dispose();
        m.dispose();
      }
    },
  };
}
