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
  const at = (n: number) => String(+n.toFixed(4)).replace(/^0/, "");
  const picture = (own: string) => `.rig-site .frame>.still{${own}}`;
  // --r is what the plate leaves, --u and --v are the marker in the picture.
  const names = `--r:calc(100cqw - var(--covered));--u:calc(var(--w)*${at(mark[0])});--v:calc(var(--h)*${at(mark[1])});`;
  const top = `top:clamp(100cqh - var(--h),clamp(48px - var(--v),50cqh - var(--h)*${at(focal[1])},100cqh - 48px - var(--v)),0px)`;
  const left = (from: string) => `left:clamp(var(--r) - var(--w),clamp(${from} - var(--u),var(--r)/2 - var(--w)*${at(focal[0])},var(--r) - 48px - var(--u)),0px);`;
  // Level with it where the marker is under its top and over its foot: `sign` is 1 there
  // and is not above 0 elsewhere. The sizes are kept.ts's, 12 pixels more all round.
  const beside = (level: string, width: string) => left(`min(max(48px,sign(${level})*(var(--view-side) + ${width})),var(--r) - 48px)`);
  if (clears && !rack && mark[1] < BESIDE_MARKS) {
    // --a to --b is the altimeter, and --s is how wide it is.
    const sizes = (from: number, to: number, wide: number) => `--a:${from}px;--b:${to}px;--s:${wide}px`;
    return room + picture(`${names}${sizes(4, 180, 252)};${beside("min(var(--v) - var(--plate-top) + var(--a),var(--plate-top) + var(--b) - var(--v))", "var(--s)")}${top}`)
      + `@media(height<640px){${picture(sizes(12, 132, 180))}}`;
  }
  if (clears && mark[1] > BESIDE_WIRES)
    return room + picture(`${names}${beside("min(var(--v) - 100cqh + var(--view-end) + 24px*var(--rows) + 12px,100cqh - var(--view-end) + 12px - var(--v))", "60px + 124px*var(--columns)")}${top}`);
  return room + picture(`${names}${left("48px")}${top}`);
}
