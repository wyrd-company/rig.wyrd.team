import { Group, Vector3 } from "three";
import { C, box } from "../../../proof/primitives.js";
import {
  buildLeg,
  buildPodHousing,
  legDefs,
  mountPod,
  poseLeg,
} from "../../../proof/leg.js";
import {
  buildSocketProxy,
  finishPod,
  finishWorkerLeg,
} from "../../../proof/finish.js";
import { buildTrunk } from "../../../proof/fittings.js";
import { tag } from "../../../proof/catalog.js";
import { defaultBodies, defaultPlacements } from "../../defaults.js";

const worker = "leg-02-worker",
  second = "leg-04-menagerie";
const v = (x, y, z) => new Vector3(x, y, z);
const podStyles = {
  nats: ["drum", C.oxide, 1, 1.3],
  "trowel-pod": ["dish", C.bone, 1, 2.9],
  "deck-pod": ["dish", C.slate, 0.9, 2.9],
  "seek-pod": ["lamp", C.bone2, 0.9, 2.6],
  clickhouse: ["tank", C.mustard, 1.1, 1.4],
  "otel-gateway": ["box", C.teal, 0.85, 0.95],
  grafana: ["screen", C.dark, 0.8, 2.3],
  "arcane-agent": ["box", C.tealD, 0.72, 0.95],
};

function legBody(def, index) {
  return {
    anchor: v(0, 1.5, 9),
    fittings: { hip: v(0, 0, 0), thigh: v(0, 1.35, 6), foot: v(0, 1, 0) },
    build({ frame, joint, onPose }) {
      const rig = new Group();
      frame.add(rig);
      const leg = buildLeg(def, index, rig, rig);
      rig.position.copy(leg.hipLocal).negate();
      poseLeg(leg, leg.hipLocal);
      if (def.id === "worker") finishWorkerLeg(leg);
      tag(
        leg.foot,
        def.id === "menagerie" ? "MENAGERIE" : "ANSIBLE",
        2.1,
        0.5,
        0,
        0.56,
        3.52,
      );
      joint("thigh", leg.thigh);
      joint("anchor", leg.shin);
      joint("foot", leg.foot);
      leg.thigh.userData.leg = leg;
      onPose(({ stride }) =>
        poseLeg(leg, leg.hipLocal, stride, Number(stride !== 0)),
      );
    },
  };
}

function servicePod([style, color, scale, height]) {
  return {
    anchor: v(0, height * scale, style === "lamp" ? 0.3 : 0),
    fittings: { in: v(0, 2.2 * scale, 0), out: v(0, 2.2 * scale, 0.15) },
    build({ frame, part }) {
      const g = new Group();
      buildPodHousing(g, style, color, scale, frame.userData.side);
      finishPod(
        g,
        part.name,
        frame.userData.side,
        part.slug === "otel-gateway",
      );
      return [g];
    },
    shadow() {
      const g = new Group();
      box(
        g,
        2.3 * scale,
        2 * height * scale,
        2.3 * scale,
        color,
        0,
        height * scale,
        0,
      );
      return [g];
    },
  };
}

// Fill the two thigh rails in the parts list's order. The eight service
// positions follow the proof's staggered bays. With another service the
// occupied rail spaces its housings evenly between hip and knee.
const bays = [
  [0.18, -1],
  [0.18, 1],
  [0.72, 1],
  [0.72, -1],
  [0.46, -1],
  [0.46, 1],
  [0.93, 1],
  [0.93, -1],
];
function alongThigh(ctx) {
  const { frame, part, carrier, siblings } = ctx;
  const thigh = carrier?.joints.get("thigh");
  if (!thigh?.userData.leg) return defaultPlacements.pod(ctx);
  const leg = thigh.userData.leg;
  const isProxy = part.slug === "docker-socket-proxy";
  const services = siblings.filter((p) => p.slug !== "docker-socket-proxy");
  const neighbour = isProxy
    ? services.findIndex((p) => p.slug === "arcane-agent")
    : services.indexOf(part);
  const bay = neighbour < 0 ? services.length : neighbour;
  const slot = (i) => bays[i] ?? [i, i % 2 ? -1 : 1];
  const [original, side] = slot(bay);
  const rail = services
    .map((_, i) => slot(i))
    .filter((slot) => slot[1] === side)
    .map((slot) => slot[0])
    .sort((a, b) => a - b);
  const u =
    rail.length > 4
      ? 0.08 + (0.87 * rail.indexOf(original)) / (rail.length - 1)
      : original;
  thigh.add(frame);
  mountPod(frame, leg, u, side, !isProxy || neighbour < 0);
  frame.userData.side = side;
  if (isProxy && neighbour >= 0) {
    frame.translateX(0.6);
    frame.translateY(1.9);
  }
}

export default function install({
  include,
  defineBody,
  placePart,
  placeUntilCarried,
  definePlacement,
}) {
  include(
    (p) =>
      p.slug === worker ||
      p.slug === second ||
      p.slug === "nats-trunk" ||
      (p.kind === "pod" && (p.on === worker || p.also_on?.includes(worker))),
  );
  for (const [slug, index] of [
    [worker, 1],
    [second, 3],
  ]) {
    const def = legDefs[index],
      radians = (def.th * Math.PI) / 180;
    defineBody(slug, legBody(def, index));
    placePart(slug, ({ frame }) =>
      frame.position.set(
        Math.cos(radians) * 15.6,
        20.5,
        Math.sin(radians) * 9.4,
      ),
    );
  }
  definePlacement("pod", alongThigh);
  for (const [slug, style] of Object.entries(podStyles))
    defineBody(slug, servicePod(style));
  defineBody("docker-socket-proxy", {
    anchor: v(0, 0.03, 0.27),
    fittings: { in: v(-0.29, 0, 0), out: v(0.29, 0, 0) },
    build({ frame }) {
      buildSocketProxy(frame);
    },
  });
  const tap = v(4, 0.1, -8.8);
  defineBody("nats-trunk", {
    anchor: tap,
    fittings: { ...defaultBodies.structure.fittings, in: tap, out: tap },
    build({ frame }) {
      const ring = new Group();
      buildTrunk(ring);
      ring.position.y = -19.9;
      frame.add(ring);
    },
  });
  placeUntilCarried("nats-trunk", ({ frame }) => frame.position.set(0, 19.9, 0));
}
