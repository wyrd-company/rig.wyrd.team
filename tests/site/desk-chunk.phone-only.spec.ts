// What only the desk has comes with the desk's own chunk: its style is in no
// page, and a phone asks for none of it.
import { expect } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ready, settledOn, shotOf, siteDist, test } from "./helpers.ts";

test("no page and no stylesheet holds the desk's style, and a phone does not fetch the chunk that does", async ({ page }) => {
  const files = readdirSync(siteDist, { recursive: true, encoding: "utf8" });
  const holding = files.filter((file) => /\.(html|css|js)$/.test(file) && readFileSync(join(siteDist, file), "utf8").includes(".picture-more"));
  expect(holding).toHaveLength(1);
  expect(holding[0]).toMatch(/_astro\/desk\.[^/]+\.js$/);
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  for (const address of ["/parts/leg-02-worker/", "/parts/gh/"]) {
    await page.goto(address);
    await ready(page);
    await settledOn(page, await shotOf(page, address));
  }
  expect(asked.filter((url) => /\/_astro\/desk\./.test(url))).toEqual([]);
});

test("a part's page has only the style that its own marker needs", () => {
  const styles = readdirSync(join(siteDist, "parts")).flatMap((part) => {
    const page = join(siteDist, "parts", part, "index.html"), html = existsSync(page) ? readFileSync(page, "utf8") : "";
    const [, own] = html.match(/<style>(?:@media\(scripting:enabled\)\{html[^}]*\}\})?(\.rig-site \.frame>\.still\{.*?)<\/style>/s) ?? [];
    return own ? [{ part, own, down: Number(own.match(/- var\(--h\)\*([\d.]+),0px\)/)?.[1]) }] : [];
  });
  expect(styles.length).toBeGreaterThan(150);
  for (const { part, own, down } of styles) {
    // `sign` is in what keeps a marker clear of the altimeter or of the legend.
    const [marks, wires] = [own.includes("--plate-top"), own.includes("--rows")];
    expect.soft(own.split("sign(").length - 1, part).toBe(Number(marks) + Number(wires));
    if (marks) expect.soft(down, part).toBeLessThan(0.41);
    if (wires) expect.soft(down, part).toBeGreaterThan(0.65);
    // As long as each kind is, and no more.
    expect.soft(own.length, part).toBeLessThan(marks ? 520 : wires ? 445 : 290);
  }
  expect(styles.filter(({ own }) => own.includes("sign(")).length).toBeGreaterThan(20);
});
