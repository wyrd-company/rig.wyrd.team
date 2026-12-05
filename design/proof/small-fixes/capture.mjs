import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const base = process.env.BASE ?? "http://127.0.0.1:4321";
const out = fileURLToPath(new URL("./", import.meta.url));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME,
  args: [
    "--no-sandbox",
    "--ignore-certificate-errors",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.setViewport({ width: 1440, height: 900 });
  page.setDefaultTimeout(90000);
  const photo = (name) =>
    page.screenshot({ path: out + name + ".webp", quality: 94 });
  const copy = async (state, pattern) => {
    // Capture the displayed text at the same click that writes the clipboard.
    await page.$eval(".copy", (button) =>
      button.addEventListener(
        "click",
        () => {
          button.dataset.atClick =
            document.querySelector(".meter pre").textContent;
        },
        { once: true, capture: true },
      ),
    );
    await page.click(".copy");
    const displayed = await page.$eval(".copy", (el) => el.dataset.atClick);
    await page.waitForFunction(
      async (expected) => (await navigator.clipboard.readText()) === expected,
      {},
      displayed,
    );
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(copied, pattern);
    await writeFile(out + "meter-" + state + ".txt", copied + "\n");
    console.log(state, copied);
  };
  const views = process.argv.slice(2);
  for (const view of views.length
    ? views
    : ["legs", "rack", "cabin", "live", "meter"]) {
    await page.emulateMediaFeatures([
      {
        name: "prefers-reduced-motion",
        value: view === "meter" ? "no-preference" : "reduce",
      },
    ]);
    console.log("Opening", view);
    await page.goto(
      base +
        "/proof/?" +
        (view === "meter"
          ? "bench=1"
          : "view=" + (view === "live" ? "cabin" : view)),
    );
    await page.waitForSelector("[data-ready=true]");
    if (view === "cabin")
      await page.waitForFunction(
        () =>
          document.querySelector("rig-proof").proofReadings.frame
            .cabinProgress === 1,
      );
    await new Promise((resolve) => setTimeout(resolve, 1700));
    if (view === "meter" || view === "live") {
      await browser
        .defaultBrowserContext()
        .overridePermissions(base, [
          "clipboard-read",
          "clipboard-sanitized-write",
        ]);
      if (view === "live") {
        await page.click("#measure");
        await page.waitForFunction(() =>
          document
            .querySelector(".meter pre")
            .textContent.includes("95th percentile"),
        );
        await new Promise((resolve) => setTimeout(resolve, 5100));
        await copy("live", /^Live, last 5 s · contour ink\nMean/);
      } else {
        await copy("running", /^Fixed run, 30 s · contour ink\n\d+ s elapsed$/);
        await page.waitForSelector("[data-benchmark=complete]");
        await copy("complete", /^Fixed run, 30 s · contour ink\nMean/);
        await photo("03-meter");
      }
    }
    if (view === "rack") {
      const tags = await page.$$(".tool-tag");
      assert.equal(tags.length, 13);
      assert.equal(await page.$(".label-pages, .leaders path"), null);
      await photo("02-rack-tags");
      for (const tag of tags) {
        await tag.focus();
        await page.keyboard.press("Enter");
        const name = await tag.evaluate((el) => el.textContent);
        await page.waitForSelector("dialog[open]");
        assert.equal(
          await page.$eval("dialog[open] h2", (el) => el.textContent),
          name,
        );
        await page.keyboard.press("Escape");
        await page.waitForFunction(
          () => !document.querySelector("dialog[open]"),
        );
        assert.equal(
          await page.evaluate(() => document.activeElement.textContent),
          name,
        );
      }
      for (const [width, height] of [
        [1280, 720],
        [390, 844],
        [1440, 900],
      ]) {
        await page.setViewport({ width, height });
        await page.waitForFunction(() => {
          const tags = [...document.querySelectorAll(".tool-tag")];
          const boxes = tags.map((tag) => tag.getBoundingClientRect());
          return tags.every((tag, i) => {
            const a = boxes[i];
            const hit = document.elementFromPoint(
              a.x + a.width / 2,
              a.y + a.height / 2,
            );
            return (
              hit === tag &&
              boxes
                .slice(i + 1)
                .every(
                  (b) =>
                    a.right <= b.left ||
                    a.left >= b.right ||
                    a.bottom <= b.top ||
                    a.top >= b.bottom,
                )
            );
          });
        });
      }
      await page.click(".modes [data-go=manifest]");
      await page.type("input[type=search]", "Boat");
      await page.click('.index-group [data-tool="Boat"]');
      await page.waitForFunction(
        () =>
          document.activeElement.getAttribute("aria-controls") === "tool-boat",
      );
      await page.keyboard.press("Enter");
      await page.click("#tool-boat [data-dismiss]");
      assert.equal(
        await page.evaluate(() =>
          document.activeElement.getAttribute("aria-controls"),
        ),
        "tool-boat",
      );
    }
    if (view === "legs" || view === "cabin") {
      await photo(view === "legs" ? "01-leg-leaders" : "05-docker-leader");
      if (view === "legs") await photo("04-legs-caption");
      console.log(
        view,
        await page.$$eval(".leaders path", (paths) =>
          paths.map((p) => p.getAttribute("d")),
        ),
      );
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
