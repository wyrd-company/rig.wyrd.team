// Mounts the live stage in the page: its canvas, its lettering, the loop that
// asks it for pictures, and what is left when it goes. With the scene behind it
// this is a chunk of its own, which only a window that can draw it asks for: a
// phone never fetches it. What the stage shows is src/scene/live/'s.

import type { Running } from "./host.ts";
import type { Box, State } from "./stage.ts";
import type { Place } from "./routes.ts";
import type { Kept } from "./slide.ts";
import type { PartsList } from "../scene/contracts.ts";
import type { LiveStage } from "../scene/live/contracts.ts";
import { createScene, scene } from "../scene/index.js";
import { createLiveStage } from "../scene/live/live-stage.js";
import { frameLoop } from "../scene/live/frame-loop.js";
import { sequence } from "./views/sequence.ts";
import syne from "./fonts/syne-latin-800-normal.woff2?url";
import mono from "./fonts/martian-mono-latin-700-normal.woff2?url";

type Options = {
  parts: PartsList;
  /** The view a place is shown in, as the build's table of shots has it. */
  viewOf(place: Place): string;
  /** What its picture is moved over for, as slide.ts has it. */
  kept(place: Place): Kept | null;
  state(): State;
  box: Box;
  /** Called after each picture. */
  drew(): void;
  /** Called when the browser has taken the context away. */
  lost(): void;
  /** Aborted where another stage runs by now. */
  unwanted: AbortSignal;
};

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

/** The live stage in `container`, with its opening picture drawn. Rejects where
 * it cannot be drawn, and leaves nothing behind. */
export async function liveStage(container: HTMLElement, { parts, viewOf, kept, state, box, drew, lost, unwanted }: Options): Promise<Running & { stage: LiveStage }> {
  // The scene engraves its plates with these two as it is built.
  const lettering = [new FontFace("Syne", `url(${syne})`, { weight: "800" }), new FontFace("Martian Mono", `url(${mono})`, { weight: "700" })];
  await Promise.all(lettering.map((face) => face.load()));
  unwanted.throwIfAborted();
  const root = document.createElement("div");
  root.className = "stage";
  root.dataset.stage = "live";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.pointerEvents = "auto";
  canvas.style.userSelect = "none";
  root.append(canvas);
  container.append(root);
  let undo = () => root.remove();
  try {
    const stage = Object.assign(
      built(lettering, () => createLiveStage(canvas, parts, { createScene, scene, viewOf, kept, inPage: true })),
      { steps: sequence },
    );
    const loop = frameLoop(stage, state, drew);
    canvas.addEventListener("webglcontextlost", lost);
    const { dispose } = stage;
    stage.dispose = () => {
      loop.stop();
      canvas.removeEventListener("webglcontextlost", lost);
      dispose();
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      root.remove();
    };
    undo = () => stage.dispose();
    stage.resize(box);
    await loop.open();
    return { stage, loop };
  } catch (error) {
    undo();
    throw error;
  }
}
