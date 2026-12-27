// A part at the side of the view it is shown in: the picture is moved over until
// the part's marker is well inside what its plate leaves, and clear of what stands
// round the picture where that can be. The camera stays where it is and nothing is
// scaled, since the part is in the whole picture. Both stages place a picture by
// this, and so does the page before either is there, in slide-style.ts. What a place keeps
// in sight is kept.ts's to say: the scene has this file, and knows nothing of a page.
// docs/features/a-part-up-close.yml, "a-part-at-the-side-of-its-view".

import { clamp, type Bounds } from "./marker-layout.ts";
import type { Fitted } from "./frame-fit.ts";

/** The room a marker has to the edge of what is left, and to what stands there. */
export const MARGIN = 48, BESIDE = 12;

/** What a picture is to keep in sight: the part, and what stands at the left of
 * the picture that it is to be clear of. */
export type Kept = { part: string; round: readonly Bounds[] };
/** What it is to keep in sight at a place: a part, or what is named and in focus at a
 * stop of the climb, which is counted from the ground. */
export type Keeps = Kept | { stop: number };
export type Slide = { x: number; y: number };

/** How far to move a picture that `fit` has placed, for the point `at` in it to be
 * seen. The picture's own edge never comes inside. */
export function slideFor(at: Slide, { x, y, w, h, left, right, top, bottom }: Fitted, round: readonly Bounds[] = []): Slide {
  const down = clamp(y + clamp(at.y, top + MARGIN, bottom - MARGIN) - at.y, bottom - h, top) - y;
  const level = at.y + down, from = Math.max(left + MARGIN, ...round
    .filter((box) => level > box.top - BESIDE && level < box.bottom + BESIDE).map((box) => box.right + BESIDE));
  // In a window with no room beside it the plate comes first.
  const over = clamp(at.x, Math.min(from, right - MARGIN), right - MARGIN) - at.x;
  return { x: clamp(x + over, right - w, left) - x, y: down };
}

/** Whether a part is marked by a name on its leg's or its rack's picture, as a tool
 * is and a pod that stands on one leg alone. The name keeps clear of what stands
 * round the picture by itself, and moving the picture for that would take other
 * names out of it. */
export const named = ({ kind, also_on }: { kind: string; also_on?: string[] }) => kind === "tool" || (kind === "pod" && !also_on?.length);

// --- the stops ---------------------------------------------------------------
//
// The words of a stop stand on its picture, at the bottom left. A window that is wide or
// narrow for its height leaves out some of the picture, and which part of it that is may
// be chosen: docs/features/the-climb.yml, "a-window-narrow-for-its-height",
// "a-window-wide-for-its-height" and "wider-or-lower-than-that". The figures are read
// from the pictures, and tests/site/desk-only-climb-fit-live-and-frames.spec.ts holds them to what
// the live Rig shows there.

/** What is in focus at a stop and has the words, or the altimeter, beside it or under it.
 * `words` and `marks` are the nearest edge of what is beside the one and the other, as
 * fractions of the picture's width, and are asked about in a window that is narrow for its
 * height. `top` and `foot` are how far down is what has to stay in the picture, and what
 * has to stay above the words, and are asked about in a wide one. */
type InFocus = { words?: number; marks?: number; top?: number; foot?: number };
const FOCUS: readonly InFocus[] = [
  { words: 0.434 }, // the ground: leg 01's foot
  { words: 0.284 }, // leg 01's foot
  { top: 0.17, foot: 0.76 }, // the crane, and the overlay deck
  { words: 0.303 }, // the bench deck's rail
  { words: 0.366 }, // the lowest lantern line
  { top: 0.35, foot: 0.83 }, // Frame: the figure's head, and the locker
  { top: 0.36, foot: 0.54 }, // Own: the figure's head, and the lantern on the left
  { words: 0.259 }, // Prove: the lifeboats
  { words: 0.341 }, // Review: the plumb line
  { marks: 0.206, top: 0.07, foot: 0.69 }, // Merge: the pennants, and the masthead light
];
/** How wide a stop's words are in a window from 1280 wide and in a narrower one, as
 * rig.css has them. */
const WORDS = [[440, 330], [280, 230], [500, 430], [335, 265], [280, 230], [420, 430], [280, 230], [280, 230], [280, 230], [420, 330]] as const;
/** How high they are over the wires, which are rows of 24 pixels, at the stops with a
 * `foot`: what is always there, and the sentence. In a window narrower than 1280 the name
 * is smaller, and there is room over. */
