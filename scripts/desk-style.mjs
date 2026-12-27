// Whether the shipped style hides the small pictures beside the container's steps
// on every desk, before any script has run. For check-weight.mjs: a browser asks
// for no lazy picture in an element that is not displayed.
//
// This is an allow-list, and deliberately a conservative one. What a style comes to
// for an element, in every window, is an open question: three rounds of working it
// out each met another form that showed the pictures and passed. So nothing is
// worked out here. The pictures are left out of the sum only where
//
// - the one rule that is to hide them is there, letter for letter as the build
//   writes it; and
// - no other rule that displays anything has in its selector a name, a mark or a
//   form that could be of them, unless it is one of the rules named below.
//
// All else counts the pictures in full, and the build then says that it is over.
// That refuses some styles that would hide them. Whoever adds such a rule writes it
// so that it names none of this, or looks at it and adds it to KNOWN.
// tests/site/live-weight.spec.ts holds the result to what a browser fetches.

/** The rule, in its place, which rig.css has and gives the reason for. It is compared
 * as it is, and never tidied first: a single space makes another selector of it, or
 * a query that no browser reads. A minifier that writes it in another way fails the
 * build, and then what it writes is looked at and put here. */
const HIDES = {
  media: "@media(scripting:enabled)and (min-width:700.02px)and (not ((orientation:landscape)and (max-height:500px)))",
  selector: "html:not(.rig-failed) .still-small",
  body: "display:none",
};

/** Rules that display something else, though a word of their selectors could be of
 * the pictures' elements. Each has been looked at: none has them as its subject. */
const KNOWN = [
  ".steps",
  ".step-list .steps li",
  ".still picture",
  ".still img",
  '.marks[data-set="phone"]',
  ".frame > .more-button:not([hidden])",
  ".phone-more dialog[open]",
  ".phone-more li a",
  ".rig-site .panel > div",
  '.rig-site[data-stop="cabins"]:has(.stop-plate:not([hidden])) .names',
  '.rig-site:is([data-stop="cabins"], [data-stop="frame"], [data-stop="merge"]) .names',
  '.rig-site:is([data-stop="cabins"], [data-stop="frame"], [data-stop="merge"]) .names h1',
  '.rig-site .words:is([data-type="part"], [data-type="wire"]) :is(.plate, header) > .kicker',
  // The plate as a column, for the steps before its rows: it is round the pictures, and none shows for what is round it.
  ".rig-site .plate:has(> .step-list)",
  // The room of the control that plays the steps, before it comes: a button, with no picture in it.
  "html:not(.rig-failed) .rig-site .play-steps[hidden]",
];

/** A selector as a minifier has it: no space at a `>` or a comma, one for any other
 * run of them, and no quotes at a value that is a name. None of these is a change of
 * what it means. Any other space is, and stays. */
