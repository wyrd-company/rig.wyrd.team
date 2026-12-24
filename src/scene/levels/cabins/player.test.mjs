import assert from "node:assert/strict";
import test from "node:test";
import { agentScreens, FADE, sequencePlayer } from "./player.js";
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

// Even rates, one that never settles, and the longest step the page takes.
const cadences = [24, 30, 50, 60, 75, 90, 120, 144, 240].map(rate => ["at " + rate + " a second", () => 1 / rate]);
cadences.push(["at ten a second", () => 0.1], ["uneven", (random => () => 0.004 + random() * 0.09)(seeded(77))]);

for (const [rate, next] of cadences) test("the agents come on one by one, and then one at a time rests, " + rate, () => {
  for (let seed = 1; seed <= 30; seed++) {
    const agents = agentScreens(seeded(seed * 977)), changed = [];
    agents.comeOn();
    // `t` is when a frame is seen, and `long` the longest a wait can overrun.
    let before = agents.screens, t = 0, long = 0, lastChange = 0, lastRest = null;
    const came = [];
    while (t < 40) {
      const dt = next();
      t += dt;
      long = Math.max(long, dt);
      agents.frame();
      agents.advance(dt);
      const now = agents.screens, moved = now.flatMap((on, i) => on === before[i] ? [] : [i]);
      assert.ok(moved.length <= 1);
      for (const i of moved) {
        const held = t - lastChange, most = longest => assert.ok(held <= longest + 1e-9, `${held} is over ${longest}`);
        if (changed[i] !== undefined) assert.ok(t - changed[i] >= 1.1 - 1e-9, `screen ${i} changed again after ${t - changed[i]}`);
        changed[i] = t;
        if (came.length < 4) {
          assert.ok(now[i]);
          if (came.length) { assert.ok(held >= 0.5 - 1e-9); most(1.2); } else most(0.5);
          came.push(i);
        } else {
          assert.ok(held >= 1.1 - 1e-9);
          most(now[i] ? 1.6 : 1.8);
          if (!now[i]) { assert.notEqual(i, lastRest); lastRest = i; }
        }
        lastChange = t;
      }
      if (came.length === 4) assert.ok(now.filter(on => !on).length <= 1);
      before = now;
    }
    assert.deepEqual([...came].sort(), [0, 1, 2, 3]);
  }
});

test("a screen's hold starts at the next frame, however a frame's time is split", () => {
  const [whole, split] = [0, 1].map(() => agentScreens(seeded(12)));
  whole.work(); split.work();
  for (let i = 0; i < 400; i++) {
    for (const agents of [whole, split]) agents.frame();
    whole.advance(0.1);
    // Once a screen has changed, the rest of that frame is not part of its hold.
    for (let k = 0; k < 4; k++) split.advance(0.025);
    assert.deepEqual(split.screens, whole.screens, "frame " + i);
  }
});

/** Plays on at a cadence, handing `see` each picture and when it is drawn. */
function frames(player, next, seconds, see) {
  let t = 0;
  see(player.picture, t);
  while (t < seconds) {
    const dt = next();
    t += dt;
    player.advance(dt);
    see(player.picture, t);
  }
}

for (const [rate, next] of cadences) {
  test("the push arrives, the wheel turns on and whoever works there appears, " + rate, () => {
    for (const seed of [1, 2, 21]) {
      const player = sequencePlayer({ random: seeded(seed) });
      player.hold(10);
      player.pick(11);
      frames(player, next, 30, () => {});
      assert.equal(player.mode, "held");
      const { container } = player.picture;
      assert.ok(container.push > 1, "the wheel stopped at " + container.push);
      assert.ok(workspace(container).someone);
      player.advance(next());
      assert.ok(player.picture.container.push > container.push);
    }
  });

  test("no screen changes twice in 1.1 seconds of a whole play, " + rate, () => {
    const player = sequencePlayer({ random: seeded(9) }), changed = [];
    let before = null;
    player.press();
    frames(player, next, 45, ({ container }, t) => {
      const now = player.step === 11 ? container.agents : null;
      if (now && before) for (const i of [0, 1, 2, 3]) if (now[i] !== before[i]) {
        if (changed[i] !== undefined) assert.ok(t - changed[i] >= 1.1 - 1e-9, `screen ${i} after ${t - changed[i]}`);
        changed[i] = t;
      }
      before = now;
    });
    assert.equal(changed.length, 4);
  });

  test("nothing moves while one picture fades over another, " + rate, () => {
    // A picked step stands at the end of the one before until the fade is over.
    for (const k of [2, 5, 10, 11, 12]) {
      const player = sequencePlayer({ random: seeded(k) });
      player.hold(k === 5 ? 9 : 3);
      if (k === 2) player.hold(12);
      player.pick(k);
      let first = null, moved = null;
      frames(player, next, 3, ({ container }, t) => {
        // The fade begins at the first frame that is drawn after the pick.
        if (t > 0) first ??= t;
        if (moved === null && container.step - (k - 1) > 1e-6) moved = t;
      });
      // Before the last step whoever stands on the side fades away as well.
      const fades = k === 12 ? 2 : 1;
      assert.ok(moved - first >= fades * FADE - 1e-9, `step ${k} moved ${moved - first} after its fade began`);
    }
    // A play holds the unplugged picture for its own time after the fade.
    const player = sequencePlayer({ random: seeded(4) });
    player.press();
    let first = null, moved = null;
    frames(player, next, 4, ({ container }, t) => {
      if (t > 0) first ??= t;
      if (moved === null && container.step !== 1) moved = t;
    });
    assert.ok(moved - first >= FADE + 0.9 - 1e-9 && moved - first <= FADE + 0.9 + 0.21, "held for " + (moved - first - FADE));
  });

  test("the side closes only after whoever stands on it has faded, " + rate, () => {
    const player = sequencePlayer({ random: seeded(6) });
    player.hold(11);
    player.pick(12);
    let gone = null, moved = null;
    frames(player, next, 3, ({ container }, t) => {
      const { someone, lowered } = workspace(container);
      if (!someone) gone ??= t;
      if (lowered < 1) moved ??= t;
    });
    assert.ok(moved - gone >= FADE - 1e-9, "moved " + (moved - gone) + " after");
  });
}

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
