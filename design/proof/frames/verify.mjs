import puppeteer from "puppeteer-core";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { measure } from "./measure.mjs";
import { stops } from "../../../src/proof/shots.js";

const base = process.argv[2],
  dir = "design/proof/frames";
const config = JSON.parse(await readFile("frames.toolchain.json"));
const b = await puppeteer.launch({
  executablePath: join(
    homedir(),
    ".agent-browser/browsers",
    config.browserDirectory,
    "chrome",
  ),
  args: config.flags,
});
const phone = { width: 390, height: 844 },
  land = { width: 844, height: 390 },
  desk = { width: 1280, height: 800 };
const errors = [],
  results = {},
  metrics = {};
const save = (name, data) =>
  writeFile(dir + "/" + name + ".json", JSON.stringify(data, null, 2) + "\n");
const ready = (p, v) =>
  p.waitForFunction(
    (v) => {
      const r = document.querySelector("rig-proof");
      return r?.dataset.ready === "true" && (!v || r.dataset.view === v);
    },
    { timeout: 25000 },
    v,
  );
const idle = (ms) => new Promise((r) => setTimeout(r, ms));
async function open(path, viewport = phone, refuse = false, transfers) {
  const ctx = await b.createBrowserContext(),
    p = await ctx.newPage();
  await p.setViewport(viewport);
  p.on("pageerror", (e) => errors.push([p.url(), e.message]));
  if (refuse)
    await p.evaluateOnNewDocument(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith("webgl") ? null : get.call(this, k, ...args);
      };
    });
  if (transfers) {
    const session = await p.createCDPSession(),
      urls = new Map();
    await session.send("Network.enable");
    session.on("Network.responseReceived", ({ requestId, response }) => {
      if (response.url.startsWith(base + "/"))
        urls.set(requestId, new URL(response.url).pathname);
    });
    session.on(
      "Network.loadingFinished",
      ({ requestId, encodedDataLength }) => {
        if (urls.has(requestId))
          transfers.push({
            url: urls.get(requestId),
            bytes: encodedDataLength,
          });
      },
    );
  }
  await p.goto(base + path);
  await ready(p);
  await p.evaluate(() => document.fonts.ready);
  return p;
}
async function shot(p, name, reference) {
  await mkdir(dir + "/screens", { recursive: true });
  const filename = dir + "/screens/" + name + ".webp",
    size = p.viewport();
  await p.screenshot({ path: filename, type: "webp", quality: 94 });
  if (reference)
    execFileSync("magick", [
      filename,
      "(",
      "public/storyboards/phone/frames/" + reference + ".png",
      "-resize",
      size.width + "x" + size.height + "!",
      ")",
      "+append",
      "-quality",
      "94",
      dir + "/screens/" + name + "-beside-storyboard.webp",
    ]);
  if (size.width <= 844) metrics[name] = await measure(p);
}
async function run(name, fn) {
  try {
    results[name] = await fn();
    console.log("pass", name);
  } catch (e) {
    results[name] = { error: String(e), stack: e.stack };
    console.error(name, e.message);
  }
  await save("screens", results);
  await save("phone-measurements", metrics);
}
try {
  await run("cabin", async () => {
    const p = await open("/proof/?view=cabin");
    const files = [];
    for (let i = 0; i < 5; i++) {
      await p.click('.frame-chips [data-step="' + i + '"]');
      await ready(p, "cabin");
      const file = await p.$eval(".rig-frame", (img) => img.src);
      files.push(file);
      await shot(p, "cabin-" + (i + 1), "08-cabin");
    }
    assert.equal(new Set(files).size, 5);
    await p.browserContext().close();
    return { pictures: 5 };
  });
  await run("events", async () => {
    const p = await open("/proof/?view=events");
    const markers = [];
    for (let i = 0; i < 5; i++) {
      await p.click('#event-panel [data-step="' + i + '"]');
      await ready(p, "events");
      markers.push(
        await p.$$eval(".frame-step", (els) =>
          els.map((e) => [e.innerText, e.getAttribute("aria-current")]),
        ),
      );
      await shot(p, "events-" + (i + 1), "10-wire");
    }
    await p.browserContext().close();
    assert.equal(markers[0].length, 5);
    assert.match(markers[0].flat().join(" "), /GitHub/);
    return { markers };
  });
  await run("crowded-and-sheet", async () => {
    const p = await open("/proof/?view=bench");
    await shot(p, "workbench", "04-level-03");
    await p.click('[data-menu="more"]');
    await p.waitForSelector('.frame-list [data-part="tool:gh"]');
    assert.match(await p.$eval('.frame-list [data-part="tool:gh"]', el => el.href), /view=bench&part=tool%3Agh/);
    await shot(p, "workbench-list");
    await p.click('.frame-list [data-part="tool:gh"]');
    await ready(p, "bench");
    assert.match(p.url(), /part=tool%3Agh/);
    const point = () =>
      p.evaluate(() => {
        const rect = document
            .querySelector(".rig-frame")
            .getBoundingClientRect(),
          point = document.querySelector(".frame-leaders circle");
        return {
          pictureY: rect.y,
          tagY: +point.getAttribute("cy"),
          scale: rect.height / 1688,
          sheet: document.querySelector(".frame-sheet").offsetHeight,
        };
      });
    const before = await point();
    await shot(p, "workbench-gh", "06-plate");
    const grip = await p.$eval(".grip", (el) => {
      const r = el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    });
    await p.mouse.move(...grip);
    await p.mouse.down();
    await p.mouse.move(grip[0], grip[1] - 180, { steps: 8 });
    await p.mouse.up();
    const after = await point();
    assert.ok(after.sheet > before.sheet + 140);
    assert.ok(
      Math.abs(
        (before.tagY - before.pictureY) / before.scale -
          (after.tagY - after.pictureY) / after.scale,
      ) < 0.01,
    );
    await shot(p, "workbench-gh-pulled", "06-plate");
    const url = p.url();
    await p.setViewport(land);
    await ready(p, "bench");
    await p.waitForSelector("[data-layout=reading]");
    assert.equal(p.url(), url);
    await shot(p, "landscape-plate", "17-landscape");
    await p.setViewport(phone);
    await p.waitForSelector("[data-layout=phone]");
    await ready(p, "bench");
    assert.equal(p.url(), url);
    await p.browserContext().close();
    return {
      selected: "gh",
      before,
      after,
      url: new URL(url).pathname + new URL(url).search,
    };
  });
  await run("landscape-reading", async () => {
    const p = await open("/proof/?view=cabins", land);
    await shot(p, "landscape-reading", "17-landscape");
    assert.ok(
      await p.$eval(".frame-actions", (e) =>
        e.innerText.includes("Turn upright"),
      ),
    );
    await p.browserContext().close();
    return { viewport: land };
  });
  await run("desktop-replacement", async () => {
    const visits = [];
    for (const refused of [true, false]) {
      for (const [name, path] of [
        ["ground", "/proof/?view=ground"],
        ["xolotl", "/proof/parts/xolotl/"],
        ["cabin", "/proof/?view=cabin"],
      ]) {
        const p = await open(path, desk, refused);
        const address = p.url(),
          y = await p.evaluate(() => scrollY);
        if (!refused)
          await p.$eval("canvas.field", (el) =>
            el
              .getContext("webgl2")
              .getExtension("WEBGL_lose_context")
              .loseContext(),
          );
        await p.waitForSelector("[data-layout=desk][data-ready=true]");
        await ready(p, name);
        assert.equal(p.url(), address);
        const scroll = await p.evaluate(() => scrollY);
        if (name === "xolotl")
          await p.waitForSelector("#xolotl-plate", { visible: true });
        await shot(p, (refused ? "refused-" : "lost-") + name);
        visits.push({
          name,
          reason: refused ? "refused" : "lost",
          path,
          scrollBefore: y,
          scrollAfter: scroll,
        });
        await p.browserContext().close();
      }
    }
    return visits;
  });
  await run("physical-check-page", async () => {
    const p = await open("/proof/check/");
    await p
      .browserContext()
      .overridePermissions(base, ["clipboard-read", "clipboard-write"]);
    for (const mode of ["fade", "clip"]) {
      if (mode === "clip") {
        await p.click("[data-check=toggle]");
        await p.waitForFunction(
          () => document.querySelector("video").readyState >= 2,
          { timeout: 12000 },
        );
      }
      for (const frac of [0.25, 0.5, 0.85, 1, 0.7, 0.3, 0]) {
        await p.evaluate((f) => scrollTo(0, innerHeight * f), frac);
        await idle(150);
      }
      await shot(p, "check-" + mode);
    }
    await p.click("[data-check=sheet]");
    await ready(p, "bench");
    await p.click(".grip");
    await p.setViewport(land);
    await p.waitForSelector("[data-layout=reading]");
    await ready(p, "bench");
    await p.setViewport(phone);
    await p.waitForSelector("[data-layout=phone]");
    await ready(p, "bench");
    await p.click("[data-check=copy]");
    await p.waitForFunction(() =>
      document
        .querySelector("[data-check=copy]")
        .textContent.includes("copied"),
    );
    const data = await p.evaluate(async () =>
      JSON.parse(await navigator.clipboard.readText()),
    );
    assert.equal(data.directions.clip.length, 2);
    assert.equal(data.directions.fade.length, 2);
    assert.ok(data.seeks.length && data.decodes.length && data.sheet.length);
    await save("emulated-check", data);
    await p.browserContext().close();
    return {
      seeks: data.seeks.length,
      decodes: data.decodes.length,
      orientations: data.orientations,
    };
  });
  await run("larger-phone-check", async () => {
    const p = await open("/proof/check/?width=1170");
    const samples = await p.evaluate(
      () => document.querySelector("rig-proof").checkReadings.decodes,
    );
    assert.ok(samples.length && samples.every((m) => m.width === 1170));
    await p.browserContext().close();
    return samples;
  });
  await run("selected-plate-replacement", async () => {
    const p = await open("/proof/?view=legs", desk);
    await p.click(".labels [data-go=xolotl]");
    await ready(p, "xolotl");
    const url = p.url(),
      y = await p.evaluate(() => scrollY);
    assert.ok(y > 0);
    await p.$eval(".field", (el) =>
      el.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(),
    );
    await p.waitForSelector("[data-layout=desk][data-ready=true]");
    assert.equal(p.url(), url);
    assert.equal(await p.evaluate(() => scrollY), y);
    await p.waitForSelector("#xolotl-plate", { visible: true });
    await p.browserContext().close();
    return {
      address: new URL(url).pathname,
      scrollBeforeAndAfter: y,
      plate: "Xolotl",
    };
  });
  await run("climb-transfer", async () => {
    const transfers = [];
    const p = await open("/proof/", phone, false, transfers);
    const totals = [];
    let at = 0;
    for (const [i, k] of stops.entries()) {
      if (i) {
        for (const offset of [0.25, 0.65, 1]) {
          await p.evaluate((f) => scrollTo(0, innerHeight * f), i - 1 + offset);
          await idle(60);
        }
        await ready(p, k);
      }
      await p.evaluate(() => document.fonts.ready);
      await idle(60);
      const entries = await p.evaluate(() =>
        [
          ...performance.getEntriesByType("navigation"),
          ...performance.getEntriesByType("resource"),
        ]
          .filter(
            (e) => !e.name.startsWith("blob:") && !e.name.startsWith("data:"),
          )
          .map((e) => ({
            url: new URL(e.name).pathname,
            transfer: e.transferSize,
            encoded: e.encodedBodySize,
          })),
      );
      const newEntries = entries.slice(at);
      at = entries.length;
      const network = transfers.splice(0);
      totals.push({
        view: k,
        bytes: network.reduce((n, e) => n + e.bytes, 0),
        network,
        resourceTimingBytes: newEntries.reduce((n, e) => n + e.transfer, 0),
        requests: newEntries,
      });
      await shot(
        p,
        "stop-" + i,
        [
          "01-arrive",
          "02-level-01",
          "03-level-02",
          "04-level-03",
          "05-level-04",
        ][i] || "11-landing",
      );
    }
    assert.ok(
      !totals.some((row) =>
        row.requests.some((e) => /machine\.|three\.core/.test(e.url)),
      ),
    );
    await p.browserContext().close();
    await save("transfer", totals);
    return {
      total: totals.reduce((n, row) => n + row.bytes, 0),
      views: totals.map(({ view, bytes }) => ({ view, bytes })),
    };
  });
} finally {
  await b.close();
  await save("browser-errors", errors);
}
if (errors.length || Object.values(results).some((r) => r.error))
  process.exitCode = 1;
