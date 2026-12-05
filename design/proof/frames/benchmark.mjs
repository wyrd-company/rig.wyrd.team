import puppeteer from "puppeteer-core";
import { writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const [base, mode] = process.argv.slice(2);
const tools = JSON.parse(await readFile("frames.toolchain.json"));
const browser = await puppeteer.launch({
  executablePath: join(
    homedir(),
    ".agent-browser/browsers",
    tools.browserDirectory,
    "chrome",
  ),
  args: tools.flags,
  protocolTimeout: 720000,
});
try {
  const page = await browser.newPage();
  page.on("pageerror", console.error);
  await page.setViewport({ width: 960, height: 610 });
  await page.goto(base + "/proof/?bench=" + mode);
  await page.waitForFunction(
    () => document.querySelector("rig-proof").dataset.benchmark === "complete",
    { timeout: 650000 },
  );
  const readings = await page.$eval(".meter pre", (e) => e.innerText);
  if (
    !readings.includes(mode === "matrix" ? "10 runs × 42 s" : "Fixed run, 30 s")
  )
    throw Error(readings);
  await writeFile(
    "design/proof/frames/benchmark-" + mode + ".txt",
    readings + "\n",
  );
} finally {
  await browser.close();
}
