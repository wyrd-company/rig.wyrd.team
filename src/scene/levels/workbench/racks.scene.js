import { CircleGeometry, CylinderGeometry, Group, LatheGeometry, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { V, C, box, beam, cyl } from "../../../proof/primitives.js";
import { bolts } from "../../shapes.js";
import { add, flat, group, prism, rod } from "../cabins/cast.js";
import { seat } from "./seat.js";

// The two shorter racks fit behind the trunk and mast. Step the shelves
// up towards the back so a low camera can see both rows of tools.
export const racks = {
  "rack-plan-build-release": { x: -9.3, z: 5.5, rise: -0.3, width: 6.9, paint: C.oxide },
  "rack-agents-search-comms": { x: 0.1, z: 5.5, rise: -0.3, width: 6.9, paint: C.teal },
  "rack-evidence-publishing": { x: -8.6, z: -6.3, rise: 0.6, width: 5.3, paint: C.mustard },
  "rack-shell-data-infra": { x: -9.8, z: -0.4, rise: 0.16, width: 6.9, paint: C.slate },
  "rack-workspace-commands": { x: -0.15, z: -6.4, rise: 0, width: 4.6, paint: C.tealD },
};

// Paint laid on a plate has no ink of its own, so a flat bolt is in the pale paint
// its body has already.
const laid = { laid: true };
/** The four corners of a plate, `inset` from its edges. */
const fixings = (w, h, inset) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * (w / 2 - inset), y * (h / 2 - inset)]);

/** A tool rack. The brief is design/briefs/finish-workbench.md. */
function rack({ frame, part, joint }) {
  const { paint, width, rise } = racks[part.slug];
  const end = width / 2 - 0.25, foot = 0.05 - rise;
  // Wyrwood's root leads cross under this rack's shelf, from the back to the
  // front left corner. So the shelf is thinner, the posts are narrower below
  // it, and the left gusset is cut down in front.
  const crossed = part.slug === "rack-workspace-commands";
  const thick = crossed ? 0.13 : 0.25, stem = crossed ? 0.14 : 0.25, under = 0.975 - thick;
  for (const side of [-1, 1]) {
    const x = side * end;
    // The stem ends in the shelf. Its outer side is the post's.
    const inner = side * (end + 0.125 - stem);
    box(frame, 0.25, 2.7, 0.25, C.dark, x, 2.25, 0);
    const post = box(frame, stem, 0.9 + rise, 0.25, C.dark, inner + side * stem / 2, 0.45 - rise / 2, 0);
    const plate = box(frame, 0.5, 0.05, 1.5, C.slate, x, foot - 0.025, 0);
    bolts(frame, fixings(0.5, 1.5, 0.09).map(([a, b]) => [x + a, foot, b]), 0.08, C.bone2, [0, 1, 0], laid);
    // The plate runs from front to back, a centimetre into the foot and the shelf.
    const step = crossed && side < 0;
    const gusset = prism(frame, [
      [0.3, foot - 0.01], ...(step ? [[0.526, 0.5], [-0.1, 0.5], [-0.1, under + 0.01]] : [[0.7, under + 0.01]]), [-0.7, under + 0.01], [-0.3, foot - 0.01],
    ], 0.06, C.dark, inner + (side < 0 ? 0.06 : 0), 0, 0);
    // The outline's x is the rack's z, and its thickness runs toward -x.
    gusset.rotation.y = -Math.PI / 2;
    if (side < 0) {
      joint("left-post", post);
      joint("left-gusset", gusset);
      joint("left-foot", plate);
    }
    box(frame, 0.06, 0.36, 0.56, C.dark, side * (width / 2 + 0.03), 3.7, 0);
    box(frame, 0.45, 0.24, 0.03, C.dark, x, 3.7, 0.265);
    bolts(frame, fixings(0.45, 0.24, 0.06).map(([a, b]) => [x + a, 3.7 + b, 0.28]), 0.06, C.bone2, [0, 0, 1], laid);
  }
  box(frame, width, 0.3, 0.5, paint, 0, 3.7, 0);
  box(frame, width - 0.3, 0.12, 0.12, C.dark, 0, 2.1, 0);
  const shelf = group(frame);
  joint("shelf", shelf);
  box(shelf, width, thick, 1.6, C.bone2, 0, under + thick / 2, 0);
  // Three seams, so that the shelf is four planks.
  for (const z of [-0.4, 0, 0.4]) flat(box(shelf, width, 0.01, 0.02, C.dark, 0, 0.975, z));
  // On the thin shelf the strip is its whole edge. The rest would be a sliver.
  const strip = crossed ? thick : 0.1;
  box(shelf, width, strip, 0.03, C.dark, 0, 0.975 - strip / 2, 0.815);
}

/** A body turned from its profile, with a hard edge between one band and the next. */
const turnedBands = (parent, bands, sides, paint) => add(parent, mergeGeometries(
  bands.map(band => new LatheGeometry(band.map(point => new Vector2(...point)), sides))), paint);

// Each load is 0.5 m high and hangs from the hook by its top, at 0.
/** A tied sack, hung by its gathered top. */
function sack(parent, paint) {
  turnedBands(parent, [
    [[0, -0.5], [0.18, -0.5]],
    [[0.18, -0.5], [0.23, -0.38], [0.2, -0.2], [0.08, -0.12]],
    [[0.08, -0.12], [0.13, 0]],
    [[0.13, 0], [0, 0]],
  ], 20, paint);
  cyl(parent, 0.1, 0.1, 0.03, 20, C.dark, 0, -0.12, 0);
}

