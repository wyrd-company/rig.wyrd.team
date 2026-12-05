import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import puppeteer from "puppeteer-core";

const base = process.argv[2] ?? "http://127.0.0.1:4491";
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: [
    "--no-sandbox",
    "--ignore-certificate-errors",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.setCacheEnabled(false);
  await page.goto(base + "/proof/");
  const ready = () =>
    page.waitForSelector("rig-proof[data-ready=true][data-view=legs]");
  const readings = () =>
    page.$eval("rig-proof", (e) => ({
      view: e.dataset.view,
      frame: e.proofReadings.frame,
      geometry: e.proofReadings.partCosts[7],
      method: e.querySelector(".ink-mode select").value,
    }));
  const change = async (value) => {
    await page.click("#measure");
    await page.focus(".ink-mode select");
    await Promise.all([
      page.waitForNavigation(),
      page.keyboard.press(value === "contour" ? "ArrowDown" : "ArrowUp"),
    ]);
    await ready();
    assert.equal(new URL(page.url()).searchParams.get("ink"), value);
  };
  await page.waitForSelector("rig-proof[data-ready=true]");
  await page.evaluate(() => document.fonts.ready);
  const resources = await page.evaluate(() =>
    [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ]
      .filter((r) => r.transferSize)
      .map((r) => ({
        path: new URL(r.name).pathname,
        transferBytes: r.transferSize,
      })),
  );
  await page.goto(base + "/proof/?view=legs");
  await ready();
  const first = await readings();
  assert.equal(first.method, "original");
  await change("contour");
  const contour = await readings();
  assert.equal(contour.method, "contour");
  assert.ok(contour.frame.triangles > first.frame.triangles);
  await change("original");
  const restored = await readings();
  assert.equal(restored.frame.triangles, first.frame.triangles);
  const report = {
    resources,
    transferredBytes: resources.reduce((n, r) => n + r.transferBytes, 0),
    first,
    contour,
    restored,
  };
  await writeFile(
    new URL("switch.json", import.meta.url),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(report.transferredBytes, first.frame, contour.frame);
} finally {
  await browser.close();
}
