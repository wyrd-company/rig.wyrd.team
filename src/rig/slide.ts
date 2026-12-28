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
// from the pictures, and tests/site/desk-only-climb-fit-live-and-frames.spec.ts holds them
// to what the live Rig shows there. rig.css has the same sum for the page's own picture,
// before any stage is there, and that spec holds the two together.

/** What is in focus at a stop and has the words, or the altimeter, beside it or under it.
 * `words` and `marks` are the nearest edge of what is beside the one and the other, as
 * fractions of the picture's width, and are asked about in a window that is narrow for its
 * height. `top` and `foot` are how far down is what has to stay in the picture, and what
 * has to stay above the words, and are asked about in a wide one. */
type InFocus = { words?: number; marks?: number; top?: number; foot?: number };
const FOCUS: readonly InFocus[] = [
  { words: 0.43 }, // the ground: leg 01's foot
  { words: 0.28 }, // leg 01's foot
  { top: 0.17, foot: 0.76 }, // the crane, and the overlay deck
  { words: 0.3 }, // the bench deck's rail
  { words: 0.36 }, // the lowest lantern line
  { top: 0.35, foot: 0.83 }, // Frame: the figure's head, and the locker
  { top: 0.36, foot: 0.54 }, // Own: the figure's head, and the lantern on the left
  { words: 0.25 }, // Prove: the lifeboats
  { words: 0.34 }, // Review: the plumb line
  { marks: 0.2, top: 0.07, foot: 0.69 }, // Merge: the pennants, and the masthead light
];
/** How wide a stop's words are in a window from 1280 wide and in a narrower one, as
 * rig.css has them. */
const WORDS = [[440, 330], [280, 230], [500, 430], [335, 265], [280, 230], [420, 430], [280, 230], [280, 230], [280, 230], [420, 330]] as const;
/** How high they are over the wires, which are rows of 24 pixels, at the stops with a
 * `foot`: what is always there, and the sentence. In a window narrower than 1280 the name
 * is smaller, and there is room over. Frame has no sentence there, and at Merge no window
 * that has one is so wide that it counts. */
const HIGH: Readonly<Record<number, readonly [name: number, sentence: number]>> = { 2: [42, 42], 5: [42, 0], 6: [81, 75], 9: [42, 0] };
/** The name in one line, with the control beside it. */
const NAMED = 42;
const rowsAt = (stop: number, large: boolean) => (stop === 6 ? 6 : stop === 9 && !large ? 3 : 2);
/** From what shape on the sentence of the cabins goes into the plate, so that the picture
 * has a place that keeps both. */
const PLATED = 2;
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
    const [name, sentence] = HIGH[stop], plated = high < 700 || (stop === 2 && wide / high > PLATED);
    down = Math.min(Math.max(y, INSIDE - head * h), high - end - 24 * rowsAt(stop, large) - name - (plated ? 0 : sentence) - ROOM - foot * h);
  }
  return { x: clamp(over, wide - w, 0) - x, y: clamp(down, high - h, 0) - y };
}

/** What the style of the page's own picture is told of it, in the page itself: the middle
 * that `fit` goes by, and of a stop what clearOf goes by. What rig.css takes for granted is
 * left out, and nothing of a stop is in there: a phone with script off has that style, and
 * no use for any of this. `stop` is null for a page that is no stop's. */
export function pictureStyle([x, y]: readonly [number, number], stop: number | null) {
  const { words, marks, top, foot } = stop === null ? {} as InFocus : FOCUS[stop], [name, sentence] = HIGH[stop ?? 0] ?? [NAMED, 0];
  return Object.entries({
    "fit-x": x === 0.5 ? null : x, "fit-y": y === 0.48 ? null : y,
    "fit-r": marks && `${MARKS}px`, "fit-w": words ?? marks,
    t: top, v: foot, n: name === NAMED ? null : `${name + ROOM}px`, u: sentence ? `${sentence}px` : null,
  }).flatMap(([name, value]) => (value == null ? [] : `--${name}:${String(value).replace(/^0/, "")}`)).join(";") || undefined;
}