/** A cask, wider in the middle, with two iron hoops. */
function cask(parent, paint) {
  turnedBands(parent, [
    [[0.18, -0.5], [0.208, -0.417], [0.224, -0.333], [0.23, -0.25], [0.224, -0.167], [0.208, -0.083], [0.18, 0]],
  ], 26, paint);
  // A circle starts a quarter turn from a turned side, which is six and a half of
  // these sides. Half a side more puts their corners together.
  for (const [y, turn] of [[-0.5, 1], [0, -1]])
    add(parent, new CircleGeometry(0.18, 26, Math.PI / 26), paint, 0, y, 0).rotation.x = turn * Math.PI / 2;
  for (const y of [-0.375, -0.125]) cyl(parent, 0.24, 0.24, 0.04, 26, C.dark, 0, y, 0);
}

/** A box with an iron strap round it each way, one over the other. */
function parcel(parent, paint) {
  box(parent, 0.46, 0.5, 0.46, paint, 0, -0.25, 0);
  box(parent, 0.05, 0.54, 0.54, C.dark, 0, -0.25, 0);
  box(parent, 0.5, 0.05, 0.5, C.dark, 0, -0.25, 0);
}

/** A canister with domed ends. Its iron band is what comes out to 0.23. */
function canister(parent, paint) {
  turnedBands(parent, [
    [[0, -0.5], [0.13, -0.475], [0.208, -0.42]],
    [[0.208, -0.42], [0.208, -0.08]],
    [[0.208, -0.08], [0.13, -0.025], [0, 0]],
  ], 20, paint);
  cyl(parent, 0.23, 0.23, 0.05, 20, C.dark, 0, -0.25, 0);
}

/** A hoist, by what hangs on its hook. All iron but the load, and the drum and
 * the rope that hold it, which take its paint. */
const hoist = (load, paint, sides) => ({ frame, joint }) => {
  joint("foot", box(frame, 0.4, 0.04, 0.7, C.dark, 0, 0.02, -0.1));
  bolts(frame, fixings(0.4, 0.7, 0.07).map(([a, b]) => [a, 0.04, b - 0.1]), 0.07, paint, [0, 1, 0], laid);
  beam(frame, V(0, 0, 0), V(0, 1.6, 0.62), 0.13, 0.13, C.dark);
  beam(frame, V(0, 0.04, -0.35), V(0, 1.1, 0.43), 0.07, 0.07, C.dark);
  const axle = (r, from, to, y, n) => rod(frame, [from, y, 0.62], [to, y, 0.62], r, C.dark, n);
  // The drum's ends are inside its flanges.
  add(frame, new CylinderGeometry(0.3, 0.3, 0.46, sides, 1, true), paint, 0, 1.6, 0.62).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) axle(0.36, side * 0.22, side * 0.26, 1.6, sides);
  // The crank, straight up from the axis, with its handle at the end.
  box(frame, 0.05, 0.28, 0.05, C.dark, 0.275, 1.74, 0.62);
  axle(0.03, 0.28, 0.42, 1.85, 10);
  box(frame, 0.05, 0.74, 0.05, paint, 0, 1.23, 0.92);
  // The hook's seat is at 0.79, where the load hangs.
  prism(frame, [
    [-0.025, 0.87], [-0.025, 0.85], [-0.06, 0.83], [-0.06, 0.76], [-0.03, 0.73], [0.03, 0.73], [0.06, 0.76], [0.06, 0.825],
    [0.025, 0.825], [0.025, 0.79], [-0.02, 0.79], [-0.02, 0.815], [0.025, 0.845], [0.025, 0.87],
  ], 0.04, C.dark, 0, 0, 0.9).userData.flats = true;
  const hung = new Group();
  hung.position.set(0, 0.74, 0.92);
  frame.add(hung);
  joint("load", hung);
  load(hung, paint);
};

// A shadow is drawn from the same body, and only the body's own pieces have names.
const unnamed = build => ctx => build({ ...ctx, joint() {} });

const hoists = {
  "hoist-homebrew": [cask, C.mustard],
  "hoist-npm": [parcel, C.oxide],
  "hoist-uv": [canister, C.teal],
  "hoist-vendor-script": [sack, C.bone],
};

export default function install({ defineBody, defineDefault, definePlacement }) {
  const shelf = {
    anchor: V(0, 3.7, 0), fittings: { rail: V(0, 3.7, 0), mount: V() },
    build: rack, shadow: unnamed(rack),
  };
  defineDefault("rack", shelf);
  // Lead out from the exposed end rather than across the shelf behind it.
  for (const [slug, side] of [["rack-plan-build-release", -1], ["rack-shell-data-infra", -1], ["rack-agents-search-comms", 1]]) {
    const end = racks[slug].width / 2 - 0.18;
    defineBody(slug, { ...shelf, anchor: V(side * end, 3.7, 0) });
  }
  definePlacement("rack", ctx => {
    const { x, z, rise } = racks[ctx.part.slug];
    seat(ctx, "mount", x, rise, z);
  });
  for (const [slug, [load, paint]] of Object.entries(hoists)) defineBody(slug, {
    anchor: V(0, 1.6, 0.62), fittings: { mount: V(0, 0.79, 0.92) },
    build: hoist(load, paint, 30), shadow: unnamed(hoist(load, paint, 10)),
  });
  definePlacement("hoist", ctx => seat(ctx, "mount", [-12.5, -9.2, -3.9, 0.7][ctx.index], 0, 6.9));
}
