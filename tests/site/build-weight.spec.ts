// The build's check on the weights fails over each of its limits. It is given
// copies of the built site with one file made heavier, and the site itself passes.
import { expect } from "@playwright/test";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkWeight } from "../../scripts/check-weight.mjs";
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

test("the steps' pictures count unless the built style is one that is known to hide them on every desk", () => withCopy((copy) => {
  // The one page that has them, or each style would be tried on all of them.
  for (const page of readdirSync(copy, { recursive: true, encoding: "utf8" })) if (/(^|\/)index\.html$/.test(page) && page !== "parts/new-cabin/index.html") rmSync(join(copy, page));
  const path = join(copy, "_astro", readdirSync(join(copy, "_astro")).find((name) => name.endsWith(".css"))!), was = readFileSync(path, "utf8");
  const HIDE = "html:not(.rig-failed) .still-small{display:none}";
  // The rule this build has for it, if it has one, is not the one in question.
  const without = was.replace(/html:not\(\.rig-failed\) \.still-small\s*\{\s*display:\s*none;?\s*\}/, "");
  /** What the build says is wrong with the container's page, with this style too. */
  function wrong(css: string) {
    writeFileSync(path, without + css);
    return checkWeight(copy).failures.filter((line) => line.startsWith("/parts/new-cabin/ "));
  }
  /** The desk as the build writes it, with other rules before the one in question. */
  const DESK = "@media(scripting:enabled)and (min-width:700.02px)and (not ((orientation:landscape)and (max-height:500px)))";
  const desk = (rule: string, query = DESK) => `${query}{@font-face{font-family:Syne;font-weight:800;src:local("Syne")}:root{--x:40px}@media (width>=1280px){.rig-site{--x:56px}}.stop-plate{display:block}${rule}}`;
  const real = desk(HIDE);
  for (const [which, css] of Object.entries({
    "by the desk's rule": real,
    "by the desk's rule, and others are of other things": `${real}.still picture{display:block}.rig-site .panel>div{display:flow-root}.step-link::after{display:block;content:"}"}`,
  })) expect(wrong(css), `they are hidden ${which}`).toEqual([]);
  for (const [which, css] of Object.entries({
    "not hidden at all": "",
    "hidden by the rule with another beside it": desk(HIDE.replace("{", ",.x{")),
    "hidden by the rule inside another query": `@media print{${real}}`,
    "shown again on a phone alone, which is not worked out": `${real}@media (max-width:700px){.still-small{display:block}}`,
    "shown again by a query that is no screen's": `${real}@media not screen and (max-width:700px){.still-small{display:block!important}}`,
    "shown again in a square window, which is upright": `${real}@media (width=1024px) and (height=1024px) and (orientation:portrait){.still-small{display:block!important}}`,
    "shown again step by step": `${real}${Array.from({ length: 10 }, (_, n) => `#step-${n + 2} > div > .still-small`).join()}{display:block!important}`,
    "shown again by a name in escapes": `${real}.still-sm\\61 ll{display:block!important}`,
    "shown again by a word in escapes": `${real}.still-small{d\\69splay:block!important}`,
    "shown again after a comment in quotes": `${real}.x{content:"/*"}.still-small{display:block!important}.x{content:"*/"}`,
    "shown again by a universal selector": `${real}.words *{display:block!important}`,
    "shown again by where they stand": `${real}.x>:nth-child(3){display:block!important}`,
    "shown again in a scope": `${real}@scope (.still-small){:scope{display:block!important}}`,
    "shown again by a file that is not read": `@import "x.css";${real}`,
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
    "shown again by what a scope says itself": `${real}@scope (.still-small){display:block!important}`,
  })) expect(wrong(css).join(), `they are ${which}`).toContain("before the Rig can be used, over 1000000");
  // The two of the container's own that display something near them, and what an
  // edit could make of each: that is another rule, and nobody has looked at it.
  for (const [rule, ...edits] of [
    [".rig-site .plate:has(>.step-list)", ".rig-site .plate:has(.step-list)", ".rig-site .plate:has(>.step-list) div", ".rig-site .plate:has(>.step-list)>*", ".plate:has(>.step-list)", ".rig-site :has(>.step-list)"],
    ["html:not(.rig-failed) .rig-site .play-steps[hidden]", "html:not(.rig-failed) .rig-site .play-steps[hidden]~*", "html:not(.rig-failed) .rig-site [hidden]", "html:not(.rig-failed) .rig-site .play-steps", "html .rig-site .play-steps[hidden]"],
  ]) {
    expect(wrong(`${real}${rule}{display:flex}`), `${rule} is known`).toEqual([]);
    for (const edit of edits) expect(wrong(`${real}${edit}{display:flex}`).join(), `${edit} is not`).toContain("over 1000000");
  }
  // Next to the rule, and not it. Each but the last few is a style that some desk
  // reads otherwise. Those are the same, and are refused since nobody has said so.
  for (const near of [
    "html:not(.rig-failed).still-small", "html:not(.rig-failed)>.still-small", "html:not(.rig-failed)+.still-small", "html:not(.rig-failed)~.still-small", "html:not(.rig-failed),.still-small",
    "html :not(.rig-failed) .still-small", "html:not(.rig-failed)/**/.still-small", "html:not(.rig-failed) . still-small", "html:not (.rig-failed) .still-small", "html:not( .rig-failed .still-small)",
    "html:not(.rig-failed) .still-small.panel", "html:not(.rig-failed) .panel .still-small", "html.rig-staged:not(.rig-failed) .still-small", "html:not(.rig-failed) .still .still-small", "html.rig-failed .still-small",
    "html:not(.rig-staged) .still-small", "html:is(.rig-failed) .still-small", "html:has(.rig-failed) .still-small", "html:where(.rig-failed) .still-small", "html:not(rig-failed) .still-small", "html:not(#rig-failed) .still-small",
    "html:not(.rig-failed) .still-small:hover", "html:not(.rig-failed) .still-small:empty", "html:not(.rig-failed) .still-small::before", "html:not(.rig-failed) .still-smal", "html:not(.rig-failed) still-small", "html:not(.rig-failed) #still-small",
    "html:not(.rig-failed) .Still-small", "body:not(.rig-failed) .still-small", "x;html:not(.rig-failed) .still-small", "html:not(.rig-failed) .still-small .still-small",
    "html .still-small", ".still-small", "html:not(.rig-failed)  .still-small", "html:not(.rig-failed)\n.still-small",
  ]) expect(wrong(desk(`${near}{display:none}`)).join(), `the selector is ${near}`).toContain("over 1000000");
  for (const body of ["display:block", "display:", "display:none x", "visibility:hidden", "display:none;display:block", "display:/**/none", "--display:none", "content-visibility:hidden"])
    expect(wrong(desk(`html:not(.rig-failed) .still-small{${body}}`)).join(), `the rule says ${body}`).toContain("over 1000000");
  for (const query of [
    DESK.replace(")and (min", ")and(min"), DESK.replace("(not (", "(not("), DESK.replace("(not (", "((").replace("@media(", "@media not ("), DESK.replace("700.02", "1280"), DESK.replace("px)and (not", "em)and (not"),
    DESK.replace("enabled", "none"), DESK.replace("landscape", "portrait"), DESK.replace("max-height", "min-height"), DESK.replace("min-width", "max-width"), DESK.replace("@media(", "@media print and ("), DESK.replace("@media(", "@supports("),
    DESK.replace("@media", "@media/**/"), DESK.replaceAll(")and", ") and"),
  ]) expect(wrong(desk(HIDE, query)).join(), `the query is ${query}`).toContain("over 1000000");
}));
