// The style that puts a part page's own picture where slide.ts moves it once a stage
// is there, so that nothing jumps, with script or without. The build writes it for
// the one page: the shared style has a limit, a phone is sent this and does nothing
// with it, and most parts need little of it.
//
// It has no media query. The names it reads are rig.css's for the desk's picture, and
// a declaration that reads one that is not there does nothing: on a phone `left`
// and `top` stay as they are.

/** What a page's picture is of: its shot, the middle that it is cut round, the place of
 * its marker as fractions of it, or null where it stays, and whether the marker is to be
 * clear of the altimeter and the legend. */
export type Pictured = { shot: string; focal: readonly [number, number]; mark: readonly [number, number] | null; clears: boolean };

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
  const top = `clamp(100cqh - var(--h),clamp(48px - var(--v),50cqh - var(--h)*${at(focal[1])},100cqh - 48px - var(--v)),0px)`;
  const left = (from: string) => `left:clamp(var(--r) - var(--w),clamp(${from} - var(--u),var(--r)/2 - var(--w)*${at(focal[0])},var(--r) - 48px - var(--u)),0px);`;
  if (!clears) return room + picture(`${names}${left("48px")}top:${top}`);
  // Level with one of the two where it is under its top and over its foot: `sign` is
  // 1 there and is not above 0 elsewhere. The sizes are kept.ts's, 12 pixels more all
  // round: --a to --b is the altimeter, and --s is how wide it is.
  const beside = (from: string, to: string, width: string) => `sign(min(var(--v) + var(--y) - ${from},${to} - var(--v) - var(--y)))*(var(--view-side) + ${width})`;
  const marks = rack ? "" : `,${beside("var(--a)", "var(--b)", "var(--s)")}`;
  const wires = `,${beside("(var(--e) - 24px*(1 + var(--rows)))", "var(--e)", "60px + 124px*var(--columns)")}`;
  const sizes = (from: number, to: number, wide: number) => `--a:calc(var(--plate-top) - ${from}px);--b:calc(var(--plate-top) + ${to}px);--s:${wide}px`;
  return room + picture(`${names}--y:${top};--e:calc(100cqh - var(--view-end) + 12px);${rack ? "" : `${sizes(4, 180, 252)};`}`
    + `${left(`min(max(48px${marks}${wires}),var(--r) - 48px)`)}top:var(--y)`)
    + (rack ? "" : `@media(height<640px){${picture(sizes(12, 132, 180))}}`);
}
