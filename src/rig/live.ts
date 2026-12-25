// Mounts the live stage in the page: its canvas, its lettering, the loop that
// asks it for pictures, how the page's own picture gives way to it, and what is
// left when it goes. With the scene behind it
// this is a chunk of its own, which only a window that can draw it asks for: a
// phone never fetches it. What the stage shows is src/scene/live/'s.

import type { Running } from "./host.ts";
import type { Box, State } from "./stage.ts";
import type { Place } from "./routes.ts";
import type { PartsList } from "../scene/contracts.ts";
import type { LiveStage } from "../scene/live/contracts.ts";
import { keepOver, pagePicture } from "./frames-stage.ts";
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
  state(): State;
  box: Box;
  /** Called after each picture. */
  drew(): void;
  /** Called when the browser has taken the context away. */
  lost(): void;
  /** Aborted where another stage runs by now. */
  unwanted: AbortSignal;
};

/** How the page's picture fades: `focus-change` of DESIGN.md, and `control` for
 * a visitor who has asked for reduced motion. */
const FADE = { duration: 600, easing: "cubic-bezier(0.65, 0, 0.35, 1)" };
const REDUCED = { duration: 120, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** The view a picture is of, which its file is named by. */
const viewIn = (img: HTMLImageElement | null) => /\/frames\/([^/.]+)\./.exec(img?.currentSrc ?? "")?.[1];

/** Whether a visitor is in a page's words: gone down to them, or with something
 * in them chosen. A page's heading has the focus only by a press or from the
 * page itself. */
function isRead(words: Element | null) {
  const chosen = getSelection(), { activeElement } = document;
  return scrollY > 0
    || (!!chosen && !chosen.isCollapsed && !!words?.contains(chosen.anchorNode))
    || (!!words?.contains(activeElement) && !activeElement!.matches("h1"));
}

/** Resolves when nobody is in the page's words, or when `signal` is aborted. */
function wordsLeft(signal: AbortSignal) {
  return new Promise<void>((left) => {
    const heard = new AbortController();
    const look = () => {
      if (!signal.aborted && isRead(document.querySelector("[data-read]"))) return;
      heard.abort();
      left();
    };
    // Focus is on nothing while it goes from one link to the next.
    for (const event of ["scroll", "selectionchange", "focusin", "focusout"])
      document.addEventListener(event, () => setTimeout(look), { signal: heard.signal });
    signal.addEventListener("abort", look);
    look();
  });
}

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
 * and stands still until that has faded or the visitor does something. As a page
 * opens on a stop, it waits for a visitor who is in the words under the picture.
 * Rejects where it cannot be drawn, and leaves nothing behind. */
export async function liveStage(container: HTMLElement, { parts, viewOf, state, box, drew, lost, unwanted }: Options): Promise<Running & { stage: LiveStage }> {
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
  let held = true, uncover = () => {};
  let opening: Place | undefined, painted: string | undefined, opened = "";
  try {
    const stage = Object.assign(
      built(lettering, () => createLiveStage(canvas, parts, {
        createScene, scene, inPage: true, viewOf: (place) => (place === opening ? painted! : viewOf(place)),
      })),
      { steps: sequence },
    );
    const shown = (): State => (held && opening ? { ...state(), place: opening } : state());
    // Nothing moves behind the picture: no time goes by there.
    const still: LiveStage = Object.create(stage, {
      show: {
        value(state: State, seconds: number, sinceDrawn: number | null) {
          if (!held) return stage.show(state, seconds, sinceDrawn);
          return { ...stage.show(state, 0, null), settled: true };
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
    if (!document.querySelector("the-rig[data-ready]")) {
      // For load.ts: nothing is waited for any more but the visitor.
      dispatchEvent(new Event("rig:drawn"));
      // The words of any other place are in a plate before and after.
      if (place.at === "climb") await wordsLeft(unwanted);
      unwanted.throwIfAborted();
    }
    return { stage, loop, appear };
  } catch (error) {
    undo();
    throw error;
  }
}
