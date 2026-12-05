// Drop a *.scene.js installer under levels/{legs-and-keel,horizon,cabins,
// workbench,rigging}, wires/ or views/. Both entry points discover them.
// contracts.ts describes the body, placement, route, camera and pose.
// defaults.js lists the fitting names. See README.md for a complete installer.
import { definitions } from "./registry.js";
import { createStage } from "./stage.js";

const installers = import.meta.glob(
  ["./levels/**/*.scene.js", "./wires/**/*.scene.js", "./views/**/*.scene.js"],
  { eager: true, import: "default" },
);
export const scene = definitions(installers);

export { cabinPorts, cabinFittings, stepWaypoint } from "./routes.js";
export { standing } from "./stage.js";
export { fittingNames } from "./defaults.js";
export { registry } from "./registry.js";
/** @param {HTMLCanvasElement} canvas
 * @param {import("./contracts.ts").PartsList} list
 * @returns {import("./contracts.ts").SceneStage}
 */
export function createScene(canvas, list, defs = scene) {
  return createStage(canvas, list, defs);
}
