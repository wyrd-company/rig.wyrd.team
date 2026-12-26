import { Vector3 } from "three";
import { defaultBodies } from "../../defaults.js";
import { location, mountAt } from "../../fittings.js";
import { agentReach, hostAgent } from "./foot.js";
import { saddleBracket, sideBracket } from "./housing.js";
import { actionsRunner, caddyGate, plain, pocketId, swarmManager, wyrwoodController } from "./pods-core.js";
import { clickhouse, deckPod, grafana, nats, otelGateway, seekPod, trowelPod } from "./pods-shared.js";
import { arcaneAgent, arcaneScale, dockerAgentProject, menageriePod, socketProxy } from "./pods-work.js";
import { tank } from "./tank.js";

const worker = "leg-02-worker", slim = "leg-05-workstation";
// How far a girder's top is from its middle, and how much slimmer leg 05 is.
const GIRDER = 1.35, SLIM = 0.78;
const v = (x, y, z) => new Vector3(x, y, z);

// Each service's builder, its scale, how high its anchor is before that scale,
// and its shadow, which has its outline.
const cube = (s, ...more) => plain([[2.4 * s, 2 * s, 2.4 * s, 0, s, 0], ...more]);
const services = {
  "swarm-manager": [swarmManager, 1, 0.95, cube(1, [2, 0.6, 2.2, 0, 2.3, 0])],
  "caddy-gate": [caddyGate, 1, 2.8, plain([[0.7, 2.6, 1.2, -1.1, 1.3, 0.2], [0.7, 2.6, 1.2, 1.1, 1.3, 0.2], [3.2, 1, 1, 0, 3, 0]])],
  "pocket-id": [pocketId, 0.85, 0.95, cube(0.85, [0.26, 0.9, 0.26, 0.74, 2.1, -0.2], [0.26, 0.9, 0.26, 0.74, 2.1, 0.6], [0.26, 0.26, 1, 0.74, 2.6, 0.2])],
  "wyrwood-controller": [wyrwoodController, 0.9, 0.95, cube(1)],
  "actions-runner": [actionsRunner, 0.85, 0.95, cube(0.85, [0.2, 1.4, 1.4, -1.22, 0.97, 0.12], [0.34, 1.7, 0.34, 0.68, 2.5, 0.68])],
  nats: [nats, 1, 1.3, plain([[2.4, 1.6, 3.2, 0, 1.3, 0], [1.5, 2.4, 3.2, 0, 1.3, 0]])],
  "trowel-pod": [trowelPod, 1, 2.9, plain([[1.9, 1.3, 1.9, 0, 0.65, 0], [0.24, 1.6, 0.24, 0, 2, 0], [1.5, 1.5, 2.2, 0, 2.9, 0]])],
  "deck-pod": [deckPod, 0.9, 2.9, plain([[1.7, 1.2, 1.7, 0, 0.6, 0], [0.24, 1.6, 0.24, -0.1, 1.8, 0.42], [0.5, 0.5, 1.9, -0.1, 2.45, 0.42], [1.4, 1.4, 0.3, -0.1, 2.45, 1.28], [1.4, 1.4, 0.3, -0.1, 2.45, -0.44]])],
  "seek-pod": [seekPod, 0.9, 2.6, plain([[1.62, 1.2, 1.62, 0, 0.6, 0], [2, 0.3, 0.4, 0, 1.3, 0.3], [1.5, 1.5, 1.3, 0, 2.34, 0.3]])],
  clickhouse: [clickhouse, 1.1, 1.4, plain([[2.2, 3, 2.9, 0, 1.5, 0], [2.9, 3, 2.2, 0, 1.5, 0], [0.8, 0.5, 0.8, 0, 3.3, 0]])],
  "otel-gateway": [otelGateway, 0.85, 0.95, cube(0.85, [0.7, 0.8, 0.7, -0.6, 2.1, -0.6], [0.7, 0.8, 0.7, 0.6, 2.1, -0.6], [0.7, 0.8, 0.7, 0.6, 2.1, 0.6])],
  grafana: [grafana, 0.8, 2.3, plain([[1.76, 1.2, 1.1, 0, 0.6, 0], [1.8, 1.3, 0.6, 0, 1.84, 0]])],
  "arcane-agent": [arcaneAgent, 0.72, 0.95, cube(0.75)],
  "menagerie-pod": [menageriePod, 0.8, 0.95, cube(0.8, [0.2, 1.4, 0.2, -0.5, 2.3, -0.3])],
  "docker-agent-project": [dockerAgentProject, 0.8, 0.95, cube(0.8)],
};

