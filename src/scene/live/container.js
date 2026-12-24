// The workspace container while one of its twelve steps is the view:
// docs/features/the-workspace-opens.yml. What plays, and when, is the sequence
// player's. This is how the picture comes to a step, what it shows there and
// how it leaves.
import { ease, viewOrbit } from "../camera.js";
import { rest } from "../motion-paths.js";
import { working } from "../levels/cabins/cameras.js";
import { INSIDE, LAST, sequencePlayer } from "../levels/cabins/player.js";
import { workspace } from "../levels/cabins/sequence.js";
import { containerShot } from "../../rig/shots.ts";

/** The step a view is of, or 0. */
export const stepOf = view => view?.startsWith("container-step-") ? Number(view.slice("container-step-".length)) : 0;

/** The box for a picture that is seen whole beside the list, which covers
 * `covered` of the canvas from the right. `share` is how far the picture has
 * moved over, from 0 to 1. A picture covers its clear area and loses what is
 * over at the sides, so the area is given the picture's own shape. */
export function besideList({ width, height }, covered, share = 1, shape = 1920 / 1200) {
  const right = covered * share, room = Math.max(1, width - right);
  const over = Math.max(0, height - room / shape) / 2 * share;
  return { width, height, clear: { top: over, right, bottom: over, left: 0 } };
}

const opened = step => ({ ...rest, container: { step } });
// The camera the sequence asks for, as this frame set's own.
const near = (step, set) => step !== "working" ? containerShot(step)
  : set === "desk" ? viewOrbit(working, set) : containerShot(INSIDE);
const seenFrom = (at, set) => typeof at === "object"
  ? { from: near(at.from, set), to: near(at.to, set), t: ease("flight", at.t) } : near(at, set);

export function containerView() {
  let player = sequencePlayer();
  // On the way to a step nothing plays until the camera and the side are there.
  let arriving = false;
  let faded = 0, someone = false;
  // How far the picture has moved over for the list of steps, from 0 to 1.
  let beside = 0, besideFrom = 0;
  return {
    get player() { return player; },
    get beside() { return beside; },
    /** Whether the next picture goes on from the one that is showing. */
    get follows() { return player.fades === faded; },
    /** A visitor who asks for reduced motion has a still for each step. */
    motion(reduced, step) {
      player = sequencePlayer({ reduced });
      player.hold(step || LAST);
      faded = 0;
    },
    /** Opens on a step, held at its end. Gives the pose it stands in. */
    open(step) {
      player.hold(step);
      return opened(Math.max(INSIDE, step));
    },
    /** Comes to a step from another place. Racks that are lit are shown by
     * lowering the side on them, from step 12. Any other step is a different
     * picture. */
    arrive(step) {
      player.hold(step);
      arriving = true;
      return step < INSIDE ? opened(INSIDE) : rest;
    },
    /** Leaves for another place. Gives the pose the side closes from, or null
     * where the picture is a different one. */
    leave() {
      const { step } = player.picture.container;
      player.hold(LAST);
      return step >= INSIDE ? opened(step) : null;
    },
    /** The picture sets off for another place, a step or not. */
    leaving() { besideFrom = beside; },
    /** Makes room for the list, or gives its place back, along `share` of the
     * flight. Says whether the picture stands somewhere else for it. */
    makeRoom(step, share) {
      const over = besideFrom + (Number(!!step) - besideFrom) * share;
      const moves = !!(over || beside);
      beside = over;
      return moves;
    },
    /** Moves the sequence on. Gives the step it has come to. */
    advance(seconds, straightening) {
      if (!arriving && !straightening) player.advance(seconds);
      return player.step;
    },
    /** The container as it is drawn. `here` says the camera and the side have
     * arrived, and `side` is where the side is until then. */
    draw(step, side, here) {
      if (here) arriving = false;
      // While the side comes down the racks behind it are as step 11 has them.
      return { ...player.picture.container, ...(arriving && step >= INSIDE && { step: side }) };
    },
    /** The camera at a step, or null on the way there. A camera on its way
     * between two views cannot be turned. Until the turn is back it stands at
     * the one it leaves. */
    camera(set, straightening) {
      if (arriving) return null;
      const { camera } = player.picture;
      return seenFrom(straightening ? camera.from ?? camera : camera, set);
    },
    get moving() { return arriving || player.moving; },
    /** Whether the picture to be drawn fades over the last one: where the
     * sequence cuts, and where whoever works at step 11 comes or goes. */
    cuts(step, container) {
      const there = workspace(container).someone;
      const cut = !!step && !arriving && (player.fades !== faded || there !== someone);
      faded = player.fades;
      someone = there;
      return cut;
    },
  };
}
