import { Box3, DoubleSide, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from "three";
import { wholeBox } from "../../rig/frame-fit.ts";
import { assemble, location } from "../assembly.js";
import { placeCamera } from "../camera.js";
import { scene, standing } from "../index.js";
import { geometryForShot } from "../motion-paths.js";
import { CLOSE_VIEWS } from "./close-views.ts";

// Use the same ownership boundary as the stage's paint and pick batches.
// A carrier's scene graph can contain independently indexed parts.
const pickMaterial = new MeshBasicMaterial({ side: DoubleSide });
function visibleMeshes(model) {
  const owners = new Map();
  function visit(node, owner) {
    if (!node.visible) return;
    owner = model.motion.get(node) ?? owner;
    if (node.isMesh && node.material.opacity !== 0) {
      // Like the pick pass, intersect either side of every painted triangle.
      node.material = pickMaterial;
      owners.set(node, owner);
    }
    for (const child of node.children) visit(child, owner);
  }
  visit(model.world);
  return owners;
}

function projectedBounds(meshes, camera) {
  const bounds = new Box3(), point = new Vector3();
  for (const mesh of meshes) {
    const positions = mesh.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      bounds.expandByPoint(point.project(camera));
    }
  }
  return bounds;
}

function cameraRay(camera, point) {
  const ray = new Raycaster();
  ray.setFromCamera(point, camera);
  const cosine = ray.ray.direction.dot(camera.getWorldDirection(new Vector3()));
  ray.near = camera.near / cosine;
  ray.far = camera.far / cosine;
  return ray;
}

// A rack's landmark has two bodies with the same ID. Its mount fitting
// identifies the plate on the rack; its anchor is on the full-size machine.
function mountedTools(model, rack, owners) {
  const tools = [];
  for (const children of model.instances.values()) for (const child of children) {
    if (child.carrier !== rack) continue;
    const landmark = child.part.kind === "landmark";
    const root = landmark ? child.joints.get(child.body.fittings.mount) : child.frame;
    const meshes = [];
    if (!root) throw Error("Missing mounted geometry for " + child.part.slug);
    root.traverseVisible(node => { if (owners.has(node)) meshes.push(node); });
    tools.push({ slug: child.part.slug, meshes, point: location(child, landmark ? "mount" : undefined) });
  }
  return tools;
}

// A thin fall can cross a plate while missing its centre. Sample the actual
// painted surface of each mounted tool, including the label and hanger.
function checkToolSurface(tool, camera, worldBoxes, owners, rackPaint, failures) {
  if (!tool.meshes.length) throw Error("No visible mounted geometry for " + tool.slug);
  const volume = new Box3().expandByPoint(camera.position);
  for (const mesh of tool.meshes) volume.union(worldBoxes.get(mesh));
  const meshes = [];
  for (const [mesh, box] of worldBoxes) if (volume.intersectsBox(box)) meshes.push(mesh);
  const bounds = projectedBounds(tool.meshes, camera);
  const size = bounds.getSize(new Vector3());
  const samples = 20;
  for (let y = 0; y < samples; y++) for (let x = 0; x < samples; x++) {
    const ray = cameraRay(camera, {
      x: bounds.min.x + size.x * (x + 0.5) / samples,
      y: bounds.min.y + size.y * (y + 0.5) / samples,
    });
    const surface = ray.intersectObjects(tool.meshes, false)[0];
    if (!surface) continue;
    ray.far = surface.distance;
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit && !rackPaint.has(hit.object))
      failures.add(tool.slug + " surface behind " + owners.get(hit.object).part.slug);
  }
  return bounds;
}

export function measureCloseViews(parts) {
  const model = assemble(parts, scene), rows = [];
  for (const [set, table] of Object.entries(CLOSE_VIEWS)) {
    const [width, height] = set === "desk" ? [1920, 1200] : [780, 1688];
    for (const [slug, view] of Object.entries(table)) {
      const instances = model.instances.get(slug);
      if (!instances) {
        rows.push({ set, slug, status: "failed", failures: ["body not registered"] });
        continue;
      }
      const pose = { ...standing, set, camera: view, ...geometryForShot(view) };
      model.pose(pose);
      const camera = new PerspectiveCamera(32, 1, 0.5, 2400);
      placeCamera(camera, scene.views, pose, wholeBox({ width, height }));
      const owners = visibleMeshes(model), meshes = [...owners.keys()];
      // The landmark's plate is checked on its rack by mountedTools.
      // Its own camera frames the hardware, including every nested fitting.
      const plates = new Set();
      for (const instance of instances) {
        if (!instance.joints.has("hardware")) continue;
        const plate = instance.joints.get(instance.body.fittings.mount);
        plate.traverseVisible(node => plates.add(node));
      }
      // Each separately indexed sole belongs to just one of the five legs.
      const subject = meshes.filter(mesh => {
        const owner = owners.get(mesh);
        return (owner.part.slug === slug && !plates.has(mesh)) || (owner.part.slug === "feet" && owner.carrier?.part.slug === slug);
      });
      const bounds = projectedBounds(subject, camera);
      const failures = new Set(), anchors = [];
      if (!subject.length) failures.add("no visible subject geometry");
      function checkAnchor(expected, point) {
        const projected = point.clone().project(camera);
        bounds.expandByPoint(projected);
        const ray = cameraRay(camera, projected);
        ray.far = Math.min(ray.far, camera.position.distanceTo(point));
        const hit = ray.intersectObjects(meshes, false)[0];
        const first = hit && owners.get(hit.object).part.slug;
        if (first && first !== expected) failures.add(expected + " anchor behind " + first);
        return [Math.round((1 + projected.x) * width / 2), Math.round((1 - projected.y) * height / 2), first ?? "clear"];
      }
      for (const instance of instances) {
        anchors.push(checkAnchor(slug, location(instance)));
        if (instance.part.kind !== "rack") continue;
        const tools = mountedTools(model, instance, owners);
        const rackPaint = new Set([...subject, ...tools.flatMap(tool => tool.meshes)]);
        // Only objects in the volume between camera and peg can cover a sample.
        const worldBoxes = new Map(meshes.map(mesh => {
          mesh.geometry.computeBoundingBox();
          return [mesh, mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)];
        }));
        for (const tool of tools) {
          checkAnchor(tool.slug, tool.point);
          bounds.union(checkToolSurface(tool, camera, worldBoxes, owners, rackPaint, failures));
        }
      }
      const left = (1 + bounds.min.x) / 2, top = (1 - bounds.max.y) / 2;
      const right = (1 + bounds.max.x) / 2, bottom = (1 - bounds.min.y) / 2;
      const margin = Math.min(left, top, 1 - right, 1 - bottom);
      if (bounds.min.z < -1 || bounds.max.z > 1) failures.add("outside camera depth");
      if (margin < 0.02) failures.add("less than 2% clearance at the frame edge");
      rows.push({ set, slug, anchors, bounds: [left * width, top * height, right * width, bottom * height].map(Math.round),
        marginPercent: +(margin * 100).toFixed(2), failures: [...failures], status: failures.size ? "failed" : "passed" });
    }
  }
  return rows;
}
