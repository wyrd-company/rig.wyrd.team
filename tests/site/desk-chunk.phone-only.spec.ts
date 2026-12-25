// What only the desk has comes with the desk's own chunk: its style is in no
// page, and a phone asks for none of it.
import { expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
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
