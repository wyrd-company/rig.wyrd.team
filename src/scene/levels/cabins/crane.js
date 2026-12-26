// The Menagerie crane, as design/briefs/finish-cabins.md has it. Its frame is the
// tower's, with y up from the underside of the overlay deck. What stands on the
// house is in the jib's own axes: x along it from the end of the back arm, y as in
// the frame and z across it.
import { ShapeUtils, Vector2 } from "three";
import { bolts, hatch } from "../../shapes.js";
import { about, bar, block, mesh } from "./bars.js";
import { C, V, box, cyl, flat, glow, group, prism, turned } from "./cast.js";
import { deckTop, hook, plinth } from "./landmarks.js";
import { JIB, JIB_BACK, TURN } from "./measures.js";

const JOINTS = Array.from({ length: 11 }, (_, i) => 1.5 + 2.2 * i);
const SLEWS = 23.65, FLOOR = 24, WALL = 1.4, EAVES = 26.3, ROOF = 26.4;

// --- The tower ------------------------------------------------------------------

function tower({ frame, joint }) {
  const g = group(frame), posts = [];
  joint("tower", g);
  for (const [side, x] of [["left", -0.8], ["right", 0.8]]) for (const [row, z] of [["outboard", -0.8], ["inboard", 0.8]]) {
    joint(row + "-" + side, box(g, 0.3, FLOOR - deckTop, 0.3, C.oxide, x, (FLOOR + deckTop) / 2, z));
    posts.push([x, z]);
  }
  // These narrow members already draw a line at the scale of the bank.
  const braces = [], rings = [];
  for (const y of JOINTS) for (const s of [-1, 1]) {
    if (y < SLEWS - 1) braces.push(
      ...bar([V(s * 0.8, y, s * 0.8), V(-s * 0.8, y + 2.2, s * 0.8)], 0.14),
      ...bar([V(s * 0.8, y, -s * 0.8), V(s * 0.8, y + 2.2, s * 0.8)], 0.14));
    rings.push(...bar([V(-0.8, y, s * 0.8), V(0.8, y, s * 0.8)], 0.12), ...bar([V(s * 0.8, y, -0.8), V(s * 0.8, y, 0.8)], 0.12));
  }
  flat(mesh(g, braces, C.oxide)).name = "tower-braces";
  flat(mesh(g, rings, C.oxide)).name = "tower-rings";
  // A plate on each post at each joint, on the faces away from the rack. Its edge
  // is at the post's outer corner, and with its bolts it stands out by 3 cm. The
  // credentials wire climbs the face of one post from 10.1 to 21.8 m, so its plates
  // start beside the wire, and at its bracket there is none.
  const plates = [], heads = { "-1": [], 1: [] };
  for (const y of JOINTS.slice(0, -1)) for (const [x, z] of posts) {
    const wired = x < 0 && z < 0;
    if (wired && Math.abs(y - 10.3) < 0.1) continue;
    const way = Math.sign(z), inward = -Math.sign(x), face = [z + way * 0.14, z + way * 0.17], [from, to] = wired ? [0.09, 0.4] : [-0.15, 0.35];
    plates.push(...block([x + inward * from, x + inward * to].sort((a, b) => a - b), about(y, 0.48), face.sort((a, b) => a - b)));
    for (const up of [-0.13, 0.13]) heads[way].push([x + inward * (wired ? 0.25 : 0), y + up, z + way * 0.17]);
  }
  // In the posts' own paint, which their line and their bolts stand out on. A darker
  // one is nearly black in the shade, and spots the tower beside the container.
  mesh(g, plates, C.oxide).name = "tower-plates";
  for (const [way, points] of Object.entries(heads)) bolts(g, points, 0.1, C.dark, [0, 0, +way], { laid: true }).name = "tower-bolts-" + (way > 0 ? "inboard" : "outboard");
  // A ladder up the inside of the face toward the tree.
  const ladder = [-0.22, 0.22].flatMap(x => block(about(x, 0.05), [deckTop, FLOOR], about(0.52, 0.05), "-y+y"));
  for (let y = 0.6; y < SLEWS; y += 0.6) ladder.push(...bar([V(-0.22, y, 0.52), V(0.22, y, 0.52)], 0.045));
  flat(mesh(g, ladder, C.oxideD)).name = "ladder";
}

