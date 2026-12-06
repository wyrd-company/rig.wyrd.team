// What the site's pages and its data file need from the frames: for an
// address, the picture `shotFor` gives in each set and its marks placed by
// the one decoder; and, for the frames stage, which shot every address and
// step shows. Server-side only.

import { loadFrames } from "./frames-store.ts";
import { placeMarkers } from "./marker-layout.ts";
import { edgeSide, fit, fixFrom, wholeBox } from "./frame-fit.ts";
import type { FrameRecord, FrameSet } from "./frame-fit.ts";
import { shotFor, rigAddresses, stepAddresses, stepOf, markLabel } from "./shots.ts";
import type { ShotData, Shot } from "./shots.ts";
import type { Rig } from "./content.ts";

const SETS: FrameSet[] = ["phone", "desk"];
const FRAMES = "/frames/";

export function shotData(rig: Rig): ShotData {
  const frames = loadFrames();
  return {
    parts: rig.parts,
    wires: Object.fromEntries(Object.entries(rig.wires).map(([k, w]) => [k, w.steps.map((s) => s.at)])),
    records: frames.records,
  };
}

export type Marker = {
  /** The mark: a part's slug, or a wire's step as `events/2`. */
  name: string;
  label: string;
  direction?: string;
  /** Percentages of the picture; for a mark that is out, the point on the
   * picture's edge toward it. */
  x: number;
  y: number;
  seen: "seen" | "covered" | "off";
  /** The step's number on a wire, or null. */
  n: number | null;
  filled: boolean;
};
export type Still = {
  set: FrameSet;
  src: string;
  width: number;
  height: number;
  shot: string;
  markers: Marker[];
  problem: Shot["problem"];
};

/** The markers a picture carries for a shot's marks, each placed from the
 * record's entry for that mark by the one decoder, with the picture shown
 * whole: on the mark where it is in the picture, at the picture's edge
 * toward it where it is out. A wire's step is numbered by its step. A mark
 * the record does not hold has no marker; the build reports it. */
export function markersIn(
  record: FrameRecord,
  shot: Pick<Shot, "marks" | "filled">,
  labelOf: (mark: string) => string,
): Marker[] {
  const placed = fit(record, wholeBox(record));
  const markers: Marker[] = [];
  shot.marks.forEach((name, i) => {
    const entry = record.parts[name] ? fixFrom(record.parts[name], placed) : null;
    if (!entry) return;
    const [x, y] = entry.seen === "off" ? entry.edge! : [entry.x, entry.y];
    markers.push({
      name,
      label: labelOf(name),
      direction: entry.edge ? edgeSide(entry, placed) : undefined,
      x: (100 * x) / record.width,
      y: (100 * y) / record.height,
      seen: entry.seen,
      n: stepOf(name)?.n ?? null,
      filled: shot.filled === i,
    });
  });
  return markers;
}

/** The picture an address shows in a set, with its markers. */
export function stillFor(rig: Rig, address: string, set: FrameSet): Still {
  const frames = loadFrames();
  const data = shotData(rig);
  const r = shotFor(address, set, data);
  const record = frames.records[set][r.shot];
  const markers = markersIn(record, r, (mark) => markLabel(mark, (w) => data.wires[w], (slug) => rig.parts[slug]?.name));
  return {
    set,
    src: FRAMES + frames.files[set][r.shot].file,
    width: record.width,
    height: record.height,
    shot: r.shot,
    markers,
    problem: r.problem,
  };
}

export const stillsFor = (rig: Rig, address: string) => SETS.map((set) => stillFor(rig, address, set));

/** The frames stage's part of the data file: each shot's picture and record
 * in each set, and the shot and marks of every address and step. The stage
 * looks an address up here, so it shows what the page was built with. */
export function framesData(rig: Rig) {
  const frames = loadFrames();
  const data = shotData(rig);
  const addresses = [...rigAddresses(data), ...stepAddresses(data)];
  const used: Record<FrameSet, Set<string>> = { phone: new Set(), desk: new Set() };
  const shots: Record<string, Record<FrameSet, [string, string[], number | null]>> = {};
  for (const address of addresses) {
    const entry = {} as Record<FrameSet, [string, string[], number | null]>;
    for (const set of SETS) {
      const r = shotFor(address, set, data);
      used[set].add(r.shot);
      entry[set] = [r.shot, r.marks, r.filled];
    }
    shots[address] = entry;
  }
  const files = Object.fromEntries(
    SETS.map((set) => [set, Object.fromEntries([...used[set]].map((k) => [k, [frames.files[set][k].file, frames.files[set][k].record]]))]),
  );
  return { frames: { base: FRAMES, files }, shots };
}

