// How the climb feels, in six figures. docs/features/the-climb.yml has them as
// starting values, and this is the one place they are set: the page's scrolling,
// in scroll.ts, and the live stage's camera, in src/scene/live/climb.js, both read
// them here.

/** 1 where scrolling down the page climbs the Rig, and -1 where it goes down it. */
export const DIRECTION: 1 | -1 = 1;
/** How far apart two stops are, in windows of scrolling. */
export const LENGTH = 1;
/** How much of that the camera stands still for at a stop, half on either side. */
export const PAUSE = 0.4;
/** The seconds in which the camera closes most of the gap to its place. */
export const CLOSES = 0.1;
/** The seconds that scrolling has to be still, before the address follows and before
 * the page is carried on. */
export const STILL = 0.15;
/** The seconds in which the page is carried on to a stop. */
export const CARRIED = 0.9;

/** The climb's stops are counted from the ground, 0, and a place between two is a
 * fraction. This is the nearer of the two, and half way the one further up. */
export const nearest = (at: number) => Math.floor(at + 0.5);
/** Whether a place is in the pause of its nearest stop. Eight decimals are finer than
 * any window's scrolling, and hold what a sum of tenths loses. */
export const pauses = (at: number) => Math.abs(at - nearest(at)) <= PAUSE / 2 / LENGTH + 1e-8;
