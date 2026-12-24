import * as T from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { colors } from "../proof/tokens.js";
import { inspectRoutes, stepWaypoint } from "./routes.js";
import { location, shown } from "./assembly.js";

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
    });
    const cables = route.cables.map((waypoints) => {
      const geometry = new LineGeometry();
      geometry.setPositions(new Float32Array(waypoints.length * 3));
      const line = new Line2(geometry, material);
      scene.add(line);
      return { line, waypoints };
    });
    const pulse = new T.Mesh(
      bead,
      new T.MeshBasicMaterial({
        color: colors["rig-window"],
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
      // No cable reaches a step inside the container, so nothing leads from it.
      const [run, point] = Array.isArray(route.steps[n]) ? route.steps[n] : [];
      const path = run ? route.cables[run - 1] : [];
      const toward = point === path.length ? path.slice(0, -1).reverse() : path.slice(point);
      const step = {
        projectRoute(camera) {
          const projected = [];
          for (const waypoint of toward) {
            const p = resolve(waypoint).project(camera);
            if (p.z < -1 || p.z > 1) break;
            projected.push([(1 + p.x) / 2, (1 - p.y) / 2]);
          }
          return projected;
        },
        marker,
        index,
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
    runs.push({ cables, ends, name, pulse, arrivals });
  }

  function draw(pose, camera, height) {
    for (const { cables, ends, name, pulse, arrivals } of runs) {
      const active = pose.focus?.wire === name;
      const paths = [];
      for (const { line, waypoints } of cables) {
        const points = waypoints.map(resolve);
        const { instanceStart, instanceEnd } = line.geometry.attributes;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i];
          instanceStart.setXYZ(i - 1, a.x, a.y, a.z);
          instanceEnd.setXYZ(i - 1, b.x, b.y, b.z);
        }
        instanceStart.data.needsUpdate = true;
        line.visible = waypoints.every(drawn);
        line.geometry.computeBoundingBox();
        line.geometry.computeBoundingSphere();
        line.material.linewidth = active ? 6 : 1;
        line.material.depthTest = !active;
        line.material.transparent = !active;
        line.material.opacity = active ? 1 : 0.32;
        paths.push(new T.CurvePath());
        for (let i = 1; i < points.length; i++)
          paths.at(-1).add(new T.LineCurve3(points[i - 1], points[i]));
      }
      for (const [i, end] of ends.entries()) {
        end.marker.visible = end.index.visible = active && drawn(end.wp);
        end.marker.position.copy(resolve(end.wp));
        end.index.position.copy(end.marker.position);
        const z = -end.marker.position
          .clone()
          .applyMatrix4(camera.matrixWorldInverse).z;
        const radius = Math.max(
          0.08,
          ((pose.focus?.step === i + 1 ? 6 : 4) *
            2 *
            z *
            (1 / camera.projectionMatrix.elements[5])) /
            height,
        );
        end.marker.scale.setScalar(radius);
        end.index.scale.copy(end.marker.scale);
      }
      pulse.visible = active && pose.pulse != null;
      // Where a run ends and the next starts inside, that end lights as the
      // pulse gets there. With no pulse in the picture the whole route is lit.
      const total = paths.reduce((n, path) => n + path.getLength(), 0);
      for (const { mesh, wp, run } of arrivals) {
        const start = paths.slice(0, run).reduce((n, path) => n + path.getLength(), 0) / total;
        mesh.visible = active && drawn(wp) && (pose.pulse == null || pose.pulse >= start - 1e-6);
        mesh.position.copy(resolve(wp));
      }
      if (pulse.visible) {
        let distance =
          T.MathUtils.clamp(pose.pulse, 0, 1) *
          total;
        for (const path of paths) {
          if (distance <= path.getLength() || path === paths.at(-1)) {
            pulse.position.copy(
              path.getPoint(Math.min(1, distance / path.getLength())),
            );
            break;
          }
          distance -= path.getLength();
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
          if (o.geometry && o.geometry !== bead) o.geometry.dispose();
        });
      for (const m of materials) m.dispose();
      bead.dispose();
    },
  };
}
