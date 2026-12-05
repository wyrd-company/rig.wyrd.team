// The rule for the links out of the site, as
// docs/technical-designs/content-and-pages.yml, `links-out`, gives it.
//
// The site is public, and some of what the notes and plates cite may not be.
// `src/content/rig/links.yml` lists by hand the sources (a repository, a
// documentation host) that may be linked, each with its address prefix,
// whether it is public, and who confirmed that and when. An address outside
// the site is shown as a link only where it falls under a source the file
// marks public. Any other, including a source the file does not list, is
// shown as its text alone, with the address nowhere in the page.
//
// Plain TypeScript with no `astro:` imports, so the notes' loader, the plate
// template and the two checks all read the file the same way. Nothing here
// asks the network anything.

import { readFileSync } from "node:fs";
import { z } from "astro/zod";
import yaml from "js-yaml";

export const LINKS_FILE = "src/content/rig/links.yml";

/** One source. `public` is the operator's to set, and only with `confirmed`. */
export const sourceSchema = z
  .object({
    name: z.string().min(1),
    prefix: z.string().regex(/^https?:\/\/[^\s/?#]+(\/[^\s?#]*[^\s/?#])?$/, "an address with no query, no fragment and no trailing slash"),
    public: z.boolean().default(false),
    confirmed: z.object({ who: z.string().min(1), when: z.iso.date() }).nullable().default(null),
  })
  .refine((s) => !s.public || s.confirmed !== null, "a source marked public says who confirmed it, and when");
export const linksSchema = z.record(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/), sourceSchema);

export type Source = z.infer<typeof sourceSchema> & { slug: string };

/** Reads and validates the list. Fails, naming the file, if it is malformed. */
export function readLinks(path: string = LINKS_FILE): Source[] {
  const parsed = linksSchema.safeParse(yaml.load(readFileSync(path, "utf8")));
  if (!parsed.success) throw new Error(`${path}: ${parsed.error.issues.map((i) => `${i.path.join(".") || "(file)"}: ${i.message}`).join("; ")}`);
  const sources = Object.entries(parsed.data).map(([slug, s]) => ({ slug, ...s }));
  const seen = new Map<string, string>();
  for (const s of sources) {
    for (const [other, p] of seen) {
      if (looselyUnder(s.prefix, p) || looselyUnder(p, s.prefix)) throw new Error(`${path}: ${s.slug} and ${other} overlap`);
    }
    seen.set(s.slug, s.prefix);
  }
  return sources;
}

/** An address without its scheme or a leading `www.`, in lower case: the form
 * in which addresses are compared. Lower case can only make a match more
 * likely, which is the safe side of a rule whose default is to show nothing. */
export const bare = (address: string) =>
  address.trim().replace(/&amp;/g, "&").replace(/^(?:[a-z][a-z0-9+.-]*:)?\/\/(?:www\.)?/i, "").toLowerCase();

/** An address as the browser would read it: its parts, or null where it is
 * not a plain http or https address without a user name or password.
 * Tabs and line breaks inside an address are dropped, as a browser drops
 * them; dot segments (`/../`, and `%2e` in their place) are resolved. */
function parse(address: string) {
  try {
    const u = new URL(address.replace(/&amp;/g, "&").replace(/[\t\n\r]/g, "").trim());
    if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.password) return null;
    return { url: u, origin: u.origin, segments: u.pathname.slice(1).split("/") };
  } catch {
    return null;
  }
}

/** Whether `address` lies under `prefix`: the same scheme, host and port, and
 * the prefix's path segments, whole and exactly, at the start of the
 * address's. So `owner/repo-extra` and `owner/repo.git` are not under
 * `owner/repo`; neither is `github.com.example` under `github.com`, an
 * address whose user name is the host, or `owner/repo/../other`. Anything
 * that does not parse is under nothing. This is the test for showing a
 * link: it errs toward text. */
export function isUnder(address: string, prefix: string) {
  const a = parse(address), p = parse(prefix);
  if (!a || !p || a.origin !== p.origin) return false;
  const want = p.segments.filter((_, i) => !(i === p.segments.length - 1 && p.segments[i] === ""));
  return want.every((segment, i) => a.segments[i] === segment);
}

/** Whether `address` may be a source's, read loosely: scheme, a leading
 * `www.` and case ignored, a longer name at a boundary only. This is for
 * finding what a page must not hold, and for naming what an address belongs
 * to; it errs toward finding more, and is never the test for showing a link. */
export function looselyUnder(address: string, prefix: string) {
  const a = bare(address), p = bare(prefix);
  return a === p || (a.startsWith(p) && "/?#".includes(a[p.length]));
}

/** An address outside the site: with a scheme or `//`, other than a fragment,
 * a path or a relative address. */
