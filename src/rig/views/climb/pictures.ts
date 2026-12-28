// Which picture the visitor has on the climb, and when another takes its place, where one
// does so with no camera to go between them: over the desk's pictures, and with reduced
// motion. docs/features/the-climb.yml, "no-more-than-two-pictures-in-a-second". Nothing else
// decides any of it. It knows of no page and of no stage, which stages.ts asks for it.
//
// - While the visitor scrolls, a picture comes a second after the last one, at the soonest.
//   Where they have stopped it comes as soon as it can, and waits only for a third not to
//   come within one second.
// - It counts from when it is seen. One that never left has taken nobody's place.
// - The last picture stays, as it is, until the next is there. So the next is got first, and
//   shown once it has come and may.
// - Paper comes in its place only where the page has been at rest for a second without it.
//   Whatever moves the page has that start again.
// - What the visitor chooses is shown at once, by whoever shows it, and counts for the rest.

/** Whether the visitor scrolls the page, or it is carried on to a stop, or it is at rest. */
export type Motion = "scrolled" | "carried" | "still";

export type Asks = {
  /** Gets the picture of a stop, and says whether it came. Null where there is none to get. */
  get(stop: number, given: AbortSignal): Promise<boolean> | null;
  /** Puts a stop in the picture, in place of what was asked for before it. It is "there", or
   * there is "paper" until it is, or the last one is there until this one is "drawn". What
   * comes later is told by `came`. */
  show(stop: number): "there" | "paper" | "drawn";
  /** The picture of a stop did not come. */
  lost(): void;
  now(): number;
  after(ms: number, then: () => void): () => void;
  /** Calls back as the browser next draws. */
  drawn(then: () => void): void;
};

/** In how many milliseconds nothing may flash three times: the second of DESIGN.md, and a
 * few frames, since what is put in the page is seen some time after. */
export const SECOND = 1050;
/** How long after the page moved it still counts as going by, between two notches of a wheel
 * or two frames. */
const GOING = 60;

type Coming = { stop: number; at: number; given: AbortController; gets?: boolean; got?: boolean; shows?: true };

export function climbPictures({ get, show, lost, now, after, drawn }: Asks) {
  /** The stop whose picture is there, or -1 for what is no stop's, and whether it is seen
   * and not paper. */
  let shown = -1, seen = true;
  /** The stop that the page is at, and the nearest one, which it may only be passing. */
  let wanted = -1, near = -1;
  /** When the last picture took another's place, and the one before it. */
  let last = -Infinity, before = -Infinity;
  /** All of this as the browser drew it last. What was gone again by then nobody saw. */
  let drew = { shown, seen, last, before };
  let motion: Motion = "still", since = -Infinity, moved = -Infinity;
  /** What is on its way: got first, or with `shows` as soon as the stage has it. */
  let coming: Coming | null = null;
  let missing: number | null = null;
  let cancel = () => {};

  const at = (time: number) => { cancel = after(Math.max(0, time - now()), look); };
  function drop() {
    coming?.given.abort();
    coming = null;
    missing = null;
  }
  function fetches(mine: Coming) {
    const got = get(mine.stop, mine.given.signal);
    void got?.then((came) => {
      if (coming !== mine || mine.shows) return;
      mine.got = came;
      missing = came ? null : mine.stop;
      if (!came) lost();
      look(true);
    });
    return !!got;
  }
  function shows(mine: Coming) {
    mine.shows = true;
    if (show(mine.stop) === "paper" && coming === mine) self.covered();
  }

  /** Does what may be done now, and looks again when more may. `fresh` says that a picture
   * has come in this moment. */
  function look(fresh = false) {
    cancel();
    cancel = () => {};
    const time = now(), scrolled = motion === "scrolled";
    if (seen && wanted === shown) {
      // It never left. What was to take its place does not come any more.
      if (coming?.shows) show(wanted);
      return drop();
    }
    // The page is back at the one that is there, and will have it said in a moment.
    if (seen && near === shown) return;
    const free = (scrolled ? last : before) + SECOND;
    // On the way one that is late has a second to come, and is not given up for each stop
    // that goes by. Anywhere else only the right one will do.
    if (coming && coming.stop !== wanted) {
      if (!scrolled || coming.got === false || time >= coming.at + SECOND) drop();
      else if (!coming.got) return at(coming.at + SECOND);
    }
    // The page may have stopped at another one, which is told of in a moment.
    if (scrolled && coming?.got && coming.stop !== near && time > moved + GOING) return;
    // It is not got before it may be shown, or a long scroll would ask for all of them.
    if (!coming && scrolled && time < free) return at(free);
    const mine = (coming ??= { stop: wanted, at: time, given: new AbortController() });
    if (mine.shows) return;
    const gets = (mine.gets ??= fetches(mine));
    if (!gets || mine.got) {
      if (time < free) return at(free);
      if (!gets || fresh) return shows(mine);
      // The stage has but a few of them, and this one can have gone while it waited.
      mine.got = undefined;
      fetches(mine);
    }
    // Where there is paper already, what it is for is given up for this one.
    if (motion !== "still") return;
    const due = (seen ? since : last) + SECOND;
    if (time < due) return at(due);
    shows(mine);
  }

  const self = {
    /** Whether this stop's picture is seen. */
    has: (stop: number) => seen && shown === stop,
    /** The stop whose picture did not come, until something else is asked for. */
    get missing() { return missing; },
    /** Another stop is the nearest one. */
    passes(stop: number) { near = stop; },
    /** The page has come to be at a stop. */
    wants(stop: number) {
      wanted = near = stop;
      look();
    },
    /** How the page moves, or that it has come to rest. */
    moves(how: Motion) {
      moved = now();
      if (how === motion && !coming?.got) return;
      if (how !== motion) since = moved;
      motion = how;
      look();
    },
    /** The visitor has chosen a stop, or with -1 something else, and it is asked for. */
    chosen(stop: number) {
      cancel();
      drop();
      wanted = near = stop;
      motion = "still";
      since = now();
      coming = { stop, at: since, given: new AbortController(), shows: true };
    },
    /** There is paper until it comes. */
    covered() {
      seen = false;
      drawn(() => { drew.seen = seen; });
    },
    /** A stop's picture is there, whoever asked for it. */
    came(stop: number) {
      // It is told again whenever anybody asks.
      if (seen && stop === shown && !coming?.shows) return;
      if (drew.seen && stop === drew.shown) ({ last, before } = drew);
      else if (!seen || stop !== shown) [before, last] = [drew.last, now()];
      shown = stop;
      seen = true;
      const mine = last;
      drawn(() => {
        // It is seen from here on.
        if (last === mine && mine !== drew.last) last = now();
        drew = { shown, seen, last, before };
      });
      if (coming?.shows) coming = null;
      missing = null;
      look();
    },
    /** This one is there, and no picture has taken another's place for it. */
    stands(stop: number) {
      cancel();
      drop();
      shown = wanted = near = stop;
      seen = true;
      drew = { shown, seen, last, before };
    },
  };
  return self;
}
