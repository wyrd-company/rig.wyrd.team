// `shotFor`, as docs/technical-designs/frames.yml states it in
// `design-challenges.a-frame-for-every-address`: which frame an address
// shows in each set, and what to mark in it. Used by the page templates,
// the Rig's data file (which the frames stage reads) and the build's check.
// Plain TypeScript; it imports the routes module, the one decoder, and
// the table of close views, which is the scene's.
//
// A shot is chosen in two stages. The first lists candidate shots from the
// data alone. The second reads the records, through `fixFrom`, and takes the
// first candidate in which the part is seen, or failing that the first in
// which a carrier is seen, nearest carrier first, marking that carrier.

import { fit, fixFrom, wholeBox } from "./frame-fit.ts";
import type { FrameRecord, FrameSet } from "./frame-fit.ts";
import { site, LANDINGS } from "./routes.ts";
import { CLOSE_VIEWS } from "./close-views.ts";
import { phoneCallouts, phoneOffFrameCallouts } from "../scene/views/phone-callouts.ts";
import type { Place } from "./routes.ts";

export type { FrameSet };

// --- The shot list ------------------------------------------------------------
// The keys the frames spike's renderer (scripts/frames.mjs, src/proof/shots.js)
// writes. The climb's ten stops, in order: the ground, four levels, five landings.
export const STOPS = ["ground", "legs", "cabins", "bench", "mast", "Frame", "Own", "Prove", "Review", "Merge"] as const;
export const containerShot = (step: number) => `container-step-${step}`;
export const wireShot = (wire: string) => `wire-${wire}`;
export const MANIFEST = "manifest";
export const CABIN = "new-cabin";
export const CONTAINER_STEPS = 12;
/** The step whose picture shows the inside: everything in, lit, the side down. */
export const INSIDE = 11;
/** The step at which each rack, and what stands in it, goes in. */
export const RACK_STEPS: Record<string, number> = {
  "t3-code": 4, "group-automation": 5, "group-setup": 6, "group-toolchain": 7, "group-projects": 8, "group-repos": 9,
};
/** Each set's width: part of a picture's identity. */
export const WIDTH: Record<FrameSet, number> = { desk: 1920, phone: 780 };

/** Close views: a part that has a view of its own in a set. The scene's to
 * say; read through the one import in close-views.ts. */
export { CLOSE_VIEWS };

/** Every shot key a set uses. */
export function shotKeys(set: FrameSet): string[] {
  return [
    ...STOPS,
    ...Array.from({ length: CONTAINER_STEPS }, (_, i) => containerShot(i + 1)),
    ...Object.values(CLOSE_VIEWS[set]).filter((k) => !k.startsWith("container-step-")),
    ...["ingress", "credentials", "events", "model-exchanges", "telemetry", "skills"].map(wireShot),
    MANIFEST,
  ];
}

// --- What shotFor reads ---------------------------------------------------------

export type PartInfo = {
  kind: string;
  level: string;
  on?: string | null;
  also_on?: string[];
  speaks_to?: string[];
  reaches?: string;
};
export type ShotData = {
  parts: Record<string, PartInfo>;
  /** Each wire's steps, as their `at`. A wire's marks are its steps by
   * number; this gives how many, and the part at each for a marker's label. */
  wires: Record<string, string[]>;
  /** Each set's records, by shot key. */
  records: Record<FrameSet, Record<string, FrameRecord | undefined>>;
};

export type Reason =
  | "not-in-scene"          // neither the part nor anything carrying it is named in a candidate's record
  | "not-seen"              // named, but covered or outside the picture in every candidate, and so is every carrier
  | "mark-covered"          // a mark the address must show (a wire's step) is covered in the shot
  | "mark-not-in-record"    // a mark the address must show is not in the shot's record
  | "light-has-no-line"     // a horizon light names no part its line reaches
  | "light-target-not-seen" // the part a light's line reaches is not seen in any of its candidates
  | "light-covered"         // the light is covered in the chosen shot
  | "no-picture"            // a candidate the rules require is not among the accepted frames
  | "not-an-address";       // not a Rig address

