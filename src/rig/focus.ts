// The keyboard's focus while the page changes under a visitor who has not moved:
// a window crosses the desk's width, a context is lost, the page is loaded again,
// Back or Forward restores an entry, reduced motion is asked for or taken back.
// This keeps the one rule for all of them, in content-and-pages.yml, `navigation`,
// "Focus through a change". Nothing else in the Rig remembers where focus was.
//
// What takes a control away, brings it back or moves it does so in `through`, and
// needs to say nothing of focus. The navigator says where a visitor has gone. What
// can bring out a control that is put away, as a plate that is closed can, hears
// `rig:wanted` on the document, with the control's name.

/** What the visitor has the focus on. Another stage or layout can draw it again,
 * so it is known by its name, and by its element where it has none. */
type Control = { name: string; el: HTMLElement | null };

/** A control's name. The page's own picture has names and markers of its own for
 * the parts and steps that a stage has. */
function nameOf(el: HTMLElement) {
  const step = el.closest(".marks") && el.getAttribute("href");
  return step ? `marker-${step.slice(1)}` : el.id.replace(/^still-tag-/, "callout-");
}
/** What is hidden until it is found has its boxes, and takes no focus. */
const isThere = (el: HTMLElement | null) => !!el?.getClientRects().length && !el.closest("[hidden]") && getComputedStyle(el).visibility === "visible";
/** The control as it is drawn now, or null where it is not. */
const drawn = ({ name, el }: Control) =>
  [document.getElementById(name), document.getElementById(name.replace(/^callout-/, "still-tag-")), el].find(isThere) ?? null;
/** What has the focus, or null where nothing has. */
const focused = () => {
  const { activeElement } = document;
  return activeElement instanceof HTMLElement && activeElement !== document.body ? activeElement : null;
};
/** The page's main part and its heading take the focus from a press on what is
 * no control. A key, as on the link that skips to the words, shows it there. */
const isPressed = (el: HTMLElement) => el.matches("main, h1") && !el.matches(":focus-visible");

/** Scrolls the plate that a control is in to it. The page stays where it is. */
function inPlate(el: HTMLElement | null) {
  const plate = el?.closest(".panel, .stop-plate");
  if (!el || !plate || plate === el) return;
  const at = el.getBoundingClientRect(), top = plate.getBoundingClientRect().top + plate.clientTop, bottom = top + plate.clientHeight;
  if (at.top < top || at.bottom > bottom) plate.scrollTop += (at.top + at.bottom - top - bottom) / 2;
}

export class Focus {
  /** The control that has the focus, for as long as the visitor leaves it there. */
  private on: Control | null = null;
  /** The control that a change of the page took the focus from, until it can have
   * it again. The words' heading has it meanwhile. Nothing else starts a wait: a
   * visitor who leaves a control has no more to do with it. */
  private waiting: Control | null = null;
  /** Whether the page scrolls to what is given the focus next. */
  private scroll = false;
  /** What this gave the focus to last, unless the visitor has moved it since. */
  private given: HTMLElement | null = null;
  private changes = 0;

  constructor(private heading: () => HTMLElement | null) {
    this.here();
    document.addEventListener("focusin", ({ target }) => {
      if (this.changes || target === this.given) return;
      if (isPressed(target as HTMLElement)) this.pressed();
      else this.here();
    }, true);
    // One that is hidden loses the focus too, and that is no doing of theirs. In
    // another window than this it keeps it.
    document.addEventListener("focusout", ({ target, relatedTarget }) => {
      if (this.changes || relatedTarget || target !== this.on?.el) return;
      if (target !== document.activeElement && isThere(target as HTMLElement)) this.pressed();
    }, true);
  }

  /** The name of the control that has the focus, or waits for it. */
  get name() { return (this.waiting ?? this.on)?.name || null; }
  /** Whether the visitor has moved the focus to a control since the page began to
   * load. For the navigator to ask before it gives the focus to anything: what
   * the entry holds waits for it from then on, and a press on an empty part of
   * the page is no move. */
  get moved() { return !!(this.waiting ?? this.on); }

  /** The visitor has it where it is. */
  here() {
    const el = focused();
    this.on = el && !isPressed(el) ? { name: nameOf(el), el } : null;
    this.waiting = this.given = null;
  }

  /** The visitor pressed an empty part of the page. They leave the control that
   * had the focus, and one that waits for it goes on waiting. */
  private pressed() {
    if (this.waiting) return;
    this.on = this.given = null;
  }

  /** The visitor goes to another place, and nothing of this one is to have it.
   * `goes` says what is. */
  leaves() { this.on = this.waiting = null; }

  /** The focus goes to this control, by its name or its element, or to the words'
   * heading. The page does not scroll to it, unless it is to. */
  goes(to: HTMLElement | string | null, scroll = false) {
    const el = to ?? this.heading();
    this.waiting = typeof el === "string" ? { name: el, el: null } : el && { name: nameOf(el), el };
    this.on = this.given = null;
    this.scroll = scroll;
    if (!this.changes) this.settle();
  }

  /** Makes a change to the page, and then puts the focus where the rule has it. */
  through<Result>(change: () => Result): Result {
    this.changes++;
    try {
      return change();
    } finally {
      if (!--this.changes) this.settle();
    }
  }

  private settle() {
    const kept = this.waiting ?? this.on;
    if (!kept) return;
    const away = !drawn(kept);
    if (away) document.dispatchEvent(new CustomEvent("rig:wanted", { detail: kept.name }));
    const control = drawn(kept);
    // It has it still, or again. A change can take it off by moving it in the page.
    if (control && this.give(control, away)) {
      this.on = { ...kept, el: control };
      this.waiting = null;
      return;
    }
    // Once, so that a press during the wait is left where it is.
    const heading = this.heading();
    if (!this.waiting || this.given !== heading) this.give(heading);
    this.waiting = kept;
    this.on = null;
  }

  /** `away` where a plate was opened for it: it can have the focus already, and be
   * out of sight there. */
  private give(el: HTMLElement | null, away = false) {
    this.given = el;
    const moves = el !== document.activeElement;
    if (moves) el?.focus({ preventScroll: !this.scroll });
    if (moves ? !this.scroll : away) inPlate(el);
    this.scroll = false;
    return !!el && el === document.activeElement;
  }
}
