import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { details } from "./details.mjs";
import { fileURLToPath } from "node:url";
const output = fileURLToPath(new URL("./", import.meta.url));
const phase = process.argv[2] || "final";
const views = process.argv.slice(3);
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
  const p = await browser.newPage();
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  await p.setCacheEnabled(false);
  const session = await p.createCDPSession();
  await session.send("Fetch.enable", {
    patterns: [
      { urlPattern: "*/src/proof/machine.js*", requestStage: "Response" },
    ],
  });
  session.on("Fetch.requestPaused", async (e) => {
    const res = await session.send("Fetch.getResponseBody", {
      requestId: e.requestId,
    });
    const source = res.base64Encoded
      ? Buffer.from(res.body, "base64").toString()
      : res.body;
    const marker = "  function placeCabin(t) {";
    assert.ok(source.includes(marker));
    const code = source.replace(
      marker,
      "  window.specimen={T,R,render,wire,canvas,cam,batches,placeCabin};\n" +
        marker,
    );
    await session.send("Fetch.fulfillRequest", {
      requestId: e.requestId,
      responseCode: 200,
      responseHeaders: [
        { name: "Content-Type", value: "application/javascript" },
      ],
      body: Buffer.from(code).toString("base64"),
    });
  });
  // Posters use the same unlabelled canvas as the live scene, including its
  // phone camera and density. Only the final evidence pass updates them.
  const posters = new Map();
  const poster = async (key, phone = false) => {
    const url = await p.evaluate(() => {
      const { render, wire, canvas } = window.specimen;
      render.draw(0, 0, wire.scene);
      return canvas.toDataURL();
    });
    const target = fileURLToPath(
      new URL(
        "../../../public/proof/" + key + (phone ? "-phone" : "") + ".webp",
        import.meta.url,
      ),
    );
    posters.set(target, Buffer.from(url.split(",")[1], "base64"));
  };
  for (const key of views) {
    const dpr =
      phase !== "final" || ["xolotl", "cabin", "leg02", "legs"].includes(key)
        ? 2
        : 1;
    await p.setViewport({ width: 1440, height: 900, deviceScaleFactor: dpr });
    const url = new URL(
      "/proof/",
      process.env.BASE || "http://127.0.0.1:4321",
    );
    url.searchParams.set("view", key);
    if (phase !== "final") url.searchParams.set("ink", "contour");
    await p.goto(url.href, { waitUntil: "networkidle0" });
    await p.waitForSelector("rig-proof[data-ready=true]");
    await p.addStyleTag({
      content: "astro-dev-toolbar { display:none !important }",
    });
    await p.evaluate(() => document.fonts.ready);
    await new Promise((r) => setTimeout(r, 2600));
    const save = async (name) =>
      p.screenshot({
        path: output + name + ".webp",
        type: "webp",
        quality: 96,
      });
    await save(phase + "-" + key);
    const readings = await p.evaluate(() => {
      const { T, cam, batches } = window.specimen;
      const root = document.querySelector("rig-proof");
      const frustum = new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(
          cam.projectionMatrix,
          cam.matrixWorldInverse,
        ),
      );
      let lines = 0;
      // Count baseline segments admitted by the original contour shader, before depth testing.
      for (const o of batches.strokes) {
        if (!frustum.intersectsObject(o)) continue;
        const g = o.geometry;
        if (g.userData.filtered) {
          lines += g.instanceCount;
          continue;
        }
        const mv = new T.Matrix4().multiplyMatrices(
          cam.matrixWorldInverse,
          o.matrixWorld,
        );
        const m = new T.Matrix3().setFromMatrix4(mv);
        const a = new T.Vector3(),
          b = new T.Vector3(),
          n = new T.Vector3(),
          q = new T.Vector3();
        for (let i = 0; i < g.instanceCount; i++) {
          a.fromBufferAttribute(g.attributes.start, i).applyMatrix4(mv);
          b.fromBufferAttribute(g.attributes.end, i).applyMatrix4(mv);
          if (Math.max(a.z, b.z) > -0.51) continue;
          n.fromBufferAttribute(g.attributes.left, i);
          q.fromBufferAttribute(g.attributes.right, i);
          const crease = n.dot(q) < 0.69,
            edge = q.lengthSq() < 0.1;
          const f = n.applyMatrix3(m).dot(a) < 0,
            s = q.applyMatrix3(m).dot(a) < 0;
          if (edge || f !== s || (crease && (f || s))) lines++;
        }
      }
      const rect = (el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        return { left, top, right, bottom };
      };
      const bounds = Object.fromEntries(
        [
          ".altimeter",
          ".caption",
          ...Array.from(
            document.querySelectorAll(".callout"),
            (_, i) => ".callout:nth-child(" + (i + 1) + ")",
          ),
        ].map((s) => [s, rect(document.querySelector(s))]),
      );
      return {
        view: root.dataset.view,
        ...root.proofReadings.frame,
        renderer: root.proofReadings.renderer,
        lines,
        bounds,
      };
    });
    assert.equal(readings.view, key);
    if (phase !== "final") {
      await p.click("#measure");
      await new Promise((r) => setTimeout(r, 13500));
      readings.meter = await p.$eval(".meter pre", (el) => el.textContent);
    }
    readings.errors = errors.splice(0);
    await writeFile(
      output + phase + "-" + key + ".json",
      JSON.stringify(readings, null, 2) + "\n",
    );
    console.log(
      phase,
      key,
      readings.lines,
      readings.calls,
      readings.triangles,
      readings.meter || "",
      readings.errors,
    );
    if (phase === "final" && key === "ground") {
      await p.click("#measure");
      await save("default-meter");
      await p.click(".hide-meter");
    }
    if (phase === "final") {
      if (["xolotl", "ground"].includes(key)) {
        await poster(key);
        const old = p.viewport();
        await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
        await p.waitForFunction(() => window.specimen.canvas.width === 390);
        await poster(key, true);
        await p.setViewport(old);
        await p.waitForFunction(
          () => window.specimen.canvas.clientWidth === 1440,
        );
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
      await details(p, key, output, save);
      assert.deepEqual([...readings.errors, ...errors], []);
    }
  }
  for (const [target, input] of posters)
    execFileSync(
      "magick",
      ["png:-", "-resize", "1440x900>", "-quality", "89", target],
      { input },
    );
} finally {
  await browser.close();
}
