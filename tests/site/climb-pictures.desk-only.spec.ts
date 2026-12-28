// Which picture the climb shows and when, by the rules of climb-rules.ts, for thousands of
// visitors who scroll as they like, with pictures as late as they like. There is no browser
// in it and no time goes by: the clock is this file's. That the page does as it is told is in
// desk-only-climb-live-and-frames.spec.ts, by the same rules.
import { expect, test } from "@playwright/test";
import { climbPictures, type Motion } from "../../src/rig/views/climb/pictures.ts";
import { nearest, pauses } from "../../src/rig/views/climb/values.ts";
import { broken, numbers, seen, wanders, type Late, type Moment, type Step } from "./climb-rules.ts";

const TICK = 8, STILL = 150, CARRIED = 900;

/** Goes along a way, and gives each moment of it. `few` has the stage forget a picture that
 * it was not asked to show for a while, as it does. */
async function along(way: Step[], late: Late, seed: number, few = true): Promise<Moment[]> {
  let time = 0, id = 0;
  const { next } = numbers(seed + 1), timers = new Map<number, { at: number; then: () => void }>();
  const after = (ms: number, then: () => void) => {
    timers.set(++id, { at: time + ms, then });
    const mine = id;
    return () => void timers.delete(mine);
  };
  // The stage: what it has, what it shows, and what it is to show once that is there.
  const has = new Set<number>(), once = new Set<number>(), going = new Map<number, { given?: AbortSignal; came: Promise<boolean> }>();
  let picture = 0, paper = false, asked: number | null = null, failed: number | null = null;
  const draws: (() => void)[] = [];
  const settled = (ms: number) => new Promise<void>((done) => void after(ms, done));
  /** One that is on its way already is shared, unless whoever asked for it has given it up. */
  function loads(stop: number, given?: AbortSignal) {
    const now = going.get(stop);
    if (now && !now.given?.aborted) return now.came;
    const mine = { given, came: comes(stop, given) };
    going.set(stop, mine);
    void mine.came.then(() => { if (going.get(stop) === mine) going.delete(stop); });
    return mine.came;
  }
  async function comes(stop: number, given?: AbortSignal) {
    if (has.has(stop)) return true;
    // One that has come before is the browser's by now.
    const ms = once.has(stop) ? 16 : late[stop];
    await settled(ms ?? 120);
    if (ms === null || given?.aborted) return false;
    once.add(stop);
    has.add(stop);
    return true;
  }
  /** Is to show one that is not there: paper, until it comes or does not. */
  function awaits(stop: number) {
    paper = true;
    asked = stop;
    failed = null;
    void loads(stop).then((came) => {
      if (asked !== stop) return;
      if (came) puts(stop);
      else failed = stop;
    });
  }
  function puts(stop: number) {
    asked = failed = null;
    picture = stop;
    paper = false;
    pictures.came(stop);
  }
  const pictures = climbPictures({
    get: loads,
    show(stop) {
      if (has.has(stop)) {
        puts(stop);
        return "there";
      }
      awaits(stop);
      return "paper";
    },
    lost() {},
    now: () => time,
    after,
    drawn: (then) => void draws.push(then),
  });
  // The page, as by-scroll.ts and scroll.ts have it.
  let at = 0, rested = 0, wanted = 0, motion: Motion = "still", last = 0, near = 0, since = 0, halted = true;
  let carry: { from: number; to: number; start: number } | null = null;
  pictures.stands(0);
  const moments: Moment[] = [];
  function pass() {
    wanted = near;
    pictures.wants(near);
  }
  const moves = (how: Motion) => pictures.moves(motion = how);
  function goes(to: number, how: "scrolled" | "carried") {
    if (how === "carried" && motion === "scrolled") pass();
    at = to;
    moves(how);
    if (nearest(at) !== near) {
      pictures.passes(near = nearest(at));
      since = time;
    }
    last = time;
    halted = false;
  }
  const steps = [...way, { wait: 5000 }];
  let step = steps.shift(), begun = 0, from = 0;
  while (step) {
    time += TICK;
    const moment: Moment = { time, nearest: 0, picture: 0, paper: false };
    if (few && next() < 0.004) for (const stop of has) if (stop !== picture && has.size > 2) has.delete(stop);
    for (const [key, { at: due, then }] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (due <= time && timers.delete(key)) then();
    // What came of any of them has a turn of its own, as in a browser.
    for (let i = 0; i < 6; i++) await null;
    const gone = time - begun;
    let over = false;
    if ("to" in step) {
      const share = step.in ? Math.min(1, gone / step.in) : 1, to = from + (step.to - from) * share;
      if (to !== at) {
        carry = null;
        goes(to, "scrolled");
        moment.moved = "scrolled";
      }
      over = share === 1;
    } else if ("link" in step) {
      const stop = step.link;
      carry = null;
      moment.chose = stop;
      if (at !== stop) moment.moved = "put";
      at = near = rested = wanted = stop;
      motion = "still";
      last = time;
      halted = false;
      pictures.chosen(stop);
      if (has.has(stop)) puts(stop);
      else {
        awaits(stop);
        pictures.covered();
      }
      over = true;
    } else over = gone >= step.wait;
    if (!moment.moved && carry) {
      const share = Math.min(1, (time - carry.start) / CARRIED);
      goes(carry.from + (carry.to - carry.from) * share * share * (3 - 2 * share), "carried");
      moment.moved = "carried";
      if (share === 1) {
        at = carry.to;
        carry = null;
        last = time - STILL;
      }
    }
    if (near !== wanted && time - since >= STILL) pass();
    if (!halted && !carry && time - last >= STILL) {
      if (pauses(at)) {
        halted = true;
        rested = nearest(at);
        pass();
        moves("still");
      } else {
        const to = nearest(at) === rested ? rested + Math.sign(at - rested) : nearest(at);
        carry = { from: at, to, start: time };
      }
    }
    for (let i = 0; i < 6; i++) await null;
    // Whoever asks the stage is told again what is there.
    if (!paper && next() < 0.2) pictures.came(picture);
    for (const then of draws.splice(0)) then();
    moments.push({ ...moment, nearest: near, picture, paper, stands: String(picture), failed: pictures.missing ?? (failed === wanted ? failed : null) });
    if (over) {
      step = steps.shift();
      begun = time;
      from = at;
    }
  }
  return moments;
}

// CLIMB_SEEDS has it try more of them. CLIMB_SEED is one that failed, and prints what they saw.
test("the right picture is there by every rule, whatever the visitor does and however late it comes", async () => {
  test.setTimeout(300_000);
  const { CLIMB_SEED: one, CLIMB_SEEDS: many } = process.env, wrong: string[] = [];
  for (let seed = Number(one) || 1; seed <= (Number(one) || Number(many) || 1500) && wrong.length < 6; seed++) {
    const { way, late } = wanders(seed, 14), moments = await along(way, late, seed), found = broken(moments, late, 60);
    if (found.length) wrong.push(`seed ${seed}: ${found.slice(0, 3).join("; ")}`);
    if (one) console.log(JSON.stringify({ late, way }), ...seen(moments).map((line) => `\n${line}`));
  }
  expect(wrong).toEqual([]);
});