const HIGH: Readonly<Record<number, readonly [name: number, sentence: number]>> = { 2: [42, 42], 5: [42, 0], 6: [81, 75], 9: [42, 42] };
const rowsAt = (stop: number, large: boolean) => (stop === 6 ? 6 : stop === 9 && !large ? 3 : 2);
/** From what shape on the sentence goes into the plate at a stop, so that the picture has
 * a place that keeps both. */
const PLATED: Readonly<Record<number, number>> = { 2: 2, 9: 1.94 };
/** The altimeter's width, whatever it marks. kept.ts has the same. */
const MARKS = 240;
/** The room between the words and what is in focus, and from a part to the window's edge. */
const ROOM = 6, INSIDE = 5;

/** How far to move a stop's picture that `fit` has placed, for its words to stand clear of
 * what is in focus and for what it names to be seen, and no further. Where there is no
 * place for both the words come first. */
export function clearOf(stop: number, { x, y, w, h, left, right, top, bottom }: Fitted): Slide {
  const { words, marks, top: head, foot } = FOCUS[stop], wide = right - left, high = bottom - top, large = wide >= 1280;
  const side = large ? 40 : 24, end = large && high >= 640 ? 24 : 16;
  const beside = (edge: number | undefined, width: number) => (edge === undefined ? x : side + width + ROOM - edge * w);
  const over = wide < 1024 ? x : Math.max(x, beside(words, WORDS[stop][large ? 0 : 1]), beside(marks, MARKS));
  let down = y;
  if (head !== undefined && foot !== undefined) {
    const [name, sentence] = HIGH[stop], plated = high < 700 || wide / high > (PLATED[stop] ?? Infinity);
    down = Math.min(Math.max(y, INSIDE - head * h), high - end - 24 * rowsAt(stop, large) - name - (plated ? 0 : sentence) - ROOM - foot * h);
  }
  return { x: clamp(over, wide - w, 0) - x, y: clamp(down, high - h, 0) - y };
}
/** The same as the style of the page's own picture, of which rig.css has where `fit`
 * puts it. The build writes it for the one page, as slide-style.ts does a part's: a phone
 * is sent it too, so it is as short as it can be. */
export function clearStyle(stop: number, slug: string, [across, up]: readonly [number, number]) {
  const { words, marks, top, foot } = FOCUS[stop], by = (n: number) => String(n).replace(/^0/, "");
  let own = "", then = "";
  if (top !== undefined && foot !== undefined) {
    // Where what has to stay in is this high up, `fit` has the picture higher than that in
    // every window. It is then moved down as far as that needs, and there is room for the
    // sentence wherever it is shown.
    const high = up - top > 0.5, [name, over] = HIGH[stop], sentence = high ? 0 : over;
    const shape = PLATED[stop], low = `@media(height<700px)${shape ? `,(aspect-ratio>${shape})` : ""}`;
    const edge = "100cqh - var(--h)", inside = `${INSIDE}px - var(--h)*${by(top)}`;
    const clear = `100cqh - var(--view-end) - 24px*var(--rows) - ${name + ROOM}px${sentence ? " - var(--k)" : ""} - var(--h)*${by(foot)}`;
    // Its own edge comes last. There it never does: no window is so low.
    own = high ? `top:min(0px,max(${edge},${inside}),${clear});` : `top:min(0px,max(${edge},min(max(50cqh - var(--h)*${by(up)},${inside}),${clear})));`;
    if (sentence) own = `--k:${sentence}px;${own}`;
    if (sentence || shape) then = `${low}{${sentence ? ".rig-site .frame>.still{--k:0px}" : ""}${shape ? `.rig-site[data-stop=${slug}] .sentence-short{display:none}` : ""}}`;
  }
  const beside = (edge: number | undefined, width: string) => (edge === undefined ? "" : `,var(--view-side) + ${width} - var(--w)*${by(edge)}`);
  if (words !== undefined || marks !== undefined)
    own += `@media(width>=1024px){left:min(0px,max(100cqw - var(--w),50cqw - var(--w)*${by(across)}${beside(words, `var(--words) + ${ROOM}px`)}${beside(marks, `${MARKS + ROOM}px`)}))}`;
  return `.rig-site .frame>.still{${own}}${then}`;
}
