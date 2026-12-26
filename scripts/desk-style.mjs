// Proves from a built style that an element of the page is not displayed at any
// size of a desk's window, before any script has run. For check-weight.mjs: a
// browser asks for no lazy picture in an element that is not displayed.
//
// It is a proof or nothing. One rule has to hide the element at every size, and
// every other declaration that could display it has to be shown not to apply to it:
// its selector names something that the element is not, or its media query never
// holds on a desk. Order, weight and `!important` are not weighed, and what is not
// understood could apply. So a style that hides the element in some cleverer way
// is refused, and never one that shows it accepted.

/** The desk, as host.ts and rig.css have it: neither a phone nor a phone on its side. */
const isDesk = ({ width, height }) => width > 700 && !(width >= height && height <= 500);

/** Splits at a mark, outside brackets of any kind. */
function split(text, mark) {
  const parts = [""];
  let depth = 0;
  for (const letter of text) {
    depth += "([".includes(letter) ? 1 : ")]".includes(letter) ? -1 : 0;
    if (!depth && mark.test(letter)) parts.push("");
    else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim());
}

/** Every declaration that says how something is displayed: its value, the
 * selectors of the rule it is in, or null where they cannot be told, and the
 * conditions round it. A rule in another has the other's selectors in its own. */
function* displays(css, selectors = null, around = []) {
  let at = 0, words = "";
  const declared = function* () {
    for (const one of words.split(";")) {
      const said = /^\s*(display|all)\s*:\s*(.+?)\s*$/is.exec(one);
      if (said) yield { value: said[1] === "display" ? said[2].toLowerCase() : "unknown", selectors, around };
    }
    words = "";
  };
  while (at < css.length) {
    const letter = css[at];
    if (letter !== "{") { words += letter; at++; continue; }
    let close = at + 1;
    for (let depth = 1; depth && close < css.length; close++) depth += css[close] === "{" ? 1 : css[close] === "}" ? -1 : 0;
    // What stands before the block, back to the last declaration's end.
    const from = words.lastIndexOf(";") + 1, head = words.slice(from).trim(), body = css.slice(at + 1, close - 1);
    words = words.slice(0, from);
    yield* declared();
    if (/^@(-\w+-)?keyframes\b/i.test(head)) {
      // An animation could run on anything.
      if (/(?:^|[{;\s])(?:display|all)\s*:/i.test(body)) yield { value: "unknown", selectors: null, around };
    } else if (head.startsWith("@")) yield* displays(body, selectors, [...around, head]);
    else yield* displays(body, split(head, /,/).flatMap((own) => (selectors ?? [""]).map((outer) =>
      own.includes("&") ? own.replaceAll("&", `:is(${outer || ":root"})`) : outer ? `:is(${outer}) ${own}` : own)), around);
    at = close;
  }
  yield* declared();
}

const VOID = /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
/** The first element of a page that has a class, with what each element round it is. */
export function elementOf(html, name) {
  let within = null;
  for (const [, end, tag, rest] of html.replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi)) {
    if (end) {
      while (within && within.tag !== tag) within = within.parent;
      within = within?.parent ?? null;
      continue;
    }
    const attributes = Object.fromEntries([...rest.matchAll(/([\w-:]+)(?:="([^"]*)"|='([^']*)'|=([^\s"'>]+))?/g)].map(([, key, a, b, c]) => [key, a ?? b ?? c ?? ""]));
    const element = { tag: tag.toLowerCase(), classes: (attributes.class ?? "").split(/\s+/), id: attributes.id, attributes: Object.keys(attributes), parent: within };
    if (element.classes.includes(name)) return element;
    if (!VOID.test(element.tag) && !rest.endsWith("/")) within = element;
  }
  return null;
}

/** Whether a selector could be of an element. It is not where its last part, or
 * the part for the parent, names a tag, a class, an id or an attribute that is not
 * there. Whatever else stands before it could be so: script moves the words. */
function couldBe(selector, element) {
  const parts = split(selector.replace(/\s*([>+~])\s*/g, " $1 "), /\s/).filter(Boolean), last = parts.pop() ?? "*";
  if (last.includes("::") || /:(before|after|first-line|first-letter)\b/.test(last)) return false;
  // Each piece of it: a pseudo-class with what is in its brackets, an attribute, or a name.
  const pieces = last.match(/:[\w-]+(?:\((?:[^()]|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))*\))?|\[[^\]]*\]|[.#]?(?:\\.|[\w-])+|\*/g) ?? [];
  if (pieces.join("") !== last) return true; // not understood
  const fits = pieces.every((piece) => {
    const list = /^:(?:is|where)\((.*)\)$/s.exec(piece)?.[1];
    if (list !== undefined) return split(list, /,/).some((one) => couldBe(one, element));
    if (piece[0] === ":" || piece === "*") return true;
    if (piece[0] === ".") return element.classes.includes(piece.slice(1));
    if (piece[0] === "#") return element.id === piece.slice(1);
    if (piece[0] === "[") return element.attributes.includes(/^\[\s*([\w-]+)/.exec(piece)?.[1]);
    return piece.toLowerCase() === element.tag;
  });
  return fits && (parts.pop() !== ">" || !element.parent || couldBe(parts.join(" "), element.parent));
}

const px = "(\\d*\\.?\\d+)px";
/** One feature of a query, such as `(min-width: 700.02px)`. */
function feature(text, window) {
  let match;
  if ((match = new RegExp(`^(min|max)-(width|height):${px}$`).exec(text)))
    return match[1] === "min" ? window[match[2]] >= +match[3] : window[match[2]] <= +match[3];
  const compare = { ">": (a, b) => a > b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, "<=": (a, b) => a <= b, "=": (a, b) => a === b };
  if ((match = new RegExp(`^(width|height)(>=|<=|>|<|=)${px}$`).exec(text))) return compare[match[2]](window[match[1]], +match[3]);
  if ((match = new RegExp(`^${px}(>=|<=|>|<)(width|height)(?:(>=|<=|>|<)${px})?$`).exec(text)))
    return compare[match[2]](+match[1], window[match[3]]) && (!match[4] || compare[match[4]](window[match[3]], +match[5]));
  if ((match = /^orientation:(landscape|portrait)$/.exec(text))) return (match[1] === "landscape") === (window.width >= window.height);
  if ((match = /^scripting:(enabled|none|initial-only)$/.exec(text))) return match[1] === "enabled";
  throw Error(`an unknown media feature: ${text}`);
}

/** Whether a media query holds in a window. Throws where it cannot tell. */
function holds(query, window) {
  const words = query.match(/\(|\)|,|\b(?:and|or|not|only|screen|all|print)\b|[^\s(),][^(),]*/g) ?? [];
  let at = 0;
  const next = (word) => words[at] === word && !!++at;
  const unread = () => Error(`a media query that cannot be read: ${query}`);
  function term() {
    if (next("not")) return !term();
    if (next("only")) return term();
    if (next("screen") || next("all")) return true;
    if (next("print")) return false;
    if (!next("(") || at >= words.length) throw unread();
    const inner = words[at] === "(" || words[at] === "not" ? all() : feature(words[at++].replace(/\s/g, ""), window);
    if (!next(")")) throw unread();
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
  if (at < words.length) throw unread();
  return any;
}

/** Whether all these conditions hold in a window: "yes", "no" or "perhaps". */
function whether(around, window) {
  let sure = true;
  for (const head of around) {
    if (!/^@media\b/i.test(head)) { sure = false; continue; }
    try {
      if (!holds(head.slice(6), window)) return "no";
    } catch {
      sure = false;
    }
  }
  return sure ? "yes" : "perhaps";
}

/** Whether a built style is proved to hide an element at every size of a desk's
 * window where there is script and nothing has failed. `element` is as elementOf
 * gives it, and `name` the class that it is hidden by. */
export function hiddenOnDesk(css, element, name) {
  // Neither a comment nor what is in quotes has brackets of the style's own.
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  // The root and the class alone: every element that has the class.
  const every = new RegExp(`^(?:html(?::not\\(\\.rig-failed\\))? )?\\.${name}$`);
  const said = [...displays(plain)].filter(({ selectors }) => !selectors || selectors.some((one) => couldBe(one, element)));
  const hides = said.filter(({ value, selectors }) => /^none(\s*!important)?$/.test(value) && selectors?.some((one) => every.test(one.replace(/\s+/g, " "))));
  const shows = said.filter(({ value }) => !/^none(\s*!important)?$/.test(value));
  // A query changes its answer only at a size that it names. Whole pixels do: a
  // style can begin at 700.02 for what is over 700.
  const named = said.flatMap(({ around }) => around.join(" ").match(/\d*\.?\d+(?=px)/g) ?? []).map(Number);
  const sizes = [...new Set([501, 701, 1024, 1920, 3840, ...named.flatMap((size) => [-1, 0, 1, 2].map((by) => Math.floor(size) + by))])];
  return sizes.every((width) => sizes.every((height) => {
    const window = { width, height };
    return !isDesk(window) || (hides.some(({ around }) => whether(around, window) === "yes") && shows.every(({ around }) => whether(around, window) === "no"));
  }));
}
