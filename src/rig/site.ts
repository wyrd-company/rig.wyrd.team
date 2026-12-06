// What the site's pages and its data file need from the frames: for an
// address, the picture `shotFor` gives in each set and its marks placed by
// the one decoder; and, for the frames stage, which shot every address and
// step shows. Server-side only.

import { loadFrames } from "./frames-store.ts";
import { placeMarker } from "./marker-layout.ts";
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

/** Lay out the reading page's whole picture without a browser. Pin centres
 * scale with the still; text stays at its reading size. Use the narrow end
 * of each set to reserve room for the fixed-size pins and captions. */
export function stillAnnotations(still: Still) {
  const width = still.set === "phone" ? 286 : 586;
  const height = width * still.height / still.width;
  const area = { left: 0, top: 0, right: width, bottom: height };
  const previous: ReturnType<typeof placeMarker>[] = [];
  return still.markers.map(mark => {
    const x = width * mark.x / 100, y = height * mark.y / 100;
    const size = mark.n ? 30 : 12;
    // The static caption uses a 12px monospace face. Reserve 8px per
    // character including tracking, plus its padding and optional arrow.
    const oneLine = 14 + 8 * (mark.label.length + (mark.direction ? 2 : 0));
    const textWidth = Math.min(width, oneLine);
    const { pin, label } = placeMarker(x, y, { width: size, height: size }, { width: textWidth, height: oneLine > width ? 42 : 22 }, area, previous);
    previous.push({ pin, label });
    const cx = pin.left + size / 2, cy = pin.top + size / 2;
    const dx = cx - x, dy = cy - y;
    const border = mark.n ? 1 : 0;
    return {
      ...mark,
      pin: `left:${(100 * cx / width).toFixed(3)}%;top:${(100 * cy / height).toFixed(3)}%`,
      caption: `left:${label.left - pin.left - border}px;top:${label.top - pin.top - border}px;width:${textWidth}px`,
      leader: Math.hypot(dx, dy) > 0.1 ? `left:${mark.x}%;top:${mark.y}%;width:${100 * Math.hypot(dx, dy) / width}%;transform:rotate(${Math.atan2(dy, dx)}rad)` : null,
    };
  });
}
