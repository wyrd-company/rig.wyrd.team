// What the site's pages and its data file need from the frames: for an
// address, the picture `shotFor` gives in each set and its marks placed by
// the one decoder; and, for the frames stage, which shot every address and
// step shows. Server-side only.

import { loadFrames } from "./frames-store.ts";
import { fit, fixFrom, wholeBox } from "./frame-fit.ts";
import type { FrameSet } from "./frame-fit.ts";
import { shotFor, rigAddresses, stepAddresses } from "./shots.ts";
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
  name: string;
  label: string;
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

/** The picture an address shows in a set, with its markers. */
export function stillFor(rig: Rig, address: string, set: FrameSet): Still {
  const frames = loadFrames();
  const data = shotData(rig);
  const r = shotFor(address, set, data);
  const record = frames.records[set][r.shot];
  const placed = fit(record, wholeBox(record));
  const isWire = /\/wires\//.test(address);
  const markers: Marker[] = [];
  r.marks.forEach((name, i) => {
    const entry = record.parts[name] ? fixFrom(record.parts[name], placed) : null;
    if (!entry) return; // not in the record: reported by the build, nothing to place
    const [x, y] = entry.seen === "off" ? entry.edge! : [entry.x, entry.y];
    markers.push({
      name,
      label: name === "visitor" ? "Visitor" : (rig.parts[name]?.name ?? name),
      x: (100 * x) / record.width,
      y: (100 * y) / record.height,
      seen: entry.seen,
      n: isWire ? i + 1 : null,
      filled: r.filled === i,
    });
  });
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
