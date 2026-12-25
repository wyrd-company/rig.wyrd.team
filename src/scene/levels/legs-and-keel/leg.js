// One leg, for whichever host role it is. design/briefs/finish-legs-and-keel.md,
// "The leg", has its figures. Lengths, angles, joints and the walk are the
// proof's, so `poseLeg` moves it.
import { plate, put } from "../../../proof/primitives.js";
import { bolts } from "../../shapes.js";
import { C, V, box, cyl, flat, group } from "../cabins/cast.js";
import { round, spun, taper } from "./castings.js";

const THIGH = 14.5, SHIN = 27, HIP = 2.1;
const phases = [0, 0.4, 0.72, 0.2, 0.6];

/** Half the shin's width, `z` metres below the knee. */
const shinHalf = z => 1.096 - 0.566 * z / SHIN;

/** A drum across the leg, with eight bolts and a hub on each end. `cap` stands
 * proud of each end in the role's paint. */
function drum(parent, { radius, width, circle, sides, cap }) {
  const face = width / 2;
  const g = group(parent);
  spun(g, [[0, -face], [radius, -face], [radius, face], [0, face]], C.dark, sides);
  for (const side of [1, -1]) {
    const end = group(g);
    if (side < 0) end.rotation.x = Math.PI;
    bolts(end, round(8, circle, face), 0.22, C.brass, [0, 1, 0]);
    let seat = face;
    if (cap) {
      // The rim of the cap's face holds the wires' brackets.
      spun(end, [[1.5, face], [1.5, 1.8], [1.2, 1.8], [1.2, 1.7], [0, 1.7]], cap, sides);
      seat = 1.7;
    }
    spun(end, [[0.45, seat], [0.45, seat + 0.16], [0, seat + 0.16]], C.brass, 20);
  }
  return g;
}

/** The bracket from the hull to the hip, along x from the stub's middle. `hip`
 * is where the drum's axis is: out along the bracket, and to one side of it. In
 * the leg's own view the hull is only line, so the flange is seen. */
function hipBracket(parent, s, paint, hip) {
  const g = group(parent);
  g.name = "hip-bracket";
  // Along z from the flange to the drum.
  g.rotation.y = Math.PI / 2;
  const back = -2.3 * s, flange = back + 0.3, high = 1.8;
  // The hip is not as far from the hull on every leg. The body ends 0.13 m inside
  // the drum's rim, in line with the drum and as narrow as it takes.
  const rim = hip.out - Math.sqrt((HIP * s) ** 2 - (high / 2) ** 2), end = rim + 0.13;
  const body = (more, h) => [{ z: flange, w: (2.8 + more) * s, h }, { z: end, w: (2.3 + more) * s, h, x: -hip.aside }];
  taper(g, ...body(0, high), paint);
  for (const y of [-0.42, 0.42]) taper(g, ...body(0.14, 0.16), paint).position.y = y;
  box(g, 3 * s, 2, 0.3, C.dark, 0, 0, back + 0.15).name = "flange";
  const seats = [-0.65, 0.65].flatMap(y => [-1.2, -0.4, 0.4, 1.2].map(x => [x * s, y, back]));
  bolts(g, seats, 0.22, C.brass, [0, 0, -1]);
}

function girder(thigh, s, paint) {
  const from = 1.4, to = THIGH - 1.85, long = to - from, middle = (from + to) / 2;
  box(thigh, 1.5 * s, 2 * s, long, paint, 0, 0, middle);
  for (const y of [-1, 1]) {
    box(thigh, 2.3 * s, 0.37 * s, long, C.bone, 0, y * 1.165 * s, middle).name = y > 0 ? "top-flange" : "low-flange";
    for (const x of [-1, 1])
      bolts(thigh, Array.from({ length: 8 }, (_, i) => [x * 1.15 * s, y * 1.165 * s, 2.05 + 1.3 * i]), 0.11, C.dark, [x, 0, 0], { laid: true });
  }
  // Each runs through the web, so it is the rib of both sides.
  for (let i = 0; i < 6; i++) box(thigh, 2.2 * s, 1.98 * s, 0.2, C.bone, 0, 0, 2.55 + 1.8 * i);
}

/** The ram under the girder, made fast to its lower flange. */
function ram(thigh, s) {
  const y = -1.9 * s, foot = 2.8, head = 11.8;
  const g = group(thigh, 0, y, 0);
  g.rotation.x = Math.PI / 2;
  spun(g, [[0, foot], [0.31 * s, foot], [0.31 * s, foot + 5.4], [0.1, foot + 5.4]], C.slate, 24);
  spun(g, [[0.31 * s, 7.95], [0.4 * s, 7.95], [0.4 * s, 8.25], [0.1, 8.25]], C.dark, 24);
  spun(g, [[0.16 * s, 8.2], [0.16 * s, head + 0.2]], C.bone2, 24);
  for (const z of [foot, head]) {
    for (const x of [-1, 1]) box(thigh, 0.14 * s, 1.1 * s, 0.6, C.dark, x * 0.42 * s, -1.75 * s, z);
    cyl(thigh, 0.13, 0.13, 1.14 * s, 12, C.brass, 0, y, z).rotation.z = Math.PI / 2;
  }
}

