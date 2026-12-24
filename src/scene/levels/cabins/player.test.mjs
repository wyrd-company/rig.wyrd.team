import assert from "node:assert/strict";
import test from "node:test";
import { agentScreens, sequencePlayer } from "./player.js";
import { workspace } from "./sequence.js";

// A repeatable source of numbers from 0 to 1.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}
const FRAME = 1 / 60;
/** Plays on in frames, handing each picture to `see`. */
function watch(player, seconds, see = () => {}) {
  for (let t = 0; t < seconds; t += FRAME) {
    player.advance(FRAME);
    see(player.picture, t);
    if (player.mode === "held") return t;
  }
  return seconds;
}

test("one press plays the twelve steps in order from the first and rests at the last", () => {
  for (const seed of [1, 7, 42, 1234]) {
    const player = sequencePlayer({ random: seeded(seed) });
    assert.equal(player.step, 12);
    assert.equal(player.control, "play_steps");
    player.press();
    assert.equal(player.fades, 1);
    assert.deepEqual(player.picture.container, { step: 1 });
    assert.equal(player.control, "pause_steps");
    const seen = [];
    let last = 1;
    const seconds = watch(player, 60, ({ container }) => {
      if (seen.at(-1) !== player.step) seen.push(player.step);
      assert.ok(container.step >= last - 1e-9, "never backwards");
      last = container.step;
      workspace(container); // throws on a pose that cannot be
    });
    assert.deepEqual(seen, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.ok(seconds > 28 && seconds < 40, seconds + " seconds");
    assert.equal(player.picture.container.step, 12);
    assert.equal(player.control, "replay_steps");
    assert.equal(player.fades, 1, "the play fades only over its start");
    assert.equal(player.moving, false);
  }
});

test("a pause stops everything where it is and carrying on goes on from there", () => {
  for (const at of [3.3, 9, 17.5, 21, 24, 27]) {
    const [a, b] = [0, 1].map(() => sequencePlayer({ random: seeded(5) }));
    a.press(); b.press();
    watch(a, at); watch(b, at);
    a.pause();
    const held = a.picture;
    a.advance(100);
    assert.deepEqual(a.picture, held);
    assert.equal(a.control, "resume_steps");
    a.press();
    for (let i = 0; i < 300; i++) { a.advance(FRAME); b.advance(FRAME); assert.deepEqual(a.picture, b.picture); }
  }
});

test("a picked step fades to the end of the one before, plays once and holds", () => {
  const player = sequencePlayer({ random: seeded(3) });
  player.pick(8);
  assert.equal(player.fades, 1);
  assert.equal(player.picture.container.step, 7);
  watch(player, 20);
  assert.deepEqual([player.step, player.mode, player.picture.container.step], [8, "held", 8]);
  // The next one along plays from where the picture is.
  player.pick(9);
  assert.equal(player.fades, 1);
  watch(player, 20);
  assert.equal(player.picture.container.step, 9);
  assert.equal(player.control, "play_steps");
  // Closed is a picture, and nothing plays after it.
  player.pick(1);
  assert.equal(player.fades, 2);
  assert.deepEqual([player.mode, player.picture.container.step], ["held", 1]);
  player.advance(10);
  assert.equal(player.picture.container.step, 1);
});

test("an address holds the end of its step and nothing plays", () => {
  const player = sequencePlayer({ random: seeded(3) });
  for (let k = 1; k <= 12; k++) {
    player.hold(k);
    player.advance(0.05);
    assert.equal(player.picture.container.step, k);
    assert.equal(player.mode, "held");
    assert.equal(player.fades, 0);
  }
});

test("two buttons at most light at once, then the key forms with none lit", () => {
  const player = sequencePlayer({ random: seeded(9) });
  player.pick(10);
  const lit = new Map();
  let most = 0, keyed = false;
  watch(player, 10, ({ container }, t) => {
    const { buttons, keyRows } = workspace(container);
    most = Math.max(most, buttons.length);
    for (const button of buttons) lit.set(button, [...(lit.get(button) ?? []), t]);
    if (keyRows[0]) { keyed = true; assert.equal(buttons.length, 0); }
  });
  assert.equal(most, 2);
  assert.ok(lit.size >= 5, "numbers " + [...lit.keys()]);
  // Each is lit once, for two thirds of a second or so.
  for (const times of lit.values()) assert.ok(times.at(-1) - times[0] < 0.75);
  assert.ok(keyed);
});

test("the agents come on one by one, and then one at a time rests", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const agents = agentScreens(seeded(seed * 977)), changed = [-9, -9, -9, -9];
    agents.comeOn();
    let before = agents.screens, came = [], lastChange = 0, lastRest = null, dimmedAt = null;
    for (let t = 0; t < 60; t += FRAME) {
      agents.advance(FRAME);
      const now = agents.screens, moved = now.flatMap((on, i) => on === before[i] ? [] : [i]);
      assert.ok(moved.length <= 1);
      for (const i of moved) {
        // A first coming on has nothing before it. Every later change waits.
        assert.ok(changed[i] < 0 || t - changed[i] >= 1.1 - 2 * FRAME, "screen " + i + " changed again after " + (t - changed[i]));
        changed[i] = t;
        if (came.length < 4) {
          assert.ok(now[i]);
          if (came.length) assert.ok(t - lastChange >= 0.5 - 2 * FRAME && t - lastChange <= 1.2 + 2 * FRAME);
          else assert.ok(t <= 0.5 + FRAME);
          came.push(i);
        } else if (!now[i]) {
          assert.ok(t - lastChange >= 1.1 - 2 * FRAME && t - lastChange <= 1.8 + 2 * FRAME);
          assert.notEqual(i, lastRest);
          lastRest = i;
          dimmedAt = t;
        } else assert.ok(t - dimmedAt >= 1.1 - 2 * FRAME && t - dimmedAt <= 1.6 + 2 * FRAME);
        lastChange = t;
      }
      if (came.length === 4) assert.ok(now.filter(on => !on).length <= 1);
      before = now;
    }
    assert.deepEqual([...came].sort(), [0, 1, 2, 3]);
  }
});

