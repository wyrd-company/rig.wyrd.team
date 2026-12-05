// Question 6: the links out. The site is public, and the notes and plates cite
// six repositories nobody has yet said may be linked. As
// docs/technical-designs/content-and-pages.yml, `links-out`, gives it, an
// address outside the site is shown as a link only where it is under a source
// `src/content/rig/links.yml` marks public, and otherwise as its text, with
// the address nowhere in the page.
//
// Two builds with `scripts/build.mjs --links`, neither touching the
// checkout's own list: one with every source listed and none public (what
// ships until the operator marks one), and one with only Skills public. Then
// the checks are asked to refuse a dist that holds an address they must not.
// Node only; runs once, in the phone project. Nothing asks the network.
import { test, expect } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { UNNAMED, addressesIn, applyLinks, bare, isOutside, isUnder, linkProblems, looselyUnder, mayLink, readLinks, sourceOf, type Source } from "../../src/rig/links.ts";

const root = process.cwd();
const work = join(root, "node_modules/.rigsite/links-out");
const FOUNDATION = join(root, "docs/foundation");
const notes = readdirSync(FOUNDATION).filter((f) => f.endsWith(".md")).sort();
const markdown = new Map(notes.map((n) => [n.replace(/\.md$/, "").toLowerCase(), readFileSync(join(FOUNDATION, n), "utf8")]));
const parts = yaml.load(readFileSync(join(root, "src/content/rig/parts.yml"), "utf8")) as Record<string, { source_repo: string[] }>;

// The sources, as the checked-in file lists them, and each of the two lists.
const listed = readLinks(join(root, "src/content/rig/links.yml"));
const raw = yaml.load(readFileSync(join(root, "src/content/rig/links.yml"), "utf8")) as Record<string, Record<string, unknown>>;
const listWith = (publicSlugs: string[]) =>
  yaml.dump(Object.fromEntries(Object.entries(raw).map(([slug, s]) => [slug, publicSlugs.includes(slug) ? { ...s, public: true, confirmed: { who: "a-fixture-not-the-operator", when: "2026-01-01" } } : { ...s, public: false, confirmed: null }])));
const NONE = join(work, "none-public.yml");
const SKILLS = join(work, "skills-public.yml");
const distNone = join(work, "dist-none");
const distSkills = join(work, "dist-skills");
// Every source listed but Workflows, which the notes cite six times: an unlisted source.
const UNLISTED = join(work, "workflows-unlisted.yml");
const distUnlisted = join(work, "dist-unlisted");

/** Every file under a directory, relative. */
const walk = (dir: string) => (readdirSync(dir, { recursive: true }) as string[]).filter((f) => statSync(join(dir, f)).isFile());
const textOf = (dist: string, f: string) => readFileSync(join(dist, f), "utf8").toLowerCase();
const htmlFiles = (dist: string) => walk(dist).filter((f) => f.endsWith(".html"));
const checkDist = (dist: string, links: string) => spawnSync("node", [join(root, "scripts/check-dist.mjs"), dist, "--links", links], { encoding: "utf8" });

/** The six repositories as the notes give them, owner and name, and nothing
 * the lists say: what a search of the built site is made with. */