// --- The house --------------------------------------------------------------------

/** A window's dark frame, open at the top, with a mullion. It faces +z. As on a
 * cabin, only its outer edge has a line: one beside the panes would lie on the light. */
const PANE = { wide: 2, high: 1, y: 25.4 };
function surround(parent, x, z, turn) {
  const g = group(parent, x * (WALL - 0.03), PANE.y, z * (WALL - 0.03)), w = PANE.wide / 2, h = PANE.high / 2, band = 0.1, deep = [0, 0.1];
  g.rotation.y = turn;
  const out = w + band, foot = -h - band;
  flat(mesh(g, [
    ...block([-out, -w], [foot, h], deep, "-x-y-z"), ...block([w, out], [foot, h], deep, "+x-y-z"),
    ...block([-w, w], [foot, -h], deep, "-x+x-y-z"), ...block(about(0, 0.08), [-h, h], deep, "-y-z"),
  ], C.dark));
  mesh(g, block([-out, out], [foot, h], deep, "+y-z+z"), C.dark);
}

function house(frame) {
  // A bolt lies on the middle of every other side of the slewing ring.
  const ring = 1.55, sides = 44;
  cyl(frame, ring, ring, FLOOR - SLEWS, sides, C.dark, 0, (FLOOR + SLEWS) / 2, 0);
  for (let i = 0; i < sides; i += 2) {
    const angle = (2 * i + 1) * Math.PI / sides, r = ring * Math.cos(Math.PI / sides), way = [Math.sin(angle), 0, Math.cos(angle)];
    bolts(frame, [[r * way[0], (FLOOR + SLEWS) / 2, r * way[2]]], 0.13, C.brass, way, { laid: true });
  }
  box(frame, 2 * WALL, EAVES - FLOOR, 2 * WALL, C.oxide, 0, (EAVES + FLOOR) / 2, 0);
  box(frame, 2 * WALL + 0.16, ROOF - EAVES, 2 * WALL + 0.16, C.dark, 0, (ROOF + EAVES) / 2, 0).name = "roof";
  glow(frame, PANE.wide, PANE.high, C.win, WALL + 0.02, PANE.y, 0, Math.PI / 2);
  glow(frame, PANE.wide, PANE.high, C.win, 0, PANE.y, -WALL - 0.02, Math.PI);
  surround(frame, 1, 0, Math.PI / 2);
  surround(frame, 0, -1, Math.PI);
  hatch(frame, 0.9, 1.85, C.oxideD, 0.2, 25.08, WALL);
  // The walkway goes round the two sides that have no window and no wire.
  const out = 2.1, deck = 24.1, rail = out - 0.05, end = WALL - 0.05;
  prism(frame, [[-out, -WALL], [-WALL + 0.03, -WALL], [-WALL + 0.03, WALL - 0.03], [WALL, WALL - 0.03], [WALL, out], [-out, out]], 0.13, C.dark, 0, deck, 0)
    .rotation.x = Math.PI / 2;
  const posts = [-1.35, -0.31, 0.73, 1.77].flatMap(z => [[-rail, z], [-z, rail]]);
  flat(mesh(frame, [
    ...posts.flatMap(([x, z]) => block(about(x, 0.05), [deck, deck + 1], about(z, 0.05), "-y+y")),
    ...[0.5, 1].flatMap(up => bar([[-WALL, -end], [-rail, -end], [-rail, rail], [end, rail], [end, WALL]].map(([x, z]) => V(x, deck + up, z)), 0.05)),
  ], C.dark));
}

// --- The jib ----------------------------------------------------------------------

const LOW = 26.75, HIGH = 27.65, CHORD = 0.2, ACROSS = 0.35, BOX = [1.9, 8.2], NARROWS = 20;
const lower = LOW + CHORD / 2, upper = HIGH - CHORD / 2;
const start = V(...JIB_BACK), run = V(...JIB).sub(start).setY(0), LONG = run.length();
const TOWER_AT = -start.clone().setY(0).dot(run) / LONG;
const HOOK_AT = hook.clone().sub(start).setY(0).dot(run) / LONG;
const JIB_TURN = Math.atan2(-run.z, run.x);
/** The jib's own axes, in the crane's. */
function onJib(frame) {
  const g = group(frame, start.x, 0, start.z);
  g.rotation.y = JIB_TURN;
  return g;
}

