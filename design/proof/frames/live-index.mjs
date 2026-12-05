import puppeteer from "puppeteer-core";
import { writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import assert from "node:assert/strict";
const base = process.argv[2],
  dir = "design/proof/frames",
  c = JSON.parse(await readFile("frames.toolchain.json"));
const b = await puppeteer.launch({
  executablePath: join(
    homedir(),
    ".agent-browser/browsers",
    c.browserDirectory,
    "chrome",
  ),
  args: c.flags,
});
try {
  const p = await b.newPage();
  await p.setViewport({ width: 1200, height: 800 });
  await p.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  let transition;
  for (const view of ["cabins", "legs", "bench", "leg02"]) {
    await p.goto(base + "/proof/?inspect=1&view=" + view);
    await p.waitForFunction(
      () => document.querySelector("rig-proof").proofReadings?.visibility,
    );
    const previous = new Map();
    for (let step = 0; step < 15 && !transition; step++) {
      if (step) await p.keyboard.press(step <= 6 ? "ArrowRight" : "ArrowLeft");
      await new Promise((r) => setTimeout(r, 220));
      const rows = await p.evaluate(() => {
        const r = document.querySelector("rig-proof"),
          a = r.proofReadings;
        return Object.keys(a.visibility.parts).map((k, i) => {
          const fix = a.where(k),
            label = document.querySelectorAll(".labels .callout")[i];
          return {
            k,
            x: fix?.x,
            y: fix?.y,
            seen: fix?.seen,
            under: fix ? a.partAt(fix.x, fix.y) : null,
            visible: label
              ? getComputedStyle(label).visibility !== "hidden"
              : false,
          };
        });
      });
      for (const row of rows) {
        if (row.seen === "seen" && row.visible)
          previous.set(row.k, { ...row, step });
        else if (
          row.seen === "covered" &&
          !row.visible &&
          previous.has(row.k) &&
          row.under === "hull"
        ) {
          transition = {
            view,
            anchor: row.k,
            before: previous.get(row.k),
            after: { ...row, step },
          };
          break;
        }
      }
    }
    if (transition) break;
  }
  assert.ok(
    transition,
    "Find a visible callout that the hull covers and hides after turning",
  );
  await p.goto(base + "/proof/?inspect=1&view=bench");
  await p.waitForFunction(
    () => document.querySelector("rig-proof").proofReadings?.visibility,
  );
  const target = await p.evaluate(() => {
    const a = document.querySelector("rig-proof").proofReadings;
    for (const slug of ["gh", "gitpr", "lefthook", "pipx", "kanban-md"]) {
      const f = a.where(slug);
      if (
        f?.seen === "seen" &&
        document.elementFromPoint(f.x, f.y)?.matches("canvas.field")
      )
        return { ...f, pick: a.partAt(f.x, f.y), slug };
    }
  });
  assert.ok(target);
  console.log(JSON.stringify({ transition, target }));
  await p.mouse.click(target.x, target.y);
  console.log(
    await p.evaluate(() => ({
      view: document.querySelector("rig-proof").dataset.view,
      open: document.querySelector("dialog[open]")?.id,
      selected: document.querySelector(".picked-part")?.textContent,
    })),
  );
  await p.waitForSelector("dialog[open],.picked-part", { visible: true });
  const selected = await p.$eval(
    "dialog[open],.picked-part",
    (el) => el.id || el.textContent,
  );
  await p.screenshot({
    path: dir + "/screens/live-selection.webp",
    type: "webp",
    quality: 90,
  });
  await writeFile(
    dir + "/live-index.json",
    JSON.stringify({ transition, target, selected }, null, 2) + "\n",
  );
} finally {
  await b.close();
}
