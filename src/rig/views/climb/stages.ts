// How the climb's pictures are asked of the stage there is. pictures.ts says which and when.
// This is the one place of the climb's that asks a stage to show anything.
//
// - The desk's pictures: their stage covers the one it has as soon as another is asked for,
//   and moves it to where the other stop has its own. So it hears of a stop that the page is
//   scrolled to only once that stop's picture is there, or is given up for paper. In the
//   meantime it says to whoever asks that nobody has arrived, and keeps what it has.
// - The live stage with reduced motion: a view is there once it is drawn. What it draws is
//   where the page has its camera, which is put there from here.
//
// With a camera that goes from stop to stop no picture takes another's place, and none of
// this holds. A phone does not fetch it.

import type { Place } from "../../routes.ts";
import type { FramesStage } from "../../frames-stage.ts";
import type { LiveStage } from "../../../scene/live/contracts.ts";
import { shotOf, type Rig } from "../view.ts";
import { climbPictures, type Motion } from "./pictures.ts";

const stopOf = (place: Place) => (place.at === "climb" ? place.station : -1);
const placeOf = (stop: number): Place => ({ at: "climb", station: stop });

/** `passed` has the places that the page came to and nobody chose. */
export function climbStages(rig: Rig, passed: WeakSet<Place>) {
  const live = () => (rig.stage?.kind === "live" ? (rig.stage as unknown as LiveStage) : null);
  /** Whether one picture takes another's place here, with no camera to go between them. */
  const swaps = () => !live() || rig.state.reducedMotion;
  /** The desk's pictures, where they are the stage, with what they were asked for last. */
  let frames: { stage: FramesStage; asked: Place; show: FramesStage["show"] } | null = null;
  /** The stop that the live stage draws next, or -1 for something else. */
  let draws: number | null = null;

  /** Has the desk's pictures show a place, or look again at the one they were asked for.
   * Says whether it is there. */
  function shows(place: Place) {
    frames!.asked = place;
    const { arrived, failed } = frames!.show({ ...rig.state, place }), there = arrived && !failed;
    if (there) pictures.came(stopOf(place));
    return there;
  }

  const pictures = climbPictures({
    get(stop, given) {
      if (!frames) return null;
      const [shot] = shotOf(rig.data, rig.routes, placeOf(stop))!.desk;
      return frames.stage.load(shot, given).then(() => true, () => false);
    },
    show(stop) {
      if (frames) return shows(placeOf(stop)) ? "there" : "paper";
      draws = stop;
      live()?.climb.to(stop);
      rig.draw();
      return "drawn";
    },
    // The status line says so at once, whatever is in the picture.
    lost() { frames?.stage.onsettle?.(); },
    now: () => performance.now(),
    after(ms, then) {
      const timer = setTimeout(then, ms);
      return () => clearTimeout(timer);
    },
    drawn(then) { requestAnimationFrame(then); },
  });

  rig.on("picture", () => {
    if (draws === null || !live()) return;
    const stop = draws;
    draws = null;
    pictures.came(stop);
  });

  return {
    swaps,
    /** Another stage has come. It has the picture of the place that the state has. */
    begins() {
      const { stage } = rig, { place } = rig.state;
      frames = null;
      draws = null;
      pictures.stands(stopOf(place));
      if (stage?.kind !== "frames" || stage.set !== "desk") return;
      const pictured = stage as unknown as FramesStage;
      const mine = (frames = { stage: pictured, asked: place, show: pictured.show.bind(pictured) });
      pictured.show = ({ place }) => {
        const stop = stopOf(place), chosen = !passed.has(place);
        if (chosen && place !== mine.asked) pictures.chosen(stop);
        // What it was asked for can have come, whatever the state has by now.
        if (!shows(chosen ? place : mine.asked) && chosen) pictures.covered();
        if (!chosen && pictures.missing === stop) return { arrived: true, settled: true, failed: true };
        if (stopOf(mine.asked) !== stop) return { arrived: false, settled: false };
        const { settled, failed } = pictured.status;
        return { arrived: settled, settled, failed };
      };
    },
    /** The page has come to be at a stop, and the state has it. */
    wants(stop: number) {
      if (swaps()) pictures.wants(stop);
      else pictures.stands(stop);
    },
    /** The visitor has chosen what the state has. */
    chosen(stop: number) {
      if (frames) return;
      if (!swaps() || !rig.stage) return pictures.stands(stop);
      pictures.chosen(stop);
      draws = stop;
    },
    passes: (stop: number) => pictures.passes(stop),
    moves: (how: Motion) => pictures.moves(how),
  };
}
