// The style that puts a part page's own picture where slide.ts moves it once a stage
// is there, so that nothing jumps. The build writes it for the one page: the shared
// style has a limit, a phone is sent this and does nothing with it, and most parts need
// little of it.
//
// The picture's part has no media query. The names it reads are rig.css's for the desk's
// picture, and a declaration that reads one that is not there does nothing: on a phone,
// and in the reading layout of a page without script, `left` and `top` stay as they are.

/** What a page's picture is of: its shot, the middle that it is cut round, the place of
 * its marker as fractions of it, or null where it stays, and whether the marker is to be
 * clear of the altimeter and the legend. */
export type Pictured = { shot: string; focal: readonly [number, number]; mark: readonly [number, number] | null; clears: boolean };

/** Where a marker is level with the altimeter or the legend, as fractions down the
 * picture. It moves sideways only where it is wider than its room, and is then as high
 * as the window. On a desk that is over 500 pixels: the altimeter ends within 204 of
 * them, or 260 of 640 and more, and the legend begins within the last 172, or 180. So a
 * marker can be beside one of the two at most, and most are beside neither. */
const BESIDE_MARKS = 0.41, BESIDE_WIRES = 0.65;

export function slideStyle({ shot, focal, mark, clears }: Pictured) {
  const rack = shot.startsWith("rack");
  // A rack has the altimeter's room from the first paint. Where no script runs, or it
  // has failed, nothing else is there to go by, and the links stay.
  const room = rack ? "@media(scripting:enabled){html:not(.rig-failed) .rig-site:not([data-round]) .altimeter{display:none}}" : "";
  if (!mark) return room;
  const at = (n: number) => String(+n.toFixed(4)).replace(/^(-?)0\./, "$1."), [across, down] = mark;
  const picture = (own: string) => `.rig-site .frame>.still{${own}}`;
  // The marker is where the picture alone would have it, but no nearer than 48 pixels to
  // an edge of what the plate leaves, and the picture goes with it as far as its own edges
  // let it. That room is always over 96 pixels, so the two limits do not cross. It is
  // written out each time and in one form down and across: compressed, that is less than a
  // name for it.
  const top = `top:clamp(100cqh - var(--h),min(100cqh - 48px,max(48px,50cqh + var(--h)*${at(down - focal[1])})) - var(--h)*${at(down)},0px)`;
  const own = (beside = "") => `left:clamp(100cqw - var(--covered) - var(--w),min(100cqw - var(--covered) - 48px,max(48px,50cqw - var(--covered)/2 + var(--w)*${at(across - focal[0])}${beside})) - var(--w)*${at(across)},0px);${top}`;
  // Level with what is beside it where the marker is under its top and over its foot:
  // `sign` is 1 there and is not above 0 elsewhere. The picture is as high as the window
  // where this counts. The sizes are kept.ts's, 12 pixels more all round.
  const beside = (under: string, over: string, width: string) => `,sign(min(${under},${over}))*(var(--view-side) + ${width})`;
  if (clears && !rack && down < BESIDE_MARKS) {
    // --a to --b is the altimeter, and --s is how wide it is.
    const sizes = (from: number, to: number, wide: number) => `--a:${from}px;--b:${to}px;--s:${wide}px`, level = `100cqh*${at(down)}`;
    return room + picture(`${sizes(4, 180, 252)};${own(beside(`${level} - var(--plate-top) + var(--a)`, `var(--plate-top) + var(--b) - ${level}`, "var(--s)"))}`)
      + `@media(height<640px){${picture(sizes(12, 132, 180))}}`;
  }
  if (clears && down > BESIDE_WIRES) {
    const level = `100cqh*${at(1 - down)}`;
    return room + picture(own(beside(`var(--view-end) + 24px*var(--rows) + 12px - ${level}`, `${level} + 12px - var(--view-end)`, "60px + 124px*var(--columns)")));
  }
  return room + picture(own());
}
