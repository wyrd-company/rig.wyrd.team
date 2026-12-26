// The light of the cabins' windows from the ground stop. What is finished up close
// must not put it out from far off: `design/briefs/finish-cabins.md` keeps half of
// what each cabin's windows showed before on a desk, and a third on a phone.
import assert from "node:assert/strict";
import { colors } from "../../../proof/tokens.js";
import { blank, eachTriangle, fill, lens, project } from "../../../../tests/scene/finish/picture.js";
import { drawn, readScene, views } from "../../../../tests/scene/finish/scene.js";

const KEEPS = { desk: 1 / 2, phone: 1 / 3 };
// Lit pixels of cabins 1 to 13 when their windows were bare squares of light,
// counted as below at 676b7fd.
const BEFORE = {
  desk: [0, 0, 408, 11, 257, 66, 422, 0, 0, 228, 0, 144, 74],
  phone: [0, 0, 157, 0, 35, 0, 185, 0, 0, 12, 0, 0, 121],
};
// Cabin 4 on a desk, and no other. Its window shows there only as two strips four
// pixels wide between the treads of the rack's lower stair, and the finished stair
// covers them. Taking the lines off the stair and the deck's rail does not bring
// them back. The design lead accepted it, for this cabin in this picture.
const EXEMPT = { desk: [4], phone: [] };

const light = [1, 3, 5].map(i => parseInt(colors["rig-window"].slice(i, i + 2), 16));

/** The pixels of each cabin's side windows that nothing stands in front of, as [cabin, x, y]. */
function windows(scene, set) {
  const { model, definitions, bodies } = scene, [shot] = [...views(scene, set)].filter(({ key }) => key === "ground");
  model.pose(shot.pose);
  const camera = lens(definitions, shot.pose), picture = blank(camera), owner = [], [bank] = model.instances.get("cabin"), found = [];
  for (const body of bodies) {
    if (!drawn(body.mesh)) continue;
    owner.push(body);
    eachTriangle(body, body.root.matrixWorld, camera, project(body.points, body.root.matrixWorld, camera),
      (_, at, a, b, c) => fill(picture, at, a, b, c, owner.length - 1));
  }
  const cars = new Map(Array.from({ length: 13 }, (_, i) => {
    let car = bank.joints.get(`foot-${i + 1}-outer`);
    while (car.parent !== bank.frame) car = car.parent;
    return [car, i + 1];
  }));
  for (const [i, k] of picture.face.entries()) {
    const { slug, lit, mesh } = owner[k] ?? {}, { type, parameters } = mesh?.geometry ?? {};
    if (slug !== "cabin" || !lit || type !== "PlaneGeometry" || Math.abs(parameters.height - 0.7) > 1e-6) continue;
    let car = mesh;
    while (!cars.has(car)) car = car.parent;
    found.push([cars.get(car), i % camera.width, Math.floor(i / camera.width)]);
  }
  return { found, pose: shot.pose, width: camera.width, height: camera.height };
}

/** How many of them the renderer draws in the windows' own light. */
export async function lit(draw, scene, set) {
  const { found, pose, width, height } = windows(scene, set), counts = Array(13).fill(0);
  const [left, top] = [1, 2].map(k => Math.min(...found.map(at => at[k]))), [right, foot] = [1, 2].map(k => Math.max(...found.map(at => at[k])));
  const wide = right - left + 1, high = foot - top + 1;
  // The rows of a patch come from the bottom up.
  const { pixels } = await draw({ ...pose, still: true }, width, height, [left, top, wide, high]);
  for (const [cabin, x, y] of found) {
    const at = 4 * ((high - 1 - (y - top)) * wide + x - left);
    if (Math.hypot(...light.map((value, i) => value - pixels[at + i])) <= 40) counts[cabin - 1]++;
  }
  return counts;
}

export default async function verify({ draw }) {
  const scene = await readScene();
  for (const set of ["desk", "phone"]) for (const [i, count] of (await lit(draw, scene, set)).entries()) {
    const cabin = i + 1, least = BEFORE[set][i] * KEEPS[set], what = `cabin ${cabin} on ${set} shows ${count} lit pixels from the ground, of ${BEFORE[set][i]} before`;
    if (EXEMPT[set].includes(cabin)) assert.ok(count < least, what + ": take its exemption off");
    else assert.ok(count >= least, what);
  }
}