function shinBody(shin, s, { n, name, col }) {
  const end = SHIN - 0.75, width = z => 2 * shinHalf(z) * s;
  taper(shin, { z: 0, w: width(0), h: width(0) }, { z: end, w: width(end), h: width(end) }, C.slate);
  // The ankle turns in the foot's gaiter.
  const neck = cyl(shin, 0.42 * s, 0.42 * s, 1, 16, C.dark, 0, 0, end + 0.35);
  neck.rotation.x = Math.PI / 2;
  neck.name = "neck";
  for (const z of [17.2, 21.2]) box(shin, width(z) + 0.2 * s, width(z) + 0.2 * s, 0.36, C.dark, 0, 0, z);

  // One pipe on the inner side, under a cover as far as the clamp and bare from
  // there into the first collar.
  const run = group(shin, 0, -shinHalf(0) * s, 0);
  run.rotation.x = -Math.atan(0.566 * s / SHIN);
  box(run, 0.6 * s, 0.4, 12.2, C.dark, 0, 0, 9.2);
  cyl(run, 0.12, 0.12, 2.4, 10, C.brass, 0, -0.07, 16.2).rotation.x = Math.PI / 2;

  // The plate stands on five straps that grip its two sides. What is behind the
  // plate or the block has no ink: from far off it would print through them.
  const behind = (w, from, to, d, z) => flat(box(shin, w, to - from, d, C.dark, 0, (from + to) / 2, z));
  const under = 1.25 * s - 0.25;
  box(shin, 2.9 * s, 0.5, 10, C.bone, 0, 1.25 * s, 7.5);
  for (let i = 0; i < 5; i++) {
    const z = 3 + 2.25 * i;
    behind(2.9 * s, 0.75 * s, under, 0.3, z);
    for (const side of [-1, 1]) box(shin, 0.09, 0.65, 0.3, C.dark, side * (1.45 * s + 0.015), under + 0.075, z);
  }
  const words = (text, w, h, z, font) => {
    put(shin, plate(text, w, h, { bg: C.bone, fg: C.dark, ...font }), 0, 1.25 * s + 0.27, z, 0, -Math.PI / 2).rotation.z = Math.PI / 2;
  };
  words(n, 2.4 * s, 3.2 * s, 5.4);
  words(name, 5.2, 1, 9.8, { font: '700 100px "Martian Mono"' });

  // The clamp: a block in the role's paint, on a band round the shin.
  const at = 14.2, band = width(at) + 0.2 * s;
  box(shin, 2.9 * s, 0.5, 2.2, col, 0, 1.25 * s, at);
  box(shin, band, band, 0.8, C.dark, 0, 0, at);
  behind(band - 0.1, 0.6 * s, under, 0.7, at);
  bolts(shin, [-1, 1].map(x => [x * s, 1.25 * s + 0.25, at]), 0.3, C.brass, [0, 1, 0], { laid: true });
}

/** What tells one leg from the next. Each is part of the girder or the knee. */
const devices = {
  // The two straps round the girder that hold the tank's cradle.
  postgres(thigh) {
    for (const z of [THIGH / 2 - 1.9, THIGH / 2 + 1.9]) {
      for (const y of [-1, 1]) box(thigh, 2.42, 0.06, 0.3, C.dark, 0, y * 1.38, z);
      for (const x of [-1, 1]) box(thigh, 0.06, 2.82, 0.3, C.dark, x * 1.18, 0, z);
    }
  },
};

/** Build the leg of `role` at `role.th` degrees round the hull, the `index`th to
 * step. The foot joint is empty: the feet are a part of their own. */
export function buildHostLeg(role, index, parent) {
  const angle = role.th * Math.PI / 180, cx = Math.cos(angle), sz = Math.sin(angle), s = role.thin ? 0.78 : 1;
  const [thigh, shin, foot] = Array.from({ length: 3 }, () => group(parent));
  const leg = {
    def: role, thigh, shin, foot, L1: THIGH, L2: SHIN, phase: phases[index],
    hipLocal: V(cx * 15.6, 20.5, sz * 9.4), footHome: V(cx * role.fr, 0, sz * role.fr),
  };

  const hip = group(parent, ...leg.hipLocal.toArray());
  hip.rotation.y = -angle;
  const hipDrum = drum(hip, { radius: HIP, width: 2.8, circle: 1.7, sides: 44 });
  hipDrum.name = "hip-drum";
  hipDrum.rotation.x = Math.PI / 2;
  hipDrum.scale.setScalar(s);
  const stub = group(parent, cx * 12.6, 20.5, sz * 7.6);
  stub.rotation.y = -angle;
  // The hull is an ellipse, so the hip stands a little to one side of the bracket.
  hipBracket(stub, s, role.col === C.bone2 ? C.slate : C.tealD, { out: 3 * cx * cx + 1.8 * sz * sz, aside: -1.2 * cx * sz });

  girder(thigh, s, role.col);
  ram(thigh, s);
  const knee = drum(thigh, { radius: 2.5, width: 3.3, circle: 2, sides: 44, cap: role.col });
  knee.position.z = THIGH;
  knee.rotation.z = -Math.PI / 2;
  knee.scale.setScalar(s);
  shinBody(shin, s, role);
  devices[role.id]?.(thigh);
  return leg;
}
