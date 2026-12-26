// The build's check on the weights fails over each of its limits. It is given
// copies of the built site with one file made heavier, and the site itself passes.
import { expect } from "@playwright/test";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkWeight, weigh } from "../../scripts/check-weight.mjs";
import { siteDist, test } from "./helpers.ts";

/** Does something with a copy of the built site, which goes again. */
function withCopy(use: (copy: string) => void) {
  const copy = mkdtempSync(join(tmpdir(), "rig-weight-"));
  try {
    cpSync(siteDist, copy, { recursive: true });
    use(copy);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
}

test("the built site is inside each weight", () => {
  const { pages, failures } = checkWeight(siteDist);
  expect.soft(failures).toEqual([]);
  expect(Object.keys(pages)).toHaveLength(189);
  for (const { desk } of Object.values(pages)) expect(desk.painted).toBe(desk.words + desk.picture);
  // The check's own arithmetic needs each page to have something of everything.
  for (const { desk } of Object.values(pages)) for (const bytes of Object.values(desk)) expect(bytes).toBeGreaterThan(0);
});

test("the check fails over each weight", () => withCopy((copy) => {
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
  // As much as takes the heaviest page over the one limit and none over the other.
  const { words } = checkWeight(copy).most;
  heavier("_astro", /\.css$/, 12_100 - words.bytes, /^(?![\s\S]*over 150000)[\s\S]*bytes of page and style, over 12000/);
  heavier("_astro", /\.css$/, 20_000, /bytes of page, style and picture, over 150000/);
  heavier("frames", /^container-step-11\.desk.*webp$/, 9_000, /^(?=[\s\S]*over 150000)[\s\S]*container-step-11\.desk\S+ is \d+ bytes, over 140000/);
  heavier("_astro", /\.woff2$/, 45_000, /bytes of fonts, over 55000/);
  heavier("_astro", /^live\..*\.js$/, 300_000, /bytes of script, over 450000/);
  heavier("", /^rig\..*\.json$/, 900_000, /bytes of everything before the Rig can be used, over 1000000/);
}));

test("the steps' pictures count unless the built style is proved to hide them on every desk", () => withCopy((copy) => {
  const path = join(copy, "_astro", readdirSync(join(copy, "_astro")).find((name) => name.endsWith(".css"))!), was = readFileSync(path, "utf8");
  const HIDE = "html:not(.rig-failed) .still-small{display:none}";
  // The rule this build has for it, if it has one, is not the one in question.
  const without = was.replace(/html:not\(\.rig-failed\) \.still-small\s*\{\s*display:\s*none;?\s*\}/, "");
  /** What the container's page has before the Rig can be used, with this style too. */
  function used(css: string) {
    writeFileSync(path, without + css);
    return weigh(copy)["/parts/new-cabin/"].desk.usable;
  }
  /** The desk as rig.css has it, with other rules before the one in question. */
  const desk = (rule: string) => `@media (scripting:enabled) and (min-width:700.02px) and (not ((orientation:landscape) and (max-height:500px))){@font-face{font-family:Syne;font-weight:800;src:local("Syne")}:root{--x:40px}@media (width>=1280px){.rig-site{--x:56px}}.stop-plate{display:block}${rule}}`;
  const real = desk(HIDE);
  for (const [which, css] of Object.entries({
    "by the desk's rule": real,
    "by the desk's rule, and a phone shows them": `${real}@media (max-width:700px){.still-small{display:block}}`,
    "by the desk's rule, and others are of other things": `${real}.still picture{display:block}.panel>div{display:flow-root}.steps .step-link::after{display:block;content:"}"}`,
  })) expect(used(css), `they are hidden ${which}`).toBeLessThan(600_000);
  for (const [which, css] of Object.entries({
    "not hidden at all": "",
    "hidden in a wide window alone": `@media (scripting:enabled) and (min-width:1280px){${HIDE}}`,
    "hidden in an upright window alone": `@media (scripting:enabled) and (width>700px) and (orientation:portrait){${HIDE}}`,
    "hidden with script off alone": `@media (scripting:none){${HIDE}}`,
    "hidden by a query that is not known": `@media (scripting:enabled) and (hover:hover){${HIDE}}`,
    "hidden in the plate the script makes": desk(".panel .still-small{display:none}"),
    "shown again in a wide window": `${real}@media (min-width:1800px){.words .still-small{display:block}}`,
    "shown again by a rule in another": `${real}@media (min-width:900px){.rig-site{& .still-small{display:block!important}}}`,
    "shown again by a rule in another, with no mark for it": `${real}.rig-site{color:red;.step-list{.still-small{display:block}}}`,
    "shown again by another class of theirs": `${real}.still{display:grid}`,
    "shown again by their attribute": `${real}[data-still]{display:block!important}`,
    "shown again by their tag": `${real}.steps div{display:block!important}`,
    "shown again among others": `${real}:is(.note,.steps .still-small){display:block}`,
    "shown again by all": `${real}.still-small{all:revert}`,
    "shown again in a layer": `${real}@layer late{.still-small{display:block}}`,
    "shown again by an animation": `${real}@keyframes come{to{display:block}}`,
  })) expect(used(css), `they are ${which}`).toBeGreaterThan(1_000_000);
}));