export const isOutside = (href: string) => /^(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i.test(href.replace(/[\t\n\r]/g, "").trim());

/** The listed source an address belongs to, read loosely, if any. */
export const sourceOf = (links: Source[], address: string) => links.find((s) => looselyUnder(address, s.prefix)) ?? null;

/** Whether an address may be shown as a link: it is strictly under a source
 * marked public. */
export const mayLink = (links: Source[], address: string) => links.some((s) => s.public && isUnder(address, s.prefix));

/** The listed source with this name, as a plate's source row names it. */
export const sourceNamed = (links: Source[], name: string) => links.find((s) => s.name === name) ?? null;

/** What to call a source the file does not list: its host, and for GitHub
 * its owner and repository. */
export function unlistedName(address: string) {
  const parts = bare(address).split(/[/?#]/);
  return parts[0] === "github.com" ? parts.slice(0, 3).filter(Boolean).join("/") : parts[0];
}

/** The outside addresses in a note's Markdown: links, autolinks and bare
 * addresses alike. */
export function addressesIn(markdown: string) {
  return [...markdown.matchAll(/https?:\/\/[^\s)<>"'\]]+/gi)].map((m) => m[0].replace(/[.,;:]+$/, ""));
}

/** The foundation notes' outside addresses, by source: for each, its
 * name, whether it is public, how many addresses and how many distinct. A
 * source the file does not list is named by `unlistedName` and `listed` is
 * false. `addresses` is the distinct addresses. */
export function bySource(links: Source[], addresses: string[]) {
  const groups = new Map<string, { name: string; listed: boolean; public: boolean; count: number; addresses: Set<string> }>();
  for (const a of addresses) {
    const s = sourceOf(links, a);
    const key = s ? s.slug : `unlisted:${unlistedName(a)}`;
    const g = groups.get(key) ?? { name: s ? s.name : unlistedName(a), listed: !!s, public: s?.public === true, count: 0, addresses: new Set<string>() };
    g.count += 1;
    g.addresses.add(a);
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The problems with the links, as the list of messages `check-rig` fails on:
 * a `docs` address, added by hand to be followed, that is not under a
 * public source. */
export function linkProblems(links: Source[], parts: Record<string, { docs?: string }>) {
  const problems: string[] = [];
  for (const [slug, p] of Object.entries(parts)) {
    if (p.docs !== undefined && !mayLink(links, p.docs)) {
      const s = sourceOf(links, p.docs);
      problems.push(`${slug}'s docs address is ${s ? `under ${s.name}, which links.yml does not mark public` : "not under a source links.yml lists"}`);
    }
  }
  return problems;
}

const ANCHOR = /<a\b([^>]*?)\shref="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/g;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", "#x26": "&", "#x3C": "<", "#x3E": ">" };
/** A label's words: its tags removed and its entities decoded. */
const wordsOf = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&(#?\w+);/g, (whole, e: string) => ENTITIES[e] ?? whole);
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Whether a link's visible label is, or holds, an address: one with a scheme
 * or a `www.`, or the link's own host. Such a label would keep the address
 * the link is withheld to hide. */
export function labelHoldsAddress(label: string, href: string) {
  const text = label.toLowerCase();
  if (/(?:^|[^a-z0-9])(?:[a-z][a-z0-9+.-]*:)?\/\/\S|(?:^|[^a-z0-9])www\.\S/.test(text)) return true;
  const host = parse(href)?.url.hostname.replace(/^www\./, "");
  return !!host && text.includes(host);
}

/** What stands in for a link whose label is itself the withheld address: the
 * name of its source, as `links.yml` gives it, or for a source it does not
 * list, these words. The address is not kept, not even in part. */
export const UNNAMED = "an outside source";

/** Rendered HTML with every outside link that may not be a link replaced by
 * its text: the tag, its address and its other attributes are gone, the words
 * stay. Where the words are themselves an address, they are replaced too, by
 * the source's name (`UNNAMED` for an unlisted source), since the address
 * would otherwise survive as text. Returns the HTML and how many links were
 * shown, how many became their text and how many of those had a label that
 * held an address. */
export function applyLinks(html: string, links: Source[]) {
  let shown = 0, text = 0, relabelled = 0;
  const out = html.replace(ANCHOR, (whole, _before: string, href: string, _after: string, inner: string) => {
    if (!isOutside(href.replace(/&amp;/g, "&"))) return whole;
    if (mayLink(links, href)) {
      shown += 1;
      return whole;
    }
    text += 1;
    if (!labelHoldsAddress(wordsOf(inner), href)) return inner;
    relabelled += 1;
    return escapeHtml(sourceOf(links, href)?.name ?? UNNAMED);
  });
  return { html: out, shown, text, relabelled };
}