/** Every frame file a built site needs: the pictures and records the
 * addresses use. */
export function framesUsed(rig: Rig): string[] {
  const { frames } = framesData(rig);
  return Object.values(frames.files).flatMap((byKey) => Object.values(byKey).flat());
}

/** Upper bound for the lines in a fixed-width monospace caption, including
 * the edge arrow. At narrow widths the browser can also break a long word. */
function captionLines(label: string, width: number) {
  const capacity = Math.max(1, Math.floor((width - 10) / 8));
  let lines = 1, used = 0;
  for (const word of label.split(/\s+/)) {
    if (used && used + 1 + word.length > capacity) { lines++; used = 0; }
    const length = used + (used ? 1 : 0) + word.length;
    lines += Math.floor((length - 1) / capacity);
    used = (length - 1) % capacity + 1;
  }
  return lines;
}

/** The reading page has no script to measure it. Container queries choose
 * the same offset and label side the layout would choose at its actual
 * width. Contiguous widths with the same decision share one rule. The CSS
 * still projects the fitting continuously, including between whole pixels. */
export function stillAnnotations(still: Still) {
  const ratio = still.height / still.width;
  const marks = still.markers.map((m, i) => ({
    ...m,
    selector: `still-${still.set}-mark-${i}`,
    size: m.n ? 30 : 12,
    // A 12px monospace face, its tracking, padding and optional edge arrow.
    textWidth: 14 + 8 * (m.label.length + (m.direction ? 2 : 0)),
  }));
  const rules: string[] = [];
  const previous = marks.map(() => new Map<string, string>());
  // The frame's maximum width is 1200px. CSS rounds the still down to
  // a whole CSS pixel, so every rendered width selects its own decision.
  for (let width = 1; marks.length && width <= 1200; width++) {
    const height = width * ratio;
    const inputs = marks.map(m => ({
      x: m.x * width / 100, y: m.y * height / 100,
      pin: { width: m.size, height: m.size },
      text: { width: Math.min(width, m.textWidth), height: m.textWidth > width ? 2 + 20 * captionLines(m.label + (m.direction ? " →" : ""), width) : 22 },
    }));
    const positions = placeMarkers(inputs, { left: 0, top: 0, right: width, bottom: height });
    let changes = "";
    marks.forEach((m, i) => {
      const position = positions[i];
      const style: Record<string, string> = { display: position ? "block" : "none" };
      if (position) {
        const { dx, dy, side, grid } = position;
        const moveX = grid ? `calc(${grid.edge * 100}cqw ${grid.fromRight ? "-" : "+"} var(--half) - var(--fit-x))` : `${dx.toFixed(3)}px`;
        const moveY = grid ? `calc(50cqh + ${grid.rowOffset} * max(${100 / grid.rows}cqh, ${grid.minimumRow}px) - var(--fit-y))` : `${dy.toFixed(3)}px`;
        const left = ["var(--right-side)", "var(--left-side)", "var(--centred-x)", "var(--centred-x)"][side];
        const top = ["var(--centred-y)", "var(--centred-y)", "var(--above)", "var(--below)"][side];
        Object.assign(style, { "--dx": moveX, "--dy": moveY, "--caption-x": left ?? "0px", "--caption-y": top ?? "0px",
          "--caption-display": side < 0 ? "none" : "block", "--text-height": `${inputs[i].text.height}px` });
      }
      const declarations = [];
      for (const [key, value] of Object.entries(style)) {
        if (previous[i].get(key) === value) continue;
        declarations.push(`${key}:${value}`);
        previous[i].set(key, value);
      }
      if (declarations.length) changes += `.${m.selector}{${declarations.join(";")}}`;
    });
    if (changes) rules.push(width === 1 ? changes : `@container (min-width:${width}px){${changes}}`);
  }
  return { marks, css: rules.join("") };
}
