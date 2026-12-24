import { Box3, PerspectiveCamera, Vector3 } from "three";
import { wholeBox } from "../../rig/frame-fit.ts";
import { assemble } from "../assembly.js";
import { placeCamera } from "../camera.js";
import { shotPose } from "../shot-pose.js";
import { phoneCallouts } from "./phone-callouts.ts";

// A frame whose subject sits off its camera's focal point names the parts a
// rising sheet should keep in view. Its record's focal point is their centre.
export const refitSubjects = { phone: { bench: phoneCallouts.workbench } };

const sizes = { desk: [1920, 1200], phone: [780, 1688] };
const standing = { yaw: 0, focus: null, ground: "dusk", container: { step: 12 }, pulse: null, apart: 0, stride: 0 };

// The fractional bounds of the named parts in a shot, as the frame renderer
// places its camera for the whole picture.
export function subjectBounds(key, set, definitions, partsList, model = assemble(partsList, definitions)) {
  const slugs = refitSubjects[set]?.[key];
  if (!slugs) return null;
  const [width, height] = sizes[set];
  const pose = { ...standing, ...shotPose(key, key, set, undefined, definitions, partsList) };
  model.pose(pose);
  const camera = new PerspectiveCamera(50, width / height, 0.1, 2400);
  placeCamera(camera, definitions.views, pose, wholeBox({ width, height }));
  const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  const frames = new Set([...model.instances.values()].flat().map(instance => instance.frame));
  const box = new Box3(), point = new Vector3();
  // A part's own body, without the parts it carries.
  function project(node, own) {
    if (!node.visible || (node !== own && frames.has(node))) return;
    if (node.geometry) {
      node.geometry.boundingBox ?? node.geometry.computeBoundingBox();
      box.copy(node.geometry.boundingBox);
      for (let corner = 0; corner < 8; corner++) {
        point.set(corner & 1 ? box.max.x : box.min.x, corner & 2 ? box.max.y : box.min.y, corner & 4 ? box.max.z : box.min.z);
        point.applyMatrix4(node.matrixWorld).project(camera);
        const u = (1 + point.x) / 2, v = (1 - point.y) / 2;
        bounds.left = Math.min(bounds.left, u);
        bounds.right = Math.max(bounds.right, u);
        bounds.top = Math.min(bounds.top, v);
        bounds.bottom = Math.max(bounds.bottom, v);
      }
    }
    for (const child of node.children) project(child, own);
  }
  for (const slug of slugs) {
    const instance = model.instances.get(slug)?.[0];
    if (!instance) throw Error("Unknown refit subject " + slug);
    project(instance.frame, instance.frame);
  }
  return bounds;
}

// Every refit frame's subject bounds and the focal point its record carries,
// rounded as the records store it. Assembling outside a browser needs a
// canvas only for plate lettering, which the bounds do not read.
export function refits(definitions, partsList) {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  const browser = "document" in globalThis;
  if (!browser) globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  try {
    const model = assemble(partsList, definitions);
    const round = value => Math.round(value * 1e4) / 1e4;
    return Object.fromEntries(Object.entries(refitSubjects).map(([set, keys]) => [set, Object.fromEntries(Object.keys(keys).map(key => {
      const bounds = subjectBounds(key, set, definitions, partsList, model);
      return [key, { bounds, focal: [round((bounds.left + bounds.right) / 2), round((bounds.top + bounds.bottom) / 2)] }];
    }))]));
  } finally {
    if (!browser) delete globalThis.document;
  }
}
