// A stop's words on the desk. Its name stands on the picture, with the short
// sentence, and the rest of them are a plate at the right that `Open plate`
// opens: docs/features/the-climb.yml, "A stop's words are on the picture, and all
// of them can be opened". Until the Rig is there they are under the picture, and
// on a phone and on a page to read they stay in their place.
//
// Closed, the plate is hidden "until found": the browser's search looks in it,
// and opens it where the browser can.

import type { Rig } from "../view.ts";

/** As in host.ts and rig.css: where neither holds, the page is the desk's. */
export const NOT_DESK = matchMedia("(max-width: 700px), (orientation: landscape) and (max-height: 500px)");
/** What has a use of its own for Escape. */
const KEYED = "input, textarea, select, [contenteditable], dialog[open]";

/** A click that a link's own page would be shown for, here. */
export const plain = (event: MouseEvent) =>
  !event.defaultPrevented && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Puts an element elsewhere in the page. What has the focus in it keeps it, in a
 * browser that can move one without taking it out. How far down it somebody has
 * read is kept in every browser. */
function move(el: Element, parent: Element, next: Node | null = null) {
  type Mover = { moveBefore?(el: Element, next: Node | null): void };
  if ("moveBefore" in parent && el.isConnected && parent.isConnected) (parent as Mover).moveBefore!(el, next);
  else {
    const { scrollTop } = el;
    parent.insertBefore(el, next);
    el.scrollTop = scrollTop;
  }
}

/** Makes a change that puts words elsewhere, and leaves selected what was. The
 * change is told where that begins and ends. */
function keepSelected(change: (ends: Node[]) => void) {
  const selected = getSelection()!, { anchorNode: from, anchorOffset, focusNode: to, focusOffset, isCollapsed } = selected;
  if (isCollapsed || !from || !to) return change([]);
  change([from, to]);
  if (selected.isCollapsed && from.isConnected && to.isConnected) selected.setBaseAndExtent(from, anchorOffset, to, focusOffset);
}

type Plate = { el: HTMLElement; trigger: HTMLAnchorElement; undo(): void };

/** The words of the stop that is shown can be still to come, where the page was scrolled
 * to it. `here` says that they are there, and `come` does something once they are.
 * `opens` hears that the visitor opens them. */
type Words = { readonly here: boolean; come(then: () => void): void; opens(): void };

