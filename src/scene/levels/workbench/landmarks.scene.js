// The four landmarks: a plate each on a rack, and the machine it stands for on the
// deck. The brief is design/briefs/finish-workbench.md.
import {
  BufferGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group,
  IcosahedronGeometry, LatheGeometry, PlaneGeometry, RingGeometry, Shape, TorusGeometry, TubeGeometry, Vector2,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { beam, sph } from "../../../proof/primitives.js";
import { bolts } from "../../shapes.js";
import { V, C, add, box, cyl, flat, group, prism } from "../cabins/cast.js";
import { seat } from "./seat.js";
import { plateBody } from "./tools.scene.js";
import { landmarkPeg } from "./pegs.js";

const { PI, sin, cos, abs, sign, asin, atan2 } = Math;
const range = (count, value) => Array.from({ length: count }, (_, i) => value(i));
const mix = (a, b, t) => a + (b - a) * t;

/** A body turned about its own y, or about z where it faces forward. Its profile is
 * radius and height, from the back round the outside to the front. It is smooth
 * along each band, and has a hard edge between one band and the next. */
function turned(parent, bands, sides, paint, forward = false) {
  const geometry = mergeGeometries(bands.map(band => new LatheGeometry(band.map(point => new Vector2(...point)), sides)));
  return add(parent, forward ? geometry.rotateX(PI / 2) : geometry, paint);
}
/** One smooth skin over rows of points. Where two rows meet in a point it has one triangle and not two. */
function skin(rows) {
  const across = rows[0].length, points = rows.flat(), faces = [];
  const face = (...corners) => {
    const [a, b, c] = corners.map(i => points[i]);
    if (a.distanceTo(b) > 1e-6 && b.distanceTo(c) > 1e-6 && c.distanceTo(a) > 1e-6) faces.push(...corners);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < across; j++) {
    const a = i * across + j;
    face(a, a + 1, a + across);
    face(a + 1, a + across + 1, a + across);
  }
  const geometry = new BufferGeometry().setFromPoints(points);
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
/** A plate with an outline that bends, shaded round where it does. */
function rounded(parent, points, depth, paint) {
  const shape = new Shape(points.map(point => new Vector2(...point)));
  return add(parent, toCreasedNormals(new ExtrudeGeometry(shape, { depth, bevelEnabled: false }), 0.6), paint);
}
/** A bar without its two ends, which are inside what it joins. `axis` is the way it runs. */
function endless(bar, axis) {
  const first = axis === "y" ? 12 : 24;
  bar.geometry.setIndex([...bar.geometry.index.array].filter((_, i) => i < first || i >= first + 12));
  return bar;
}
/** The four corners round a middle, on the ground. */
const corners = (x, z, y = 0) => [[-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]];

// --- The Boat -------------------------------------------------------------------
// Three lifeboats, alike. `s` runs from -1 at one end of a hull to 1 at the other.
const LENGTH = 1.7;
const beamAt = s => 0.8 * (1 - abs(s) ** 2.4);
const depthAt = s => 0.8 * (1 - abs(s) ** 3.4);
/** A point on a hull's skin. `turn` is 0 at the keel and a quarter turn at each side. */
function onHull(s, turn, out = 0) {
  const across = sign(turn) * abs(sin(turn)) ** 0.8, down = cos(turn) ** 0.8;
  return V(LENGTH * s, -depthAt(s) * down - out * down, beamAt(s) * across + out * across);
}
/** A flat strip laid along a hull, at the turn `at` gives, 4 cm wide. */
const strip = (from, to, steps, at) => skin([-1, 1].map(edge => range(steps + 1, i => {
  const s = mix(from, to, i / steps), turn = at(s, i);
  return onHull(s, turn + edge * 0.02 / Math.max(0.3, depthAt(s)), 0.012);
})));
// Closer together toward the ends, where a hull bends most.
const stations = range(23, i => sign(i - 11) * (1 - (1 - abs(i / 11 - 1)) ** 1.25));

function lifeboat(g) {
  add(g, skin(range(17, j => stations.map(s => onHull(s, (j / 16 - 0.5) * PI)))), C.oxide);
  const keel = stations.slice(2, -2);
  rounded(g, [
    ...keel.map(s => [LENGTH * s, -depthAt(s) - 0.05 * (1 - (s / stations.at(-3)) ** 4)]),
    ...[0.8, 0.5, -0.5, -0.8].map(s => [LENGTH * s * 0.97, -depthAt(s) + 0.06]),
  ], 0.1, C.dark).position.z = -0.05;
  for (const side of [-1, 1]) {
    for (const turn of [0.62, 1.02]) flat(add(g, strip(-0.9, 0.9, 20, () => side * turn), C.dark));
    // The life line hangs in six loops from under the gunwale.
    flat(add(g, strip(-0.87, 0.87, 42, (s, i) => {
      const loop = (i % 7) / 7, drop = 0.07 + 0.48 * loop * (1 - loop);
      return side * Math.acos((drop / depthAt(s)) ** 1.25);
    }), C.bone));
  }
  const rim = [...stations.map(s => [s, 1]), ...[...stations].reverse().map(s => [s, -1])]
    .map(([s, side]) => [s * (LENGTH + 0.02), side * (beamAt(s) + 0.05)]);
  const gunwale = rounded(g, rim, 0.12, C.bone);
  gunwale.rotation.x = PI / 2;
  gunwale.position.y = 0.08;

  // The shelter, with rounded ends. Its door is on the side a boat is seen from.
  const end = (x, way) => range(7, i => [x - way * 0.4 * cos(i * PI / 12), 0.06 + 0.46 * sin(i * PI / 12)]);
  const shelter = rounded(g, [...end(0.75, -1), ...end(-0.35, 1).reverse()], 0.88, C.bone);
  shelter.position.z = -0.44;
  for (const side of [-1, 1]) for (const x of [-0.3, 0.12]) {
    const port = group(g, x, 0.31, side * 0.44);
    if (side < 0) port.rotation.y = PI;
    turned(port, [[[0.13, -0.03], [0.13, 0.04]], [[0.13, 0.04], [0, 0.04]]], 16, C.dark, true);
    add(port, new CircleGeometry(0.09, 16), C.win, 0, 0, 0.05, true);
  }
  box(g, 0.36, 0.38, 0.06, C.dark, 0.65, 0.27, 0.44);
  box(g, 0.24, 0.3, 0.06, C.oxide, 0.65, 0.26, 0.47);
}

function davit(g, x) {
  const foot = V(x, 1.4, -3.9), elbow = V(x, 2.85, -3.9), tip = V(x, 2.68, 0.03);
  box(g, 0.5, 0.08, 0.42, C.oxide, x, 1.44, foot.z);
  bolts(g, [-0.17, 0.17].map(dx => [x + dx, 1.48, foot.z]), 0.1, C.bone, [0, 1, 0], { laid: true });
  beam(g, foot, elbow, 0.14, 0.14, C.dark);
  endless(beam(g, V(x, 2.45, foot.z), elbow.clone().lerp(tip, 0.46), 0.11, 0.11, C.dark), "z");
  beam(g, elbow, tip, 0.14, 0.14, C.dark);
  // The wheel is on the nose of the arm, and the two falls run over it to the block.
  const wheel = group(g, x, 2.64, 0);
  turned(wheel, [[[0.16, 0], [0.16, 0.1]], [[0.16, 0.1], [0, 0.1]]], 20, C.dark, true);
  bolts(wheel, [[0, 0, 0.1]], 0.1, C.brass, [0, 0, 1], { laid: true });
  for (const dx of [-0.13, 0.13]) endless(box(g, 0.04, 1.2, 0.04, C.dark, x + dx, 2.04, 0.05), "y");
  box(g, 0.34, 0.24, 0.16, C.brass, x, 1.36, 0.05);
  endless(box(g, 0.05, 1.06, 0.05, C.dark, x, 0.76, 0.05), "y");
  add(g, new TorusGeometry(0.062, 0.022, 4, 8), C.brass, x, 0.15, 0.05);
}

function boats(g) {
  for (const x of [-4.6, 0, 4.6]) {
    lifeboat(group(g, x));
    for (const dx of [-1.3, 1.3]) davit(g, x + dx);
  }
}

// --- The Beholder ----------------------------------------------------------------
const spine = new CatmullRomCurve3([V(0, 0.6, 0), V(0.4, 3, 0), V(2.4, 5.25, -0.35), V(3.8, 6.4, -0.45)]);

/** Turn a group's +z to the way the eye looks. */
function look(g) {
  g.position.set(3.8, 7.2, 0);
  g.quaternion.setFromUnitVectors(V(0, 0, 1), V(-0.85, -0.59, 1).normalize());
}
// The ball is open behind the bezel. A direction on the rim of that opening, from its top.
const OPEN = 0.64;
const onRim = turn => V(sin(OPEN) * sin(turn), sin(OPEN) * cos(turn), cos(OPEN));
// The lid is cut off flat. Its edge dips toward the iris at each side, where it goes
// in behind the bezel, and stands higher at the back.
const LEAVES = 1.62;
const [crown, edge] = (() => {
  const side = onRim(LEAVES), back = V(0, sin(0.5), -cos(0.5));
  const normal = V(1, 0, 0).cross(back.clone().sub(side)).normalize(), middle = normal.clone().multiplyScalar(normal.dot(side));
  const toBack = back.clone().sub(middle), across = normal.clone().cross(toBack), from = side.clone().sub(middle);
  const turn = atan2(from.dot(across), from.dot(toBack));
  return [normal, range(43, i => {
    const angle = turn * (1 - i / 21);
    return middle.clone().addScaledVector(toBack, cos(angle)).addScaledVector(across, sin(angle));
  })];
})();
/** A ball of even triangles, cut by planes through it. Of each plane it keeps the
 * side its normal points to, from `least` radii along it. */
function cutBall(radius, cuts) {
  const source = new IcosahedronGeometry(1, 10).attributes.position, corners = [];
  for (let i = 0; i < source.count; i += 3) {
    let face = [0, 1, 2].map(k => V(source.getX(i + k), source.getY(i + k), source.getZ(i + k)));
    for (const [normal, least] of cuts) face = face.flatMap((a, k) => {
      const b = face[(k + 1) % face.length], from = normal.dot(a) - least, to = normal.dot(b) - least;
      return [...(from >= 0 ? [a] : []), ...(from * to < 0 ? [a.clone().lerp(b, from / (from - to))] : [])];
    });
    for (let k = 2; k < face.length; k++) corners.push(face[0], face[k - 1], face[k]);
  }
  const geometry = new BufferGeometry().setFromPoints(corners.map(p => p.clone().multiplyScalar(radius)));
  geometry.setAttribute("normal", new Float32BufferAttribute(corners.flatMap(p => p.clone().normalize().toArray()), 3));
  return geometry;
}

function eye(g) {
  // Lid and ball meet at the lid's edge, so neither has faces inside the other.
  const open = [V(0, 0, -1), -cos(OPEN)], least = crown.dot(edge[0]);
  add(g, cutBall(1.82, [open, [crown, least]]), C.tealD);
  add(g, cutBall(1.7, [open, [crown.clone().negate(), -least]]), C.bone);
  const rolled = new CatmullRomCurve3(edge.map(to => to.clone().multiplyScalar(1.76)));
  add(g, new TubeGeometry(rolled, 42, 0.075, 7), C.tealD);
  // One seam, from the bezel over to the back.
  flat(add(g, skin([0.02, -0.02].map(x => range(27, i => {
    const angle = mix(OPEN, PI + 0.05, i / 26);
    return V(x, 1.832 * sin(angle), 1.832 * cos(angle));
  }))), C.dark));
  for (const side of [-1, 1]) {
    const pin = group(g, side * 1.58, 0.68, 0);
    pin.rotation.y = side * PI / 2;
    turned(pin, [[[0.19, 0], [0.19, 0.26]], [[0.19, 0.26], [0, 0.26]]], 20, C.brass, true);
    bolts(pin, [[0, 0, 0.26]], 0.14, C.dark, [0, 0, 1]);
  }

  turned(g, [[[1.2, 1.17], [1.2, 1.63]]], 40, C.dark, true);
  turned(g, [[[0.9, 1.63], [0.9, 1.5]]], 40, C.dark, true);
  // The bezel is a round bar. Its back is inside the ring.
  turned(g, [range(8, i => [1.06 + 0.15 * cos((i - 0.5) * PI / 6), 1.64 + 0.15 * sin((i - 0.5) * PI / 6)])], 40, C.brass, true);
  bolts(g, range(6, i => [1.06 * sin(i * PI / 3), 1.06 * cos(i * PI / 3), 1.77]), 0.19, C.dark, [0, 0, 1]);

  add(g, new CircleGeometry(0.92, 32), C.leaf2, 0, 0, 1.58, true);
  // Three ticks between one bolt and the next.
  flat(add(g, mergeGeometries(range(24, i => i).filter(i => i % 4).map(i =>
    new PlaneGeometry(0.055, 0.16).translate(0, 0.72, 0).rotateZ(-i * PI / 12))), C.bone, 0, 0, 1.59, true));
  // The pupil is an aperture: six blades that leave a six-sided opening.
  const aperture = new Shape(range(36, i => new Vector2(0.52 * cos(i * PI / 18), 0.52 * sin(i * PI / 18))));
  const corner = i => new Vector2(0.2 * cos(i * PI / 3), 0.2 * sin(i * PI / 3));
  aperture.holes = [new Shape(range(6, corner))];
  const blades = add(g, toCreasedNormals(new ExtrudeGeometry(aperture, { depth: 0.05, bevelEnabled: false }), 0.6), C.dark, 0, 0, 1.55);
  const dark = flat(add(g, new CircleGeometry(0.24, 6), C.night, 0, 0, 1.585, true));
  blades.userData.flats = dark.userData.flats = true;
  // The edge of each blade runs on from a side of the opening to the rim.
  flat(add(g, mergeGeometries(range(6, i => {
    const from = corner(i), along = corner(i).sub(corner(i + 1)).normalize(), reach = 0.38;
    return new PlaneGeometry(reach, 0.025).rotateZ(along.angle()).translate(from.x + along.x * reach / 2, from.y + along.y * reach / 2, 0);
  })), C.slate, 0, 0, 1.606, true));
  flat(add(g, new CircleGeometry(0.085, 14), C.bone, -0.17, 0.26, 1.612, true));
}

function beholder(g, joint) {
  // The bracket seats on the vertical edge below the continuous handrail.
  joint("bracket", box(g, 2.5, 0.26, 1.6, C.tealD, -0.05, -0.28, 0));
  for (const z of [-0.18, 0.62])
    beam(g, V(-1.1, -0.65, z), V(1, -0.3, z), 0.16, 0.16, C.dark);
  joint("platform", box(g, 2.1, 0.15, 1.9, C.oxide, 0, -0.075, 0));
  bolts(g, corners(0.87, 0.77), 0.16, C.brass, [0, 1, 0]);
  joint("base", add(g, new CylinderGeometry(0.55, 0.72, 0.45, 32), C.dark, 0, 0.225, 0));
  cyl(g, 0.4, 0.55, 0.28, 32, C.brass, 0, 0.59, 0);
  add(g, new TubeGeometry(spine, 25, 0.32, 18), C.tealD);
  // The collars are closer together where the neck bends most.
  for (const t of [0.17, 0.33, 0.46, 0.59, 0.77]) {
    const collar = group(g, ...spine.getPointAt(t).toArray());
    collar.quaternion.setFromUnitVectors(V(0, 1, 0), spine.getTangentAt(t));
    turned(collar, [
      [[0.29, -0.12], [0.41, -0.12]], [[0.41, -0.12], [0.41, 0.12]], [[0.41, 0.12], [0.29, 0.12]],
    ], 24, C.dark);
  }
  const ball = group(g);
  look(ball);
  eye(ball);
}

// --- The Deck horn -----------------------------------------------------------------
// The bell keeps the turn it always had: AXIS over from upright, and TURN round. It is
// measured along its own axis from the pin in its yoke, which is PIN over the deck.
const AXIS = 1.15, TURN = -0.5, PIN = 4.38, MOUTH = 2.04;
/** The bell's radius. With its rolled edge the lip comes to 0.95. */
const bell = z => 0.17 + 0.75 * ((z + 0.3) / (MOUTH + 0.3)) ** 2.6;

/** The bell's outline along a stretch of it. */
const flare = (from, to, steps, inset = 0) => range(steps + 1, i => {
  const z = mix(from, to, i / steps);
  return [bell(z) - inset, z];
});
function horn(g) {
  box(g, 0.76, 0.06, 0.76, C.dark, 0, 0.03, 0);
  bolts(g, corners(0.28, 0.28, 0.06), 0.12, C.brass, [0, 1, 0]);
  cyl(g, 0.18, 0.25, 3.88, 18, C.dark, 0, 1.98, 0);
  for (const [y, r] of [[1.35, 0.27], [2.75, 0.245]]) cyl(g, r, r, 0.12, 16, C.brass, 0, y, 0);

  // The yoke turns with the bell and stays upright.
  const yoke = group(g, 0, PIN, 0);
  yoke.rotation.y = atan2(-cos(TURN), sin(TURN));
  box(yoke, 0.62, 0.1, 0.34, C.dark, 0, -0.45, 0);
  for (const side of [-1, 1]) {
    prism(yoke, [[-0.17, -0.42], [0.17, -0.42], [0.12, 0.13], [-0.12, 0.13]], 0.08, C.dark, side * 0.27 - 0.04, 0, 0).rotation.y = PI / 2;
    const pin = group(yoke, side * 0.15, 0, 0);
    pin.rotation.y = side * PI / 2;
    turned(pin, [[[0.075, 0], [0.075, 0.22]], [[0.075, 0.22], [0, 0.22]]], 12, C.brass, true);
  }

  const head = group(yoke);
  head.rotation.x = AXIS - PI / 2;
  const seam = 1.2, width = 0.08, lip = 0.03, rim = bell(MOUTH);
  turned(head, [flare(-0.3, seam, 6)], 28, C.brass, true);
  turned(head, [
    [[bell(seam) - 0.02, seam], [bell(seam) + 0.05, seam]], [[bell(seam) + 0.05, seam], [bell(seam + width) + 0.03, seam + width]],
    [[bell(seam + width) + 0.03, seam + width], [bell(seam + width) - 0.02, seam + width]],
  ], 36, C.brass, true);
  turned(head, [
    flare(seam + width, MOUTH, 4),
    // The rolled lip, from outside the bell round to its inside.
    range(5, i => [rim + lip * cos(i * PI / 4), MOUTH + lip * sin(i * PI / 4)]),
  ], 44, C.brass, true);
  // Inside, a ring stands in where the bell is joined, so the mouth is not blank from in front.
  const join = 1.62, throat = bell(0.95) - 0.075;
  turned(head, [flare(MOUTH, join, 2, 0.03), [[bell(join) - 0.03, join], [bell(join) - 0.075, join]], flare(join, 0.95, 3, 0.075)], 44, C.oxide, true);
  // The throat, a step in from the bell.
  turned(head, [[[throat, 0.95], [throat - 0.07, 0.95]], [[throat - 0.07, 0.95], [0.12, 0.4]], [[0.12, 0.4], [0, 0.4]]], 28, C.dark, true);

  // The driver, with three fins.
  const fin = z => [[[0.25, z], [0.36, z]], [[0.36, z], [0.36, z + 0.06]], [[0.36, z + 0.06], [0.25, z + 0.06]]];
  turned(head, [
    [[0, -0.92], [0.25, -0.92]], [[0.25, -0.92], [0.25, -0.84]], ...fin(-0.84),
    [[0.25, -0.78], [0.25, -0.68]], ...fin(-0.68), [[0.25, -0.62], [0.25, -0.52]], ...fin(-0.52), [[0.25, -0.46], [0.15, -0.3]],
  ], 22, C.dark, true);
}

// --- The Seek light ----------------------------------------------------------------
/** The way the lamp looks, as it always has: turned out over the plain and a little down. */
const DOWN = asin(sin(0.25) * cos(0.45)), OUT = atan2(sin(0.45), cos(0.25) * cos(0.45));

function searchlight(g) {
  box(g, 0.94, 0.06, 0.94, C.dark, 0, 0.03, 0);
  bolts(g, corners(0.36, 0.36, 0.06), 0.13, C.brass, [0, 1, 0]);
  add(g, new CylinderGeometry(0.2, 0.3, 2.3, 22, 1, true), C.dark, 0, 1.2, 0);
  turned(g, [[[0.19, 2.22], [0.27, 2.22]], [[0.27, 2.22], [0.27, 2.34]]], 22, C.brass);

  const yoke = group(g, 0, 3.6, 0);
  yoke.rotation.y = OUT;
  const arm = [[1.26, 0.17], [1.26, -0.78], [0.34, -1.34]], inner = [[0.28, -1.19], [1.13, -0.7], [1.13, 0.17]];
  const whole = [...arm, ...[...arm].reverse().map(([x, y]) => [-x, y]), ...[...inner].reverse().map(([x, y]) => [-x, y]), ...inner];
  prism(yoke, whole, 0.26, C.dark, 0, 0, -0.13).userData.flats = true;

  const lamp = group(yoke);
  lamp.rotation.x = DOWN;
  for (const side of [-1, 1]) {
    const pin = group(yoke, side * 0.95, 0, 0);
    pin.rotation.y = side * PI / 2;
    turned(pin, [[[0.16, 0], [0.16, 0.4]], [[0.16, 0.4], [0, 0.4]]], 18, C.brass, true);
  }
  const back = range(11, i => {
    const angle = PI / 2 * (i / 10) ** 0.96;
    return [0.995 * sin(angle), -0.1 - 0.68 * cos(angle)];
  });
  turned(lamp, [[...back, [0.995, 0.75]]], 40, C.bone, true);
  turned(lamp, [[[0.985, 0.66], [1.055, 0.87]], [[1.055, 0.87], [0.88, 0.87]], [[0.88, 0.87], [0.88, 0.76]]], 44, C.dark, true);
  bolts(lamp, range(8, i => [0.9675 * cos((i + 0.5) * PI / 4), 0.9675 * sin((i + 0.5) * PI / 4), 0.87]), 0.1, C.brass, [0, 0, 1], { laid: true });
  // The lens, with its two rings, and the bars that guard it.
  add(lamp, new CircleGeometry(0.9, 24), C.win, 0, 0, 0.77, true);
  for (const [r, sides] of [[0.27, 24], [0.57, 32]]) flat(add(lamp, new RingGeometry(r - 0.015, r + 0.015, sides), C.dark, 0, 0, 0.78));
  for (const x of [-0.42, 0, 0.42]) endless(box(lamp, 0.06, 2 * Math.sqrt(0.92 ** 2 - x * x), 0.05, C.dark, x, 0, 0.83), "y");

  add(lamp, new CylinderGeometry(0.19, 0.19, 0.3, 18, 1, true), C.dark, 0, 1.08, -0.05);
  cyl(lamp, 0.2, 0.29, 0.1, 24, C.dark, 0, 1.26, -0.05);
}

// --- What each casts ----------------------------------------------------------------
// The same outlines in as few faces as a shadow on the ground needs. None of it is
// outside its body, or the ground would show what is not there.
const shadows = {
  beholder(g) {
    box(g, 2.4, 0.2, 1.5, C.dark, -0.05, -0.28, 0);
    box(g, 2, 0.1, 1.8, C.dark, 0, -0.08, 0);
    for (const z of [-0.18, 0.62]) beam(g, V(-1.1, -0.65, z), V(1, -0.3, z), 0.12, 0.12, C.dark);
    cyl(g, 0.4, 0.66, 0.68, 10, C.dark, 0, 0.35, 0);
    add(g, new TubeGeometry(spine, 8, 0.28, 7), C.dark);
    const ball = group(g);
    look(ball);
    sph(ball, 1.66, C.dark, 0, 0, 0, 2);
    cyl(ball, 1.12, 1.12, 0.4, 16, C.dark, 0, 0, 1.5).rotation.x = PI / 2;
  },
  boat(g) {
    for (const x of [-4.6, 0, 4.6]) {
      add(g, skin(range(5, j => range(9, i => onHull(sin((i / 8 - 0.5) * PI), (j / 4 - 0.5) * PI).multiplyScalar(0.97)))), C.dark, x);
      box(g, 1.4, 0.42, 0.8, C.dark, x + 0.2, 0.27, 0);
      box(g, 2.2, 0.08, 1.1, C.dark, x, 0.02, 0);
      for (const dx of [-1.3, 1.3]) {
        beam(g, V(x + dx, 1.42, -3.9), V(x + dx, 2.85, -3.9), 0.1, 0.1, C.dark);
        beam(g, V(x + dx, 2.85, -3.9), V(x + dx, 2.68, 0), 0.1, 0.1, C.dark);
        box(g, 0.04, 2.5, 0.04, C.dark, x + dx, 1.4, 0.05);
      }
    }
  },
  "deck-horn"(g) {
    cyl(g, 0.15, 0.21, 3.9, 8, C.dark, 0, 1.98, 0);
    const head = group(g, 0, PIN, 0);
    head.rotation.set(0, TURN, AXIS);
    add(head, new LatheGeometry([[0, -0.9], [0.31, -0.88], [0.31, -0.45], [0.13, -0.3], ...[1, 1.6, MOUTH].map(z => [bell(z) - 0.04, z])]
      .map(point => new Vector2(...point)), 16), C.dark);
  },
  "seek-light"(g) {
    cyl(g, 0.17, 0.26, 2.3, 8, C.dark, 0, 1.2, 0);
    const yoke = group(g, 0, 3.6, 0), lamp = group(yoke);
    yoke.rotation.y = OUT;
    lamp.rotation.x = DOWN;
    box(yoke, 0.6, 0.1, 0.2, C.dark, 0, -1.265, 0);
    for (const side of [-1, 1]) box(yoke, 0.09, 0.8, 0.2, C.dark, side * 1.195, -0.3, 0);
    cyl(lamp, 0.95, 0.72, 1.3, 16, C.dark, 0, 0, 0.15).rotation.x = PI / 2;
    box(lamp, 0.24, 0.3, 0.24, C.dark, 0, 1.1, -0.05);
  },
};

// Seat the plate on the rack, but survey the hardware from the deck.
const hardware = {
  beholder: { build: beholder, offset: [6.8, 0, -7.15], point: [3.8, 7.2, 0] },
  boat: { build: boats, offset: [-1.6, -1.4, 10.85], point: [0.2, 0.3, 0] },
  "deck-horn": { build: horn, offset: [-12.9, 0, -2.7], point: [-0.86, 4.8, -0.46] },
  "seek-light": { build: searchlight, offset: [3.3, 0, -2.75], point: [0, 3.6, 0] },
};

export default function install({ defineBody, placePart }) {
  for (const [slug, { build, offset, point }] of Object.entries(hardware)) {
    placePart(slug, ctx => {
      seat(ctx, "mount");
      ctx.frame.userData.peg = landmarkPeg(ctx);
    });
    // The stage asks for a copy's shadow as soon as it has built that copy.
    let places;
    const parts = (frame, part) => {
      const [peg, machine] = places.map(matrix => {
        const g = group(frame);
        g.applyMatrix4(matrix);
        return g;
      });
      plateBody(peg, part, peg.position.y > 2.1);
      return [peg, machine];
    };
    defineBody(slug, {
      fixedTo: "bench-deck",
      anchor: "hardware", fittings: { in: "hardware", out: "hardware", mount: "peg" },
      build({ frame, part, joint }) {
        // Undo the rack's local transform, keeping the deck's lift.
        frame.parent.updateMatrix();
        const peg = new Group(), machine = new Group();
        peg.position.set(...frame.userData.peg);
        machine.position.set(...offset);
        machine.applyMatrix4(frame.parent.matrix.clone().invert());
        for (const g of [peg, machine]) g.updateMatrix();
        places = [peg.matrix, machine.matrix];
        const [plate, body] = parts(frame, part);
        joint("peg", plate);
        build(body, joint);
        joint("hardware", body, V(...point));
      },
      shadow({ frame, part }) {
        const [, machine] = parts(frame, part);
        // The machine casts in its own focus, and the plate in the rack's.
        machine.userData.casts = "hardware";
        shadows[slug](machine);
      },
    });
  }
}