/** A point in the jib's axes, in the crane's. */
const inCrane = at => at.applyAxisAngle(V(0, 1, 0), JIB_TURN).add(V(start.x, 0, start.z));

// The registry line runs inside the closed box, from a hole in its end face to
// one in its underside. Each is where the line crosses the face and which way it
// goes in from there: how far along, up and across for the hole's depth.
const HOLES = { end: { at: V(BOX[0], 27.561, 0.1165), into: V(0.15, -0.006, -0.065) }, under: { at: V(7.877, LOW, -0.038), into: V(-0.036, 0.05, 0.019) } };
/** The box beam, closed all round, with the two blind holes sunk in it. */
function boxBeam(parent) {
  const [x0, x1] = BOX, half = 0.45, faces = block(BOX, [LOW, HIGH], [-half, half], "-x-y");
  const sink = (rect, { at, into }, [u, v]) => {
    const rim = Array.from({ length: 8 }, (_, i) => at.clone().addScaledVector(u, 0.06 * Math.cos(i * Math.PI / 4)).addScaledVector(v, 0.06 * Math.sin(i * Math.PI / 4)));
    const flatten = p => new Vector2(p.dot(u), p.dot(v)), all = [...rect, ...rim];
    for (const triangle of ShapeUtils.triangulateShape(rect.map(flatten), [rim.map(flatten)])) faces.push(triangle.map(i => all[i]));
    const foot = rim.map(p => p.clone().add(into));
    for (const i of rim.keys()) faces.push([rim[i], rim[(i + 1) % 8], foot[(i + 1) % 8], foot[i]]);
    faces.push([foot[0], foot[1], foot[2], foot[3]], [foot[0], foot[3], foot[4], foot[7]], [foot[4], foot[5], foot[6], foot[7]]);
  };
  // Each pair of axes turns the way that its face looks out.
  sink([V(x0, LOW, -half), V(x0, LOW, half), V(x0, HIGH, half), V(x0, HIGH, -half)], HOLES.end, [V(0, 0, 1), V(0, 1, 0)]);
  sink([V(x0, LOW, -half), V(x1, LOW, -half), V(x1, LOW, half), V(x0, LOW, half)], HOLES.under, [V(1, 0, 0), V(0, 0, 1)]);
  mesh(parent, faces, C.oxide).name = "jib";
}

function jib(g) {
  boxBeam(g);
  const low = z => V(0, lower, z), at = (x, p) => p.clone().setX(x), top = V(0, upper, 0), feet = [low(-ACROSS), low(ACROSS)];
  // Two chords below and one above, let into the box, and to a point at the tip.
  const tip = LONG - 0.2, along = (y, z, end) => [V(8.1, y, z), V(NARROWS, y, z), V(tip, ...end)];
  mesh(g, bar(along(upper, 0, [lower + 0.05, 0]), CHORD), C.oxide).name = "chords";
  // The lower two are paint alone. From the ground their line left no red on them.
  flat(mesh(g, [-1, 1].flatMap(s => bar(along(lower, s * ACROSS, [lower, s * 0.05]), CHORD)), C.oxide)).name = "lower-chords";
  box(g, 0.32, 0.34, 0.34, C.oxide, LONG - 0.16, lower + 0.02, 0);
  // A brace every 1.15 m on each side. The two falls go through the bay before
  // the jib narrows, so it has none, and a frame at each end.
  const braces = [], bays = 9, pitch = 1.15, last = BOX[1] + bays * pitch, sides = [[feet[0], feet[1]], [feet[0], top], [feet[1], top]];
  // Between the lower chords a brace is a flat, of which only the underside is
  // drawn. The sides of a bar would catch the sun there, and show as specks.
  const brace = (a, b, level) => level ? bar([a, b], 0.1).slice(0, 1) : bar([a, b], 0.1);
  for (let i = 0; i < bays; i++) for (const [n, [a, b]] of sides.entries()) {
    const ends = i % 2 ? [a, b] : [b, a];
    braces.push(...brace(at(BOX[1] + i * pitch, ends[0]), at(BOX[1] + (i + 1) * pitch, ends[1]), n === 0));
  }
  for (const x of [last, NARROWS]) for (const [n, [a, b]] of sides.entries()) braces.push(...brace(at(x, a), at(x, b), n === 0));
  flat(mesh(g, braces, C.oxide));
  // The back arm, with the pendants' cross piece at its end.
  for (const s of [-1, 1])
    mesh(g, bar([V(0.1, lower, s * ACROSS), V(2, lower, s * ACROSS)], CHORD, CHORD, { start: true, end: true }), C.oxide).name = "back-arm-" + (s > 0 ? "right" : "left");
  box(g, CHORD, CHORD, 1.0, C.oxide, 0.1, lower, 0);
}