export function stopPlate(rig: Rig, coming: Words) {
  /** The plate made of the words that are shown, or null where they have none. */
  let plate: Plate | null = null;
  /** Whether there has been none yet. */
  let first = true;
  const isOpen = () => !!plate && !plate.el.hidden;

  function show(open: boolean) {
    if (!plate) return;
    if (open) plate.el.hidden = false;
    else plate.el.setAttribute("hidden", "until-found");
    plate.trigger.setAttribute("aria-expanded", String(open));
    cover();
  }
  function open() {
    if (!coming.here) return coming.come(open);
    coming.opens();
    show(true);
    plate!.el.scrollTop = 0;
    plate!.el.focus({ preventScroll: true });
  }
  function close() {
    if (!isOpen()) return;
    plate!.trigger.focus({ preventScroll: true });
    show(false);
  }
  /** The visitor has scrolled to another stop. The focus stays where it is, but in the
   * plate there is none to have. */
  function leave() {
    if (plate?.el.contains(document.activeElement)) close();
    else show(false);
  }

  /** Takes the words, but for the names, into a plate. */
  function gather(words: HTMLElement): Plate | null {
    const trigger = words.querySelector<HTMLAnchorElement>(".open-plate"), names = trigger?.parentElement;
    if (!trigger || !names) return null;
    const header = names.parentElement!, kicker = header.querySelector(".kicker")!;
    const rest = [...header.children, ...words.children].filter((el) => el !== names && el !== header);
    const places = rest.map((el) => [el, el.parentElement!, el.nextSibling] as const);
    const el = document.createElement("div"), head = document.createElement("div"), shut = document.createElement("button");
    el.className = "stop-plate";
    el.id = `${trigger.id}-opened`;
    el.tabIndex = -1;
    el.setAttribute("role", "region");
    el.setAttribute("aria-labelledby", words.getAttribute("aria-labelledby")!);
    head.className = "stop-plate-head";
    shut.type = "button";
    shut.id = `${trigger.id}-close`;
    shut.className = "panel-close";
    shut.textContent = rig.data.controls.close_plate;
    shut.addEventListener("click", close);
    // The browser opens it at the word it found, and the visitor stays there.
    el.addEventListener("beforematch", () => show(true));
    head.append(shut);
    el.append(head);
    words.append(el);
    move(kicker, head, shut);
    for (const one of rest) if (one !== kicker) move(one, el);
    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-controls", el.id);
    return {
      el, trigger,
      undo() {
        for (const [el, parent, next] of places.toReversed()) move(el, parent, next);
        el.remove();
        for (const name of ["role", "aria-controls", "aria-expanded"]) trigger.removeAttribute(name);
      },
    };
  }

  /** The words or the window have changed. The plate is closed, but where it has
   * what the visitor has selected, and opens where the keyboard's focus is to be in
   * it: focus.ts says so. */
  const arrange = () => keepSelected((selected) => {
    const { words } = rig, desk = !NOT_DESK.matches;
    // By keyboard the words on the picture come before the names of its parts.
    const frame = document.querySelector("[data-frame]")!, read = document.querySelector("[data-read]")!, legend = document.querySelector(".legend")!;
    if (desk !== (read.nextElementSibling === legend && legend.nextElementSibling === frame)) {
      const main = frame.parentElement!, next = desk ? frame : frame.nextSibling;
      for (const one of [read, legend]) move(one, main, next);
    }
    if (plate && (!desk || !words?.contains(plate.el))) {
      plate.undo();
      plate = null;
    }
    if (!desk || !words || plate) return;
    plate = gather(words);
    // A visitor who followed its control before this came has it open. The words
    // can be put in place later than this starts.
    show(selected.some((end) => !!plate?.el.contains(end)) || (first && !!plate && location.hash === plate.trigger.hash));
    first &&= !plate;
  });
  document.addEventListener("rig:wanted", (event) => {
    const { detail: name } = event as CustomEvent<string>;
    if (!plate || !name || isOpen()) return;
    // A phone's list of more parts is in the words, and is not for the desk.
    if (name === plate.el.id || plate.el.querySelector(`#${CSS.escape(name)}:not(.phone-more *)`)) show(true);
  });

  /** Hides the names of parts that the open plate stands over. */
  function cover() {
    const left = isOpen() ? plate!.el.getBoundingClientRect().left : Infinity;
    for (const tag of layer.children) {
      const name = document.getElementById(tag.id.replace(/^leader-/, "")) ?? tag;
      tag.toggleAttribute("data-under", name.getBoundingClientRect().right > left || tag.getBoundingClientRect().right > left);
    }
  }
  const layer = document.querySelector("[data-frame] > .callouts")!;
  // Names are laid out again as the window changes, and as the view turns.
  new MutationObserver(() => { if (isOpen()) cover(); }).observe(layer, { childList: true, subtree: true, attributeFilter: ["style"] });

  rig.on("change", arrange);
  rig.on("stage", arrange);
  arrange();
  // The focus goes with what was moved.
  rig.reveal(document.querySelector<HTMLElement>(".legend")!, true);
  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    if (!plain(event) || NOT_DESK.matches) return;
    if (plate && target.closest(".open-plate") === plate.trigger) open();
    else if (rig.words && target.closest(".skip")) {
      // The words are not where the link leads once the Rig is there.
      if (plate) open();
      else rig.words.querySelector("h1")?.focus();
    } else return;
    event.preventDefault();
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === " " && plate && event.target === plate.trigger) open();
    else if (event.key === "Escape" && isOpen() && !event.isComposing && !(event.target as Element).closest(KEYED)) close();
    else return;
    event.preventDefault();
  }, true);
  return { close, leave };
}
