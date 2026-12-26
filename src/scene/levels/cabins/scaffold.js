// The cabin rack, as design/briefs/finish-cabins.md has it: posts and beams on
// three floors, and the two stairs up its aisle. It is a frame for what stands in it.
import { bolts } from "../../shapes.js";
import { outline } from "../../../proof/fittings.js";
import { about, bar, block, mesh } from "./bars.js";
import { C, V, box, flat, prism } from "./cast.js";

const DECK = 0.12, HEAD = 12.6;
const ALONG = [-12.7, -5.3, -2.7, 4.7], ACROSS = [-6.4, -2.2, 2.2, 6.4];
// Heights to the tops of the beams, measured from the overlay deck's origin.
const FLOORS = [0.44, 4.34, 8.24, 12.06], BEAM = 0.22;
// The beams of the two long sides, and their inner faces, where the others end.
const LONG = 6.4, INNER = LONG - BEAM / 2;
// The post beside the crane's tower stands back from it.
const posts = ALONG.flatMap(x => ACROSS.map(z => x === -12.7 && z === -6.4 ? { x: -11.6, z, tower: true } : { x, z }));

// Two posts stand past the deck where its corners are cut across, so an iron shelf
// under each carries on from it, as the crane's plinth does. It is let into the
// edge, under the deck's iron strip.
const [corner, side] = [outline[3], outline[2]];
const edge = x => corner[1] + (x - corner[0]) * (side[1] - corner[1]) / (side[0] - corner[0]);
const shelves = posts.filter(({ x, z }) => Math.abs(z) + 0.15 > edge(x - 0.15)).map(post => {
  const { x, z, tower } = post;
  const [left, right] = about(x, tower ? 0.3 : 0.6), way = Math.sign(z), out = way * (Math.abs(z) + (tower ? 0.2 : 0.3));
  return { post, x, way, points: [[left, way * (edge(left) - 0.05)], [right, way * (edge(right) - 0.05)], [right, out], [left, out]] };
});
/** Where each goes into the deck's outer face, and which way, in the rack's frame. */
export const shelfSeats = shelves.map(({ x, way }) => ({ at: V(x, DECK / 2, way * edge(x)), into: V(0, 0, -way) }));

/** The posts with a foot, and whether each stands on the deck or on a shelf of its
 * own. The one beside the crane's tower has none. */
export const feet = posts.filter(({ tower }) => !tower).map((post, i) => {
  const shelf = shelves.findIndex(it => it.post === post);
  return { ...post, name: "foot-" + (i + 1), on: shelf < 0 ? "deck" : "shelf-" + (shelf + 1) };
});

// Each stair's lowest tread, which way it climbs, and where its handrail is: on
// the side away from Wyrwood's trunk, or from the other stair.
const TREAD = { wide: 1.6, high: 0.14, deep: 0.5, rise: 0.33, going: 0.42, count: 12 };
const STAIRS = [{ x: -3.7, y: 0.6, z: -5.75, way: 1, rail: -3.0 }, { x: -4, y: 4.5, z: 5.65, way: -1, rail: -4.7 }];

function stair(frame, { x, y, z, way, rail }, name) {
  const at = (step, across, up) => V(across, y + step * TREAD.rise + up, z + way * step * TREAD.going);
  const top = TREAD.high / 2, last = TREAD.count - 1, nosing = [];
  for (let i = 0; i < TREAD.count; i++) {
    const { y: middle, z: centre } = at(i, x, 0), front = centre - way * TREAD.deep / 2;
    box(frame, TREAD.wide, TREAD.high, TREAD.deep, C.slate, x, middle, centre);
    // Laid on, over the front edge.
    nosing.push(...block(about(x, TREAD.wide), [middle - top, middle + top + 0.01], [front - way * 0.01, front + way * 0.09].sort((a, b) => a - b), "-x+x-y" + (way > 0 ? "+z" : "-z")));
  }
  flat(mesh(frame, nosing, C.dark));
  // Two stringers, let into the treads. The lower stair's start in the deck. A
  // bar at each other end carries them from the beam beside the stair.
  const foot = y < 1 ? -0.82 : -0.6, head = last + 0.4, under = -0.16;
  const iron = [-1, 1].flatMap(s => {
    const line = x + s * (TREAD.wide / 2 - 0.12);
    return bar([at(foot, line, under), at(head, line, under)], 0.08, 0.2, { start: y > 1, end: true });
  });
  for (const step of y < 1 ? [head] : [foot, head]) {
    const end = at(step, 0, under);
    iron.push(...bar([V(x - TREAD.wide / 2, end.y, end.z), V(-2.72, end.y, end.z)], 0.12, 0.12, { start: true }));
  }
  mesh(frame, iron, C.dark).name = name + "-stringers";
  const high = 0.9 + top, hand = bar([at(-0.3, rail, high), at(last + 0.3, rail, high)], 0.04, 0.04, { start: true, end: true });
  for (const i of [0, last / 3, 2 * last / 3, last].map(Math.round)) {
    const { y: rest, z: centre } = at(i, rail, 0);
    hand.push(...block(about(rail, 0.04), [rest, rest + high], about(centre, 0.04), "-y+y"));
  }
  flat(mesh(frame, hand, C.dark)).name = name + "-rail";
}

