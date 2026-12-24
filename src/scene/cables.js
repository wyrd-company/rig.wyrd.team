import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { colors } from "../proof/tokens.js";
import { inspectRoutes, stepWaypoint } from "./routes.js";
import { location, shown } from "./assembly.js";
import { defaultBodies } from "./defaults.js";
import { centreline, divisions } from "./wires/span.js";
import { makeTrace } from "./wires/trace.js";

// Clip the centreline before projecting it, including spans that go behind the eye.
function visibleSpan(a, b, planes) {
  let from = 0, to = 1;
  for (const plane of planes) {
    const x = plane.distanceToPoint(a), y = plane.distanceToPoint(b);
    if (x < 0 && y < 0) return;
    if (x < 0) from = Math.max(from, x / (x - y));
    if (y < 0) to = Math.min(to, x / (x - y));
    if (from >= to) return;
  }
  return [from, to];
}

// The pose keeps its place by distance along the whole cable, even when
// a new picture changes which stretches the clock skips over.
export function pulseClock(paths, length, camera, position = 0) {
  const projection = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const { planes } = new T.Frustum().setFromProjectionMatrix(projection);
  // The camera's view offset crops the authored frame to the actual canvas.
  const aspect = camera.projectionMatrix.elements[5] / camera.projectionMatrix.elements[0];
  const spans = [];
  let elapsed = 0;
  for (const { points, start } of paths) {
    let metres = start, widths = 0;
    const run = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], distance = a.distanceTo(b);
      const visible = visibleSpan(a, b, planes);
      if (visible) {
        const [p, q] = visible.map(t => new T.Vector4().copy(a.clone().lerp(b, t)).applyMatrix4(projection));
        const size = Math.hypot(q.x / q.w - p.x / p.w, (q.y / q.w - p.y / p.w) / aspect) / 2;
        const [from, to] = visible.map(t => (metres + t * distance) / length);
        if (size > 0) run.push({ from, to, size, w0: p.w, w1: q.w });
        widths += size;
      }
      metres += distance;
    }
    if (!widths) continue;
    const duration = Math.max(0.6, widths / 0.7);
    for (const span of run) {
      if (span.to <= position) continue;
      const seconds = duration * span.size / widths;
      // Measure the whole run before trimming it. Convert the distance
      // already covered in this span to its share of the new picture time.
      if (span.from < position) {
        const t = (position - span.from) / (span.to - span.from);
        elapsed = -seconds * t * span.w1 / ((1 - t) * span.w0 + t * span.w1);
      }
      spans.push({ ...span, start: elapsed, end: elapsed + seconds });
      elapsed += seconds;
    }
  }
  return seconds => {
    for (const { from, to, w0, w1, start, end } of spans) {
      if (seconds < end) {
        const t = (seconds - start) / (end - start);
        // Invert perspective so equal time steps cover equal picture distances.
        return T.MathUtils.lerp(from, to, t * w0 / ((1 - t) * w1 + t * w0));
      }
    }
    return 1;
  };
}

