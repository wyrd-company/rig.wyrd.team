// The keyboard's focus while the page changes under a visitor who has not moved:
// a window crosses the desk's width, a context is lost, the page is loaded again,
// Back or Forward restores an entry, reduced motion is asked for or taken back.
// This keeps the one rule for all of them, in content-and-pages.yml, `navigation`,
// "Focus through a change". Nothing else in the Rig remembers where focus was.
//
// What takes a control away, brings it back or moves it does so in `through`, and
// needs to say nothing of focus. The navigator says where a visitor has gone.

/** What a visitor left the focus on. Another stage or layout can draw it again,
 * so it is known by its name, and by its element where it has none. */
type Control = { name: string; el: HTMLElement | null };

/** A control's name. The page's own picture has names and markers of its own for
 * the parts and steps that a stage has. */
function nameOf(el: HTMLElement) {
  const step = el.closest(".marks") && el.getAttribute("href");
  return step ? `marker-${step.slice(1)}` : el.id.replace(/^still-tag-/, "callout-");
}
const isThere = (el: HTMLElement | null) => !!el?.getClientRects().length && getComputedStyle(el).visibility === "visible";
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

export class Focus {
  private kept: Control | null = null;
  /** Whether it is still to have the focus. The words' heading has it meanwhile. */
  private owed = false;
  /** Whether the page scrolls to what is given the focus next. */
  private scroll = false;
  /** What this gave the focus to last, unless the visitor has moved it since. */
  private given: HTMLElement | null = null;
  private changes = 0;

  constructor(private heading: () => HTMLElement | null) {
    this.here();
    document.addEventListener("focusin", ({ target }) => {
      // A press on an empty part of the page moves nothing.
      if (!this.changes && target !== this.given && !isPressed(target as HTMLElement)) this.here();
    }, true);
  }

  /** The name of the control the visitor left the focus on, also while it waits. */
  get name() { return this.kept?.name || null; }
  /** Whether the visitor has left it on a control. */
  get held() { return !!this.kept; }

  /** The visitor has it where it is. */
  here() {
    const el = focused();
    this.kept = el && !isPressed(el) ? { name: nameOf(el), el } : null;
    this.owed = false;
    this.given = null;
  }

  /** The visitor goes to another place, and what they left it on is no more to
   * have it. `goes` says what is. */
  leaves() { this.kept = null; }

  /** The focus goes to this control, by its name or its element, or to the words'
   * heading. The page does not scroll to it, unless it is to. */
  goes(to: HTMLElement | string | null, scroll = false) {
    const el = to ?? this.heading();
    this.kept = typeof el === "string" ? { name: el, el: null } : el && { name: nameOf(el), el };
    this.owed = true;
    this.scroll = scroll;
    this.given = null;
    if (!this.changes) this.settle(null);
  }

  /** Makes a change to the page, and then puts the focus where the rule has it. */
  through<Result>(change: () => Result): Result {
    const on = this.changes++ ? null : focused();
    try {
      return change();
    } finally {
      if (!--this.changes) this.settle(on);
    }
  }

  /** `on` is what had the focus before the change. */
  private settle(on: HTMLElement | null) {
    const { kept } = this;
    if (!kept) return;
    const control = drawn(kept);
    // Nothing else touches it while it is there. A change can take the focus off
    // it by moving it in the page, and a visitor by a press elsewhere.
    if (control && !this.owed && on !== kept.el) return;
    if (control && this.give(control)) {
      this.kept = { ...kept, el: control };
      this.owed = false;
      return;
    }
    const heading = this.heading();
    if (!this.owed || this.given !== heading || on === heading) this.give(heading);
    this.owed = true;
  }

  private give(el: HTMLElement | null) {
    this.given = el;
    if (el !== document.activeElement) el?.focus({ preventScroll: !this.scroll });
    this.scroll = false;
    return !!el && el === document.activeElement;
  }
}
