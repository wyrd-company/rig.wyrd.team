// The rules for which picture a visitor has on the climb, where one takes another's place
// with no camera between them: docs/features/the-climb.yml,
// "no-more-than-two-pictures-in-a-second", and docs/technical-designs/frames.yml. They are
// asked of what was seen, moment by moment, and know nothing of how it came about.

/** One moment. */
export type Moment = {
  time: number;
  /** Who moved the page since the last moment: the visitor, or the page itself, on to a stop
   * or to one that was chosen. */
  moved?: "scrolled" | "carried" | "put";
  /** The stop whose place on the page is nearest. */
  nearest: number;
  /** The stop of the picture that is seen, or was seen last where there is paper. */
  picture: number;
  paper: boolean;
  /** Where that picture stands, and one that is fading out. */
  stands?: string;
  fades?: string;
  /** The stop that a link was chosen for, in the moment it was. */
  chose?: number;
  /** How many parts are named, and the stop in the heading. */
  parts?: number;
  heading?: number;
  /** The stop whose picture is said to have failed, or null. */
  failed?: number | null;
};
/** How late each stop's picture is, in milliseconds. One that never comes has null. */
export type Late = (number | null)[];

/** The page has to be still for so long, a second is one, and a page takes a little longer
 * to have it done than it says. `slack` is that, for the machine that it runs on. */
const STILL = 150, SECOND = 1000, ROOM = 50;

/** What is against the rules, each with its time. */
export function broken(moments: Moment[], late: Late, slack: number): string[] {
  const all: string[] = [], start = moments[0].time, at = (time: number) => `${Math.round(time - start)} ms`;
  /** Each time a picture took another's place, and whether the visitor had chosen it. */
  const changes: { time: number; stop: number; chosen: boolean }[] = [];
  let still = { time: start, moved: undefined as Moment["moved"] };
  /** The stop that was chosen last, until its picture is there, or until the visitor goes on
   * from it. The picture can come all the same then, behind the paper, and they chose it. */
  let chosen: number | null = null, link: number | null = null;
  /** The last moment, and the stop the page has been at since it came to rest. */
  let was = moments[0], told = "";
  const say = (rule: string, time: number, what: string) => {
    if (told === rule + what) return;
    told = rule + what;
    all.push(`${rule}, at ${at(time)}: ${what}`);
  };
  for (const now of moments) {
    const { time } = now;
    // Of what came in the moment of a move nobody knows which was first.
    const { moved } = still, before = time - still.time, moving = moved === "scrolled" && before < STILL;
    if (now.moved) still = { time, moved: now.moved };
    // What came with a scroll in one moment can have been there first.
    const asked = chosen !== null || now.chose !== undefined;
    if (now.chose !== undefined) chosen = link = now.chose;
    if (now.moved === "scrolled") chosen = null;
    const quiet = time - still.time, changed = now.picture !== was.picture || (was.paper && !now.paper);
    if (changed) {
      const mine = { time, stop: now.picture, chosen: link === now.picture }, [other, last] = [changes.at(-2), changes.at(-1)];
      if (!mine.chosen) {
        if (last && moving && time - last.time < SECOND)
          say("one in a second on the way", time, `stop ${mine.stop} came ${Math.round(time - last.time)} ms after stop ${last.stop}`);
        // Behind paper what the stage was asked for is better than nothing.
        if (!was.paper && mine.stop !== now.nearest && !now.moved && quiet > 100)
          say("no stop that went by comes where the page has stopped", time, `stop ${mine.stop} came ${Math.round(quiet)} ms after the page had moved to stop ${now.nearest}`);
        // There and back within a moment is a flash as well.
        if (!was.paper && was.picture === was.nearest && was.nearest === now.nearest)
          say("the picture of the stop where the page is stays", time, `stop ${mine.stop} took the place of stop ${was.picture}`);
        if (other && time - other.time < SECOND)
          say("no third in a second", time, `stop ${mine.stop} came ${Math.round(time - other.time)} ms after stop ${other.stop}`);
      }
      changes.push(mine);
    } else if (!now.paper && now.stands !== was.stands && !was.paper)
      say("the last picture stays where it is", time, `that of stop ${now.picture} went from ${was.stands} to ${now.stands}`);
    if (now.fades && !was.fades && was.stands && now.fades !== was.stands)
      say("the last picture fades from where it stood", time, `that of stop ${was.picture} went from ${was.stands} to ${now.fades}`);
    if (now.paper && !was.paper && !asked && before < SECOND - 30)
      say("paper only after a second at rest", time, `it came ${Math.round(before)} ms after the page had moved`);
    // At rest, wherever that is, the nearest stop's picture is what there should be.
    if (!now.moved && (now.picture !== now.nearest || now.paper) && chosen === null) {
      const takes = late[now.nearest], second = changes.at(-2)?.time ?? -Infinity;
      const due = Math.max(still.time + STILL + (takes ?? Infinity), second + SECOND + ROOM) + slack;
      if (time > due) say("where the visitor stops the right picture comes at once", time, `stop ${now.nearest} was due by ${at(due)}, and stop ${now.picture} is there${now.paper ? ", under paper" : ""}`);
      if (!now.paper && quiet > STILL + SECOND + ROOM + slack) say("paper once a second has gone by", time, `none for stop ${now.nearest} after ${Math.round(quiet)} ms at rest`);
      if (takes === null && now.failed !== undefined && quiet > 2 * (STILL + slack) && now.failed !== now.nearest)
        say("a picture that fails is told of", time, `the status line has ${now.failed}, and not stop ${now.nearest}`);
    }
    if (!now.moved && now.picture === now.nearest && !now.paper && typeof now.failed === "number" && quiet > 2 * (STILL + slack))
      say("it is told of no longer than it is so", time, `the status line still has stop ${now.failed}`);
    if (now.parts && (now.paper || now.picture !== now.heading)) say("no part is named on another stop's picture", time, `${now.parts} are, on stop ${now.picture} under stop ${now.heading}`);
    if (changed || !now.paper) link = link === now.picture ? null : link;
    if (changed && chosen === now.picture) chosen = null;
    was = now;
  }
  return all;
}