export type Shot = {
  shot: string;
  /** What to mark, in order: part slugs, or a wire's steps as `events/2`. */
  marks: string[];
  /** The step the address names, as an index into `marks` (a wire), or null. */
  filled: number | null;
  /** Where the part was not seen and a carrier is marked in its place. */
  carrier: string | null;
  /** Why the address does not resolve. The shot is then the last candidate,
   * so a page still has a picture, and the build reports it. */
  problem: { reason: Reason; detail: string } | null;
};

// --- Marks -----------------------------------------------------------------------

/** A wire's step as a mark, and as a wire's shot records its fitting:
 * `events/2`. A step is marked at its fitting, not at its part's anchor. */
export const stepMark = (wire: string, n: number) => `${wire}/${n}`;

/** The wire and step a mark names, or null for a part's slug. */
export function stepOf(mark: string): { wire: string; n: number } | null {
  const m = /^([a-z0-9-]+)\/([1-9][0-9]*)$/.exec(mark);
  return m ? { wire: m[1], n: Number(m[2]) } : null;
}

/** A marker's label: the part's name, or for a step the name of the part at
 * that step; the visitor, where the ingress wire starts, has no part. */
export function markLabel(
  mark: string,
  stepsOf: (wire: string) => string[] | undefined,
  nameOf: (slug: string) => string | undefined,
): string {
  const step = stepOf(mark);
  const part = step ? stepsOf(step.wire)?.[step.n - 1] : mark;
  if (!part) return mark;
  return part === "visitor" ? "Visitor" : (nameOf(part) ?? part);
}

// --- shotFor ---------------------------------------------------------------------

type Standing = "seen" | "out" | "covered" | "absent";

/** How a name stands in a record, read through the one decoder with the
 * picture shown whole. */
export function standing(record: FrameRecord | undefined, name: string): Standing {
  const entry = record?.parts[name];
  if (!record || !entry) return "absent";
  const fix = fixFrom(entry, fit(record, wholeBox(record)));
  return fix.seen === "off" ? "out" : fix.seen;
}

/** The parts that carry a part, nearest first: `on` and upward, then each
 * of `also_on` and upward. */
export function carriersOf(slug: string, parts: Record<string, PartInfo>): string[] {
  const out: string[] = [];
  const climb = (from: string | null | undefined) => {
    for (let at = from; at && !out.includes(at) && at !== slug; at = parts[at]?.on) out.push(at);
  };
  climb(parts[slug]?.on);
  for (const other of parts[slug]?.also_on ?? []) climb(other);
  return out;
}

const levelStop = (level: string): string | null => {
  const i = ["01", "02", "03", "04"].indexOf(level);
  return i < 0 ? null : STOPS[1 + i];
};

/** The first stage: candidate shots for a part, from the data alone. */
export function partCandidates(slug: string, set: FrameSet, parts: Record<string, PartInfo>): string[] {
  const views = CLOSE_VIEWS[set];
  const list: string[] = [];
  const add = (k: string | null | undefined) => k && !list.includes(k) && list.push(k);
  add(views[slug]);
  const carriers = carriersOf(slug, parts);
  for (const carrier of carriers) add(views[carrier]);
  // What a cabin carries is drawn once, in the container on the hook. Step 11
  // has everything in and lit, then comes the step its own rack goes in at.
  if (carriers.includes("cabin")) {
    add(containerShot(INSIDE));
    const rack = [slug, ...carriers].find((s) => RACK_STEPS[s]);
    if (rack) add(containerShot(RACK_STEPS[rack]));
    for (let step = INSIDE - 1; step >= 1; step--) add(containerShot(step));
  }
  add(levelStop(parts[slug]?.level ?? ""));
  return list;
}

/** The part a horizon light's line reaches: its `reaches`, from relations. */
export const lineReaches = (light: string, parts: Record<string, PartInfo>) => {
  const to = parts[light]?.reaches;
  return to && parts[to] ? to : null;
};

const ok = (shot: string, marks: string[], filled: number | null = null, carrier: string | null = null): Shot =>
  ({ shot, marks, filled, carrier, problem: null });
