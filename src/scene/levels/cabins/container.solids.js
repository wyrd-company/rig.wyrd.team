import { Vector3 } from "three";
import { lineLug, pieces, rods } from "./container.js";
import { racks } from "./measures.js";
import { rootPin } from "./strip.js";

// The rows about the container in the-scene.yml. Step zero is rest: the
// container closed and running, at its twelfth step.
export const inside = ["devcontainer-frame", ...racks];
const cabin = "new-cabin", frame = "devcontainer-frame", strip = "group-connection-strip";
/** Pieces by the names their meshes carry. */
const named = (body, ...names) => ({ body, piece: names[0], pick: instance => pieces(instance, ...names) });
// The side, with the two stays that hold it and whoever stands on it.
const moving = ["side", "stay-head-0", "stay-edge-0", "stay-head-1", "stay-edge-1", "operator"];
const side = { body: cabin, piece: "side", pick: ({ joints }) => [joints.get("side")] };
const lowered = { body: cabin, piece: "side", pick: ({ joints }) => moving.map(name => joints.get(name)).filter(node => node.visible) };
const still = named(cabin, "shell", "bar", ...rods.map((_, i) => "rod-" + i));

const tower = { body: "menagerie-crane", piece: "tower", pick: ({ frame: root }) =>
  root.children.filter(node => node.isMesh && node.position.y < 27 && Math.hypot(node.position.x, node.position.z) < 2) };
const rail = { body: "overlay-deck", piece: "rail", pick: ({ frame: root }) => root.children.filter(node => node.geometry?.type === "BoxGeometry") };
/** What stands round the container, by the name its case has. */
export const neighbours = {
  "cabin-rack": { body: "cabin-rack" }, cabins: { body: "cabin" }, tower, wyrwood: { body: "wyrwood" }, rail, "bench-deck": { body: "bench-deck" },
};

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function container({ step, instance, slugs }) {
  const cases = [], at = step || 12, rest = !step;
  if (at >= 3) cases.push({ id: "C1 frame", kind: "bears", a: named(frame, "sill"), b: named(cabin, "floor") });
  for (const [i, slug] of racks.entries())
    if (at >= 4 + i) cases.push({ id: "C1 " + slug, kind: "bears", a: { body: slug }, b: named(frame, "sill") });
  if (at >= 10) for (const [i, name] of ["vault", "ssh"].entries()) {
    const root = instance(strip).frame;
    cases.push({ id: "C2 " + name, kind: "meets", a: named("wyrwood-roots", "plug-" + i),
      b: { body: strip, piece: "root-socket-" + i },
      joint: () => ({ at: root.localToWorld(rootPin(i).setZ(rootPin(i).z - 0.21)), direction: new Vector3(0, 0, -1).transformDirection(root.matrixWorld) }) });
  }
  if (step === 1 || rest) {
    // The frame's sill bears on the floor, which C1 holds.
    const walls = floor => ({ body: cabin, piece: "shell", pick(it) {
      const [shell] = pieces(it, "shell");
      return [...shell.children.filter(node => floor || node.name !== "floor"), it.joints.get("side")];
    } });
    // At step 1 nothing is in yet but the name on the back wall.
    if (rest) for (const slug of slugs.filter(slug => inside.includes(slug) || inside.includes(instance(slug).carrier?.part.slug)))
      cases.push({ id: "C3 " + slug, kind: "apart", a: { body: slug }, b: walls(slug !== frame) });
    else cases.push({ id: "C3 toha-template", kind: "apart", a: { body: "toha-template" }, b: side });
  }
  const pods = Object.fromEntries(slugs.filter(slug => instance(slug).part.kind === "pod").map(slug => [slug, { body: slug }]));
  for (const [name, what] of [["container", still], ["side", lowered], ["strip", { body: strip }], ["loose end", { body: "telemetry-loose-end" }]])
    for (const [neighbour, b] of Object.entries({ ...neighbours, ...pods })) cases.push({ id: `C4 ${name} ${neighbour}`, kind: "apart", a: what, b, gap: 1 });
  if (rest) {
    const { frame: root } = instance(cabin);
    for (const [i, { top, foot }] of rods.entries()) for (const [end, from, to, b] of [
      ["casting", top, foot, named(cabin, "casting-" + (2 * i + 1))], ["bar", foot, top, named(cabin, "bar")],
    ]) cases.push({ id: `C5 rod-${i} ${end}`, kind: "meets", a: named(cabin, "rod-" + i), b, joint: () => ({
      at: root.localToWorld(to.clone()), direction: to.clone().sub(from).transformDirection(root.matrixWorld),
    }) });
    const line = instance("registry-line");
    cases.push({ id: "C5 registry-line", kind: "meets", a: named("registry-line", "foot"), b: named(cabin, "bar"),
      joint: () => ({ at: line.frame.localToWorld(lineLug.clone()), direction: new Vector3(0, -1, 0) }) });
  }
  cases.push({ id: "C12", kind: "apart", a: { body: "telemetry-loose-end" }, b: side });
  return cases;
}
