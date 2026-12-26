import { Vector3 } from "three";
import { agentReach, brackets, GAITER } from "./foot.js";
import { PLATE } from "./housing.js";

const legs = ["infra", "worker", "postgres", "menagerie", "workstation"];
/** A piece by the name its mesh or group carries. */
const named = (body, piece, on) => ({ body, on, piece, pick: ({ frame }) => [frame.getObjectByName(piece)] });

/** @type {import("../../contracts.ts").SolidInstaller} */
export default function legsAndFeet({ step, instance }) {
  if (step) return [];
  const shell = instance("keel").frame;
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
      joint: seat(host, [0, 0, agentReach(on) - 1.7], [0, -1, 0]),
    });
    for (const [k, side] of ["-x", "+x"].entries()) cases.push({
      id: `K9 ${name} ${side}`, kind: "meets", b: base,
      a: { body: agent, on, piece: "bracket " + side, pick: ({ frame }) => [frame.getObjectByName("shelf").children[k + 1]] },
      joint: seat(host, brackets(on)[k], [0, -1, 0]),
    });
    cases.push({ id: "K10 " + name, kind: "apart", a: { body: agent, on }, b: named("feet", "gaiter", on), gap: 0.04 });
    cases.push({ id: "K11 " + name, kind: "apart", a: { body: agent, on }, b: { body: on }, gap: 0.1 });

    // The bracket goes from the hull into the hip. Its flange stands up through
    // the underside of the hull, and its other end is inside the drum.
    const { frame: leg, joints } = instance(on), bracket = leg.getObjectByName("hip-bracket"), drum = leg.getObjectByName("hip-drum");
    const flange = bracket.getObjectByName("flange").getWorldPosition(new Vector3()), hip = drum.getWorldPosition(new Vector3());
    const way = new Vector3(0, 0, 1).transformDirection(bracket.matrixWorld);
    // Where the bracket's line comes to the drum's rim, level with its axis.
    const rim = flange.clone().addScaledVector(way, hip.clone().sub(flange).dot(way) - 2.1 * drum.scale.x);
    cases.push({
      id: "K12 " + name, kind: "meets", a: named(on, "hip-bracket"), b: named("keel", "hull"),
      joint: () => ({ at: flange.clone().setY(shell.localToWorld(new Vector3(0, -2, 0)).y), direction: new Vector3(0, 1, 0) }),
    }, {
      id: "K13 " + name, kind: "meets", a: named(on, "hip-bracket"), b: named(on, "hip-drum"),
      joint: () => ({ at: rim, direction: way }),
    });
    // The shin's neck goes down into the gaiter along the shin.
    const shin = joints.get("shin-plate").parent, ankle = joints.get("foot").getWorldPosition(new Vector3());
    const down = new Vector3(0, 0, 1).transformDirection(shin.matrixWorld), knee = shin.getWorldPosition(new Vector3());
    cases.push({
      id: "K14 " + name, kind: "meets", a: named(on, "neck"), b: named("feet", "gaiter", on),
      joint: () => ({ at: knee.clone().addScaledVector(down, (ankle.y + GAITER - knee.y) / down.y), direction: down }),
    });
  }
  // The pods whose heads reach past their own brackets, and what stands beside them.
  for (const [n, a, b, gap] of [[15, "deck-pod", "grafana", 0.1], [16, "seek-pod", "arcane-agent", 0.2], [17, "owner-marks", "openbao-vault", 0.2]])
    cases.push({ id: "K" + n, kind: "apart", a: { body: a }, b: { body: b, on: b === "arcane-agent" ? "leg-02-worker" : undefined }, gap });
  // The Arcane agent stands on its bracket, on both legs that have one.
  for (const [name, on] of [["worker", "leg-02-worker"], ["menagerie", "leg-04-menagerie"]]) cases.push({
    id: "K18 " + name, kind: "meets", a: named("arcane-agent", "core", on), b: named("arcane-agent", "plate", on),
    joint: seat(instance("arcane-agent", on), [0, PLATE, 0], [0, -1, 0]),
  });
  // The searchlight's drum is held between the two arms of its yoke.
  for (const [side, x] of [["-x", -1], ["+x", 1]]) cases.push({
    id: "K19 " + side, kind: "meets", a: named("seek-pod", "arm " + side), b: named("seek-pod", "drum"),
    joint: seat(instance("seek-pod"), [0.8 * x, 2.34, 0.48], [-x, 0, 0]),
  });
  return cases;
}
