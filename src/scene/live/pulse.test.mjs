// The pulse on a wire: it runs once, goes to a step that is chosen, and rests.
import assert from "node:assert/strict";
import test from "node:test";
import { wirePulse } from "./pulse.js";

/** Pictures of a wire whose steps stand at these places, a sixtieth of a second
 * apart. A run takes two seconds. */
function wire(places = [0, 0.25, 0.75, 1]) {
  const pulse = wirePulse({ stops: () => places });
  const live = {
    pulse,
    show({ rest = true, seconds = 1 / 60, yaw = 0 } = {}) {
      const pose = { yaw };
      pulse.place(pose, seconds, rest)?.(time => Math.min(1, time / 2));
      return pose.pulse;
    },
    settle() {
      for (let i = 0; i < 600; i++) {
        const at = live.show();
        if (!pulse.moving) return at;
      }
      assert.fail("it comes to rest");
    },
  };
  return live;
}

test("it sets off once the picture is at rest, passes each step and stays at the last", () => {
  const { pulse, show } = wire(), passed = [];
  for (let i = 0; i < 10; i++) assert.equal(show({ rest: false }), 0);
  assert.equal(pulse.step, null, "no step is lit on the way there");
  for (let i = 0; i < 200; i++) {
    show();
    if (passed.at(-1) !== pulse.step) passed.push(pulse.step);
  }
  assert.deepEqual(passed, [1, 2, 3, 4]);
  assert.deepEqual([show(), pulse.moving, pulse.running], [1, false, false]);
});

test("it goes to a step that is chosen, from where it is and in 0.6 seconds, and rests there", () => {
  const { pulse, show, settle } = wire();
  for (let i = 0; i < 60; i++) show();
  const from = show();
  assert.ok(from > 0.45 && from < 0.55);
  pulse.goes(4);
  assert.equal(pulse.step, 4, "the step is lit at once");
  const next = show();
  assert.ok(next > from && next < from + 0.05, "it does not jump");
  assert.equal(settle(), 1);
  pulse.goes(2);
  let shown = 0;
  while (pulse.moving) { show(); shown++; }
  assert.ok(Math.abs(shown / 60 - 0.6) < 0.05, `${shown} pictures`);
  assert.equal(show(), 0.25);
  assert.equal(pulse.moving, false);
});

test("it stands at the step it is opened at, and runs again from the first when it is asked", () => {
  const { pulse, show } = wire();
  pulse.goes(3);
  assert.equal(show({ rest: false }), 0.75);
  assert.equal(show(), 0.75);
  assert.equal(pulse.moving, false);
  pulse.goes(null);
  assert.equal(show(), 0);
  assert.ok(show() > 0);
  assert.ok(pulse.moving && pulse.running);
});

test("nothing runs for a visitor who comes back, and a flight lets go of where it was", () => {
  const { pulse, show } = wire();
  pulse.goes(null);
  pulse.rest();
  assert.equal(show(), 1);
  assert.deepEqual([pulse.step, pulse.moving], [4, false]);
  pulse.goes(2);
  pulse.rest();
  assert.equal(show(), 0.25, "it is at that step at once");
  pulse.stop();
  assert.equal(show({ rest: false }), 0);
  assert.equal(pulse.step, null);
});
