import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { writeFile, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const base = process.argv[2] ?? process.env.BASE ?? "http://127.0.0.1:4321";
const b = await puppeteer.launch({
  executablePath: process.env.CHROME,
  headless: true,
  args: ["--no-sandbox", "--ignore-certificate-errors"],
});
try {
  const p = await b.newPage();
  await p.goto(base + "/proof/foundation/");
  const report = await p.evaluate(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const report = {};
    for (const [label, path] of [
      ["storyboard", "/design/rig-storyboard-source/rig.js"],
      ["proof", "/src/proof/rig.js"],
    ]) {
      const { buildRig, poseRig } = await import(path),
        R = buildRig(new T.Scene());
      poseRig(R);
      const l = R.legs[1];
      const groups = {
        xolotl: [R.parts.xolotl],
        worker: [l.thigh, l.shin, l.foot],
        cabin: [R.hero],
        rack: [R.parts.rackPlan],
      };
      report[label] = {};
      for (const [name, roots] of Object.entries(groups)) {
        let triangles = 0,
          meshes = 0;
        for (const root of roots)
          root.traverse((o) => {
            if (o.isMesh) {
              triangles +=
                (o.geometry.index?.count ??
                  o.geometry.attributes.position.count) / 3;
              meshes++;
            }
          });
        report[label][name] = { triangles, meshes };
      }
      let previous,
        contacts = 0,
        slide = 0;
      for (let i = 0; i <= 1800; i++) {
        poseRig(R, { travel: -45 + i * 0.025, gait: 1 });
        const now = R.legs.map((l) => l.foot.position.clone());
        if (previous)
          now.forEach((pt, j) => {
            if (pt.y < 0.000001 && previous[j].y < 0.000001) {
              contacts++;
              slide = Math.max(slide, pt.distanceTo(previous[j]));
            }
          });
        previous = now;
      }
      report[label].stance = {
        samples: 1801,
        adjacentContactPairs: contacts,
        maxSlidingMetres: slide,
      };
    }
    return report;
  });
  assert.ok(report.proof.stance.maxSlidingMetres < 1e-6, "A planted foot slid");
  const sourceFiles = [
    "src/proof/finish.js",
    "src/proof/engraving.js",
    "src/proof/catalog.js",
  ];
  const code = (
    await Promise.all(sourceFiles.map((f) => readFile(f, "utf8")))
  ).join("\n");
  report.authoringSource = {
    files: sourceFiles,
    rawBytes: Buffer.byteLength(code),
    gzipBytes: gzipSync(code, { level: 9 }).length,
  };
  console.log(JSON.stringify(report, null, 2));
  await writeFile(
    "design/proof/model-cost.json",
    JSON.stringify(report, null, 2) + "\n",
  );
} finally {
  await b.close();
}