export function makeCables(model, defs) {
  const scene = new T.Scene(),
    pins = new T.Scene(),
    steps = new Map(),
    runs = [];
  const bead = new T.SphereGeometry(1, 10, 6);
  function resolve(wp) {
    if (wp.at) {
      const instance = model.instances.get(wp.at)?.[0];
      if (!instance) throw Error("Missing cable endpoint " + wp.at);
      return location(instance, wp.fitting, wp.offset);
    }
    const name = wp.open ?? wp.ground;
    if (model.instances.has(name))
      return location(model.instances.get(name)[0], wp.fitting);
    const point = wp.through ?? defs.points.get(name);
    if (!point) throw Error("Missing named point " + (wp.open ?? wp.ground));
    return point.isVector3 ? point.clone() : new T.Vector3(...point);
  }
  // A run ends at a rack or a root only while that is in its place.
  const drawn = wp => {
    const name = wp.at ?? wp.open, instance = name && model.instances.get(name)?.[0];
    return !instance || shown(instance, wp.fitting);
  };
  const { ready } = inspectRoutes(defs, model.entries);
  for (const [name, route] of ready) {
    const color = new T.Color(colors["wire-" + name]);
    const material = new LineMaterial({
      color,
      toneMapped: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.32,
    });
    const trace = makeTrace(scene, color, route);
    const cables = route.cables.map((waypoints) => {
      // Placeholder housings only have straight preview links.
      const preview = waypoints.some(wp => {
        const entry = model.entries.get(wp.at ?? wp.open);
        return entry && entry.body === defaultBodies[entry.part.kind];
      });
      const geometry = new LineGeometry();
      const capacity = (waypoints.length - 1) * (divisions + 2);
      geometry.setPositions(new Float32Array((capacity + 1) * 3));
      const line = new Line2(geometry, material);
      line.frustumCulled = false;
      scene.add(line);
      return { line, waypoints, preview };
    });
    const pulse = new T.Mesh(
      bead,
      new T.MeshBasicMaterial({
        color: colors["rig-window"],
        transparent: true,
        depthTest: false,
      }),
    );
    pulse.renderOrder = 2;
    scene.add(pulse);
    const ends = route.steps.map((_, n) => {
      const wp = stepWaypoint(route, n + 1),
        id = model.ids.get(wp.at ?? wp.open ?? wp.ground);
      if (!id)
        throw Error("A wire step must stand at a named point or part: " + name);
      const paint = new T.MeshBasicMaterial({
        transparent: true,
        color,
        depthTest: false,
        toneMapped: false,
      });
      const marker = new T.Mesh(bead, paint);
      const index = new T.Mesh(
        bead,
        new T.RawShaderMaterial({
          uniforms: {
            id: {
              value: new T.Vector3(
                (id % 256) / 255,
                Math.floor(id / 256) / 255,
                0,
              ),
            },
          },
          vertexShader:
            "attribute vec3 position; uniform mat4 projectionMatrix, modelViewMatrix; void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader:
            "precision highp float; uniform vec3 id; void main(){gl_FragColor=vec4(id,1.);}",
          depthTest: false,
        }),
      );
      marker.renderOrder = 1;
      scene.add(marker);
      pins.add(index);
      const [run, point] = Array.isArray(route.steps[n]) ? route.steps[n] : [];
      const cable = cables[run - 1];
      const step = {
        projectRoute(camera) {
          const projected = [];
          if (!cable || !cable.waypoints.every(drawn)) return projected;
          const pin = cable.pins[point - 1];
          const delta = point === cable.pins.length ? -1 : 1;
          for (let i = pin + delta; cable.points[i]; i += delta) {
            const p = cable.points[i].clone().project(camera);
            if (p.z < -1 || p.z > 1) break;
            projected.push([(1 + p.x) / 2, (1 - p.y) / 2]);
          }
          return projected;
        },
        marker,
        arrival: route.steps[n].reached === "inside",
        index,
        screen: new T.Vector2(),
        wp,
        slug: wp.at ?? wp.open ?? wp.ground,
        name,
        id,
      };
      steps.set(name + "/" + (n + 1), step);
      return step;
    });
    const inside = route.steps.filter(step => step.reached === "inside");
    const arrivals = [
      ...route.cables.flatMap(([wp], run) => wp.lights ? [{ wp, run }] : []),
      ...inside.map(wp => ({ wp, run: route.cables.length })),
    ].map(arrival => {
      const mesh = new T.Mesh(bead, new T.MeshBasicMaterial({ color, toneMapped: false }));
      mesh.scale.setScalar(0.13);
      scene.add(mesh);
      return { ...arrival, mesh };
    });
    runs.push({ cables, ends, name, pulse, arrivals, trace });
  }

  function draw(pose, camera, height, still = false, measurePulse) {
    for (const { cables, ends, name, pulse, arrivals, trace } of runs) {
      const active = pose.focus?.wire === name;
      let length = 0;
      const paths = [];
      for (const cable of cables) {
        const { line, waypoints, preview } = cable;
        cable.start = length;
        line.visible = false;
        if (!waypoints.every(drawn)) continue;
        paths.push(cable);
        const knots = waypoints.map(resolve);
        const points = [knots[0]], pins = [0];
        for (let i = 1; i < knots.length; ++i) {
          if (preview) points.push(knots[i]);
          else points.push(...centreline(knots[i - 1], knots[i], waypoints[i - 1], waypoints[i]).slice(1));
          pins.push(points.length - 1);
        }
        Object.assign(cable, { points, pins });
        line.visible = !active;
        if (active) {
          for (let i = 1; i < points.length; ++i) length += points[i - 1].distanceTo(points[i]);
          continue;
        }
        const { instanceStart, instanceEnd } = line.geometry.attributes;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i];
          instanceStart.setXYZ(i - 1, a.x, a.y, a.z);
          instanceEnd.setXYZ(i - 1, b.x, b.y, b.z);
        }
        instanceStart.data.needsUpdate = true;
        line.geometry.instanceCount = points.length - 1;
      }
      const progress = active && measurePulse
        ? measurePulse(pulseClock(paths, length, camera, pose.pulse)) : pose.pulse;
      trace(active, paths, resolve, height, still);
      for (const [i, end] of ends.entries()) {
        end.marker.visible = end.index.visible = active && drawn(end.wp);
        // The Skills step marker occupies the lantern itself. Leave it
        // unlit until the pulse has reached the bench.
        if (end.arrival) end.marker.material.color.set(progress != null && progress < 1
          ? colors["blueprint-window"] : colors["wire-" + name]);
        end.marker.position.copy(resolve(end.wp));
        end.index.position.copy(end.marker.position);
        const p = end.marker.position.clone().applyMatrix4(camera.matrixWorldInverse);
        const metres = -2 * p.z / (height * camera.projectionMatrix.elements[5]);
        const radius = Math.max(0.08, (pose.focus?.step === i + 1 ? 6 : 4) * metres);
        end.marker.scale.setScalar(radius);
        end.index.scale.copy(end.marker.scale);
        end.screen.set(p.x / metres, p.y / metres);
        end.metres = metres;
      }
      // The two root and keypad pins project less than four pixels apart
      // on a phone. Keep both markers full size, but stop either index disc
      // from claiming its neighbour's centre in the 3 × 3 picking sample.
      if (active) for (const end of ends) {
        if (!end.index.visible || end.metres <= 0) continue;
        for (const other of ends) {
          if (end === other || !other.index.visible || other.metres <= 0) continue;
          const gap = end.screen.distanceTo(other.screen);
          const pixels = Math.max(1.75, gap - 1.25);
          end.index.scale.setScalar(Math.min(end.index.scale.x, pixels * end.metres));
        }
      }
      // A handoff leaves the lamp lit. Other runs, including Telemetry's
      // loose plug, keep the pulse at their last fitting.
      pulse.visible = active && length > 0 && progress != null && (!arrivals.length || progress < 1);
      // Where a run ends and the next starts inside, that end lights as the
      // pulse gets there. With no pulse in the picture the whole route is lit.
      for (const { mesh, wp, run } of arrivals) {
        const start = run === cables.length ? 1 : cables[run].start / length;
        mesh.visible = active && drawn(wp) && (progress == null || progress >= start - 1e-6);
        mesh.position.copy(resolve(wp));
      }
      if (pulse.visible) {
        let distance = T.MathUtils.clamp(progress, 0, 1) * length;
        pulse.position.copy(paths.at(-1).points.at(-1));
        follow: for (const { points } of paths) {
          for (let i = 1; i < points.length; ++i) {
            const a = points[i - 1], b = points[i], span = a.distanceTo(b);
            if (span && distance < span) {
              pulse.position.copy(a).lerp(b, distance / span);
              break follow;
            }
            distance -= span;
          }
        }
        pulse.scale.setScalar(0.4);
      }
    }
  }
  return {
    ready,
    scene,
    pins,
    steps,
    draw,
    dispose() {
      const materials = new Set();
      for (const s of [scene, pins])
        s.traverse((o) => {
          if (o.material) materials.add(o.material);
          if (o.isInstancedMesh) o.dispose();
          if (o.geometry && o.geometry !== bead) o.geometry.dispose();
        });
      for (const m of materials) m.dispose();
      bead.dispose();
    },
  };
}