const fail = (shot: string, marks: string[], reason: Reason, detail: string, filled: number | null = null): Shot =>
  ({ shot, marks, filled, carrier: null, problem: { reason, detail } });

/** Checks that each mark is seen or out in the shot; a covered mark, or one
 * not in the record, fails. */
function checkMarks(result: Shot, record: FrameRecord | undefined): Shot {
  if (result.problem) return result;
  if (!record) return { ...result, problem: { reason: "no-picture", detail: `no accepted frame ${result.shot}` } };
  for (const m of result.marks) {
    const s = standing(record, m);
    if (s === "covered") return { ...result, problem: { reason: "mark-covered", detail: `${m} is covered in ${result.shot}` } };
    if (s === "absent") return { ...result, problem: { reason: "mark-not-in-record", detail: `${m} is not in ${result.shot}'s record` } };
  }
  return result;
}

function forPart(slug: string, set: FrameSet, data: ShotData): Shot {
  const records = data.records[set];
  const candidates = partCandidates(slug, set, data.parts);
  const last = candidates.at(-1) ?? STOPS[0];
  for (const c of candidates) if (!records[c]) return fail(c, [slug], "no-picture", `no accepted frame ${c} in ${set}`);
  const hit = candidates.find((c) => standing(records[c], slug) === "seen");
  if (hit) return ok(hit, [slug]);
  for (const carrier of carriersOf(slug, data.parts))
    for (const c of candidates)
      if (standing(records[c], carrier) === "seen") return ok(c, [carrier], null, carrier);
  const named = [slug, ...carriersOf(slug, data.parts)].some((n) => candidates.some((c) => standing(records[c], n) !== "absent"));
  return named
    ? fail(last, [], "not-seen", `${slug} and its carriers are covered or outside every candidate (${candidates.join(", ")})`)
    : fail(last, [], "not-in-scene", `the scene names neither ${slug} nor its carriers (${carriersOf(slug, data.parts).join(", ") || "none"})`);
}

function forLight(slug: string, set: FrameSet, data: ShotData): Shot {
  const target = lineReaches(slug, data.parts);
  if (!target) return fail(STOPS[0], [], "light-has-no-line", `${slug} names no part its line reaches`);
  const records = data.records[set];
  const candidates = partCandidates(target, set, data.parts);
  // The first candidate in which every mark can be drawn: the part the line
  // reaches is seen, and the light is seen or out. A candidate that shows
  // the part and covers the light is passed over for a later one.
  const drawable = (c: string) => {
    const s = standing(records[c], slug);
    return standing(records[c], target) === "seen" && (s === "seen" || s === "out");
  };
  const hit = candidates.find(drawable) ?? candidates.find((c) => standing(records[c], target) === "seen");
  if (!hit) return fail(candidates.at(-1) ?? STOPS[0], [], "light-target-not-seen", `${target}, which ${slug}'s line reaches, is not seen in ${candidates.join(", ")}`);
  const s = standing(records[hit], slug);
  if (s === "covered") return fail(hit, [target], "light-covered", `${slug} is covered in ${hit}`);
  if (s === "absent") return fail(hit, [target], "mark-not-in-record", `${slug} is not in ${hit}'s record`);
  return ok(hit, [target, slug]);
}

/** The shot an address shows in a set, and what it marks. The address may
 * carry a step's fragment. */