const REPOSITORIES = [...new Set(addressesIn([...markdown.values()].join("\n")).map((a) => /^https:\/\/github\.com\/[^/]+\/[^/]+/i.exec(a)![0].toLowerCase()))];
/** The outside addresses of one source's notes' links, as each note has them. */
const linksOf = (prefix: string) => [...markdown.values()].flatMap((m) => addressesIn(m)).filter((a) => looselyUnder(a, prefix));
/** A page's visible words: tags removed, entities decoded, whitespace folded. */
const wordsOf = (html: string) =>
  html.replace(/<[^>]*>/g, "").replace(/&(amp|lt|gt|quot|#39|#x27|#x26);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", "#x26": "&" })[e as string]!).replace(/\s+/g, " ");
// The page's quotes and dashes are typographic; the Markdown's are not.
const fold = (s: string) => s.replace(/[`*\\]/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/\s+/g, " ");
/** [text](address) in a note: the text and the address. */
const markdownLinks = (m: string) => [...m.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)].map((x) => ({ text: fold(x[1]), address: x[2] }));
/** The page of each plate: a part's own, from its heading's id, or its landing's. */
const places = yaml.load(readFileSync(join(root, "src/content/rig/places.yml"), "utf8")) as Record<string, { kind: string; part?: string }>;
const plateIndex = (dist: string) => {
  const index = new Map<string, string>();
  for (const [slug, place] of Object.entries(places)) if (place.kind === "landing") index.set(place.part!, `landings/${slug}/index.html`);
  for (const f of htmlFiles(dist)) {
    const m = /id="part-([a-z0-9-]+)-heading"/.exec(readFileSync(join(dist, f), "utf8"));
    if (m) index.set(m[1], f);
  }
  return index;
};

test.describe.configure({ mode: "serial" });

test.beforeAll(() => {
  test.setTimeout(400_000);
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  writeFileSync(NONE, listWith([]));
  writeFileSync(SKILLS, listWith(["skills"]));
  writeFileSync(UNLISTED, yaml.dump(Object.fromEntries(Object.entries(yaml.load(listWith([])) as Record<string, unknown>).filter(([slug]) => slug !== "workflows"))));
  for (const [links, out] of [[NONE, distNone], [SKILLS, distSkills], [UNLISTED, distUnlisted]]) {
    const run = spawnSync("node", [join(root, "scripts/build.mjs"), "--allow-unresolved", "--links", links, "--out", out], { encoding: "utf8" });
    expect(run.status, run.stderr.slice(-2000)).toBe(0);
  }
});
test.afterAll(() => rmSync(work, { recursive: true, force: true }));

test("the list names the six repositories the notes cite and the plates' source rows name", () => {
  expect(REPOSITORIES.length).toBe(6);
  for (const r of REPOSITORIES) expect(sourceOf(listed, r), `${r} is not in links.yml`).not.toBeNull();
  const rowNames = new Set(Object.values(parts).flatMap((p) => p.source_repo.map((r) => r.split(" · ")[0])));
  // Homelab is a row's name only: its repository is not public, so it has no address to list.
  rowNames.delete("Homelab");
  for (const name of rowNames) expect(listed.map((s) => s.name), `${name} is not in links.yml`).toContain(name);
  expect(addressesIn([...markdown.values()].join("\n")).length).toBe(223);
});

test("with no source marked public, no built file holds a repository's address, and the notes read whole", () => {
  for (const f of walk(distNone)) {
    if (!/\.(html|json|xml|txt|svg|js|css)$|_headers$/.test(f)) continue;
    const text = textOf(distNone, f);
    for (const r of REPOSITORIES) expect(text, `${f} holds ${r}`).not.toContain(bare(r));
  }
  // No link in any page leaves the site.
  for (const f of htmlFiles(distNone)) expect(readFileSync(join(distNone, f), "utf8"), f).not.toMatch(/\s(?:href|src)="(?:https?:)?\/\//);
  // Every one of the 223 links is its words: the text of each is in its note's page.
  let checked = 0;
  for (const [id, md] of markdown) {
    const page = fold(wordsOf(readFileSync(join(distNone, id === "readme" ? "notes/index.html" : `notes/${id}/index.html`), "utf8")));
    for (const l of markdownLinks(md)) {
      expect(page, `${id}: "${l.text}"`).toContain(l.text);
      checked += 1;
    }
  }
  expect(checked).toBe(223);
  // The plates keep their repository's name and revision, as words.
  const index = plateIndex(distNone);
  expect(index.size).toBe(173);
  for (const [slug, p] of Object.entries(parts)) {
    const html = readFileSync(join(distNone, index.get(slug)!), "utf8");
    for (const r of p.source_repo) expect(html, `${slug}: ${r}`).toContain(`<li>${r}</li>`);
  }
  // The checks agree.
  const run = checkDist(distNone, NONE);
  expect(run.status, run.stderr).toBe(0);
  expect(run.stdout).toContain("0 links out shown, 0 of 6 sources public, 0 non-public addresses held");
});

test("with one source marked public, its links are links, and no other source's address is in any page", () => {
  const skills = listed.find((s) => s.slug === "skills")!;
  const others = listed.filter((s) => s.slug !== "skills");
  // Each of the notes' addresses under Skills is a link, one for one.
  const wanted = linksOf(skills.prefix).length;
  expect(wanted).toBe(45);
  let anchors = 0;
  for (const [id, md] of markdown) {
    const html = readFileSync(join(distSkills, id === "readme" ? "notes/index.html" : `notes/${id}/index.html`), "utf8");
    const mine = markdownLinks(md).filter((l) => isUnder(l.address, skills.prefix));
    for (const l of mine) expect(html, `${id}: ${l.address}`).toContain(`href="${l.address}"`);
    anchors += [...html.matchAll(/<a [^>]*href="(https?:[^"]*)"/g)].length;
    // Every outside link in the page is one of Skills'.
    for (const m of html.matchAll(/<a [^>]*href="(https?:[^"]*)"/g)) expect(isUnder(m[1], skills.prefix), `${id}: ${m[1]}`).toBe(true);
  }
  expect(anchors).toBe(wanted);
  // The others are words, in every file.
  for (const f of walk(distSkills)) {
    if (!/\.(html|json|xml|txt|svg|js|css)$|_headers$/.test(f)) continue;
    const text = textOf(distSkills, f);
    for (const s of others) expect(text, `${f} holds ${s.name}`).not.toContain(bare(s.prefix));
  }
  // The plates' source rows: Skills' is a link, the rest are not, and all keep their words.
  const index = plateIndex(distSkills);
  let rows = 0;
  for (const [slug, p] of Object.entries(parts)) {
    const html = readFileSync(join(distSkills, index.get(slug)!), "utf8");
    for (const r of p.source_repo) {
      const link = r.startsWith("Skills · ");
      expect(html, `${slug}: ${r}`).toContain(link ? `<li><a href="${skills.prefix}">${r}</a></li>` : `<li>${r}</li>`);
      if (link) rows += 1;
    }
  }
  expect(rows).toBe(28);
  // The build's own check passed with this list; with the shipped default (or any list that does not mark Skills) it must refuse the same dist.
  const refused = checkDist(distSkills, NONE);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toMatch(/holds \d+ addresses under Skills, which links\.yml does not mark public/);
  expect(refused.stderr).toMatch(/notes\/skills\/ links outside the site to Skills, which links\.yml does not mark public \(\d+ links\)/);
  expect(refused.stderr).not.toMatch(/Homelab|Workspace dotfiles|Workflows/);
});

test("check-dist refuses an address left in a comment, a link, a script or a source the list does not name", () => {
  const copy = join(work, "dist-tampered");
  const failures = (edit: (page: string) => string, links = NONE) => {
    rmSync(copy, { recursive: true, force: true });
    cpSync(distNone, copy, { recursive: true });
    const page = join(copy, "parts/nats/index.html");
    writeFileSync(page, edit(readFileSync(page, "utf8")));
    const run = checkDist(copy, links);
    expect(run.status).toBe(1);
    return run.stderr;
  };
  expect(failures((p) => p.replace("</body>", "<!-- https://github.com/wyrd-company/workflows/blob/abc/x.yml --></body>"))).toContain("parts/nats/index.html holds 1 address under Workflows, which links.yml does not mark public");
  expect(failures((p) => p.replace("</body>", '<a href="https://github.com/wyrd-company/devcontainers">h</a></body>'))).toContain("links outside the site to Dev Containers, which links.yml does not mark public");
  expect(failures((p) => p.replace("</body>", '<script>var u="HTTP://WWW.GitHub.com/wyrd-company/skills";</script></body>'))).toContain("holds 1 address under Skills");
  expect(failures((p) => p.replace("</body>", '<a href="https://example.org/a">x</a></body>'))).toContain("links outside the site to a source links.yml does not list (on example.org)");
  // A source the notes cite and the list does not name is found as text, with no link.
  const withoutWorkflows = join(work, "without-workflows.yml");
  const rest = { ...raw };
  delete rest.workflows;
  writeFileSync(withoutWorkflows, yaml.dump(rest));
  expect(failures((p) => p.replace("</body>", "<p>github.com/wyrd-company/workflows/blob/abc</p></body>"), withoutWorkflows)).toContain("a source links.yml does not list (on github.com)");
  // With the tampering undone, the same list passes: the dist holds none of the notes' addresses.
  rmSync(copy, { recursive: true, force: true });
  cpSync(distNone, copy, { recursive: true });
  expect(checkDist(copy, withoutWorkflows).status).toBe(0);
  rmSync(copy, { recursive: true, force: true });
});

test("check-rig lists the outside addresses by source with a count, names a source the list lacks, and fails on a docs address that is not public", () => {
  const run = spawnSync("node", [join(root, "scripts/check-rig.mjs"), "--links", NONE], { encoding: "utf8" });
  expect(run.status, run.stderr).toBe(0);
  expect(run.stdout).toContain("223 addresses outside the site in the notes, 0 of 6 listed sources marked public");
  for (const [name, count] of [["Workspace dotfiles", 77], ["Skills", 45], ["Workspace template", 43], ["Dev Containers", 29], ["Workspace Ansible", 23], ["Workflows", 6]] as const)
    expect(run.stdout).toContain(`${name}: ${count} (`);
  // A list that lacks Workflows: its six addresses are named, and not failed, since they are shown as text.
  const lacking = join(work, "check-rig-lacking.yml");
  const rest = { ...raw };
  delete rest.workflows;
  writeFileSync(lacking, yaml.dump(rest));
  const named = spawnSync("node", [join(root, "scripts/check-rig.mjs"), "--links", lacking], { encoding: "utf8" });
  expect(named.status).toBe(0);
  expect(named.stdout).toContain("wyrd-company/workflows: 6 (5 distinct), NOT IN links.yml: shown as text");
  expect(named.stdout).toContain("Workflows: 6 plate source rows, NOT IN links.yml: shown as text");
  // A list that does not parse, or marks a source public with nobody's name on it.
  const unconfirmed = join(work, "unconfirmed.yml");
  writeFileSync(unconfirmed, yaml.dump({ ...raw, skills: { ...raw.skills, public: true, confirmed: null } }));
  const refused = spawnSync("node", [join(root, "scripts/check-rig.mjs"), "--links", unconfirmed], { encoding: "utf8" });
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain("says who confirmed it, and when");
  // The rule itself: a docs address is fine under a public source and fails under any other.
  const none: Source[] = readLinks(NONE);
  const skills: Source[] = readLinks(SKILLS);
  const docs = { "a-part": { docs: "https://github.com/wyrd-company/skills/blob/main/README.md" }, "plain": {} };
  expect(linkProblems(none, docs)).toEqual(["a-part's docs address is under Skills, which links.yml does not mark public"]);
  expect(linkProblems(skills, docs)).toEqual([]);
  expect(linkProblems(skills, { x: { docs: "https://example.org/docs" } })).toEqual(["x's docs address is not under a source links.yml lists"]);
});

test("an address is under a source only on the same origin and at a whole path segment, and a near miss is not", () => {
  const p = "https://github.com/wyrd-company/skills";
  const under = [`${p}`, `${p}/`, `${p}/blob/main/a.md#L1`, `${p}?tab=readme`, `${p}/%2e/x`];
  for (const a of under) expect(isUnder(a, p), a).toBe(true);
  const near = [
    "https://github.com/wyrd-company/skills-extra", // a longer repository name
    "https://github.com/wyrd-company/skills-extra/blob/main/a.md",
    "https://github.com/wyrd-company/skills.git", // a different name
    "https://github.com/wyrd-company/skill",
    "https://github.com/wyrd-company/Skills", // the path is compared exactly
    "https://github.com/wyrd-company",
    "https://github.com/other/skills",
    "https://github.com/other/wyrd-company/skills",
    "https://github.com.example.org/wyrd-company/skills", // a different host that holds the listed one
    "https://notgithub.com/wyrd-company/skills",
    "https://www.github.com/wyrd-company/skills",
    "https://example.org/github.com/wyrd-company/skills",
    "https://github.com@example.org/wyrd-company/skills", // the host is after the @
    "https://wyrd-company@github.com/wyrd-company/skills",
    "https://github.com:8443/wyrd-company/skills",
    "http://github.com/wyrd-company/skills",
    `${p}/../homelab`, // resolves to another repository
    `${p}/%2e%2e/homelab`,
    `${p}/..%2f..%2fhomelab`.replace("%2f", "/"),
    "https://github.com/wyrd-company/%73kills",
    "https://github.com/wyrd-company\\skills-extra",
    "//github.com/wyrd-company/skills",
    "javascript:alert(1)",
    "",
  ];
  for (const a of near) expect(isUnder(a, p), a).toBe(false);
  // The same through the rule that decides a link: only a public source's address may be shown.
  const skills = readLinks(SKILLS), none = readLinks(NONE);
  for (const a of under) {
    expect(mayLink(skills, a), a).toBe(true);
    expect(mayLink(none, a), a).toBe(false);
  }
  for (const a of near) expect(mayLink(skills, a), a).toBe(false);
  // A near miss is still named as the source it resembles, loosely, so a page holding one is reported by name.
  expect(looselyUnder("HTTP://www.GitHub.com/Wyrd-Company/Skills?x=1", p)).toBe(true);
  expect(looselyUnder(`${p}-extra`, p)).toBe(false);
  // What is outside the site.
  for (const h of ["https://a.example/", "HTTP://a.example", "//a.example/x", "\\/a.example", "/\\a.example", "mailto:a@a.example", "javascript:x", " \thttps://a.example"]) expect(isOutside(h), h).toBe(true);
  for (const h of ["/notes/", "#top", "../x/", "notes/x/#y", ""]) expect(isOutside(h), h).toBe(false);
});

test("a link that may not be shown is its words, and words that are themselves the address are replaced by the source's name", () => {
  const p = "https://github.com/wyrd-company/skills";
  const skills = readLinks(SKILLS);
  const html = `<p><a href="${p}/blob/a" title="t">one <code>x</code></a>, <a href="https://github.com/wyrd-company/workflows">two</a>, <a href="/notes/">three</a>, <a href="#four">four</a></p>`;
  expect(applyLinks(html, skills)).toEqual({
    html: `<p><a href="${p}/blob/a" title="t">one <code>x</code></a>, two, <a href="/notes/">three</a>, <a href="#four">four</a></p>`,
    shown: 1,
    text: 1,
    relabelled: 0,
  });
  expect(applyLinks(html, readLinks(NONE))).toEqual({ html: `<p>one <code>x</code>, two, <a href="/notes/">three</a>, <a href="#four">four</a></p>`, shown: 0, text: 2, relabelled: 0 });
  // A near miss of a public source is withheld like any other.
  expect(applyLinks(`<a href="${p}-extra/blob/a">see</a> <a href="${p}/../homelab">see</a>`, skills)).toEqual({ html: "see see", shown: 0, text: 2, relabelled: 0 });
  // A label that is the address: the whole label goes, whatever markup is in it, and the source's name stands in.
  const labelled = [
    `<a href="${p}/blob/main/a.md">${p}/blob/main/a.md</a>`,
    `<a href="${p}/blob/main/a.md"><code>${p}/blob/main/a.md</code></a>`,
    `<a href="${p}/blob/main/a.md">github.com/wyrd-company/skills</a>`,
    `<a href="${p}/blob/main/a.md">www.example.org/x</a>`,
    `<a href="${p}/blob/main/a.md">see github.com</a>`,
    `<a href="${p}/blob/main/a.md">GITHUB.COM/wyrd-company/skills/blob/main/a.md</a>`,
    `<a href="${p}/blob/main/a.md">https&#x3A;//github.com/x</a>`.replace("&#x3A;", ":"),
  ];
  for (const l of labelled) {
    const out = applyLinks(`<p>${l}</p>`, readLinks(NONE));
    expect(out, l).toEqual({ html: "<p>Skills</p>", shown: 0, text: 1, relabelled: 1 });
  }
  // An unlisted source gets words that name nothing.
  const unlisted = applyLinks(`<p><a href="https://github.com/new-owner/new-repo/blob/x">https://github.com/new-owner/new-repo/blob/x</a></p>`, readLinks(NONE));
  expect(unlisted.html).toBe(`<p>${UNNAMED}</p>`);
  // A label that is not an address keeps its words, even where it names the repository.
  expect(applyLinks(`<a href="${p}/blob/a">Skills catalog</a>`, readLinks(NONE)).html).toBe("Skills catalog");
  // A public source's link keeps its label, address and all, since the link is shown.
  expect(applyLinks(`<a href="${p}/blob/a">${p}/blob/a</a>`, skills).relabelled).toBe(0);
});

test("with a source the list does not name, none of its addresses is in any built file: not in a link, a word, a data file or a header", () => {
  const unlisted = readLinks(UNLISTED);
  expect(unlisted.find((s) => s.slug === "workflows")).toBeUndefined();
  expect(unlisted.length).toBe(5);
  const addresses = linksOf("https://github.com/wyrd-company/workflows");
  expect(addresses.length).toBe(6);
  let files = 0, json = 0;
  for (const f of walk(distUnlisted)) {
    if (!/\.(html|json|xml|txt|svg|js|css|webmanifest|map)$|_headers$/.test(f)) continue;
    files += 1;
    if (f.endsWith(".json")) json += 1;
    const text = readFileSync(join(distUnlisted, f), "utf8").replace(/\\\//g, "/").replace(/&#x2F;|&#47;/gi, "/").toLowerCase();
    expect(text, f).not.toContain("wyrd-company/workflows");
    for (const a of addresses) expect(text, f).not.toContain(bare(a));
    // No address with a scheme outside the site and the two namespaces, in any file.
    for (const m of text.matchAll(/https?:\/\/[^\s"'<>)\\\]]+/g)) expect(m[0], f).toMatch(/^https?:\/\/(rig\.wyrd\.team|www\.w3\.org|www\.sitemaps\.org)\b/);
  }
  expect(json).toBeGreaterThan(0); // the data file and the frames' records were read
  expect(files).toBeGreaterThan(190);
  for (const f of htmlFiles(distUnlisted)) expect(readFileSync(join(distUnlisted, f), "utf8"), f).not.toMatch(/\s(?:href|src|srcset|action|poster|cite|data-[a-z-]+)="\s*(?:[a-z][a-z0-9+.-]*:|\/\/)/i);
  // Its six links are their words, in the notes that cite them.
  let kept = 0;
  for (const [id, md] of markdown) {
    const page = fold(wordsOf(readFileSync(join(distUnlisted, id === "readme" ? "notes/index.html" : `notes/${id}/index.html`), "utf8")));
    for (const l of markdownLinks(md).filter((x) => looselyUnder(x.address, "https://github.com/wyrd-company/workflows"))) {
      expect(page, `${id}: ${l.text}`).toContain(l.text);
      kept += 1;
    }
  }
  expect(kept).toBe(6);
  // Its plates keep the name and revision as words, and its source rows are not links.
  const index = plateIndex(distUnlisted);
  for (const [slug, p] of Object.entries(parts))
    for (const r of p.source_repo.filter((r) => r.startsWith("Workflows · "))) expect(readFileSync(join(distUnlisted, index.get(slug)!), "utf8"), slug).toContain(`<li>${r}</li>`);
  // The build's check passed with this list; the notes' unlisted source is named, not failed, by check-rig.
  expect(checkDist(distUnlisted, UNLISTED).status).toBe(0);
});

test("check-dist refuses a near miss of a public source's address, in a link or in words, and a link to a different repository by a dot segment", () => {
  const copy = join(work, "dist-near");
  const failures = (edit: (page: string) => string) => {
    rmSync(copy, { recursive: true, force: true });
    cpSync(distSkills, copy, { recursive: true });
    const page = join(copy, "parts/nats/index.html");
    writeFileSync(page, edit(readFileSync(page, "utf8")));
    const run = checkDist(copy, SKILLS);
    expect(run.status, run.stdout).toBe(1);
    return run.stderr;
  };
  const skills = "https://github.com/wyrd-company/skills";
  // The dist itself passes with Skills public.
  rmSync(copy, { recursive: true, force: true });
  cpSync(distSkills, copy, { recursive: true });
  expect(checkDist(copy, SKILLS).status).toBe(0);
  expect(failures((p) => p.replace("</body>", `<a href="${skills}-extra/blob/main/a.md">x</a></body>`))).toContain("/parts/nats/ links outside the site to a source links.yml does not list (on github.com)");
  // Read loosely it is Skills' address, and it is refused: strictly it is not under Skills.
  expect(failures((p) => p.replace("</body>", `<a href="${skills}/../homelab">x</a></body>`))).toContain("/parts/nats/ links outside the site to");
  expect(failures((p) => p.replace("</body>", `<a href="https://github.com.example.org/wyrd-company/skills">x</a></body>`))).toContain("links outside the site to a source links.yml does not list (on github.com.example.org)");
  expect(failures((p) => p.replace("</body>", `<p>${skills}-extra/blob/main/a.md</p></body>`))).toContain("holds an address on github.com, which is not under a source links.yml marks public");
  expect(failures((p) => p.replace("</body>", `<p>https://github.com.example.org/wyrd-company/skills</p></body>`))).toContain("holds an address on github.com.example.org, which is not under a source links.yml marks public");
  rmSync(copy, { recursive: true, force: true });
});
