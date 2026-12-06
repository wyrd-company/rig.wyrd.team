import { test } from "@playwright/test";
import { markerSweep, markerViewports } from "./marker-boxes.ts";

for (const size of markerViewports) {
  test(`marker sweep with script at ${size.width} × ${size.height}`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith(size.width <= 700 ? "-phone" : "-desk"), "run with the matching device");
    test.setTimeout(300_000);
    await markerSweep(page, request, size, true);
  });
}
