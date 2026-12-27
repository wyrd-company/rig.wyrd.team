// Mounts the live stage in the page: its canvas, its lettering, the loop that
// asks it for pictures, how the page's own picture gives way to it, and what is
// left when it goes. With the scene behind it
// this is a chunk of its own, which only a window that can draw it asks for: a
// phone never fetches it. What the stage shows is src/scene/live/'s.

import type { Running } from "./host.ts";
import type { Box, State } from "./stage.ts";
import type { TheRig } from "./the-rig.ts";
import type { Place } from "./routes.ts";
import { keptIn } from "./kept.ts";
import { desk } from "./views/desk.ts";
import type { PartsList } from "../scene/contracts.ts";
import type { LiveStage } from "../scene/live/contracts.ts";
import { keepOver, pagePicture } from "./frames-stage.ts";
import { createScene, scene } from "../scene/index.js";
import { createLiveStage } from "../scene/live/live-stage.js";
import { frameLoop } from "../scene/live/frame-loop.js";
import { sequence } from "./views/sequence.ts";
import { shotOf } from "./views/view.ts";
import syne from "./fonts/syne-latin-800-normal.woff2?url";
import mono from "./fonts/martian-mono-latin-700-normal.woff2?url";

/** How the page's picture fades: `focus-change` of DESIGN.md, and `control` for
 * a visitor who has asked for reduced motion. */
const FADE = { duration: 600, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
const REDUCED = { duration: 120, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** The view a picture is of, which its file is named by. */
const viewIn = (img: HTMLImageElement | null) => /\/frames\/([^/.]+)\./.exec(img?.currentSrc ?? "")?.[1];

/** What `build` makes with the faces there. The page's words are set in these
 * families too, and keep the letters they have: the faces go again at once,
 * also where nothing could be built. */
function built(faces: FontFace[], build: () => LiveStage) {
  for (const face of faces) document.fonts.add(face);
  try {
    return build();
  } finally {
    for (const face of faces) document.fonts.delete(face);
  }
}

/** The live stage in `container`, with its opening picture drawn and out of
 * sight until `appear`. It opens on the view that the page's own picture is of,
 * and stands still until that has faded or the visitor does something. Rejects
 * where it cannot be drawn, and leaves nothing behind. */
export async function siteStage(rig: TheRig, container: HTMLElement, box: Box, drew: () => void, lost: () => void, unwanted: AbortSignal): Promise<Running & { stage: LiveStage }> {
  unwanted.throwIfAborted();
  const { data, routes } = rig, { pictured } = desk(rig);
  function state() { return rig.state; }
  /** The view a place is shown in, as the build's table of shots has it. */
  const viewOf = (place: Place) => shotOf(data, routes, pictured(place))!.desk[0];
  const kept = (place: Place) => keptIn(data, routes, place);
  // The scene engraves its plates with these two as it is built.
  const lettering = [new FontFace("Syne", `url(${syne})`, { weight: "800" }), new FontFace("Martian Mono", `url(${mono})`, { weight: "700" })];
  await Promise.all(lettering.map((face) => face.load()));
  unwanted.throwIfAborted();
  const root = document.createElement("div");
  root.className = "stage";
  root.dataset.stage = "live";
  root.style.visibility = "hidden";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.pointerEvents = "auto";
  canvas.style.userSelect = "none";
  root.append(canvas);
  container.append(root);
  let undo = () => root.remove();
  // The picture is of another view than the place's where the address names a
  // step. The place is a new choice after it, and the Rig then goes there.
  let appeared = false, held = true, uncover = () => {};
  let opening: Place | undefined, painted: string | undefined, opened = "";
  try {
    const stage = Object.assign(
      built(lettering, () => createLiveStage(canvas, data.parts as PartsList, {
        createScene, scene, kept, inPage: true, viewOf: (place) => (place === opening ? painted! : viewOf(place)),
      })),
      { steps: sequence },
    );
    const shown = (): State => (held && opening ? { ...state(), place: opening } : state());
    // Nothing moves behind the picture: no time goes by there. Nor has the visitor
    // arrived before there is something for them to see, however long that is.
    const still: LiveStage = Object.create(stage, {
      show: {
        value(state: State, seconds: number, sinceDrawn: number | null) {
          if (!held) return stage.show(state, seconds, sinceDrawn);
          const { arrived, stats } = stage.show(state, 0, null);
          return { arrived: arrived && appeared, settled: true, stats };
        },
      },
    });
    const frames = frameLoop(still, shown, drew);
    const acts = new AbortController();
    function release() {
      held = false;
      acts.abort();
      frames.change();
    }
    const loop = {
      wake: frames.wake,
      // The page says where it is as it starts, which is no act of the visitor's.
      change() { if (!held || JSON.stringify(state()) !== opened) release(); },
      get arrived() { return frames.arrived; },
    };
    function appear() {
      appeared = true;
      root.style.visibility = "";
      const picture = pagePicture(container);
      // Without its picture the page is the plain colour of the sky.
      const over = picture ?? root.appendChild(document.createElement("div"));
      if (!picture) over.style.cssText = "position: absolute; inset: 0; background: var(--sky); pointer-events: none";
      const putBack = picture ? keepOver(picture) : () => over.remove();
      const fade = over.animate([{ opacity: 1 }, { opacity: 0 }], { ...(state().reducedMotion ? REDUCED : FADE), fill: "forwards" });
      uncover = () => { fade.cancel(); putBack(); };
      fade.onfinish = () => {
        uncover();
        if (held) release();
      };
      for (const act of ["pointerdown", "keydown"])
        document.addEventListener(act, release, { capture: true, signal: acts.signal });
      frames.wake();
    }
    stage.onturn = () => rig.change({ type: "turn", yaw: stage.yaw });
    stage.onpress = (part) => rig.pressed(part);
    canvas.addEventListener("webglcontextlost", lost);
    const { dispose } = stage;
    stage.dispose = () => {
      frames.stop();
      acts.abort();
      uncover();
      canvas.removeEventListener("webglcontextlost", lost);
      dispose();
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      root.remove();
    };
    undo = () => stage.dispose();
    stage.resize(box);
    painted = viewIn(pagePicture(container));
    const { place } = state();
    opened = JSON.stringify(state());
    if (painted && painted !== viewOf(place)) opening = { ...place };
    await frames.open();
    return { stage, loop, appear };
  } catch (error) {
    undo();
    throw error;
  }
}