const plain = (selector) => selector.replace(/=(["'])([a-z][\w-]*)\1/gi, "=$2").replace(/\s+/g, " ").replace(/ ?([>,]) ?/g, "$1");
const known = new Set(KNOWN.map(plain));

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
/** The tags and classes of every element of a page that has a class, and of what is
 * round it, up to the page's words. */
export function wordsOf(html, name) {
  const words = new Set();
  let within = [];
  for (const [, end, tag, rest] of html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi)) {
    if (end) {
      const at = within.map((one) => one.tag).lastIndexOf(tag);
      if (at >= 0) within = within.slice(0, at);
      continue;
    }
    const classes = /\sclass=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/.exec(rest)?.slice(1).find((one) => one !== undefined)?.split(/\s+/) ?? [];
    const one = { tag: tag.toLowerCase(), classes };
    if (classes.includes(name))
      for (const each of [...within.slice(within.map((round) => round.tag).lastIndexOf("article")), one]) for (const word of [each.tag, ...each.classes]) words.add(word);
    if (!VOID.test(one.tag) && !rest.endsWith("/")) within.push(one);
  }
  return words;
}

/** Every rule of a style: the at-rules round it, its selector with that of any rule
 * it is in, and what it says by itself. Null where the blocks do not close, or where
 * something stands between rules that is none, which spoils the rule after it. */
function rulesOf(css, around = [], outer = "") {
  const rules = [];
  let own = "", at = 0;
  while (at < css.length) {
    if (css[at] === "}") return null;
    if (css[at] !== "{") { own += css[at++]; continue; }
    let close = at + 1;
    for (let depth = 1; depth; close++) {
      if (close >= css.length) return null;
      depth += css[close] === "{" ? 1 : css[close] === "}" ? -1 : 0;
    }
    const from = own.lastIndexOf(";") + 1, head = trimmed(own.slice(from)), body = css.slice(at + 1, close - 1);
    own = own.slice(0, from);
    const inner = head[0] === "@" ? rulesOf(body, [...around, head], outer) : rulesOf(body, around, `${outer} ${head}`.trim());
    if (!inner) return null;
    rules.push(...inner);
    at = close;
  }
  // Outside a rule only a statement such as `@layer` ends in a semicolon.
  if (!outer && /^@(?:media|supports|container|layer|scope|starting-style)\b/i.test(around.at(-1) ?? "@media")
    && own.split(";").some((one, at, { length }) => (at < length - 1 ? trimmed(one)[0] !== "@" : trimmed(one)))) return null;
  if (trimmed(own)) rules.push({ around, selector: outer, body: trimmed(own) });
  return rules;
}

/** Whether a selector has anything in it that could be of elements with these
 * words: one of the words, an id, an attribute, a universal selector, a nested one,
 * a pseudo-class that takes others, or one that stands by itself. */
const couldReach = (selector, words) => /[*&[(#\\|]|(?:^|[\s>+~,])::?[\w-]/.test(selector)
  || (selector.replace(/::?[\w-]+/g, " ").match(/[\w-]+/g) ?? []).some((word) => words.has(word) || words.has(word.toLowerCase()));

/** Splits a selector list, outside brackets. */
function listed(selector) {
  const all = [""];
  let depth = 0;
  for (const letter of selector) {
    depth += "([".includes(letter) ? 1 : ")]".includes(letter) ? -1 : 0;
    if (letter === "," && !depth) all.push("");
    else all[all.length - 1] += letter;
  }
  return all.map((one) => one.trim());
}

/** What a comment is given as. It parts two words and is no space, so that a
 * selector with one inside it is never the same as one without. */
const COMMENT = "\u0001";
const trimmed = (text) => text.replace(/^[\s\u0001]+|[\s\u0001]+$/g, "");
const spaced = (text) => text.replaceAll(COMMENT, " ");
/** A style without what is in its comments, in quotes or in an address: that can
 * have a bracket which is not the style's own. */
const bare = (style) => style.replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[\s\S])*'|\burl\([^"')]*\)/gi, (text) =>
  (text.startsWith("/*") ? COMMENT : /^["'][\w-]*["']$/.test(text) ? text : '""'));

/** Whether a page's styles leave no doubt that a desk displays none of the elements
 * with these words. `later` is the style that its scripts bring, which cannot hide
 * them before it comes, and can show them once it has. */
export function hiddenOnDesk(styles, words, later = []) {
  let hidden = false;
  for (const [at, style] of [...styles, ...later].entries()) {
    const rules = rulesOf(bare(style));
    if (!rules) return false;
    for (const { around, selector, body: said } of rules) {
      if (around.length === 1 && around[0] === HIDES.media && selector === HIDES.selector && said === HIDES.body) {
        hidden ||= at < styles.length;
        continue;
      }
      const body = spaced(said);
      // Another file is not read, and a name in escapes is not made out.
      if (/@import\b/i.test(body) || body.split(";").some((one) => /^[^:]*\\/.test(one))) return false;
      // Only these two can display what another rule hides.
      const shows = body.split(";").some((one) => /^\s*(?:display|all)\s*:/i.test(one) && !/^\s*display\s*:\s*none\s*(?:!\s*important\s*)?$/i.test(one));
      if (!shows) continue;
      if (around.some((head) => /^@(?:-\w+-)?keyframes\b/i.test(head))) return false;
      if (listed(selector).some((one) => couldReach(spaced(one), words) && !known.has(plain(one)))) return false;
    }
  }
  return hidden;
}
