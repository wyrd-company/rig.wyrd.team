import { Vector3 } from "three";
import { brackets } from "./foot.js";

const legs = ["infra", "worker", "postgres", "menagerie", "workstation"];
/** A piece by the name its mesh or group carries. */
const named = (body, piece, on) => ({ body, on, piece, pick: ({ frame }) => [frame.getObjectByName(piece)] });

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function legsAndFeet({ step, instance }) {
  if (step) return [];
  const cases = [], tank = "postgresql", data = "leg-03-postgres", agent = "wyrwood-agent";
  /** Where two things meet, from a point and a way in a body's own frame. */
  const seat = ({ frame }, at, way) => () => ({
    at: frame.localToWorld(new Vector3(...at)), direction: new Vector3(...way).transformDirection(frame.matrixWorld),
  });

  // The cradle's cheeks are square to the pod, and the girder slopes under them.
  const slope = instance(tank).frame.rotation.x;
  for (const [i, side] of ["-x", "+x"].entries()) cases.push({
    id: "K6 " + side, kind: "meets", b: named(data, "top-flange"),
    a: { body: tank, piece: "cheek " + side, pick: ({ frame }) => [frame.getObjectByName("cradle").children[i]] },
    joint: seat(instance(tank), [0.8 * (2 * i - 1), -0.05 / Math.cos(slope), 0], [0, -Math.cos(slope), Math.sin(slope)]),
  });
  cases.push({ id: "K7", kind: "apart", a: named(tank, "tank"), b: { body: data }, gap: 0.05 });

  for (const [i, name] of legs.entries()) {
    const on = `leg-0${i + 1}-${name}`, host = instance(agent, on), base = named("feet", "base", on);
    cases.push({
      id: "K8 " + name, kind: "meets", a: named(agent, "cabinet", on), b: named("feet", "ring", on),
      joint: seat(host, [0, 0, 0.5], [0, -1, 0]),
    });
    for (const [k, side] of ["-x", "+x"].entries()) cases.push({
      id: `K9 ${name} ${side}`, kind: "meets", b: base,
      a: { body: agent, on, piece: "bracket " + side, pick: ({ frame }) => [frame.getObjectByName("shelf").children[k + 1]] },
      joint: seat(host, brackets[k], [0, -1, 0]),
    });
    cases.push({ id: "K10 " + name, kind: "apart", a: { body: agent, on }, b: named("feet", "gaiter", on), gap: 0.04 });
  }
  cases.push({ id: "K11 postgres", kind: "apart", a: { body: agent, on: data }, b: { body: data }, gap: 0.1 });
  return cases;
}
