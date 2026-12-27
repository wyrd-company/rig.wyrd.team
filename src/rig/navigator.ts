// The navigator: the one owner of history, the address bar, the fetch of a
// page's words and the restoring of scroll and focus, as
// docs/technical-designs/content-and-pages.yml, `navigation`, describes it.
// Nothing else in the Rig calls `history`, or `fetch` for a page.

import type { Place, Routes } from "./routes.ts";
import { LEVELS, spike } from "./routes.ts";
import type { Tour, RigData } from "./tour.ts";
import { stepIn } from "./views/view.ts";

export type Entry = {
  place: Place;
  scrollY: number;
  focus: string | null;
  inside: boolean;
  /** How many steps deep this entry is within its address; 0 on arrival. */
  steps?: number;
  /** The phone’s parts sheet at this same address. */
  more?: boolean;
};
export type Outcome = "shown" | "overtaken" | "offline" | "loading";
/** Where the page stands, for an entry to keep and to go back to. */
export type Standing = {
  y: number;
  /** The visitor goes to another place, and the entry that is there is left. */
  leaves?(): void;
};

const isEntry = (v: unknown): v is Entry => !!(v as Entry | null)?.place;
/** The entry that is there, or null where it is not the Rig's. */
const present = () => (isEntry(history.state) ? history.state : null);

function stillOverlays(doc: Document) {
  return [...doc.querySelectorAll("[data-frame] > [data-still] > :is(style, .marks, .phone-still-tags)")];
}

// The link’s hit area can cross the viewport edge while its label still fits.
function labelOutsideViewport(link: HTMLElement) {
  const label = document.createRange();
  label.selectNodeContents(link);
  const { top, bottom } = label.getBoundingClientRect();
  return top < 0 || bottom > innerHeight;
}

export class Navigator {
  private seq = 0;
  private controller: AbortController | null = null;
  /** The path whose words are shown now. */
  private shown = "";
  /** Words already accepted in this tab, for Back and Forward. A cache of
   * pages, not of state: history stays the only record of where to go. */
  private pages = new Map<string, { article: Element; title: string; overlays: Element[] }>();
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  /** Where the page is scrolled to. While its scrolling is the climb, a stop has the
   * page, and climb/by-scroll.ts puts its own here. A phone has this one. */
  page: Standing = { get y() { return scrollY; }, set y(y) { scrollTo(0, y); } };
  /** Requests started and pushes made, for the suite to read. */
  readonly counts = { requests: 0, pushes: 0 };

  constructor(
    private tour: Tour,
    private data: RigData,
    private build: string,
    private placed: (place: Place) => void,
    private routes: Routes = spike,
  ) {}

  start() {
    history.scrollRestoration = "manual";
    const url = new URL(location.href);
    const place = this.routes.placeFromAddress(url);
    if (!place) return;
    // load.ts has scrolled there. The visitor can have scrolled on since.
    const was = present(), kept = was && { ...was, scrollY: this.page.y };
    const entry: Entry = kept
      ? { ...kept, place }
      : { place, scrollY: this.page.y, focus: null, inside: false };
    history.replaceState(entry, "", url.href);

    const article = document.querySelector("article[data-words]");
    if (article) {
      this.shown = url.pathname;
      // Kept in a document of its own: a copy in this one loads its pictures at
      // once in Chromium, the lazy ones too.
      const apart = document.implementation.createHTMLDocument();
      this.pages.set(url.pathname, { article: apart.importNode(article, true), title: document.title, overlays: stillOverlays(document).map(el => el.cloneNode(true) as Element) });
      this.tour.show(place, article);
      this.placed(place);
    }
    if (kept && this.tour.focus.moved) {
      // A visitor who has moved since the page began to load stays there, and
      // More does not open again over them.
      this.page.y = kept.scrollY;
      history.replaceState({ ...entry, more: false }, "", url.href);
    } else if (kept) this.restore(kept);
    this.save();

    document.addEventListener("click", this.onClick);
    addEventListener("popstate", this.onPop);
    const save = () => this.save();
    addEventListener("scroll", () => {
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(save, 120);
    }, { passive: true });
    for (const what of ["focusin", "focusout", "pagehide"]) addEventListener(what, save);
    this.tour.onMore = open => this.changeMore(open);
    this.tour.onClose = () => this.close();
  }

