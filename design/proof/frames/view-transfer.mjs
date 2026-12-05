import puppeteer from "puppeteer-core";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { phoneShots } from "../../../src/proof/shots.js";
const base = process.argv[2],
  c = JSON.parse(await readFile("frames.toolchain.json"));
const browser = await puppeteer.launch({
  executablePath: join(
    homedir(),
    ".agent-browser/browsers",
    c.browserDirectory,
    "chrome",
  ),
  args: c.flags,
});
try {
  const p = await browser.newPage();
  await p.setViewport({ width: 390, height: 844 });
  const rows = [];
  let before = 0;
  const record = async (view, expected) => {
    await p.waitForFunction(
      (v) =>
        document.querySelector("rig-proof").dataset.view === v &&
        document.querySelector("rig-proof").dataset.ready === "true",
      {},
      expected,
    );
    await p.evaluate(() => document.fonts.ready);
    const timings = await p.evaluate(() =>
      [
        ...performance.getEntriesByType("navigation"),
        ...performance.getEntriesByType("resource"),
      ]
        .filter((e) => /^https?:/.test(e.name))
        .map((e) => ({
          path: new URL(e.name).pathname,
          transfer: e.transferSize,
        })),
    );
    const requests = timings.slice(before);
    before = timings.length;
    rows.push({
      view,
      bytes: requests.reduce((total, e) => total + e.transfer, 0),
      requests,
    });
  };
  const go = async (selector, label, key) => {
    await p.click(selector);
    await record(label, key);
  };
  await p.goto(base + "/proof/");
  await record("First view", "ground");
  await go(".frame-alt [data-go=cabins]", "Cabins", "cabins");
  await go(".frame-actions [data-go=cabin]", "Serve", "cabin");
  for (const [i, step] of [
    "Define",
    "Provision",
    "Build",
    "Configure",
  ].entries())
    await go('.frame-chips [data-step="' + i + '"]', step, "cabin");
  for (const wire of [
    "events",
    "ingress",
    "credentials",
    "model-exchanges",
    "telemetry",
    "skills",
  ]) {
    await p.click(".frame-dock [data-menu=wires]");
    await p.waitForSelector('.frame-list [data-go="' + wire + '"]');
    await go('.frame-list [data-go="' + wire + '"]', wire, wire);
  }
  await go(".frame-dock [data-menu=manifest]", "Manifest", "manifest");
  await go(".frame-list [data-go=xolotl]", "Xolotl", "xolotl");
  // These shots have proof addresses but no entrance in the spike's dock.
  // Follow each address in the same visit, including the new page's bytes.
  for (const key of phoneShots.filter(k =>
    (k.startsWith("part-") && k !== "part-xolotl") || k.startsWith("light-")
  )) {
    const view = key.replace(/^(part|light)-/, "");
    before = 0;
    await p.goto(base + "/proof/?view=" + encodeURIComponent(view));
    await record(key, view);
    const requests = rows.at(-1).requests;
    if (!requests.some(r => r.path.includes("/" + key + ".phone.780.") && r.path.endsWith(".webp")))
      throw Error("Address did not load its own picture: " + key);
  }
  await writeFile(
    "design/proof/frames/further-views.json",
    JSON.stringify(rows, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