function servicePod([build, scale, height, shadow], slug) {
  return {
    anchor: v(0, height * scale, slug === "seek-pod" ? 0.3 : 0),
    fittings: { in: v(0, 2.2 * scale, 0), out: v(0, 2.2 * scale, 0.15) },
    build({ frame }) {
      build(frame, Math.sign(frame.position.x));
    },
    shadow,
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
function podBay(part, siblings, carrier) {
  const isProxy = part.slug === "docker-socket-proxy";
  const agent = siblings.find((p) => p.slug === "arcane-agent");
  const services = agent
    ? siblings.filter((p) => p.slug !== "docker-socket-proxy")
    : siblings;
  const sharesBracket = isProxy && Boolean(agent);
  const bay = services.indexOf(sharesBracket ? agent : part);
  if (carrier !== worker && carrier !== "leg-01-infra") {
    return {
      u: (bay + 1) / (services.length + 1),
      side: 0,
      sharesBracket,
    };
  }
  const layout =
    carrier === worker
      ? bays
      : [
          [0.2, -1],
          [0.76, 1],
          [0.47, 1],
          [0.47, -1],
          [0.74, -1],
          [0.2, 1],
        ];
  const slot = (i) => layout[i] ?? [i, i % 2 ? -1 : 1];
  const [original, side] = slot(bay);
  const rail = services
    .map((_, i) => slot(i))
    .filter((slot) => slot[1] === side)
    .map((slot) => slot[0])
    .sort((a, b) => a - b);
  const u =
    rail.at(-1) > 1
      ? 0.08 + (0.87 * rail.indexOf(original)) / (rail.length - 1)
      : original;
  return { u, side, sharesBracket };
}

function alongThigh({ frame, part, carrier, siblings }) {
  const { u, side, sharesBracket } = podBay(part, siblings.filter(peer => peer.slug !== "wyrwood-agent"), carrier.part.slug);
  mountAt(frame, carrier, "thigh", part.slug);
  const hip = location(carrier, "thigh"), knee = location(carrier, "knee");
  // The pod stands level on a thigh that slopes. On leg 02 the inner row is raised.
  const slope = Math.atan2(knee.y - hip.y, Math.hypot(knee.x - hip.x, knee.z - hip.z));
  const raised = carrier.part.slug === worker && side < 0, rise = raised ? 1.25 : 0;
  frame.position.set(side * 1.75, 1.3 + rise + (side ? 0 : 0.1), u * hip.distanceTo(knee));
  frame.rotation.x = slope;
  if (sharesBracket) {
    frame.translateX(0.6);
    // On the lid: its middle, half of it and half of the proxy.
    frame.translateY(1.95 * arcaneScale(side) + 0.125 + 0.215);
  } else if (side) sideBracket(frame, side, rise);
  // The tank stands on a cradle of its own.
  else if (part.slug !== "postgresql") saddleBracket(frame, slope, 1.4 - GIRDER * (carrier.part.slug === slim ? SLIM : 1), 1.7);
}

export default function install({
  include,
  defineBody,
  defineDefault,
  placePart,
  definePlacement,
}) {
  include((p) => p.level === "01" && p.kind === "pod");
  defineDefault("pod", { ...defaultBodies.pod, anchor: v(0, 0.95, 0) });
  // The ankle shelf follows the foot through its stride, independently of the thigh rails.
  placePart("wyrwood-agent", ({ frame, carrier, part }) => {
    mountAt(frame, carrier, "foot", part.slug);
    // Its shelf reaches as far in as this leg's foot needs.
    frame.userData.leg = carrier.part.slug;
    frame.position.set(0, 1.5, -agentReach(carrier.part.slug));
  });
  defineBody("wyrwood-agent", hostAgent);
  defineBody("postgresql", tank);
  definePlacement("pod", alongThigh);
  for (const [slug, service] of Object.entries(services)) {
    const body = servicePod(service, slug);
    // Seat the outlet inside the drum wall between its circumferential bands.
    if (slug === "nats") body.fittings.out = v(0.6, 2.1, -0.4);
    if (slug === "clickhouse") body.fittings.in = v(0.375, 3.0505, -0.375);
    defineBody(slug, body);
  }
  defineBody("docker-socket-proxy", {
    anchor: v(0, 0.03, 0.27),
    fittings: { in: v(-0.29, 0, 0), out: v(0.29, 0, 0) },
    build({ frame }) {
      socketProxy(frame);
    },
  });
}