// What carries the jib, and what holds its two ends up.
const PIN = V(TOWER_AT, 31.5, 0), SEATS = [-0.45, 0.45].map(x => TOWER_AT + x);
function rigging(g) {
  for (const [i, x] of SEATS.entries()) box(g, 0.24, LOW - ROOF, 1.7, C.dark, x, (LOW + ROOF) / 2, 0).name = "seat-" + (i + 1);
  // The A-frame stands on the roof, a side to each side of the jib.
  for (const z of [-0.65, 0.65]) {
    const foot = x => V(TOWER_AT + x, ROOF, z), head = PIN.clone().setZ(z), tie = 0.45;
    mesh(g, [-0.9, 0.9].flatMap(x => bar([foot(x), head], 0.2)), C.oxide);
    flat(mesh(g, bar([foot(-0.9).lerp(head, tie), foot(0.9).lerp(head, tie)], 0.12), C.oxide));
    for (const x of [-0.9, 0.9]) box(g, 0.36, 0.06, 0.3, C.dark, TOWER_AT + x, ROOF + 0.03, z);
    box(g, 0.34, 0.36, 0.26, C.oxide, PIN.x, PIN.y, z);
  }
  const pin = cyl(g, 0.12, 0.12, 1.72, 10, C.brass, PIN.x, PIN.y, 0);
  pin.rotation.x = Math.PI / 2;
  // Each pendant is three links joined by plates.
  for (const [name, x] of [["back", 0.1], ["front", NARROWS]]) for (const z of [-ACROSS, ACROSS]) {
    const a = PIN.clone().setZ(z), b = V(x, lower, z), way = b.clone().sub(a).normalize();
    const faces = bar([a, b], 0.1);
    for (const t of [1 / 3, 2 / 3]) {
      const middle = a.clone().lerp(b, t);
      faces.push(...bar([middle.clone().addScaledVector(way, -0.22), middle.clone().addScaledVector(way, 0.22)], 0.16, 0.2, { start: true, end: true }));
    }
    flat(mesh(g, faces, C.dark)).name = `pendant-${name}-${z > 0 ? "right" : "left"}`;
  }
}

// --- The winch, the rope and the hook block -----------------------------------------

const DRUM = V(3.8, 28.3, 0), WOUND = 0.45, SIDES = 24;
function winch(g) {
  const w = group(g, DRUM.x, DRUM.y, 0);
  // Turned about the drum's own axis, which lies across the jib. A profile is
  // [radius, how far to the right] and faces out where it goes to the right. Each
  // of its stretches is a surface of its own, with a hard edge to the next.
  const spin = (profile, paint, name, sides = SIDES) => {
    const piece = group(w);
    piece.name = name;
    profile.slice(1).forEach((to, i) => { turned(piece, [profile[i], to], paint, 0, 0, 0, sides).rotation.x = Math.PI / 2; });
  };
  // Five turns of rope, with a shallow groove to each side of every one.
  const half = 0.31, thick = 0.06;
  const wound = Array.from({ length: 11 }, (_, i) => [WOUND - (i % 2 ? 0 : 0.045), (i / 5 - 1) * half]);
  turned(w, wound, C.rope, 0, 0, 0, SIDES).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const [left, right] = s > 0 ? [half, half + thick] : [-half - thick, -half], hand = s > 0 ? "right" : "left";
    spin([[s > 0 ? 0.4 : 0, left], [0.6, left], [0.6, right], [s > 0 ? 0 : 0.4, right]], C.dark, "flange-" + hand);
    // The drum turns on a journal at each end, from the flange into the bearing.
    const journal = cyl(w, 0.08, 0.08, 0.05, 10, C.dark, 0, 0, s * (half + thick + 0.025));
    journal.rotation.x = Math.PI / 2;
    journal.name = "journal-" + hand;
    // A bearing stands on the box beside each flange, with the hub's end in it.
    const foot = HIGH - DRUM.y, stand = prism(w, [[-0.34, foot], [0.34, foot], [0.15, 0.16], [-0.15, 0.16]], 0.05, C.oxide, 0, 0, s > 0 ? 0.395 : -0.445);
    stand.name = "winch-" + hand;
    spin(s > 0 ? [[0.09, 0.4], [0.09, 0.5], [0, 0.5]] : [[0, -0.5], [0.09, -0.5], [0.09, -0.4]], C.brass, "hub-" + hand, 10);
  }
  box(g, 0.5, 0.58, 0.62, C.dark, 2.87, HIGH + 0.29, 0).name = "motor";
}

