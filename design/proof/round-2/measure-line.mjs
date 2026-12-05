import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const dir = fileURLToPath(new URL(".", import.meta.url)),
  base = process.argv[2] ?? "http://127.0.0.1:4491";
const report = {};
for (const density of [1, 2]) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME,
    headless: true,
    args: [
      "--force-device-scale-factor=" + density,
      "--no-sandbox",
      "--ignore-certificate-errors",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const masks = [];
    for (const tone of ["0.", "1."]) {
      const p = await browser.newPage();
      await p.setViewport({
        width: 1440,
        height: 900,
        deviceScaleFactor: density,
      });
      // Change only the ink pigment. White minus black recovers actual edge
      // coverage after blending, depth testing, and the browser's MSAA resolve.
      await p.evaluateOnNewDocument((tone) => {
        const proto = WebGL2RenderingContext.prototype,
          source = proto.shaderSource;
        proto.shaderSource = function (shader, str) {
          const target =
            "color=vec4(mix(ink,blueLine,blueprint),coverage*opacity);";
          if (str.includes(target)) {
            window.inkInstrumented = true;
            str = str.replace(
              target,
              "color=vec4(vec3(" + tone + "),coverage*opacity);",
            );
          }
          return source.call(this, shader, str);
        };
      }, tone);
      await p.goto(base + "/proof/?view=legs&ink=contour");
      await p.waitForSelector("rig-proof[data-ready=true][data-view=legs]");
      await p.waitForFunction(() => window.inkInstrumented);
      await new Promise((r) => setTimeout(r, 3000));
      const c = await p.createCDPSession();
      const { data } = await c.send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: false,
      });
      const bytes = execFileSync(
        "magick",
        [
          "png:-",
          "-channel",
          "R",
          "-separate",
          "+channel",
          "-depth",
          "8",
          "gray:-",
        ],
        { input: Buffer.from(data, "base64"), maxBuffer: 24e6 },
      );
      assert.equal(bytes.length, 1440 * 900 * density * density);
      masks.push(bytes);
      await p.close();
    }
    const pixels = masks[0].map((v, i) => Math.max(0, masks[1][i] - v)),
      width = 1440 * density;
    // Follow the first exposed edge in each scanline. Normalise horizontal
    // integrals by the local slope to obtain the width perpendicular to it.
    const scans = (left, right, top, bottom) => {
      const rows = [];
      for (let y = top * density; y < bottom * density; y++) {
        let sum = 0,
          first = null,
          centroid = 0;
        for (let x = left * density; x < right * density; x++) {
          const a = pixels[y * width + x] / 255;
          if (first === null && a < 0.015) continue;
          if (first !== null && a < 0.015) break;
          first ??= x;
          centroid += a * (x + 0.5);
          sum += a;
        }
        if (sum)
          rows.push({
            y: (y + 0.5) / density,
            x: centroid / sum / density,
            sum: sum / density,
          });
      }
      assert.equal(rows.length, (bottom - top) * density);
      const mean = (key) => rows.reduce((s, r) => s + r[key], 0) / rows.length;
      const cx = mean("x"),
        cy = mean("y");
      const slope =
        rows.reduce((s, r) => s + (r.x - cx) * (r.y - cy), 0) /
        rows.reduce((s, r) => s + (r.y - cy) ** 2, 0);
      const samples = rows
        .map((r) => r.sum / Math.hypot(1, slope))
        .sort((a, b) => a - b);
      return {
        cssWindow: [left, top, right, bottom],
        rows: rows.length,
        slope,
        meanWidthCSS: samples.reduce((s, n) => s + n, 0) / samples.length,
        minWidthCSS: samples[0],
        maxWidthCSS: samples.at(-1),
      };
    };
    report[density] = {
      vault: scans(742, 784, 528, 537),
      leg: scans(1170, 1290, 592, 612),
    };
    for (const [name, x, y, w, h] of [
      ["vault", 735, 454, 140, 132],
      ["leg", 1160, 565, 175, 80],
    ]) {
      execFileSync(
        "magick",
        [
          "-size",
          width + "x" + 900 * density,
          "-depth",
          "8",
          "gray:-",
          "-crop",
          w * density +
            "x" +
            h * density +
            "+" +
            x * density +
            "+" +
            y * density,
          "+repage",
          dir + "contour/dpr-" + density + "/" + name + "-coverage.png",
        ],
        { input: pixels },
      );
    }
  } finally {
    await browser.close();
  }
}
await writeFile(
  dir + "line-width.json",
  JSON.stringify(report, null, 2) + "\n",
);
console.log(report);
