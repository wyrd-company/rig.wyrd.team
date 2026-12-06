import assert from "node:assert/strict";
import test from "node:test";
import { checkPictureLimits, encodeFrame } from "../../scripts/encode-frame.mjs";

const flags = Object.freeze(["-quiet", "-q", "76", "-m", "5", "-exact"]);
const id = "cabins.desk.1920";

function trial(bytesByQuality) {
  const attempts = [];
  const frame = encodeFrame(id, 100, flags, options => {
    const quality = Number(options[2]);
    assert.deepEqual(options, ["-quiet", "-q", String(quality), "-m", "5", "-exact"]);
    attempts.push(quality);
    return Buffer.alloc(bytesByQuality[quality]);
  });
  return { ...frame, attempts };
}

test("a frame at its limit keeps the configured quality", () => {
  const frame = trial({ 76: 100 });
  assert.deepEqual(frame.attempts, [76]);
  assert.equal(frame.quality, 76);
  assert.equal(frame.webp.length, 100);
  assert.equal(frame.overage, null);
});

test("an oversize frame stops at the first quality that fits", () => {
  const frame = trial({ 76: 104, 75: 97 });
  assert.deepEqual(frame.attempts, [76, 75]);
  assert.equal(frame.initialQuality, 76);
  assert.equal(frame.initialBytes, 104);
  assert.equal(frame.quality, 75);
  assert.equal(frame.webp.length, 97);
  assert.equal(frame.overage, null);
});

test("a frame can fit exactly at Q74", () => {
  const frame = trial({ 76: 106, 75: 103, 74: 100 });
  assert.deepEqual(frame.attempts, [76, 75, 74]);
  assert.equal(frame.quality, 74);
  assert.equal(frame.overage, null);
});

test("a frame over its limit at Q74 fails the bake with its final byte count", () => {
  const frame = trial({ 76: 107, 75: 106, 74: 105 });
  assert.deepEqual(frame.attempts, [76, 75, 74]);
  assert.throws(() => checkPictureLimits([frame.overage]), {
    message: "Picture limits exceeded\ncabins.desk.1920: 105 > 100 bytes",
  });
});
