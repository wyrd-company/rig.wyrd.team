// How a desk's stage starts: the live one, or pictures where it cannot be drawn,
// has been lost or is not wanted. The first waits for a visitor who is in the
// words. All of it is the desk's alone, so it is a chunk of its own, which a phone
// never asks for.

import type { Choice, Running, Stages, Why } from "./host.ts";
import type { Box, Stage } from "./stage.ts";
import desk from "./desk.css?inline";

const style = new CSSStyleSheet();
style.replaceSync(desk);
document.adoptedStyleSheets.push(style);

/** Whether the browser gives a WebGL 2 context, asked before the scene is fetched. */
function draws() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

/** Whether a visitor is in a page's words: gone down to them, or with something
 * in them chosen. A page's heading has the focus only by a press or from the
 * page itself, and what stands on the picture stays there. */
function isRead(words: Element | null) {
  const chosen = getSelection(), { activeElement } = document;
  return scrollY > 0
    || (!!chosen && !chosen.isCollapsed && !!words?.contains(chosen.anchorNode))
    || (!!words?.contains(activeElement) && !activeElement!.closest("h1, .names"));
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

/** What the host lends it. */
type Hands = {
  box(): Box;
  /** The live stage has drawn a picture. */
  drew(): void;
  /** The context is gone, and another stage is to run. */
  lost(): void;
};
/** A stage, what it is, why it came and the box it was made in, if it has one. */
export type Started = { choice: Choice; why: Why; next: Running; given: string };

/** Makes what starts a desk's stage, for as long as the page is open. `saves` says
 * that the visitor has asked for less to be sent. */
export function deskStart(stages: Stages, container: HTMLElement, saves: boolean, { box, drew, lost }: Hands) {
  // The live stage comes back on the next load, and not before.
  let gone = saves, told = !saves;
  /** Fetched once: the next is made in the moment that it is asked for, and the names
   * that are on the picture stay. */
  let frames: ((container: HTMLElement) => Stage) | null = null;
  /** `reads` says that the page has no stage yet and has its words under its
   * picture, and `waits` is called where the stage will take a while. Null where
   * another stage has been asked for meanwhile. */
  return async (why: Why, first: boolean, reads: boolean, waits: () => void, signal: AbortSignal): Promise<Started | null> => {
    let next: Running | null = null, given = "";
    if (!gone) try {
      const at = box();
      if (!draws()) throw Error("The browser gives no WebGL 2 context");
      waits();
      next = await stages.live(container, at, drew, () => { gone = true; lost(); }, signal);
      given = JSON.stringify(at);
    } catch (error) {
      if (signal.aborted) return null;
      console.warn("The live Rig could not start.", error);
      gone = true;
      why = "refused";
    }
    if (!next) frames ??= (await stages.desk?.()) ?? ((container) => stages.frames(container, "desk"));
    if (first) {
      // Nothing is waited for any more but the visitor. The page has said that the
      // Rig is coming, where it took a while: see load.ts.
      document.querySelector<HTMLElement>("the-rig")!.dataset.drawn = "";
      document.querySelector(".rig-status")!.textContent = "";
      dispatchEvent(new Event("rig:drawn"));
      if (reads) await wordsLeft(signal);
    }
    if (signal.aborted) {
      next?.stage.dispose();
      return null;
    }
    if (!told) why = "saving";
    told = true;
    return { choice: next ? "live" : "frames-desk", why, next: next ?? { stage: frames!(container) }, given };
  };
}
