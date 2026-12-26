// The visitor's hand on the picture: what is a drag, what is a press, and what
// the pointer says of it.
import assert from "node:assert/strict";
import test from "node:test";
import { viewTurn } from "./turn.js";

function held(options = {}) {
  const canvas = Object.assign(new EventTarget(), { clientWidth: 1000, style: {}, setPointerCapture() {} });
  const turn = viewTurn({ bound: yaw => yaw, reduced: () => false }), pressed = [];
  let can = true;
  const deaf = turn.listen(canvas, { can: () => can, turned() {}, pressed: (...at) => pressed.push(at), inPage: true, ...options });
  const event = (x, y, more) => ({ pointerId: 1, button: 0, isPrimary: true, pointerType: "mouse", clientX: x, clientY: y, offsetX: x, offsetY: y, ...more });
  return {
    canvas, turn, pressed, deaf, get cursor() { return canvas.style.cursor ?? ""; }, set can(value) { can = value; turn.hand(); },
    down: (...at) => canvas.onpointerdown(event(...at)), move: (...at) => canvas.onpointermove(event(...at)), up: (...at) => canvas.onpointerup(event(...at)),
  };
}

test("a pointer that has gone more than four pixels is a drag, also where it comes back", () => {
  const { turn, pressed, down, move, up } = held();
  down(100, 50);
  move(103, 50);
  assert.notEqual(turn.yaw, 0, "it turns from the first pixel");
  up(103, 50);
  assert.deepEqual(pressed, [[103, 50]]);
  for (const [x, y] of [[106, 50], [100, 56]]) {
    down(100, 50);
    move(x, y);
    move(100, 50);
    up(100, 50);
  }
  assert.equal(pressed.length, 1);
});

test("the pointer is an open hand over a view that turns, and a closed one while it is dragged", () => {
  const hand = held(), { down, move, up } = hand;
  hand.can = true;
  assert.equal(hand.cursor, "grab");
  down(100, 50);
  assert.equal(hand.cursor, "grabbing");
  move(140, 50);
  up(140, 50);
  assert.equal(hand.cursor, "grab");
  hand.can = false;
  assert.equal(hand.cursor, "");
  down(100, 50);
  assert.equal(hand.cursor, "");
});