// A wheel's rope runs at this radius, on a rim that is half the rope's thickness less.
const ROPE = 0.05, TURNS = 0.35, RIM = TURNS - ROPE / 2;
const SHEAVE = V(HOOK_AT - TURNS, 27.95, 0.2), WHEEL = V(HOOK_AT, hook.y + 0.08, 0);
const slope = x => 28.75 + (SHEAVE.y + TURNS - 28.75) * (x - DRUM.x) / (SHEAVE.x - DRUM.x);
const ROLLERS = [9.35, 12.8, 16.25], SADDLES = [-0.5, 0.52].map(x => SHEAVE.x + x), EIGHTH = Math.PI / 8;
/** Where one piece bears on another and does not lie wholly on it, or goes into it
 * from above, for the solids' declarations, as in `cradle`. */
export const craneSeats = [
  ...SEATS.map((x, i) => ["jib", "seat-" + (i + 1), V(x, LOW, 0)]), ...SADDLES.map((x, i) => ["saddle-" + (i + 1), "chords", V(x, HIGH, 0)]),
].map(([above, below, at]) => [above, below, inCrane(at)]);
/** The drum's hold at each end, from its flange through the journal into the
 * bearing, and the iron that the rope ends in, on the bar behind the wheels: the
 * two pieces, where they meet and which way the first goes into the second. */
export const held = [
  ...[-1, 1].flatMap(s => {
    const hand = s > 0 ? "right" : "left", at = z => V(DRUM.x + 0.03, DRUM.y + 0.02, s * z), into = V(0, 0, s);
    return [["flange-" + hand, "journal-" + hand, at(0.37), into], ["journal-" + hand, "winch-" + hand, at(0.395), into]];
  }),
  ["rope-end", "saddle-1", V(SADDLES[0] + 0.05, HIGH + 0.06, -0.2), V(-1, 0, 0)],
].map(([from, to, at, into]) => [from, to, inCrane(at), into.clone().applyAxisAngle(V(0, 1, 0), JIB_TURN)]);
// The wheels the rope goes round: the middle of each, and which way its axle lies.
export const wheels = [
  { name: "sheave-1", at: V(SHEAVE.x, SHEAVE.y, 0.2), axle: "z", rim: RIM }, { name: "sheave-2", at: V(SHEAVE.x, SHEAVE.y, -0.2), axle: "z", rim: RIM },
  { name: "hook-wheel", at: WHEEL, axle: "x", rim: 0.2 - ROPE / 2 },
];
const turn = (z, from, to) => Array.from({ length: to - from + 1 }, (_, i) => (from + i) * EIGHTH)
  .map(angle => V(SHEAVE.x + TURNS * Math.sin(angle), SHEAVE.y + TURNS * Math.cos(angle), z));
/** The middle of the rope, in the jib's axes. From the drum's top it goes over the
 * rollers and the first sheave, down and round the hook block's wheel, up and right
 * over the second, and leaves that one straight down into the fastening behind it. */
