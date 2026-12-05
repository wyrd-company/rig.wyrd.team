import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const font = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf";
const convert = (args, input) =>
  execFileSync("magick", args, { input, maxBuffer: 64 * 1024 * 1024 });
const decode = (url) => Buffer.from(url.split(",")[1], "base64");
const tile = (image, w, h, label, fill = false) =>
  convert(
    [
      "png:-",
      "-resize",
      w + "x" + (h - 36) + (fill ? "^" : ""),
      "-background",
      "#f6ecd4",
      "-gravity",
      "center",
      "-extent",
      w + "x" + (h - 36),
      "-gravity",
      "south",
      "-splice",
      "0x36",
      "-gravity",
      "southwest",
      "-fill",
      "#1c1a30",
      "-font",
      font,
      "-pointsize",
      "18",
      "-annotate",
      "+14+8",
      label,
      "miff:-",
    ],
    decode(image),
  );
const montage = (images, grid, dest) =>
  convert(
    [
      "montage",
      "miff:-",
      "-tile",
      grid,
      "-geometry",
      "+0+0",
      "-define",
      "webp:lossless=true",
      dest,
    ],
    Buffer.concat(images),
  );
export async function details(p, key, out, save) {
  if (key === "rack") {
    const expected = await p.$$eval(".index-group [data-tool]", (es) =>
      es.map((e) => e.dataset.tool),
    );
    const all = await p.$$eval(".labels .callout", (es) =>
      es.map((e) => e.textContent),
    );
    assert.equal(expected.length, 13);
    assert.deepEqual(all, expected);
    const visible = () =>
      p.$$eval(".labels .callout:not([hidden])", (es) =>
        es.map((e) => e.textContent),
      );
    const upper = await visible();
    await p.click(".label-pages");
    await save("rack-lower");
    const lower = await visible();
    assert.deepEqual(upper.concat(lower), expected);
    await p.click(".modes [data-go=manifest]");
    await p.type("#manifest-panel input", "prettier");
    await p.click('.index-group [data-tool="prettier"]');
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "prettier",
    );
    await writeFile(
      out + "rack-tools.json",
      JSON.stringify(
        { upper, lower, manifest: expected, opened: "prettier" },
        null,
        2,
      ) + "\n",
    );
  }
  if (key === "ground") {
    const selected = () => p.$eval(".ink-mode select", (el) => el.value);
    assert.equal(await selected(), "contour");
    for (const ink of ["original", "contour"]) {
      await p.click("#measure");
      await Promise.all([
        p.waitForNavigation(),
        p.select(".ink-mode select", ink),
      ]);
      await p.waitForSelector("[data-ready=true]");
      assert.equal(await selected(), ink);
    }
    await p.click(".altimeter [data-go=legs]");
    await p.waitForFunction(() => document.querySelector(".leaders path[d]"));
    await p.waitForNetworkIdle();
    const coords = await p.$$eval(".leaders path", (es) =>
      es
        .filter((e) => e.style.display !== "none")
        .map((e) => e.getAttribute("d")),
    );
    assert.ok(
      coords.length > 0 && coords.every((d) => d && !/NaN|Infinity/.test(d)),
    );
    await writeFile(
      out + "leader-entry.json",
      JSON.stringify({ method: await selected(), paths: coords }, null, 2) +
        "\n",
    );
  }
  if (key === "cabin") {
    const get = async (t) =>
      p.evaluate((t) => {
        const { R, cam, render, wire, canvas, batches, placeCabin } =
          window.specimen;
        placeCabin(t);
        R.world.updateMatrixWorld(true);
        batches.sync();
        wire.update();
        render.draw(0, 0, wire.scene);
        const project = (pos) => {
          const v = pos.project(cam);
          return [
            ((v.x + 1) * canvas.width) / 2,
            ((1 - v.y) * canvas.height) / 2,
          ];
        };
        return {
          image: canvas.toDataURL(),
          tip: project(R.anchors["hero:telemetry"]()),
          door: project(R.anchors["hero:caddy"]()),
          roots: R.rootPlugs.map((g) => g.position.z),
          stencil: R.define.position.z,
          key: R.provision.position.y,
        };
      }, t);
    const steps = [],
      records = [];
    for (const [t, label] of [
      [0.07, "Define · stencil in transit"],
      [0.32, "Provision · key and roots approach"],
      [0.5, "Build · shell and stores open"],
      [0.71, "Configure · cabinet rises"],
      [1, "Serve · desk and clockwork rise"],
    ]) {
      const { image, ...data } = await get(t);
      if (t < 0.4)
        convert(
          [
            "png:-",
            "-define",
            "webp:lossless=true",
            out + (t < 0.2 ? "define" : "provision") + ".webp",
          ],
          decode(image),
        );
      steps.push(tile(image, 720, 450, label));
      records.push({ progress: t, stage: label, ...data });
    }
    const states = [steps[0], steps[1], steps[2], steps[3], steps[4]];
    montage(states.slice(0, 2), "2x1", out + "opening-pair.webp");
    montage(states, "2x3", out + "opening-stages.webp");
    const { image, tip, door } = await get(1);
    const x = Math.min(tip[0], door[0]) - 100,
      y = Math.min(tip[1], door[1]) - 80;
    convert(
      [
        "png:-",
        "-crop",
        Math.ceil(Math.abs(door[0] - tip[0]) + 210) +
          "x" +
          Math.ceil(Math.abs(door[1] - tip[1]) + 180) +
          "+" +
          Math.round(x) +
          "+" +
          Math.round(y),
        "+repage",
        "-define",
        "webp:lossless=true",
        out + "plug-detail.webp",
      ],
      decode(image),
    );
    await writeFile(
      out + "cabin-fittings.json",
      JSON.stringify(records, null, 2) + "\n",
    );
    const motion = [];
    for (const angle of [-0.016, -0.008, 0, 0.008, 0.016]) {
      const result = await p.evaluate((angle) => {
        const { T, R, cam, render, wire, canvas } = window.specimen;
        const home = cam.position.clone(),
          rotation = cam.quaternion.clone();
        const target = new T.Vector3(-1.82, 32.2, -13.77);
        cam.position
          .sub(target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
          .add(target);
        cam.lookAt(target);
        cam.updateMatrixWorld();
        render.draw(0, 0, wire.scene);
        const v = R.anchors.featureGroup4().project(cam);
        const x = Math.round(((1 + v.x) * canvas.width) / 2) - 245,
          y = Math.round(((1 - v.y) * canvas.height) / 2) - 135;
        const image = canvas.toDataURL();
        cam.position.copy(home);
        cam.quaternion.copy(rotation);
        cam.updateMatrixWorld();
        return { x, y, image };
      }, angle);
      motion.push(
        convert(
          [
            "png:-",
            "-crop",
            `490x345+${result.x}+${result.y}`,
            "+repage",
            "miff:-",
          ],
          decode(result.image),
        ),
      );
    }
    montage(motion, "5x1", out + "flywheel-motion.webp");
    // Record the real opening using the ordinary Cabins → New cabin entry.
    await p.click(".altimeter [data-go=cabins]");
    await p.waitForFunction(
      () =>
        document.querySelector("rig-proof").proofReadings.frame
          .cabinProgress === 0,
    );
    await p.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "no-preference" },
    ]);
    await p.evaluate(() => {
      window.observedStages = [];
      new MutationObserver(() => {
        const name = document.querySelector(".sequence")?.textContent;
        if (name && name !== window.observedStages.at(-1))
          window.observedStages.push(name);
      }).observe(document.querySelector(".place-actions"), {
        childList: true,
        subtree: true,
      });
    });
    await p.click(".labels [data-go=cabin]");
    await p.waitForFunction(
      () => document.querySelector(".sequence")?.textContent === "Serve",
    );
    const actual = await p.evaluate(() => window.observedStages);
    assert.deepEqual(actual, [
      "Define",
      "Provision",
      "Build",
      "Configure",
      "Serve",
    ]);
    await writeFile(out + "startup-order.json", JSON.stringify(actual) + "\n");
    await p.emulateMediaFeatures([
      { name: "prefers-reduced-motion", value: "reduce" },
    ]);
  }
  if (key === "bench") {
    const paths = [
      ["github", "trowelHome", "GitHub light", "Trowel pod"],
      ["models", "xolotl", "Models light", "Xolotl"],
      ["discord", "deckSvc", "Discord light", "Deck pod"],
      [
        "registry",
        "hero:registry",
        "Container registry light",
        "New cabin roof lug",
      ],
      ["r2", "tool:awscli", "Cloudflare R2 light", "awscli"],
    ];
    const strips = [],
      verified = [];
    for (const [start, end, label, target] of paths) {
      const pair = await p.evaluate(
        ({ start, end }) => {
          const { R, T, cam, render, wire, canvas } = window.specimen,
            A = R.anchors;
          const light = A[start](),
            part = A[end]();
          const mesh = wire.scene.children.find(
            (m) => m.geometry?.attributes?.along,
          );
          const starts = mesh.geometry.attributes.position,
            ends = mesh.geometry.attributes.end,
            along = mesh.geometry.attributes.along;
          // Routes reset arc length to zero. Verify both the light and the fitting
          // occur on one GPU polyline. The events and model routes have extra stops.
          const routes = [];
          let points;
          for (let i = 0; i < starts.count; i += 4) {
            if (along.getX(i) === 0) {
              points = [];
              routes.push(points);
            }
            points.push(
              new T.Vector3().fromBufferAttribute(starts, i),
              new T.Vector3().fromBufferAttribute(ends, i),
            );
          }
          const connects = routes.some(
            (ps) =>
              ps.some((v) => v.distanceTo(light) < 0.001) &&
              ps.some((v) => v.distanceTo(part) < 0.001),
          );
          const capture = (eye, look, fov) => {
            cam.clearViewOffset();
            cam.position.copy(eye);
            cam.lookAt(look);
            cam.fov = fov;
            cam.updateProjectionMatrix();
            cam.updateMatrixWorld();
            render.draw(0, 0, wire.scene);
            return canvas.toDataURL();
          };
          render.weights.fill(0);
          render.weights[0] = 1;
          wire.show(1440, 900, 0, 0, 0, true);
          const lamp = capture(new T.Vector3(0, 3, 0), light, 10);
          const offsets = {
            registry: [1.1, 2.1, -0.8],
            r2: [0, 0.29, 2.1],
            models: [6, 3.4, 8.2],
            github: [-2.8, 4.2, -4],
            discord: [-2.8, 4.2, -4],
          };
          const offset = new T.Vector3(...offsets[start]);
          const receiver = capture(part.clone().add(offset), part, 35);
          return {
            connects,
            lamp,
            receiver,
            start: light.toArray(),
            end: part.toArray(),
          };
        },
        { start, end },
      );
      assert.ok(pair.connects, start + " → " + end);
      strips.push(
        tile(pair.lamp, 720, 180, label, true),
        tile(pair.receiver, 720, 180, target, true),
      );
      verified.push({
        from: label,
        to: target,
        connected: pair.connects,
        worldStart: pair.start,
        worldEnd: pair.end,
      });
    }
    montage(strips, "2x5", out + "horizon-fittings.webp");
    await writeFile(
      out + "horizon-routes.json",
      JSON.stringify(verified, null, 2) + "\n",
    );
  }
  if (key === "xolotl") {
    const angles = [-0.024, -0.012, 0, 0.012, 0.024],
      images = [];
    for (const angle of angles) {
      const url = await p.evaluate((angle) => {
        const { cam, T, render, canvas, wire } = window.specimen;
        const home = new T.Vector3(32.5, 33.5, 23.5),
          target = new T.Vector3(20.7, 27.7, 0);
        cam.position.copy(
          home
            .sub(target)
            .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
            .add(target),
        );
        cam.lookAt(target);
        cam.updateMatrixWorld();
        render.draw(0, 0, wire.scene);
        return canvas.toDataURL();
      }, angle);
      images.push(
        convert(
          [
            "png:-",
            "-crop",
            "650x700+640+65",
            "+repage",
            "-resize",
            "360x390",
            "miff:-",
          ],
          decode(url),
        ),
      );
    }
    montage(images, "5x1", out + "crown-motion.webp");
  }
}
