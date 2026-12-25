// The build's check on the weights fails over each of its limits. It is given
// copies of the built site with one file made heavier, and the site itself passes.
import { expect } from "@playwright/test";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkWeight } from "../../scripts/check-weight.mjs";
import { siteDist, test } from "./helpers.ts";

test("the built site is inside each weight, and the check fails over each", () => {
  const { pages, failures } = checkWeight(siteDist);
  expect(failures).toEqual([]);
  expect(Object.keys(pages)).toHaveLength(189);
  // The check's own arithmetic needs each page to have something of everything.
  for (const { desk } of Object.values(pages)) for (const bytes of Object.values(desk)) expect(bytes).toBeGreaterThan(0);

  const copy = mkdtempSync(join(tmpdir(), "rig-weight-"));
  cpSync(siteDist, copy, { recursive: true });
  /** Fails with these words once the first file that matches has grown by this. */
  function heavier(directory: string, file: RegExp, more: number, says: RegExp) {
    const name = readdirSync(join(copy, directory)).find((name) => file.test(name))!;
    const path = join(copy, directory, name), was = readFileSync(path);
    // Text does not compress to nothing: the bytes are random.
    writeFileSync(path, Buffer.concat([was, Buffer.from(/\.(js|css|json)$/.test(name) ? `/*${randomBytes(more).toString("base64")}*/` : randomBytes(more).toString("latin1"), "latin1")]));
    const failed = checkWeight(copy).failures;
    writeFileSync(path, was);
    expect(failed.join("\n"), name).toMatch(says);
  }
  try {
    heavier("_astro", /\.css$/, 20_000, /bytes of page, style and picture, over 150000/);
    heavier("frames", /^container-step-11\.desk.*webp$/, 9_000, /^(?=[\s\S]*over 150000)[\s\S]*container-step-11\.desk\S+ is \d+ bytes, over 142000/);
    heavier("_astro", /\.woff2$/, 45_000, /bytes of fonts, over 55000/);
    heavier("_astro", /^live\..*\.js$/, 300_000, /bytes of script, over 450000/);
    heavier("", /^rig\..*\.json$/, 900_000, /bytes of everything before the Rig can be used, over 1000000/);
    expect(checkWeight(copy).failures).toEqual([]);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
