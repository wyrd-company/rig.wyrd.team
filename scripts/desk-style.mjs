// Reads from a built style whether it hides what has a class at every size of a
// desk's window, before any script has run. For check-weight.mjs, which has to
// know what a browser asks for without one. It follows the blocks of the style and
// works its media queries out, for windows on both sides of each size they name.
// What it does not understand hides nothing, so that the check then counts it.

/** The desk, as host.ts and rig.css have it: neither a phone nor a phone on its side. */
const isDesk = ({ width, height }) => width > 700 && !(width >= height && height <= 500);

/** Each rule of a style, with the at-rules that it is in. */
function* rules(css, around = []) {
  for (let at = 0; ; ) {
    const open = css.indexOf("{", at);
    if (open < 0) return;
    let close = open + 1;
    for (let depth = 1; depth && close < css.length; close++) depth += css[close] === "{" ? 1 : css[close] === "}" ? -1 : 0;
    const head = css.slice(css.lastIndexOf(";", open) >= at ? css.lastIndexOf(";", open) + 1 : at, open).trim();
    const body = css.slice(open + 1, close - 1);
    if (!head.startsWith("@")) yield { selector: head, body, around };
    else if (/^@(media|layer|supports)\b/.test(head)) yield* rules(body, [...around, head]);
    at = close;
  }
}

const px = "(\\d*\\.?\\d+)px";
/** One feature of a query, such as `(min-width: 700.02px)`. */
function feature(text, window) {
  const size = (name) => window[name];
  let match;
  if ((match = new RegExp(`^(min|max)-(width|height):${px}$`).exec(text)))
    return match[1] === "min" ? size(match[2]) >= +match[3] : size(match[2]) <= +match[3];
  const compare = { ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, "<=": (a, b) => a <= b, "=": (a, b) => a === b };
  if ((match = new RegExp(`^(width|height)(>=|<=|>|<|=)${px}$`).exec(text))) return compare[match[2]](size(match[1]), +match[3]);
  if ((match = new RegExp(`^${px}(>=|<=|>|<)(width|height)(?:(>=|<=|>|<)${px})?$`).exec(text)))
    return compare[match[2]](+match[1], size(match[3])) && (!match[4] || compare[match[4]](size(match[3]), +match[5]));
  if ((match = /^orientation:(landscape|portrait)$/.exec(text))) return (match[1] === "landscape") === (window.width >= window.height);
  if ((match = /^scripting:(enabled|none|initial-only)$/.exec(text))) return match[1] === "enabled";
  throw Error(`an unknown media feature: ${text}`);
}

/** Whether a media query holds in a window. */
function holds(query, window) {
  const words = query.match(/\(|\)|,|\b(?:and|or|not|only|screen|all|print)\b|[^\s(),][^(),]*/g) ?? [];
  let at = 0;
  const next = (word) => words[at] === word && !!++at;
  function term() {
    if (next("not")) return !term();
    if (next("only")) return term();
    if (next("screen") || next("all")) return true;
    if (next("print")) return false;
    if (!next("(")) throw Error(`a media query that cannot be read: ${query}`);
    const inner = words[at] === "(" || words[at] === "not" ? all() : feature(words[at++].replace(/\s/g, ""), window);
    if (!next(")")) throw Error(`a media query that cannot be read: ${query}`);
    return inner;
  }
  function all() {
    let value = term();
    for (;;) {
      if (next("and")) value = term() && value;
      else if (next("or")) value = term() || value;
      else return value;
    }
  }
  let any = all();
  while (next(",")) any = all() || any;
  if (at < words.length) throw Error(`a media query that cannot be read: ${query}`);
  return any;
}

/** Whether a built style gives what has a class `display: none` at every size of
 * a desk's window where there is script and nothing has failed. */
export function hiddenOnDesk(css, name) {
  const last = new RegExp(`\\.${name}(?![\\w-])`);
  // A selector of the page's root and the class is every element with the class.
  const whole = new RegExp(`^(?:html(?::not\\(\\.rig-failed\\))? )?\\.${name}$`);
  const said = [];
  for (const { selector, body, around } of rules(css.replace(/\/\*[\s\S]*?\*\//g, ""))) {
    // What is nested in a rule is about something else.
    const display = /(?:^|[;\s])display:\s*([a-z-]+)/.exec(body.replace(/[^;{}]*\{[^{}]*\}/g, ""))?.[1];
    if (!display || !last.test(selector)) continue;
    const every = selector.split(/,(?![^(]*\))/).some((one) => whole.test(one.trim().replace(/\s+/g, " ")));
    said.push({ hides: display === "none", every, media: around.filter((head) => head.startsWith("@media")).map((head) => head.slice(6)), sure: around.every((head) => head.startsWith("@media")) });
  }
  if (!said.some(({ hides, every, sure }) => hides && every && sure)) return false;
  // Every query changes its answer only at a size that it names. Whole pixels do:
  // a style can begin at 700.02 for what is over 700.
  const named = said.flatMap(({ media }) => media.join(" ").match(/\d*\.?\d+(?=px)/g) ?? []).map(Number);
  const sizes = [...new Set([501, 701, 1024, 1920, 3840, ...named.flatMap((size) => [Math.floor(size) - 1, Math.floor(size), Math.floor(size) + 1, Math.floor(size) + 2])])];
  try {
    for (const width of sizes) for (const height of sizes) {
      const window = { width, height };
      if (!isDesk(window)) continue;
      const here = said.filter(({ media }) => media.every((query) => holds(query, window)));
      if (!here.some(({ hides, every, sure }) => hides && every && sure) || here.some(({ hides }) => !hides)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
