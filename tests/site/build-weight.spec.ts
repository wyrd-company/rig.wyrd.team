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
  const { pages, wordy, failures } = checkWeight(siteDist);
  expect.soft(failures).toEqual([]);
  expect(Object.keys(pages)).toHaveLength(189);
  // The page and its style have a part of the first limit. It is told, and fails nothing.
  const over = Object.values(pages).filter(({ desk }) => desk.words > 8_000).length;
  expect(wordy).toMatch(new RegExp(`^page and style: \\d+ bytes at most \\(/[^)]*\\), and ${over} of 189 pages over the 8000 of the feature document$`));
  for (const { desk } of Object.values(pages)) expect(desk.painted).toBe(desk.words + desk.picture);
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
  /** What the check says of the container's page with this added to the style. */
  function styled(css: string) {
    const path = join(copy, "_astro", readdirSync(join(copy, "_astro")).find((name) => name.endsWith(".css"))!), was = readFileSync(path, "utf8");
    // The rule this build has for it, if it has one, is not the one in question.
    writeFileSync(path, was.replace(/html:not\(\.rig-failed\) \.still-small\s*\{\s*display:\s*none;?\s*\}/, "") + css);
    const { pages, failures } = checkWeight(copy);
    writeFileSync(path, was);
    return { bytes: pages["/parts/new-cabin/"].desk.usable, failures: failures.join("\n") };
  }
  try {
    const HIDE = "html:not(.rig-failed) .still-small{display:none}";
    /** The desk as rig.css has it, with other rules before the one in question. */
    const real = `@media (scripting:enabled) and (min-width:700.02px) and (not ((orientation:landscape) and (max-height:500px))){@font-face{font-family:Syne;font-weight:800;src:local("Syne")}:root{--x:40px}@media (width>=1280px){.rig-site{--x:56px}}.stop-plate{display:block}${HIDE}}`;
    const held = styled(real);
    expect(held.failures).toBe("");
    expect(held.bytes).toBeLessThan(500_000);
    for (const [which, css] of Object.entries({
      "only in a wide window": `@media (scripting:enabled) and (min-width:1280px){${HIDE}}`,
      "only in an upright window": `@media (scripting:enabled) and (width>700px) and (orientation:portrait){${HIDE}}`,
      "only with script off": `@media (scripting:none){${HIDE}}`,
      "only in the plate the script makes": real.replace("html:not(.rig-failed) .still", ".panel .still"),
      "but shown again in a wide one": `${real}@media (min-width:1800px){.words .still-small{display:block}}`,
      "by a query that is not known": `@media (scripting:enabled) and (hover:hover){${HIDE}}`,
      "not at all": "",
    }))
      expect(styled(css).failures, `the steps' pictures are hidden ${which}`).toMatch(/\/parts\/new-cabin\/ has \d+ bytes of everything before the Rig can be used, over 1000000/);
    heavier("_astro", /\.css$/, 20_000, /bytes of page, style and picture, over 150000/);
    heavier("frames", /^container-step-11\.desk.*webp$/, 9_000, /^(?=[\s\S]*over 150000)[\s\S]*container-step-11\.desk\S+ is \d+ bytes, over 142000/);
    heavier("_astro", /\.woff2$/, 45_000, /bytes of fonts, over 55000/);
    heavier("_astro", /^live\..*\.js$/, 300_000, /bytes of script, over 450000/);
    heavier("", /^rig\..*\.json$/, 900_000, /bytes of everything before the Rig can be used, over 1000000/);
    expect(checkWeight(copy).failures).toEqual(failures);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