test("a push starts a second after the fourth agent, and Dagu's wheel goes on after it", () => {
  const player = sequencePlayer({ random: seeded(21) });
  player.pick(11);
  let all = null, started = null, arrived = null;
  watch(player, 40, ({ container }, t) => {
    if (container.agents?.every(Boolean)) all ??= t;
    if (container.push > 0) started ??= t;
    if (container.push >= 1) arrived ??= t;
  });
  assert.ok(Math.abs(started - all - 1) < 0.1, `${started} after ${all}`);
  assert.ok(Math.abs(arrived - started - 3) < 0.1);
  const { push } = player.picture.container;
  player.advance(1);
  assert.ok(player.picture.container.push > push, "the wheel turns while the step is held");
  // Fewer than three of its fourteen teeth pass a spot in a second.
  assert.ok((player.picture.container.push - push) * 1.8 / (2 * Math.PI) * 14 < 3);
  // Told to stand still, everything holds, and goes on from there.
  player.stand(true);
  const held = player.picture;
  player.advance(9);
  assert.deepEqual(player.picture, held);
  player.stand(false);
  player.advance(0.5);
  assert.notDeepEqual(player.picture, held);
});

test("whoever works there is drawn only while step 11 is held", () => {
  const player = sequencePlayer({ random: seeded(2) });
  player.pick(11);
  const seen = [];
  watch(player, 40, ({ container }) => seen.push(workspace(container).someone));
  assert.ok(!seen.slice(0, 60).some(Boolean));
  assert.ok(seen.at(-1));
  player.pick(12);
  player.advance(FRAME);
  const { someone, lowered } = workspace(player.picture.container);
  assert.deepEqual([someone, lowered], [false, 1], "gone before the side moves");
});

test("the camera is still while the agents and the push are seen", () => {
  const player = sequencePlayer({ random: seeded(31) });
  player.press();
  let screens = null;
  watch(player, 60, ({ container, camera }) => {
    const moving = typeof camera === "object";
    const now = JSON.stringify(container.agents);
    if (player.step === 11 && screens && now !== screens) assert.ok(!moving, "a screen changed while the camera moved");
    if (player.step === 11 && container.push > 0 && container.push < 1) assert.equal(camera, "working");
    if (container.keypad?.length) assert.ok(!moving);
    screens = now;
  });
});

test("reduced motion gives each step's still and nothing to play", () => {
  const player = sequencePlayer({ random: seeded(1), reduced: true });
  assert.equal(player.control, null);
  player.pick(11);
  assert.deepEqual(player.picture, { container: { step: 11, still: true }, camera: 11 });
  assert.deepEqual(workspace(player.picture.container).agents, [true, true, true, true]);
  player.advance(5);
  assert.equal(player.moving, false);
  player.pick(5);
  assert.deepEqual(player.picture.container, { step: 5 });
  player.press();
  assert.equal(player.step, 5);
});
