import { expect, test } from "@playwright/test";
import { markerSweep, markerViewports, sheetSweep } from "./marker-boxes.ts";

for (const size of markerViewports) {
  test(`marker sweep with script at ${size.width} × ${size.height}`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith(size.width <= 700 ? "-phone" : "-desk"), "run with the matching device");
    test.setTimeout(300_000);
    await markerSweep(page, request, size, true);
  });
}

for (const chosen of [null, "credentials/2"]) {
  test(`moving Credentials sheet keeps each name while its place fits (${chosen ?? "overview"})`, async ({ page, request }, info) => {
    test.skip(!info.project.name.endsWith("-phone"));
    test.setTimeout(180_000);
    expect(await sheetSweep(page, request, chosen)).toEqual([]);
  });
}