  // --- links are links ----------------------------------------------------

  private onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || a.hasAttribute("download") || a.hasAttribute("data-rig-ignore")) return;
    if (a.target && a.target !== "_self") return;
    const url = new URL(a.href);
    if (url.origin !== location.origin) return;
    if (!this.routes.placeFromAddress(url)) return; // a note, or anything else: the browser's
    e.preventDefault();
    if (url.pathname === this.shown && url.hash) this.step(url);
    else void this.go(url.href);
  };

  // --- the current entry's scroll and focus --------------------------------

  /** Writes the present scroll position, and the control that has the focus or
   * waits for it, into the current entry. Back can have taken that to a page whose
   * words are still to come, and then it keeps its own. */
  private save() {
    clearTimeout(this.saveTimer);
    const entry = present();
    if (!entry || location.pathname !== this.shown) return;
    const next = { ...entry, scrollY: this.page.y, focus: this.tour.focus.name };
    if (next.scrollY !== entry.scrollY || next.focus !== entry.focus)
      history.replaceState(next, "", location.href);
  }

  // --- go -------------------------------------------------------------------

  /** Gives up what was asked for last: a page of it that comes later is dropped. */
  giveUp() {
    this.controller?.abort();
    return ++this.seq;
  }

  /** `passed` is a stop that the visitor has come to by scrolling the page. The entry
   * that is there is then of that stop, and nothing is told of words that cannot be had. */
  async go(address: string, pop: Entry | null = null, passed: Place | null = null): Promise<Outcome> {
    const id = this.giveUp();
    this.counts.requests += 1;
    const { signal } = (this.controller = new AbortController());
    const url = new URL(address, location.href);
    if (!pop) this.save();

    let page = pop || passed ? this.pages.get(url.pathname) : undefined;
    if (!page) {
      let html: string;
      try {
        const response = await fetch(url.pathname, { signal });
        if (id !== this.seq) return "overtaken";
        if (!response.ok) return this.fullLoad(url, pop, passed);
        html = await response.text();
      } catch {
        // Another was asked for, or this one was given up: both take a number.
        return id !== this.seq ? "overtaken" : passed ? "offline" : this.offline(url, pop);
      }
      if (id !== this.seq) return "overtaken";
      const doc = new DOMParser().parseFromString(html, "text/html");
      const article = doc.querySelector<HTMLElement>("article[data-words]");
      if (!article || article.dataset.address !== url.pathname || article.dataset.build !== this.build) return this.fullLoad(url, pop, passed);
      page = { article, title: doc.title, overlays: stillOverlays(doc) };
      this.pages.set(url.pathname, { article: article.cloneNode(true) as Element, title: doc.title, overlays: page.overlays });
    }

    // Accepted: in one step, push, place, words, title and focus.
    const place = passed ?? pop?.place ?? this.routes.placeFromAddress(url)!;
    if (passed) history.replaceState({ ...history.state, place }, "", url.href);
    else if (!pop) {
      this.page.leaves?.();
      this.push({ place, scrollY: 0, focus: null, inside: true, steps: 0 }, url.href);
    }
    this.shown = url.pathname;
    if (!passed) this.tour.focus.leaves();
    this.tour.show(place, page.article.cloneNode(true) as Element, page.overlays);
    this.placed(place);
    document.title = page.title;
    if (pop) this.restore(pop);
    else if (!passed) {
      if (place.at === "climb") this.page.y = 0;
      // On the desk the Rig flies there, at the top of the page. A phone goes on
      // to the words, which are under a picture that fills its window.
      this.tour.focus.goes(null, place.at === "climb" && !this.tour.onDesk);
      this.scrollToStep(place);
    }
    return "shown";
  }

  /** No network: nothing is pushed, the visitor stays, the status line says
   * so with the link beside it. */
  private offline(url: URL, pop: Entry | null): Outcome {
    if (pop) return this.fullLoad(url, pop); // the address has already changed; see findings
    this.tour.say(this.data.states.failed, { href: url.href, text: url.pathname });
    return "offline";
  }

  /** An error, a page without words, or words from another build: load the
   * address in full. */
  private fullLoad(url: URL, pop: Entry | null, passed?: Place | null): Outcome {
    if (passed) return "offline";
    if (pop) location.replace(url.href);
    else location.assign(url.href);
    return "loading";
  }

  private changeMore(open: boolean) {
    const entry = present();
    if (!entry) return;
    if (!open) {
      if (entry.more) history.back();
      return;
    }
    // Forward can revisit an open-sheet entry at desk width, where it has
    // no visible invoker. After rotating back, reuse that same entry.
    if (entry.more) {
      this.tour.setMore(true);
      return;
    }
    this.save();
    const previous = history.state;
    if (!this.tour.setMore(true)) return;
    // Opening a modal focuses its first link synchronously. Keep that focus
    // on the new entry and the invoker on the entry that Back will restore.
    const sheet = { ...history.state, more: true };
    history.replaceState(previous, "", location.href);
    this.push(sheet, location.href);
  }

  // --- Back and Forward ----------------------------------------------------

  private onPop = (e: PopStateEvent) => {
    clearTimeout(this.saveTimer); // a pending write would land on the new entry
    const url = new URL(location.href);
    const place = this.routes.placeFromAddress(url);
    if (!place) return void location.reload();
    const entry: Entry = isEntry(e.state)
      ? e.state
      : { place, scrollY: this.page.y, focus: null, inside: true };
    if (!isEntry(e.state)) history.replaceState(entry, "", url.href);
    if (url.pathname === this.shown) {
      // A step, or the same words: nothing to fetch.
      this.giveUp();
      this.tour.focus.leaves();
      this.tour.light(entry.place);
      this.placed(entry.place);
      this.restore(entry);
      return;
    }
    void this.go(url.href, entry);
  };

  /** Returns an entry's scroll position and its focus. */
  private restore(entry: Entry) {
    this.tour.setMore(Boolean(entry.more));
    this.page.y = entry.scrollY;
    this.tour.focus.goes(entry.focus);
    // A keyboard click can save the entry before the browser scrolls to the focused link.
    const target = document.activeElement as HTMLElement | null;
    if (target?.closest("dialog[open]") || (target?.matches(".narrow-callouts[open] a") && labelOutsideViewport(target)))
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // --- a step is a fragment -------------------------------------------------

  private step(url: URL) {
    const place = this.routes.placeFromAddress(url)!;
    // A step is a navigation like any other: it takes a number, so a page
    // still arriving for an earlier selection is dropped when it lands.
    this.giveUp();
    this.save();
    const from = present();
    // The step has the focus where the visitor chose it.
    this.tour.focus.here();
    this.push({
      place, scrollY: this.page.y, focus: this.tour.focus.name,
      inside: from?.inside ?? false, steps: (from?.steps ?? 0) + 1,
    }, url.href);
    this.tour.light(place);
    this.placed(place);
    this.scrollToStep(place);
  }

  private scrollToStep(place: Place) {
    const step = stepIn(place);
    if (step) this.tour.current()?.querySelector(`#step-${step}`)?.scrollIntoView({ block: "nearest" });
  }

  /** The sequence stopped in a step without the visitor choosing it: the entry
   * that is there names the step, and none is added. */
  nameStep(step: number) {
    const entry = present();
    if (entry?.place.at === "part") this.name({ ...entry.place, step });
  }
  private push(entry: Entry, address: string) {
    history.pushState(entry, "", address);
    this.counts.pushes += 1;
  }
  /** The entry that is there names this place from here on. */
  name(place: Place) {
    history.replaceState({ ...history.state, place }, "", this.routes.addressFromPlace(place));
  }

  // --- Close ----------------------------------------------------------------

  close() {
    const entry = present();
    // Close leaves the thing, not its last step: back past every step taken
    // within this address to the entry the visitor came from.
    if (entry?.inside) return history.go(-((entry.steps ?? 0) + 1));
    // An address opened directly closes to a part's level, and to the ground for a wire
    // and the manifest. "01" is the first level. What stands on the horizon has none.
    const place = entry?.place ?? this.routes.placeFromAddress(new URL(location.href))!;
    const level = place.at === "part" && LEVELS[Number(this.data.parts[place.part]?.level) - 1];
    void this.go(place.at === "climb" ? this.routes.addressFromPlace(place) : this.routes.addressOf(level ? { level } : { ground: true }));
  }
}
