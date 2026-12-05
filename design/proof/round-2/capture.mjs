import puppeteer from "puppeteer-core";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { places } from "../../../src/proof/places.js";

const dir = fileURLToPath(new URL(".", import.meta.url));
const [
  base = "http://localhost:4321",
  densities = "1,2",
  selection = "legs,cabin,xolotl",
  ink = "contour",
] = process.argv.slice(2);
for (const dpr of densities.split(",").map(Number)) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME,
    headless: true,
    args: [
      "--force-device-scale-factor=" + dpr,
      "--no-sandbox",
      "--ignore-certificate-errors",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const page = await browser.newPage();
    const cdp = await page.createCDPSession();
    page.on("pageerror", console.error);
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await page.setViewport({
      width: 1440,
      height: 900,
      deviceScaleFactor: dpr,
    });
    const folder = join(dir, ink, "dpr-" + dpr);
    await mkdir(folder, { recursive: true });
    for (const view of selection === "all"
      ? Object.keys(places)
      : selection.split(",")) {
      const address =
        view === "xolotl" ? "/proof/parts/xolotl/" : "/proof/?view=" + view;
      const url = new URL(address, base);
      url.searchParams.set("ink", ink);
      if (view === "cabin")
        await page.emulateMediaFeatures([
          { name: "prefers-reduced-motion", value: "reduce" },
        ]);
      else await page.emulateMediaFeatures([]);
      await page.goto(url.href);
      await page.waitForSelector("rig-proof[data-ready=true]");
      await page.waitForFunction(
        (k) => document.querySelector("rig-proof").dataset.view === k,
        {},
        view,
      );
      await page.evaluate(() => document.fonts.ready);
      if (view === "cabin")
        await page.waitForFunction(
          () => document.querySelector(".sequence")?.textContent === "Serve",
        );
      await new Promise((r) => setTimeout(r, 3200));
      const capture = async (name) => {
        const { data } = await cdp.send("Page.captureScreenshot", {
          format: "png",
          captureBeyondViewport: false,
        });
        const png = Buffer.from(data, "base64");
        if (
          png.readUInt32BE(16) !== 1440 * dpr ||
          png.readUInt32BE(20) !== 900 * dpr
        )
          throw Error("Capture dimensions do not match device pixels");
        execFileSync(
          "magick",
          [
            "png:-",
            "-define",
            "webp:lossless=true",
            join(folder, name + ".webp"),
          ],
          { input: png },
        );
        console.log(ink, dpr, name);
        const report = await page.evaluate(() => {
          const rect = (e) => {
            const { left, top, width, height } = e.getBoundingClientRect();
            return { left, top, width, height };
          };
          const boxes = Array.from(
            document.querySelectorAll(".callout,.altimeter,.caption"),
          )
            .filter((e) => e.offsetWidth)
            .map((e) => ({
              name: e.classList.contains("callout")
                ? e.textContent
                : e.className,
              ...rect(e),
            }));
          return {
            boxes,
            frame: document.querySelector("rig-proof").proofReadings.frame,
          };
        });
        await writeFile(
          join(folder, name + ".json"),
          JSON.stringify(report, null, 2) + "\n",
        );
      };
      await capture(view);
    }
  } finally {
    await browser.close();
  }
}
