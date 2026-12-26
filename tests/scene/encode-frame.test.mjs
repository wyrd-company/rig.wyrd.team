import assert from "node:assert/strict";
import test from "node:test";
import { checkPictureLimits, encodeFallback, encodeFrame, pictureLimit } from "../../scripts/encode-frame.mjs";

const id = "cabins.desk.1920";
const LIMIT = 138_000;

async function trial(bytesByQuality, quality = 55, floor = 50) {
  const attempts = [];
  const frame = await encodeFrame(id, { quality, floor }, async q => {
    attempts.push(q);
    return Buffer.alloc(bytesByQuality[q]);
  });
  return { ...frame, attempts };
}

test("a frame at its limit keeps the configured quality", async () => {
  const frame = await trial({ 55: LIMIT });
  assert.deepEqual(frame.attempts, [55]);
  assert.equal(frame.quality, 55);
  assert.equal(frame.picture.length, LIMIT);
  assert.equal(frame.overage, null);
});

test("an oversize frame stops at the first quality that fits", async () => {
  const frame = await trial({ 55: LIMIT + 4000, 54: LIMIT - 3000 });
  assert.deepEqual(frame.attempts, [55, 54]);
  assert.equal(frame.initialQuality, 55);
  assert.equal(frame.initialBytes, LIMIT + 4000);
  assert.equal(frame.quality, 54);
  assert.equal(frame.picture.length, LIMIT - 3000);
  assert.equal(frame.overage, null);
});

test("a frame can fit exactly at its floor", async () => {
  const frame = await trial({ 55: LIMIT + 5, 54: LIMIT + 4, 53: LIMIT + 3, 52: LIMIT + 2, 51: LIMIT + 1, 50: LIMIT });
  assert.deepEqual(frame.attempts, [55, 54, 53, 52, 51, 50]);
  assert.equal(frame.quality, 50);
  assert.equal(frame.overage, null);
});

test("a frame over its limit at its floor fails the bake with its final byte count", async () => {
  const frame = await trial({ 76: LIMIT + 9, 75: LIMIT + 8, 74: LIMIT + 7, 73: LIMIT + 6, 72: LIMIT + 5, 71: LIMIT + 4, 70: LIMIT + 3 }, 76, 70);
  assert.deepEqual(frame.attempts, [76, 75, 74, 73, 72, 71, 70]);
  assert.throws(() => checkPictureLimits([frame.overage]), {
    message: "Picture limits exceeded\ncabins.desk.1920: 138003 > 138000 bytes",
  });
});

test("a fallback over its limit fails the bake and is not encoded again", async () => {
  let attempts = 0;
  const encode = bytes => async () => { attempts += 1; return Buffer.alloc(bytes); };
  assert.equal((await encodeFallback("container-step-11.desk.1440", encode(LIMIT))).overage, null);
  attempts = 0;
  const { overage } = await encodeFallback("container-step-11.desk.1440", encode(LIMIT + 1));
  assert.equal(attempts, 1);
  assert.throws(() => checkPictureLimits([overage]), {
    message: "Picture limits exceeded\ncontainer-step-11.desk.1440: 138001 > 138000 bytes",
  });
});

test("only step 11 on the desk has more than its set's limit", () => {
  assert.equal(pictureLimit("container-step-11.desk.1920"), 140_000);
  assert.equal(pictureLimit("container-step-11.phone.780"), 150_000);
  assert.equal(pictureLimit("bench.desk.1920"), LIMIT);
});
