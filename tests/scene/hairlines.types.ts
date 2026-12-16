import type { Pose } from "../../src/scene/contracts.ts";
import type { createScene } from "../../src/scene/index.js";

// Exercise the public stage returned to camera and frame callers.
export function checkDrawPose(stage: ReturnType<typeof createScene>, pose: Pose) {
  stage.drawPose(pose);
  stage.drawPose(pose, 0.3);
  // @ts-expect-error Elapsed time is a number of seconds.
  stage.drawPose(pose, "0.3");
}
