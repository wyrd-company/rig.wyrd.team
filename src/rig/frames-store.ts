// The accepted frames, read at build time: the frame index the renderer
// writes (public/frames/index.json, standing in for frames.lock.json, which
// does not exist yet) and the record of every shot in the two sets. Node
// only; the pages, the data file and the build's check read it.

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { FrameRecord, FrameSet } from "./frame-fit.ts";
import { WIDTH, shotKeys } from "./shots.ts";

/** `fallback` is the WebP beside a desk picture. */
export type FrameFile = { file: string; record: string; fallback?: string };
export type Frames = {
  dir: string;
  /** For each set, each shot key's picture and record file names. */
  files: Record<FrameSet, Record<string, FrameFile>>;
  records: Record<FrameSet, Record<string, FrameRecord>>;
};

const cache = new Map<string, Frames>();

/** Reads the frames in `dir` (RIG_FRAMES, or public/frames). A shot the index
 * does not name is left out; `shotFor` reports what that costs. */
export function loadFrames(dir = process.env.RIG_FRAMES ?? join(process.cwd(), "public/frames")): Frames {
  const hit = cache.get(dir);
  if (hit) return hit;
  const indexPath = join(dir, "index.json");
  if (!existsSync(indexPath))
    throw new Error(`Missing frame catalog at ${indexPath}. Install the validated index.json and its referenced files in ${dir}. See the installation steps in scripts/frames.mjs.`);
  const index = JSON.parse(readFileSync(indexPath, "utf8")) as Record<string, FrameFile>;
  const frames: Frames = { dir, files: { desk: {}, phone: {} }, records: { desk: {}, phone: {} } };
  for (const set of ["phone", "desk"] as FrameSet[])
    for (const key of shotKeys(set)) {
      const item = index[`${key}.${set}.${WIDTH[set]}`];
      if (!item?.record) continue;
      frames.files[set][key] = { file: item.file, record: item.record, fallback: item.fallback };
      frames.records[set][key] = JSON.parse(readFileSync(join(dir, item.record), "utf8"));
    }
  cache.set(dir, frames);
  return frames;
}
