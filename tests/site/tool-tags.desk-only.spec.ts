// Where a rack's names stand, by the numbers of a-leg-or-a-rack.yml.
import { expect, test } from "@playwright/test";
import { placeTags, type Tag } from "../../src/rig/views/tool-tags.ts";

const area = { left: 0, top: 0, right: 500, bottom: 300 };
const tag = (x: number, width: number, more: Partial<Tag> = {}): Tag => ({ x, y: 100, width, height: 26, covers: width, away: 5, ...more });
const boxes = (tags: Tag[]) => placeTags(tags, area).map((at) => at && [at.x - at.width / 2, at.x + at.width / 2]);

test("a tag that would be cut moves in until it is whole", () => {
  expect(boxes([tag(20, 80), tag(490, 60)])).toEqual([[0, 80], [440, 500]]);
});

test("two that would touch move apart alike, by eight pixels each at most", () => {
  const [a, b] = boxes([tag(100, 100), tag(196, 100)]);
  expect([a![0], b![1]]).toEqual([47, 249]);
  expect(b![0] - a![1]).toBeCloseTo(2);
  // Sixteen pixels and the gap between them is as far as two can go.
  expect(boxes([tag(100, 100), tag(186, 100)])).not.toContain(null);
  expect(boxes([tag(100, 100), tag(185, 100)])).toEqual([[50, 150], null]);
});

test("one that cannot move leaves it to the other, and neither is moved onto a third", () => {
  // At the edge the first has nowhere to go.
  expect(boxes([tag(50, 100), tag(146, 100)])).toEqual([[0, 100], [102, 202]]);
  // The second would be moved onto the third.
  expect(boxes([tag(100, 100), tag(190, 100), tag(293, 100)]).filter((box) => !box)).toHaveLength(1);
});

test("of two with no room the further from the camera goes, and rows do not see each other", () => {
  expect(boxes([tag(100, 100, { away: 7 }), tag(150, 100)])[0]).toBe(null);
  expect(boxes([tag(100, 100), tag(150, 100, { away: 7 })])[1]).toBe(null);
  expect(boxes([tag(100, 100), tag(100, 100, { y: 140 })])).not.toContain(null);
});

test("a tag hides its painted name as far as the next tag leaves it room", () => {
  expect(boxes([tag(100, 40, { covers: 100 })])).toEqual([[50, 150]]);
  const [a, b] = boxes([tag(100, 40, { covers: 100 }), tag(180, 60, { covers: 60 })]);
  expect(b).toEqual([150, 210]);
  expect(a).toEqual([50, 148]);
});