export function scaffold({ frame }) {
  for (const { x, z } of posts) box(frame, 0.3, HEAD - DECK, 0.3, C.dark, x, (HEAD + DECK) / 2, z);
  for (const top of FLOORS) {
    const girder = (left, right, front, back) =>
      box(frame, right - left, BEAM, back - front, C.dark, (left + right) / 2, top - BEAM / 2, (front + back) / 2);
    girder(-11.75, 4.9, -LONG - BEAM / 2, -INNER);
    girder(-12.9, 4.9, INNER, LONG + BEAM / 2);
    // Turn the end beam back to the next post, clear of the tower.
    girder(-11.75, -11.4, -INNER, -2.31);
    girder(-12.8, -11.4, -2.31, -2.09);
    girder(-12.8, -12.3, -2.09, INNER);
    // The trunk needs more room beside the two lower tiers.
    girder(-5.75, top < 8 ? -5.44 : -5.2, -INNER, INNER);
    girder(-2.8, -2.15, -INNER, INNER);
    girder(4.15, 4.8, -INNER, INNER);
  }
  for (const [i, flight] of STAIRS.entries()) stair(frame, flight, "stair-" + (i + 1));
  for (const [i, { points }] of shelves.entries()) {
    const shelf = prism(frame, points, DECK, C.dark, 0, DECK, 0);
    shelf.rotation.x = Math.PI / 2;
    shelf.name = "shelf-" + (i + 1);
  }
  // A foot under each post, and on the two long sides a plate on each joint but
  // the highest, which is inside the bench deck. The post beside the tower has neither.
  const plates = [], heads = [];
  for (const { x, z, name } of feet) {
    mesh(frame, block(about(x, 0.5), [DECK, DECK + 0.06], about(z, 0.5)), C.dark).name = name;
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) heads.push([x + dx, DECK + 0.06, z + dz]);
    if (Math.abs(z) < 6) continue;
    const face = z + Math.sign(z) * 0.15;
    for (const top of FLOORS.slice(0, -1)) plates.push(...block(about(x, 0.4), [Math.max(top - BEAM / 2 - 0.2, DECK + 0.03), top - BEAM / 2 + 0.2], [face, face + Math.sign(z) * 0.03].sort((a, b) => a - b)));
  }
  bolts(frame, heads, 0.08, C.slate, [0, 1, 0], { laid: true });
  mesh(frame, plates, C.slate).name = "plates";
  // A pair of crossed rods on each floor of the long side away from the container.
  const rods = FLOORS.slice(1).flatMap((top, i) => {
    const foot = FLOORS[i] + 0.12, head = top - BEAM - 0.12, [from, to] = [-2.6, 4.6];
    return [...bar([V(from, foot, 6.49), V(to, head, 6.49)], 0.06), ...bar([V(from, head, 6.4), V(to, foot, 6.4)], 0.06)];
  });
  flat(mesh(frame, rods, C.dark)).name = "rods";
}
/** Its posts and beams, for its shadow. */
export function scaffoldShadow({ frame }) {
  for (const { x, z } of posts) box(frame, 0.3, HEAD - DECK, 0.3, C.dark, x, (HEAD + DECK) / 2, z);
  for (const top of FLOORS) {
    for (const z of [-6.4, 6.4]) box(frame, 17.2, BEAM, BEAM, C.dark, -3.9, top - BEAM / 2, z);
    for (const x of [-12.5, -5.5, -2.5, 4.5]) box(frame, 0.6, BEAM, 12.8, C.dark, x, top - BEAM / 2, 0);
  }
  for (const { x, y, z, way } of STAIRS) mesh(frame, bar([V(x, y, z), V(x, y + 11 * TREAD.rise, z + way * 11 * TREAD.going)], TREAD.wide, 0.3, { start: true, end: true }), C.dark);
}
