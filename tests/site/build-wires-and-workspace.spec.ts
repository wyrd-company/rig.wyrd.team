// What the desk has for a wire and for the container is in chunks of its own,
// their style with them, and a phone asks for none of it.
import { expect } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ready, siteDist, test } from "./helpers.ts";

const built = readdirSync(siteDist, { recursive: true, encoding: "utf8" }).filter((file) => /\.(html|css|js)$/.test(file));
const having = (text: string) => built.filter((file) => readFileSync(join(siteDist, file), "utf8").includes(text));

test("the desk's style and script are in one file each, and a phone fetches none of them", async ({ page }) => {
  const style = having(".wire-name:before").concat(having(".wire-name::before"));
  expect(style).toEqual([expect.stringMatching(/^_astro\/[^/]+\.js$/)]);
  // The names of a control's words, which only its own script reads.
  const wire = having("next_step").filter((file) => file.endsWith(".js")), container = having("stand_still").filter((file) => file.endsWith(".js"));
  expect([wire.length, container.length]).toEqual([1, 1]);
  const asked: string[] = [];
  page.on("request", (request) => asked.push(new URL(request.url()).pathname.slice(1)));
  for (const address of ["/wires/events/#step-2", "/parts/new-cabin/"]) {
    await page.goto(address);
    await ready(page);
    await page.waitForLoadState("networkidle");
  }
  expect(asked.some((file) => /the-rig\..*\.js$/.test(file))).toBe(true);
  expect(asked.filter((file) => [...style, ...wire, ...container].includes(file))).toEqual([]);
});
