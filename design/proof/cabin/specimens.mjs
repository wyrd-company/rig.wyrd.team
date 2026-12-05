// The extra handle exists only in this recorder's second page load. All
// pictures use the proof's actual GPU batches, ink shaders and settled camera.
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
const ids = ["ansible", "t3", "dagu", "tanks", "engine", "bench"];
const names = [
  "setup-and-access",
  "agent-sessions",
  "workflows-and-events",
  "toolchains",
  "docker",
  "local-build",
];
const steps = ["Define", "Provision", "Build", "Configure", "Serve"];
const convert = (args, png) =>
  execFileSync("magick", args, { input: png, maxBuffer: 64 * 1024 * 1024 });
const decode = (url) => Buffer.from(url.split(",")[1], "base64");
export async function capture({ page, dir, ink, dpr, file }) {
  const w = 1440 * dpr,
    h = 900 * dpr;
  const base = new URL(page.url());
  await page.setCacheEnabled(false);
  const transfer = await page.evaluate(() => {
    const f = performance
      .getEntriesByType("resource")
      .find((x) => new URL(x.name).pathname === "/src/proof/cabin.js");
    if (!f) throw Error("Cabin module resource timing missing");
    return {
      url: new URL(f.name).pathname,
      transferBytes: f.transferSize,
      encodedBodyBytes: f.encodedBodySize,
      decodedBodyBytes: f.decodedBodySize,
    };
  });
  // The meter keeps the settled view drawing. Take unique presentation
  // intervals only while drawing, after its own five-second window has warmed.
  await page.click("#measure");
  await new Promise((resolve) => setTimeout(resolve, 6100));
  const meter = await page.$eval(".meter pre", (el) => el.textContent);
  assert.match(meter, /Mean [\d.]+ ms/);
  const measured = await page.evaluate(() => {
    const root = document.querySelector("rig-proof");
    return {
      renderer: root.proofReadings.renderer,
      frame: root.proofReadings.frame,
      cabin: root.proofReadings.partCosts[7],
    };
  });
  await page.click(".hide-meter");
  const cdp = await page.createCDPSession();
  // Use CDP response interception to keep Astro/Vite's actual import paths.
  await cdp.send("Fetch.enable", {
    patterns: [
      { urlPattern: "*/src/proof/machine.js*", requestStage: "Response" },
    ],
  });
  let applied = false;
  cdp.on("Fetch.requestPaused", async (e) => {
    const { body, base64Encoded } = await cdp.send("Fetch.getResponseBody", {
      requestId: e.requestId,
    });
    const source = base64Encoded
      ? Buffer.from(body, "base64").toString()
      : body;
    const token = "  function placeCabin(t) {";
    assert.equal(source.split(token).length, 2);
    const js = source.replace(
      token,
      "  window.cabinCapture = { T, R, placeCabin, batches, render, wire, cam, canvas };\n" +
        token,
    );
    applied = true;
    await cdp.send("Fetch.fulfillRequest", {
      requestId: e.requestId,
      responseCode: 200,
      responseHeaders: [
        { name: "Content-Type", value: "application/javascript" },
      ],
      body: Buffer.from(js).toString("base64"),
    });
  });
  await page.goto(base.href, { waitUntil: "networkidle0" });
  await page.waitForFunction(
    () =>
      window.cabinCapture &&
      document.querySelector(".sequence")?.textContent === "Serve",
  );
  await new Promise((resolve) => setTimeout(resolve, 2600));
  assert.ok(applied);
  await cdp.send("Fetch.disable");
  for (const [i, t] of [0.17, 0.31, 0.57, 0.77, 1].entries()) {
    const png = decode(
      await page.evaluate((t) => {
        const c = window.cabinCapture;
        c.placeCabin(t);
        c.R.world.updateMatrixWorld(true);
        c.batches.sync();
        c.wire.update();
        c.render.draw(0, 0, c.wire.scene);
        return c.canvas.toDataURL();
      }, t),
    );
    convert(
      [
        "png:-",
        "-define",
        "webp:lossless=true",
        file("step-" + steps[i].toLowerCase()),
      ],
      png,
    );
  }
  const sheets = steps.map((s, i) =>
    convert([
      file("step-" + s.toLowerCase()),
      "-gravity",
      "center",
      "-crop",
      Math.round(w * 0.72) + "x" + h + "+" + Math.round(w * 0.057) + "+0",
      "+repage",
      "-resize",
      w / 3 + "x" + (h / 2 - 35 * dpr),
      "-background",
      "#f6ecd4",
      "-gravity",
      "center",
      "-extent",
      w / 3 + "x" + h / 2,
      "-gravity",
      "northwest",
      "-font",
      process.env.CAPTION_FONT ||
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
      "-pointsize",
      String(15 * dpr),
      "-fill",
      "#1c1a30",
      "-annotate",
      "+" + 12 * dpr + "+" + 9 * dpr,
      i + 1 + "  " + s,
      "miff:-",
    ]),
  );
  execFileSync(
    "magick",
    [
      "montage",
      "miff:-",
      "-tile",
      "3x2",
      "-geometry",
      "+0+0",
      "-background",
      "#f6ecd4",
      "-define",
      "webp:lossless=true",
      file("opening"),
    ],
    { input: Buffer.concat(sheets) },
  );
  const fittings = [
    ["Ingress", "Caddy door lamp", "hero:caddy"],
    ["Credentials", "Vault and SSH sockets", "hero:socket0"],
    ["Events", "Trowel dish collar", "hero:trowel"],
    ["Model exchanges", "Desk conduit", "hero:model-exchanges"],
    ["Skills", "Roof cleat", "hero:skills"],
    ["Telemetry", "Loose end below the door", "hero:telemetry"],
  ];
  const points = await page.evaluate(
    (keys) => {
      const { R, cam, canvas } = window.cabinCapture;
      return keys.map((key) => {
        const v = R.anchors[key]().project(cam);
        return [
          Math.round(((1 + v.x) * canvas.width) / 2),
          Math.round(((1 - v.y) * canvas.height) / 2),
        ];
      });
    },
    fittings.map((f) => f[2]),
  );
  const font =
    process.env.CAPTION_FONT ||
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf";
  const fitTiles = fittings.map(([wire, fitting], i) => {
    const [x, y] = points[i],
      cw = 200 * dpr,
      ch = 160 * dpr;
    const left = Math.max(0, Math.min(w - cw, x - cw / 2)),
      top = Math.max(0, Math.min(h - ch, y - ch / 2));
    return convert([
      file("step-serve"),
      "-crop",
      cw + "x" + ch + "+" + left + "+" + top,
      "+repage",
      "-resize",
      400 * dpr + "x" + 320 * dpr,
      "-background",
      "#f6ecd4",
      "-gravity",
      "center",
      "-extent",
      w / 3 + "x" + h / 2,
      "-font",
      font,
      "-pointsize",
      String(16 * dpr),
      "-fill",
      "#1c1a30",
      "-gravity",
      "northwest",
      "-annotate",
      "+" + 18 * dpr + "+" + 16 * dpr,
      wire,
      "-pointsize",
      String(13 * dpr),
      "-gravity",
      "southwest",
      "-annotate",
      "+" + 18 * dpr + "+" + 15 * dpr,
      fitting,
      "miff:-",
    ]);
  });
  execFileSync(
    "magick",
    [
      "montage",
      "miff:-",
      "-tile",
      "3x2",
      "-geometry",
      "+0+0",
      "-define",
      "webp:lossless=true",
      file("wire-ends"),
    ],
    { input: Buffer.concat(fitTiles) },
  );
  const movement = [];
  for (const angle of [-0.016, -0.008, 0, 0.008, 0.016, 0.008, 0, -0.008]) {
    const png = decode(
      await page.evaluate((angle) => {
        const { R, render, wire, canvas, cam, T } = window.cabinCapture;
        const saved = cam.position.clone(),
          q = cam.quaternion.clone();
        const target = new T.Vector3(-1.82, 32.2, -13.77);
        cam.position
          .sub(target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
          .add(target);
        cam.lookAt(target);
        cam.updateMatrixWorld();
        render.draw(0, 0, wire.scene);
        const data = canvas.toDataURL();
        cam.position.copy(saved);
        cam.quaternion.copy(q);
        cam.updateMatrixWorld();
        return data;
      }, angle),
    );
    movement.push(
      convert(
        [
          "png:-",
          "-crop",
          430 * dpr + "x" + 305 * dpr + "+" + 720 * dpr + "+" + 242 * dpr,
          "+repage",
          "miff:-",
        ],
        png,
      ),
    );
  }
  convert(
    [
      "-delay",
      "12",
      "miff:-",
      "-loop",
      "0",
      "-define",
      "webp:lossless=true",
      file("edge-motion"),
    ],
    Buffer.concat(movement),
  );
  const inventory = await page.evaluate((ids) => {
    const c = window.cabinCapture,
      { T, R, batches, render, cam } = c;
    const geometries = [];
    for (const id of ids) {
      const root = R.parts["hero:" + id];
      const index = batches.objects.findIndex((o) =>
        o.matrix.equals(root.matrixWorld),
      );
      if (index < 0) throw Error("No live batch for " + id);
      geometries.push(index);
    }
    if (new Set(geometries).size !== 6)
      throw Error("Machine batches are not distinct");
    const cabinRoots = new Set(
      [...R.heroParts, R.define, R.provision].map((o) =>
        o.matrixWorld.elements.join(","),
      ),
    );
    const indices = batches.objects.flatMap((o, i) =>
      cabinRoots.has(o.matrix.elements.join(",")) ? [i] : [],
    );
    // Isolate the cabin's contribution by hiding its actual draw batches.
    const baseline = render.draw(0, 0, c.wire.scene);
    for (const i of indices) {
      batches.objects[i].visible = false;
      if (batches.strokes[i]) batches.strokes[i].visible = false;
    }
    const without = render.draw(0, 0, c.wire.scene);
    // White card behind the subjects, using the proof's own flat unlit paint.
    const paper = new T.PlaneGeometry(80, 80);
    const count = paper.attributes.position.count;
    for (const [attr, values] of Object.entries({
      paint: [1, 1, 1],
      uv: [-1, -1],
      part: [2, 7, 0, 1],
    }))
      paper.setAttribute(
        attr,
        new T.Float32BufferAttribute(
          Array.from({ length: count }, () => values).flat(),
          values.length,
        ),
      );
    const card = new T.Mesh(paper, batches.objects[0].material);
    card.quaternion.copy(cam.quaternion);
    card.position
      .copy(cam.position)
      .addScaledVector(cam.getWorldDirection(new T.Vector3()), 23);
    render.scene.add(card);
    for (const o of [...batches.objects, ...batches.strokes]) o.visible = false;
    c.geometries = geometries;
    c.empty = new T.Scene();
    return {
      isolatedCost: {
        calls: baseline.calls - without.calls,
        triangles: baseline.triangles - without.triangles,
      },
      indices,
    };
  }, ids);
  const row = [];
  for (const [i, name] of names.entries()) {
    for (const silhouette of [false, true]) {
      const png = decode(
        await page.evaluate(
          ({ i, silhouette }) => {
            const c = window.cabinCapture,
              { batches, render, canvas } = c;
            for (const o of [...batches.objects, ...batches.strokes])
              o.visible = false;
            const index = c.geometries[i],
              m = batches.objects[index];
            m.visible = true;
            if (batches.strokes[index]) batches.strokes[index].visible = true;
            if (silhouette) {
              const a = m.geometry.attributes;
              a.paint.array.fill(0);
              a.uv.array.fill(-1);
              for (let j = 0; j < a.part.count; j++) a.part.setW(j, 1);
              a.paint.needsUpdate =
                a.uv.needsUpdate =
                a.part.needsUpdate =
                  true;
            }
            render.draw(0, 0, c.empty);
            return canvas.toDataURL();
          },
          { i, silhouette },
        ),
      );
      if (silhouette) row.push(png);
      else
        convert(
          [
            "png:-",
            "-fuzz",
            ".5%",
            "-trim",
            "+repage",
            "-gravity",
            "center",
            "-background",
            "white",
            "-extent",
            w + "x" + h,
            "-define",
            "webp:lossless=true",
            file(name),
          ],
          png,
        );
    }
  }
  // The six silhouettes keep their relative scale in one unlabelled row.
  const tiles = row.map((png) =>
    convert(
      [
        "png:-",
        "-fuzz",
        ".5%",
        "-trim",
        "+repage",
        "-colorspace",
        "gray",
        "-level",
        "12%,100%",
        "-gravity",
        "center",
        "-background",
        "white",
        "-extent",
        w / 6 + "x" + h,
        "png:-",
      ],
      png,
    ),
  );
  // ImageMagick's PNG reader takes the first image of a concatenated stream.
  // Use a multi-image MIFF stream to preserve all six columns.
  const stream = tiles.map((png) => convert(["png:-", "miff:-"], png));
  convert(
    ["miff:-", "+append", "-define", "webp:lossless=true", file("silhouettes")],
    Buffer.concat(stream),
  );
  const machineTiles = names.map((name) =>
    convert([
      file(name),
      "-fuzz",
      ".5%",
      "-trim",
      "+repage",
      "-gravity",
      "center",
      "-background",
      "white",
      "-extent",
      w / 3 + "x" + h / 2,
      "miff:-",
    ]),
  );
  execFileSync(
    "magick",
    [
      "montage",
      "miff:-",
      "-tile",
      "3x2",
      "-geometry",
      "+0+0",
      "-define",
      "webp:lossless=true",
      file("machines"),
    ],
    { input: Buffer.concat(machineTiles) },
  );
  const report = {
    ...measured,
    openedCabinGeometryPasses: inventory.isolatedCost,
    ink,
    dpr,
    transfer,
    wireEndPixels: Object.fromEntries(
      fittings.map(([name], i) => [name, points[i]]),
    ),
    meter,
  };
  await writeFile(
    join(dir, "readings.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(ink, dpr, report);
}
