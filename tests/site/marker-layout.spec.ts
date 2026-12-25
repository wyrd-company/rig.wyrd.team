import { expect } from "@playwright/test";
import { test } from "./helpers.ts";
import { markerSweep, markerViewports, sheetSweep } from "./marker-boxes.ts";

for (const size of markerViewports) {
  test(`marker sweep with script at ${size.width} × ${size.height}`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith(size.width <= 700 ? "-phone" : "-desk"), "run with the matching device");
    test.setTimeout(300_000);
    await markerSweep(page, request, size, true);
  });
}

for (const [wire, step, from, to] of [
  ["credentials", null, 310, 350],
  ["credentials", 2, 310, 350],
  ["events", null, 250, 360],
] as const) {
  test(`moving ${wire} sheet keeps each full name while its place fits (${step ?? "overview"})`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith("-phone"));
    test.setTimeout(180_000);
    expect(await sheetSweep(page, request, wire, step, from, to)).toEqual([]);
  });
}
