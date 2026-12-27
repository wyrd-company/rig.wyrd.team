// What the climb's pages send a phone. A visitor who climbs has the script and the style
// from the first page, and then fetches each next page's own HTML, so what a stop's page
// carries is sent at each of the ten. scripts/check-weight.mjs adds up one page at a time.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { site } from "../../src/rig/routes.ts";
import { siteDist } from "./helpers.ts";

test("a stop's page carries nothing of where a desk has its picture but a few numbers", () => {
  for (const address of site.climb) {
    const html = readFileSync(join(siteDist, address, "index.html"), "utf8");
    // The rule is in the style that every page shares.
    expect([...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].filter(([, css]) => /\.frame\s*>\s*\.still\s*\{/.test(css)), address).toEqual([]);
    // What it has is the picture's middle, and at most two places to keep clear of.
    const own = /<figure[^>]*?(?: style="([^"]*)")?>/.exec(html)?.[1];
    if (own) for (const one of own.split(";")) expect(one, address).toMatch(/^--(fit-[xyw]|t|v):\.\d+$/);
    expect(own?.split(";").length ?? 0, address).toBeLessThanOrEqual(3);
  }
});