export const ropePath = [
  V(DRUM.x, 28.75, 0), V(ROLLERS[2], slope(ROLLERS[2]), 0), ...turn(0.2, 0, 4),
  ...Array.from({ length: 9 }, (_, i) => V(HOOK_AT, WHEEL.y - 0.2 * Math.sin(i * EIGHTH), 0.2 * Math.cos(i * EIGHTH))),
  ...turn(-0.2, -4, 4).reverse(), V(SHEAVE.x - TURNS, 27.70, -0.2),
];
function ropeway(g) {
  // One skin in two meshes, the run along the jib and what hangs at its end, so that
  // neither takes in the space under the jib, where a lantern hangs. It is square in
  // section, which is meant: it is 2 pixels across.
  const skin = bar(ropePath, ROPE), along = 4 * 2;
  for (const [name, faces] of [["rope-run", skin.slice(0, along)], ["rope-falls", skin.slice(along)]]) {
    const rope = mesh(g, faces, C.rope);
    rope.name = name;
    rope.userData.flats = true;
  }
  for (const x of ROLLERS) {
    const y = slope(x) - 0.125, roller = cyl(g, 0.1, 0.1, 0.3, 8, C.dark, x, y, 0);
    roller.rotation.x = Math.PI / 2;
    mesh(g, [-1, 1].flatMap(s => bar([V(x, HIGH, s * 0.07), V(x, y + 0.06, s * 0.17)], 0.05, 0.12, { up: V(1, 0, 0), end: true })), C.oxide);
  }
  // Two wheels between two cheeks, on two bars across the upper chord.
  for (const [i, x] of SADDLES.entries()) box(g, 0.1, 0.12, 0.74, C.dark, x, HIGH + 0.06, 0).name = "saddle-" + (i + 1);
  for (const s of [-1, 1]) {
    const wheel = cyl(g, RIM, RIM, 0.09, 20, C.dark, SHEAVE.x, SHEAVE.y, s * 0.2);
    wheel.rotation.x = Math.PI / 2;
    wheel.name = s > 0 ? "sheave-1" : "sheave-2";
    prism(g, [[-0.58, 0], [0.6, 0], [0.6, 0.12], [0.14, 0.46], [-0.14, 0.46], [-0.58, 0.12]], 0.05, C.oxide, SHEAVE.x, HIGH, s > 0 ? 0.3 : -0.35);
  }
  const axle = cyl(g, 0.08, 0.08, 0.8, 8, C.brass, SHEAVE.x, SHEAVE.y, 0);
  axle.rotation.x = Math.PI / 2;
  // The rope's end is made fast in an iron on the bar behind the wheels.
  mesh(g, block([SADDLES[0], SHEAVE.x - RIM + 0.005], [HIGH + 0.005, HIGH + 0.115], about(-0.2, 0.13)), C.dark).name = "rope-end";
}

function hookBlock(g, frame) {
  for (const x of [-0.13, 0.08]) {
    const cheek = prism(g, [[-0.26, -0.36], [0.26, -0.36], [0.33, 0.06], [0.2, 0.42], [-0.2, 0.42], [-0.33, 0.06]], 0.05, C.mustard, HOOK_AT + x, hook.y, 0);
    cheek.rotation.y = Math.PI / 2;
  }
  for (const [r, long, sides, paint, name] of [[0.2 - ROPE / 2, 0.1, 12, C.dark, "hook-wheel"], [0.09, 0.36, 10, C.brass, ""]]) {
    const wheel = cyl(g, r, r, long, sides, paint, WHEEL.x, WHEEL.y, 0);
    wheel.rotation.z = Math.PI / 2;
    wheel.name = name;
  }
  // The slings hang from its underside, so it is turned as the container is.
  const plate = box(frame, 0.62, 0.08, 0.54, C.dark, hook.x, hook.y - 0.36, hook.z);
  plate.rotation.y = TURN;
}

// Two of the lantern lines pass beside the weights as the levels draw apart, 1 m
// from the jib's middle, so the weights and their straps are no wider than this.
const WEIGHT = 0.85, STRAP = 0.12, HEAVY = [25.1, 26.6];
const slabs = [0, 1, 2].map(i => [0.2 + i * 0.675, 0.85 + i * 0.675]), STRAPS = [0.525, 1.875], BEARERS = [-0.5, 0.5];
/** How the weights are carried, from each slab down to the bearers under all
 * three, from those to the two straps round them, and from the straps up to the
 * back arm: the upper piece, the lower, and where they meet in the crane's frame. */
