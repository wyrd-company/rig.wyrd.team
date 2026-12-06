import { wireCrossings } from "./wire-crossings.js";
import { PerspectiveCamera, Vector2 } from "three";
import { wholeBox } from "../../src/rig/frame-fit.ts";
import { placeCamera } from "../../src/scene/camera.js";

// Leave at least a 30-degree opening between the two screen strokes.
export const maxTurn = 150;

export function visibleTurns(run, camera, width, height) {
  const points = run.map(p => p.clone().applyMatrix4(camera.matrixWorldInverse));
  function pixel(p) {
    const v = p.clone().applyMatrix4(camera.projectionMatrix);
    return new Vector2(width * v.x, height * v.y);
  }
  function clipped(p, vertex) {
    if (p.z <= -camera.near) return p;
    return p.clone().lerp(vertex, (-camera.near - p.z) / (vertex.z - p.z));
  }
  const turns = [];
  for (let i = 1; i < points.length - 1; i++) {
    const vertex = points[i];
    if (vertex.z >= -camera.near || vertex.z < -camera.far) continue;
    const mid = pixel(vertex);
    if (Math.abs(mid.x) > width || Math.abs(mid.y) > height) continue;
    const incoming = mid.clone().sub(pixel(clipped(points[i - 1], vertex)));
    const outgoing = pixel(clipped(points[i + 1], vertex)).sub(mid);
    turns.push({ waypoint: i + 1, degrees: incoming.angleTo(outgoing) * 180 / Math.PI });
  }
  return turns;
}

export function wireFolds(name, runs, views, cables = []) {
  const failures = [];
  for (const [set, width, height] of [["desk", 1280, 800], ["phone", 390, 844]]) {
    const camera = new PerspectiveCamera(32, 1, 0.5, 2400);
    placeCamera(camera, views, { camera: "wire-" + name, set, yaw: 0 }, wholeBox({ width, height }));
    for (const clash of wireCrossings(runs, cables, camera)) failures.push(name + " " + set + " " + clash);
    for (const [index, run] of runs.entries()) {
      for (const { waypoint, degrees } of visibleTurns(run, camera, width, height)) {
        if (degrees > maxTurn) failures.push(`${name} ${set} cable ${index + 1} waypoint ${waypoint} turns ${degrees.toFixed(1)} degrees`);
      }
    }
  }
  return failures;
}

export function worldShape(name, runs, cables) {
  const failures = wireCrossings(runs, cables).map(issue => name + " " + issue);
  for (const [index, run] of runs.entries()) {
    for (let i = 1; i < run.length - 1; i++) {
      const incoming = run[i].clone().sub(run[i - 1]);
      const outgoing = run[i + 1].clone().sub(run[i]);
      const degrees = incoming.angleTo(outgoing) * 180 / Math.PI;
      if (degrees > maxTurn) failures.push(`${name} world cable ${index + 1} waypoint ${i + 1} turns ${degrees.toFixed(1)} degrees`);
    }
  }
  return failures;
}
