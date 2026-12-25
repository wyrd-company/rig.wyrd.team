// The workspace container on the live page: docs/features/the-workspace-opens.yml
// from the visitor's side. player.test.mjs holds what plays and when.
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { dev } from "astro";
import { PerspectiveCamera } from "three";
import { assemble, location } from "../../src/scene/assembly.js";
import { placeCamera } from "../../src/scene/camera.js";
import { besideList } from "../../src/scene/checkpoint-steps.js";
import { sceneDefinitions } from "../../src/scene/discover.node.js";
import { motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { readSceneParts } from "../../src/scene/parts.node.js";
import { withoutPixels } from "./paintless.js";


test("the container on the inspection page", async t => {
  const server = await dev({
    root: fileURLToPath(new URL("../../", import.meta.url)),
    server: { host: "127.0.0.1", port: 0 }, logLevel: "silent",
  });
  t.after(() => server.stop());
  const browser = await chromium.launch({
    executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const address = `http://127.0.0.1:${server.address.port}/proof/assembled/`;
  async function open(hash = "", options = {}) {
    const page = await browser.newPage({ viewport: { width: 720, height: 450 }, ...options });
    const errors = [];
    page.on("pageerror", error => errors.push(String(error)));
    await page.goto(address + hash);
    await page.waitForSelector("[data-container]", { timeout: 60_000 });
    const root = page.locator("[data-checkpoint]"), play = page.locator("[data-play]");
    return {
      page, errors, play,
      step: () => root.getAttribute("data-container").then(Number),
      current: () => page.locator("[data-steps] a[aria-current=step]").innerText(),
      goTo: view => page.locator("[data-view]").selectOption(view),
      until: (test, what) => page.waitForFunction(test, null, { timeout: 60_000 }).catch(() => assert.fail(what)),
      hash: () => page.evaluate(() => location.hash),
      entries: () => page.evaluate(() => history.length),
    };
  }

  await t.test("at rest it is closed and running, and the list has its twelve steps under five headings", async () => {
    const { page, step, goTo, until, errors } = await open();
    assert.equal(await step(), 12);
    assert.ok(await page.locator("[data-steps]").isHidden());
    await goTo("container-step-12");
    await until(() => !document.querySelector("[data-steps]").hidden, "the list is shown");
    assert.deepEqual(await page.locator("[data-steps] h2").allInnerTexts(), ["Container", "Frame", "Racks", "Credentials", "Running"]);
    const links = page.locator("[data-steps] li a");
    assert.equal(await links.count(), 12);
    assert.deepEqual(await links.evaluateAll(all => all.map(a => a.getAttribute("href"))), Array.from({ length: 12 }, (_, i) => "#step-" + (i + 1)));
    assert.equal(await page.locator("[data-steps] h2 a").count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test("an address holds the end of its step, and a reload does too", async () => {
    const { page, step, current, play, hash } = await open("#step-6");
    assert.equal(await step(), 6);
    assert.equal(await current(), "Setup");
    assert.equal(await play.innerText(), "Play the steps");
    await page.reload();
    await page.waitForSelector("[data-container]");
    assert.equal(await step(), 6);
    assert.equal(await hash(), "#step-6");
    await page.close();
  });

  await t.test("one press plays from the first step, any press pauses it, and it carries on", async () => {
    const { page, step, play, until, hash, entries, errors } = await open("#step-12");
    const before = await entries();
    await play.click();
    assert.equal(await play.innerText(), "Pause");
    await until(() => Number(document.querySelector("[data-container]").dataset.container) < 2, "it starts at the first step");
    await until(() => Number(document.querySelector("[data-container]").dataset.container) > 2.2, "the play goes on");
    assert.equal(await entries(), before, "playing adds nothing to the history");
    // A press on the picture.
    await page.mouse.click(200, 60);
    const held = await step();
    assert.equal(await play.innerText(), "Carry on");
    assert.match(await hash(), /^#step-[34]$/);
    await page.waitForTimeout(400);
    assert.equal(await step(), held);
    assert.equal(await entries(), before);
    // The control itself carries on from there, and pauses it again.
    await play.click();
    await until(`Number(document.querySelector("[data-container]").dataset.container) > ${held}`, "it carries on");
    await play.click();
    assert.equal(await play.innerText(), "Carry on");
    // A key does too, and a wheel does not.
    await play.click();
    await page.mouse.wheel(0, 200);
    assert.equal(await play.innerText(), "Pause");
    await page.keyboard.press("a");
    assert.equal(await play.innerText(), "Carry on");
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test("a window that crosses a phone's width keeps the play going, and a pause where it is", async () => {
    for (const [from, to] of [[940, 600], [600, 940]]) {
      const { page, step, play, until, hash, errors } = await open("#step-12", { viewport: { width: from, height: 720 } });
      const cross = async width => {
        const drawn = page.evaluate(() => new Promise(done => addEventListener("resize", () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true })));
        await page.setViewportSize({ width, height: 720 });
        await drawn;
      };
      await play.click();
      await until(() => document.querySelector("[data-container]").dataset.container === "1.000", "it starts at the first step");
      await cross(to);
      assert.equal(await play.innerText(), "Pause", `from ${from} to ${to}`);
      assert.equal(await hash(), "#step-12", "the address names no step until it stops");
      await until(() => Number(document.querySelector("[data-container]").dataset.container) > 1.2, "the play goes on");
      await page.keyboard.press("a");
      const held = await step(), named = await hash();
      assert.equal(await play.innerText(), "Carry on");
      assert.ok(held % 1, "paused on the way to a step");
      await cross(from);
      assert.equal(await play.innerText(), "Carry on", `paused, from ${to} to ${from}`);
      assert.equal(await step(), held);
      assert.equal(await hash(), named);
      // A step that is chosen is still held at its end.
      await page.evaluate(() => { location.hash = "#step-6"; });
      await until(() => document.querySelector("[data-container]").dataset.container === "6.000", "the chosen step is held");
      assert.equal(await play.innerText(), "Play the steps");
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test("a picked step plays alone and holds, and Back returns to the last", async () => {
    const { page, step, current, until, hash } = await open("#step-12");
    await page.locator("a[href='#step-5']").click();
    assert.equal(await hash(), "#step-5");
    await until(() => { const at = Number(document.querySelector("[data-container]").dataset.container); return at >= 4 && at < 5; }, "it starts at the end of the step before");
    await until(() => document.querySelector("[data-container]").dataset.container === "5.000", "it plays to its end");
    assert.equal(await current(), "Automation");
    await page.waitForTimeout(500);
    assert.equal(await step(), 5);
    // Picking another while one plays does what the link does.
    await page.locator("a[href='#step-7']").click();
    await page.locator("a[href='#step-1']").click();
    assert.equal(await hash(), "#step-1");
    await until(() => document.querySelector("[data-container]").dataset.container === "1.000", "Closed is a picture");
    await page.goBack();
    await until(() => document.querySelector("[data-container]").dataset.container === "7.000", "Back holds the step it was");
    await page.close();
  });

  await t.test("step 11 is drawn all through: the nearer view of the racks at work, the push, and back", async () => {
    const { page, step, play, until, errors } = await open("#step-10");
    const idle = await play.innerText();
    await page.locator("a[href='#step-11']").click();
    await until(() => document.querySelector("[data-play]").textContent === "Pause", "it plays");
    // A frame moves the play on by a tenth of a second at most, so a busy machine
    // with a software renderer needs minutes for its twenty seconds.
    await page.waitForFunction(text => document.querySelector("[data-play]").textContent !== "Pause", idle, { timeout: 240_000 })
      .catch(() => assert.fail("it plays to its end"));
    assert.equal(await step(), 11);
    assert.deepEqual(errors, []);
    await page.close();
  });

  for (const deviceScaleFactor of [1, 2]) {
    await t.test(`starting playback fades the old picture over the stage at DPR ${deviceScaleFactor}`, async () => {
      const { page, errors } = await open("#step-12", { deviceScaleFactor });
      const { stage, overlay, opacity, step } = await page.evaluate(async () => {
        document.querySelector("[data-play]").click();
        await new Promise(requestAnimationFrame);
        const over = document.querySelector("canvas.fade");
        return {
          stage: document.querySelector("canvas:not(.fade)").getBoundingClientRect().toJSON(),
          overlay: over.getBoundingClientRect().toJSON(),
          opacity: Number(getComputedStyle(over).opacity),
          step: Number(document.querySelector("[data-container]").dataset.container),
        };
      });
      assert.equal(step, 1);
      assert.ok(opacity > 0, "the old picture is still visible");
      assert.deepEqual(overlay, stage, "the old picture covers the stage in CSS pixels");
      assert.deepEqual(errors, []);
      await page.close();
    });
  }

  await t.test("a picked step starts to move only when the picture before it has faded in", async () => {
    const { page, errors } = await open("#step-12");
    await page.waitForTimeout(800);
    // Every frame's pose, with how much of the old picture still lies over it.
    const seen = await page.evaluate(() => new Promise(resolve => {
      const root = document.querySelector("[data-container]"), seen = [];
      document.querySelector("a[href='#step-5']").click();
      requestAnimationFrame(function look() {
        const over = document.querySelector("canvas.fade");
        seen.push([Number(root.dataset.container), over ? Number(getComputedStyle(over).opacity) : 0]);
        if (root.dataset.container === "5.000" || seen.length > 2000) resolve(seen);
        else requestAnimationFrame(look);
      });
    }));
    assert.ok(seen.some(([at, over]) => at === 4 && over > 0.5), "the end of step 4 fades in");
    for (const [at, over] of seen) if (at > 4 && at < 12) assert.ok(over < 0.01, `at ${at} the old picture is still ${over} there`);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test("a pointer reaches every step and both controls at the sizes a desk has", async () => {
    for (const [width, height] of [[1280, 800], [1100, 720], [760, 480]]) {
      const { page } = await open("#step-11", { viewport: { width, height } });
      const missed = await page.evaluate(() => [...document.querySelectorAll("[data-steps] a, [data-steps] button")].filter(node => {
        if (!node.checkVisibility()) return false;
        node.scrollIntoView({ block: "nearest" });
        const box = node.getBoundingClientRect(), at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !node.contains(at);
      }).map(node => node.textContent));
      assert.deepEqual(missed, [], `at ${width} by ${height}`);
      await page.close();
    }
  });

  await t.test("the last rack is seen beside the list of steps, and the list gives its place back", async t => {
    withoutPixels(t);
    const defs = await sceneDefinitions(), model = assemble(readSceneParts(), defs);
    for (const [width, height] of [[1280, 800], [1920, 1080]]) {
      const { page, goTo, until, errors } = await open("#step-11", { viewport: { width, height } });
      const root = page.locator("[data-checkpoint]"), list = await page.locator("[data-steps]").boundingBox();
      // Where the four units of the last rack are, with the list where it is.
      const pose = pathPose(motionPaths.container, 11), camera = new PerspectiveCamera();
      model.pose(pose);
      placeCamera(camera, defs.views, { ...pose, set: "desk", camera: "container-step-11", yaw: 0 }, besideList({ width, height }, width - list.x));
      for (const part of ["clones", "worktrees", "state", "backup"]) {
        const at = location(model.instances.get(part)[0]).project(camera), x = (1 + at.x) / 2 * width, y = (1 - at.y) / 2 * height;
        assert.ok(x < list.x, part + " is beside the list");
        await page.mouse.click(x, y);
        assert.equal(await root.getAttribute("data-part"), part, `at ${width} by ${height}`);
      }
      await goTo("cabins");
      await until(() => document.querySelector("[data-checkpoint]").dataset.place === "cabins", "it leaves");
      assert.ok(await page.locator("[data-steps]").isHidden());
      assert.deepEqual(errors, []);
      await page.close();
    }
  });

  await t.test("a step can be turned, and the next one plays from its own angle", async () => {
    const { page, step, until, errors } = await open("#step-6", { viewport: { width: 1280, height: 800 } });
    const view = page.locator("[data-view]"), chosen = () => view.evaluate(select => select.selectedOptions[0].text);
    await page.locator("canvas:not(.fade)").focus();
    await page.keyboard.press("ArrowRight");
    await until(() => document.querySelector("[data-view]").selectedOptions[0].text === "Container step 6 (turned)", "it turns");
    // The one that follows goes on from this picture, so the view turns back.
    await page.locator("a[href='#step-7']").click();
    await until(() => document.querySelector("[data-container]").dataset.container === "7.000", "it plays on");
    assert.equal(await chosen(), "Container step 7");
    assert.equal(await step(), 7);
    assert.deepEqual(errors, []);
    await page.close();
  });

  await t.test("a wire opens the side, and leaving closes it", async () => {
    const { page, step, goTo, until } = await open();
    await goTo("cabins");
    await goTo("wire-events");
    await until(() => document.querySelector("[data-container]").dataset.container === "11.000", "a wire shows the inside");
    await goTo("cabins");
    await until(() => document.querySelector("[data-container]").dataset.container === "12.000", "the side closes");
    // A part inside opens it, and what is on the outside does not.
    await goTo("container-step-12");
    await until(() => document.querySelector("[data-place]").dataset.place === "container-step-12", "arrived");
    assert.equal(await step(), 12);
    await page.close();
  });

  await t.test("reduced motion has twelve stills and nothing to play", async () => {
    const { page, step, play } = await open("#step-12", { reducedMotion: "reduce" });
    assert.ok(await play.isHidden());
    for (const n of [4, 11, 2]) {
      await page.locator(`a[href='#step-${n}']`).click();
      await page.waitForFunction(n => document.querySelector("[data-container]").dataset.container === n + ".000", n);
    }
    assert.equal(await step(), 2);
    await page.close();
  });
});