export function shotFor(address: string, set: FrameSet, data: ShotData): Shot {
  const place: Place | null = site.placeFromAddress(new URL(address, "https://rig.wyrd.team"));
  const records = data.records[set];
  if (!place) return fail(STOPS[0], [], "not-an-address", address);
  switch (place.at) {
    case "climb":
      return checkMarks(ok(STOPS[Math.round(place.station)], []), records[STOPS[Math.round(place.station)]]);
    case "manifest":
      return checkMarks(ok(MANIFEST, []), records[MANIFEST]);
    case "wire": {
      const steps = data.wires[place.wire];
      if (!steps) return fail(STOPS[0], [], "not-an-address", address);
      // Each step by number, in order, read from the record's entry for that
      // step: the fitting where the step's cable ends.
      const filled = place.step && place.step <= steps.length ? place.step - 1 : null;
      const marks = steps.map((_, i) => stepMark(place.wire, i + 1));
      return checkMarks(ok(wireShot(place.wire), marks, filled), records[wireShot(place.wire)]);
    }
    case "part": {
      const part = data.parts[place.part];
      if (!part) return fail(STOPS[0], [], "not-an-address", address);
      if (place.part === CABIN) {
        const step = place.step && place.step <= CONTAINER_STEPS ? place.step : CONTAINER_STEPS;
        return checkMarks(ok(containerShot(step), []), records[containerShot(step)]);
      }
      if (part.kind === "landing") {
        const i = LANDINGS.indexOf(place.part.replace(/^landing-/, "") as (typeof LANDINGS)[number]);
        return checkMarks(ok(STOPS[5 + i], []), records[STOPS[5 + i]]);
      }
      if (part.kind === "light") return forLight(place.part, set, data);
      return forPart(place.part, set, data);
    }
  }
}

// --- Every address ----------------------------------------------------------------

/** The site's 189 Rig addresses, in order: the climb, the parts that are not
 * landings, the wires, the manifest. */
export function rigAddresses(data: Pick<ShotData, "parts" | "wires">): string[] {
  return [
    ...site.climb,
    ...Object.entries(data.parts)
      .filter(([, p]) => p.kind !== "landing")
      .map(([slug, p]) => site.addressOf({ part: slug, kind: p.kind })),
    ...Object.keys(data.wires).map((wire) => site.addressOf({ wire })),
    site.addressOf({ manifest: true }),
  ];
}

/** Every step fragment: 28 on the wires, 12 on the new cabin. */
export function stepAddresses(data: Pick<ShotData, "parts" | "wires">): string[] {
  return [
    ...Object.entries(data.wires).flatMap(([wire, steps]) =>
      steps.map((_, i) => site.addressOf({ wire }, `step-${i + 1}`))),
    ...Array.from({ length: CONTAINER_STEPS }, (_, i) => site.addressOf({ part: CABIN, kind: "structure" }, `step-${i + 1}`)),
  ];
}

/** The destinations shown by a carrier that `frames.standins.json` does not
 * list for the set with that carrier. A stand-in cannot appear unnoticed:
 * the build's check and the suite both fail on each one returned. */
export function unlistedStandins(
  results: Record<string, Pick<Shot, "carrier" | "problem">>,
  listed: Record<string, string> | undefined,
): { address: string; carrier: string }[] {
  return Object.entries(results)
    .filter(([address, r]) => !r.problem && r.carrier && listed?.[address] !== r.carrier)
    .map(([address, r]) => ({ address, carrier: r.carrier! }));
}

/** The places' callouts that are not seen in the place's own shot. Every
 * callout must be seen in both sets except those explicitly recorded as
 * outside a place's phone frame in `phoneOffFrameCallouts` (which must still
 * be seen on desk). Every declared phone tag in `phoneCallouts` must also
 * belong to the place's authored callouts. */
export function calloutProblems(
  places: Record<string, { kind: string; callouts: { part: string }[] }>,
  set: FrameSet,
  data: ShotData,
): string[] {
  const out: string[] = [];
  for (const [slug, place] of Object.entries(places)) {
    const address = place.kind === "ground" ? site.addressOf({ ground: true })
      : place.kind === "level" ? site.addressOf({ level: slug }) : site.addressOf({ landing: slug });
    const { shot } = shotFor(address, set, data);
    const primary = set === "phone" ? phoneCallouts[slug] : undefined;
    const offFrame = set === "phone" ? phoneOffFrameCallouts[slug] : undefined;
    if (primary) {
      const listed = new Set(place.callouts.map((c) => c.part));
      for (const part of primary)
        if (!listed.has(part)) out.push(`${slug}: phone callout ${part} is not in callouts (${set})`);
    }
    for (const c of place.callouts) {
      if (offFrame?.includes(c.part)) continue;
      const s = standing(data.records[set][shot], c.part);
      if (s !== "seen") out.push(`${slug}: callout ${c.part} is ${s === "absent" ? "not in the record" : s} in ${shot} (${set})`);
    }
  }
  return out;
}

