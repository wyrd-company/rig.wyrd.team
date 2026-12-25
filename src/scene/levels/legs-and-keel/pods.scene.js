import { Group, Vector3 } from "three";
import { C, box } from "../../../proof/primitives.js";
import { buildPodHousing, mountPod } from "../../../proof/leg.js";
import { buildSocketProxy, finishPod } from "../../../proof/finish.js";
import { defaultBodies } from "../../defaults.js";
import { location, mountAt } from "../../fittings.js";
import { hostAgent } from "./foot.js";
import { tank } from "./tank.js";

const worker = "leg-02-worker";
const v = (x, y, z) => new Vector3(x, y, z);
const podStyles = {
  "swarm-manager": ["box", C.slate, 1, 0.95],
  "caddy-gate": ["gate", C.oxide, 1, 2.8],
  "pocket-id": ["box", C.mustard, 0.85, 0.95],
  "wyrwood-controller": ["box", C.leaf, 0.9, 0.95],
  "actions-runner": ["box", C.bone2, 0.85, 0.95],
  "menagerie-pod": ["box", C.oxide, 0.8, 0.95],
  "docker-agent-project": ["box", C.slate, 0.8, 0.95],
  nats: ["drum", C.oxide, 1, 1.3],
  "trowel-pod": ["dish", C.bone, 1, 2.9],
  "deck-pod": ["dish", C.slate, 0.9, 2.9],
  "seek-pod": ["lamp", C.bone2, 0.9, 2.6],
  clickhouse: ["tank", C.mustard, 1.1, 1.4],
  "otel-gateway": ["box", C.teal, 0.85, 0.95],
  grafana: ["screen", C.dark, 0.8, 2.3],
  "arcane-agent": ["box", C.tealD, 0.72, 0.95],
};

function arcaneHousingScale(side) {
  const [, , railScale] = podStyles["arcane-agent"];
  return side === 0 ? 0.75 : railScale;
}

function servicePod([style, color, scale, height]) {
  return {
    anchor: v(0, height * scale, style === "lamp" ? 0.3 : 0),
    fittings: { in: v(0, 2.2 * scale, 0), out: v(0, 2.2 * scale, 0.15) },
    build({ frame, part }) {
      const side = Math.sign(frame.position.x);
      const g = new Group();
      const isAgent = part.slug === "arcane-agent";
      buildPodHousing(
        g,
        style,
        isAgent && side === 0 ? C.bone2 : color,
        isAgent ? arcaneHousingScale(side) : scale,
        side,
      );
      if (part.on === worker && side !== 0)
        finishPod(g, part.name, side, part.slug === "otel-gateway");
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
  const start = location(carrier, "thigh"),
    end = location(carrier, "knee");
  mountPod(
    frame,
    start,
    end,
    u,
    side,
    carrier.part.slug === worker,
    // The tank stands on a cradle of its own.
    !sharesBracket && part.slug !== "postgresql",
  );
  if (sharesBracket) {
    frame.translateX(0.6);
    // Seat the proxy on the lid: lid centre + half lid + half proxy.
    frame.translateY(1.95 * arcaneHousingScale(side) + 0.125 + 0.215);
  }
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
    frame.position.set(0, 1.5, -2);
  });
  defineBody("wyrwood-agent", hostAgent);
  defineBody("postgresql", tank);
  definePlacement("pod", alongThigh);
  for (const [slug, style] of Object.entries(podStyles)) {
    const body = servicePod(style);
    // Seat the outlet inside the drum wall between its circumferential bands.
    if (slug === "nats") body.fittings.out = v(0.6, 2.1, -0.4);
    if (slug === "clickhouse") body.fittings.in = v(0.375, 3.0505, -0.375);
    defineBody(slug, body);
  }
  defineBody("docker-socket-proxy", {
    anchor: v(0, 0.03, 0.27),
    fittings: { in: v(-0.29, 0, 0), out: v(0.29, 0, 0) },
    build({ frame }) {
      buildSocketProxy(frame);
    },
  });
}
