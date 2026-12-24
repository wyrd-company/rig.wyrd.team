// The scene as the frame renderer draws it, assembled without a browser.
import { Matrix4 } from "three";
import { assemble } from "../../../src/scene/assembly.js";
import { makeBatches } from "../../../src/scene/batches.js";
import { sceneDefinitions } from "../../../src/scene/discover.node.js";
import { readSceneParts } from "../../../src/scene/parts.node.js";
import { shotPose } from "../../../src/scene/shot-pose.js";
import { stepWaypoint } from "../../../src/scene/routes.js";
import { CLOSE_VIEWS, shotKeys } from "../../../src/rig/shots.ts";
import { curves, solid } from "./solids.js";

const standing = { yaw: 0, focus: null, ground: "dusk", container: { step: 12 }, pulse: null, apart: 0, stride: 0 };

// Bodies draw their lettering on a canvas. This needs the meshes and not the pixels.
function withoutPixels(use) {
  if ("document" in globalThis) return use();
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  try { return use(); } finally { delete globalThis.document; }
}

export async function readScene(parts = readSceneParts(), definitions) {
  definitions ??= await sceneDefinitions();
  return withoutPixels(() => {
    const model = assemble(parts, definitions);
    const list = bodies(model), last = list.at(-1);
    return { parts, definitions, model, batches: makeBatches(model), bodies: list, faces: last.firstFace + last.faces.length };
  });
}

/** Every mesh the renderer draws, with the copy of the part it belongs to. The
 * renderer batches the meshes of each moving root, so a body knows its batch. */
function bodies(model) {
  const roots = new Map();
  (function collect(node, root) {
    if (model.motion.has(node)) root = node;
    if (!node.visible) return;
    if (root && node.isMesh && node.material.opacity !== 0) {
      if (!roots.has(root)) roots.set(root, []);
      roots.get(root).push(node);
    }
    for (const child of node.children) collect(child, root);
  })(model.world, null);
  const list = [];
  let faces = 0;
  for (const [batch, [root, meshes]] of [...roots].entries()) for (const mesh of meshes) {
    const { geometry, material, userData } = mesh;
    const shape = solid(geometry, new Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld));
    const instance = model.motion.get(root);
    list.push({
      ...shape, batch, root, mesh, instance, slug: instance.part.slug, firstFace: faces,
      count: (geometry.index?.count ?? geometry.attributes.position.count) / 3,
      paint: material.color.getHex(),
      lit: !!material.isMeshBasicMaterial,
      // What the renderer gives no ink of its own: letters, seams, wear and lamps.
      inked: !material.isMeshBasicMaterial && !userData.plate && !root.userData.plate,
      // Words and marks are the shapes cut flat from an outline.
      lettering: geometry.type === "ShapeGeometry",
      curves: curves(shape),
    });
    faces += shape.faces.length;
  }
  return list;
}

/** The held views of a frame set, by the keys the accepted frames have. */
export function* views({ definitions, parts, model, batches }, set) {
  const subjects = new Map(Object.entries(CLOSE_VIEWS[set]).map(([part, key]) => [key, part]));
  for (const key of shotKeys(set)) {
    const camera = definitions.views.has(key) ? key : key.replace(/^wire-/, "");
    if (!definitions.views.get(camera)?.[set]) throw Error(`No ${set} camera for ${key}`);
    const pose = { ...standing, ...shotPose(key, camera, set, subjects.get(key), definitions, parts) };
    yield { key, pose, painted: painted(pose.focus, { definitions, model, batches }) };
  }
}

/** Whether a batch is painted under a focus, as the stage reads it. */
function painted(focus, { definitions, model, batches }) {
  if (!focus) return () => true;
  const owner = batch => batches.objects[batch].geometry.attributes.owner.getX(0);
  if (focus.parts) {
    const ids = new Set(batches.focusCopies(focus.parts));
    return batch => ids.has(owner(batch));
  }
  const levels = { "legs-and-keel": "01", cabins: "02", workbench: "03", rigging: "04" };
  const route = definitions.routes.get(focus.wire);
  const slugs = new Set(focus.wire
    ? route.steps.map((_, i) => { const at = stepWaypoint(route, i + 1); return at.at ?? at.open ?? at.ground; })
    : [...model.entries].filter(([, e]) => e.part.level === (levels[focus.level] ?? focus.level)).map(([slug]) => slug));
  return batch => slugs.has(batches.index.names[owner(batch)]);
}

export const drawn = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