/** What was seen, in a line for each change of it. */
export function seen(moments: Moment[]) {
  let last = "";
  return moments.flatMap(({ time, moved, nearest, picture, paper, chose }) => {
    const line = `${moved ?? "still"}, near stop ${nearest}, ${paper ? "paper" : `the picture of ${picture}`}${chose === undefined ? "" : `, ${chose} is chosen`}`;
    if (line === last) return [];
    last = line;
    return [`${Math.round(time - moments[0].time)} ms: ${line}`];
  });
}

/** The same numbers each time, from a seed. */
export function numbers(seed: number) {
  let last = (seed * 7919 + 13) % 2147483647;
  const next = () => (last = (last * 16807) % 2147483647) / 2147483647;
  next();
  return {
    next,
    between: (from: number, to: number) => from + next() * (to - from),
    one: <What>(...of: What[]) => of[Math.floor(next() * of.length)],
  };
}

/** What a visitor does: scrolls to a place in so many milliseconds, or at once; waits; or
 * chooses a stop by a link. */
export type Step = { to: number; in: number } | { wait: number } | { link: number };

/** A visitor who does as they like: long scrolls, short ones with a stop at each, there and
 * back, a scroll that ends between two stops, a wait, and a link. */
export function wanders(seed: number, steps: number): { way: Step[]; late: Late } {
  const { next, between, one } = numbers(seed), way: Step[] = [];
  let at = Math.floor(between(0, 10));
  const go = (to: number, ms: number) => way.push({ to: (at = Math.min(9, Math.max(0, to))), in: ms });
  while (way.length < steps) {
    const what = next(), side = one(1, -1);
    if (what < 0.2) {
      const to = Math.floor(between(0, 10));
      go(to, Math.abs(to - at) * between(150, 700));
    } else if (what < 0.5) for (let i = Math.ceil(between(1, 4)); i--;) {
      go(Math.round(at) + side, one(0, 0, between(60, 250)));
      way.push({ wait: between(160, 700) });
    } else if (what < 0.68) {
      const from = Math.round(at);
      for (const to of [from + 2 * side, from, from + side]) {
        go(to, 0);
        way.push({ wait: between(160, 450) });
      }
    } else if (what < 0.84) {
      go(Math.round(at) + side * between(0.3, 0.8), between(100, 1300));
      way.push({ wait: one(between(100, 900), between(1200, 2400)) });
    } else if (what < 0.92) way.push({ wait: between(1300, 2600) });
    else {
      way.push({ link: (at = Math.floor(between(0, 5))) });
      way.push({ wait: one(between(20, 300), between(600, 1800)) });
    }
  }
  const late = Array.from({ length: 10 }, () => {
    const how = next();
    return how < 0.35 ? 0 : how < 0.8 ? Math.round(between(50, 900)) : how < 0.93 ? Math.round(between(900, 3000)) : null;
  });
  return { way, late };
}