export const cradle = [
  ...slabs.flatMap(([from, to], i) => BEARERS.map((z, n) => ["slab-" + (i + 1), "bearer-" + (n + 1), V((from + to) / 2, HEAVY[0], z)])),
  ...BEARERS.flatMap((z, n) => STRAPS.map((x, i) => ["bearer-" + (n + 1), "strap-" + (i + 1), V(x, HEAVY[0] - 0.1, z)])),
  ...STRAPS.flatMap((x, i) => [-ACROSS, ACROSS].map(z => ["back-arm-" + (z > 0 ? "right" : "left"), "strap-" + (i + 1), V(x, LOW, z)])),
].map(([above, below, at]) => [above, below, inCrane(at)]);
function counterweights(g) {
  for (const [i, along] of slabs.entries()) mesh(g, block(along, HEAVY, [-WEIGHT, WEIGHT]), C.dark).name = "slab-" + (i + 1);
  for (const [n, z] of BEARERS.entries())
    mesh(g, block([slabs[0][0], slabs[2][1]], [HEAVY[0] - 0.1, HEAVY[0]], about(z, 0.12)), C.oxide).name = "bearer-" + (n + 1);
  const side = WEIGHT + STRAP / 2, foot = HEAVY[0] - 0.1 - STRAP / 2, head = HEAVY[1] + STRAP / 2;
  for (const [i, x] of STRAPS.entries()) {
    const strap = group(g), round = [[head, 0], [head, -side], [foot, -side], [foot, side], [head, side], [head, 0]];
    strap.name = "strap-" + (i + 1);
    mesh(strap, bar(round.map(([y, z]) => V(x, y, z)), STRAP, 0.14, { up: V(1, 0, 0) }), C.oxide);
    // It is held to the arm's two chords.
    for (const z of [-ACROSS, ACROSS]) box(strap, 0.1, 0.1, 0.1, C.oxide, x, LOW - 0.02, z);
  }
}

export function crane(ctx) {
  plinth(ctx);
  tower(ctx);
  house(ctx.frame);
  const g = onJib(ctx.frame);
  jib(g);
  rigging(g);
  winch(g);
  ropeway(g);
  hookBlock(g, ctx.frame);
  counterweights(g);
}

/** The same outline in few faces, for its shadow. */
export function craneShadow({ frame }) {
  for (const x of [-0.8, 0.8]) for (const z of [-0.8, 0.8]) box(frame, 0.3, FLOOR - deckTop, 0.3, C.oxide, x, (FLOOR + deckTop) / 2, z);
  mesh(frame, JOINTS.slice(0, -1).flatMap(y => [-1, 1].flatMap(s => [
    ...bar([V(s * 0.8, y, s * 0.8), V(-s * 0.8, y + 2.2, s * 0.8)], 0.14), ...bar([V(s * 0.8, y, -s * 0.8), V(s * 0.8, y + 2.2, s * 0.8)], 0.14),
  ])), C.oxide);
  box(frame, 3, ROOF - SLEWS, 3, C.oxide, 0, (ROOF + SLEWS) / 2, 0);
  const g = onJib(frame);
  box(g, LONG, HIGH - LOW, 0.8, C.oxide, LONG / 2, (LOW + HIGH) / 2, 0);
  box(g, 2, 1.5, 2 * WEIGHT, C.dark, 1.2, 25.85, 0);
  box(g, 1.7, 1.2, 0.9, C.dark, 3.5, 28.2, 0);
  mesh(g, [-0.65, 0.65].flatMap(z => [-0.9, 0.9].flatMap(x => bar([V(TOWER_AT + x, ROOF, z), PIN.clone().setZ(z)], 0.2))), C.oxide);
  mesh(g, [0.1, NARROWS].flatMap(x => bar([PIN, V(x, lower, 0)], 0.1, 0.3)), C.dark);
  box(g, 0.05, SHEAVE.y - WHEEL.y, 0.45, C.dark, HOOK_AT, (SHEAVE.y + WHEEL.y) / 2, 0);
  box(g, 0.3, 0.8, 0.6, C.mustard, HOOK_AT, hook.y, 0);
}
