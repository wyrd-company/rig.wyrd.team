import assert from "node:assert/strict";
import test from "node:test";
import { Box3, Group } from "three";
import { chartTable } from "./chart-table.js";
import { locker } from "./locker.js";
import { light, lightFoot } from "./masthead.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a}, not ${b}`);
function bounds(build) {
  const frame = new Group();
  build(frame);
  frame.updateMatrixWorld(true);
  return new Box3().setFromObject(frame, true);
}

test("the masthead light is 1.10 m tall and no wider than its sloped ring", () => {
  // Any taller, and it touches the top of Merge's picture on a desk.
  const { min, max } = bounds(frame => light({ frame, joint() {} }));
  near(min.y, lightFoot);
  near(max.y - min.y, 1.1);
  near(max.x, 0.46);
});

test("the locker and the chart table keep the places of the box and the slab", () => {
  const box = bounds(frame => locker({ frame, joint() {} }));
  near(box.min.y, 0);
  near(box.max.y, 1.7);
  near(box.min.x, -0.6);
  near(box.min.z, -0.5);
  // The table stands on its landing's floor, inside the rail.
  const table = bounds(chartTable);
  near(table.min.y, 0);
  assert.ok(table.max.y < 1.15 && table.min.x > -0.91 && table.max.x < 0.21 && table.max.z < 1.24, JSON.stringify(table));
});
