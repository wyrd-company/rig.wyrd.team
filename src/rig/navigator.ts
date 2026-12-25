// The navigator: the one owner of history, the address bar, the fetch of a
// page's words and the restoring of scroll and focus, as
// docs/technical-designs/content-and-pages.yml, `navigation`, describes it.
// Nothing else in the Rig calls `history`, or `fetch` for a page.

import type { Place, Routes } from "./routes.ts";
import { LEVELS, spike } from "./routes.ts";
import type { Tour, RigData } from "./tour.ts";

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

const isEntry = (v: unknown): v is Entry =>
  !!v && typeof v === "object" && "place" in v && "scrollY" in v && "inside" in v;

function stillOverlays(doc: Document) {
  return [...doc.querySelectorAll("[data-frame] > [data-still] > :is(style, .marks, .phone-still-tags)")];
}

// The link’s hit area can cross the viewport edge while its label still fits.
function labelOutsideViewport(link: HTMLElement) {
  const label = document.createRange();
  label.selectNodeContents(link);
  const { top, bottom } = label.getBoundingClientRect();
  return top < 0 || bottom > window.innerHeight;
}

export class Navigator {
  private seq = 0;
  private controller: AbortController | null = null;
  /** The path whose words are shown now. */
  private shown = "";
  /** Words already accepted in this tab, for Back and Forward. A cache of
   * pages, not of state: history stays the only record of where to go. */
  private pages = new Map<string, { article: Element; title: string; overlays: Element[] }>();
  private saveTimer = 0;
  /** Requests started and pushes made, for the suite to read. */
  readonly counts = { requests: 0, pushes: 0, fullLoads: 0 };
  /** A control that exists only once the picture settles (a tag over it),
   * to be focused then, unless the visitor has moved focus from the heading. */
  private pendingFocus: { id: string; from: HTMLElement | null } | null = null;
  private placeFromAddress: Routes["placeFromAddress"];
  private addressFromPlace: Routes["addressFromPlace"];
  private addressOf: Routes["addressOf"];

  constructor(
    private tour: Tour,
    private data: RigData,
    private build: string,
    private placed: (place: Place) => void,
    routes: Routes = spike,
  ) {
    this.placeFromAddress = routes.placeFromAddress;
    this.addressFromPlace = routes.addressFromPlace;
    this.addressOf = routes.addressOf;
  }

  start() {
    history.scrollRestoration = "manual";
    const url = new URL(location.href);
    const place = this.placeFromAddress(url);
    if (!place) return;
    const kept = isEntry(history.state) ? history.state : null;
    const entry: Entry = kept
      ? { ...kept, place }
      : { place, scrollY: window.scrollY, focus: null, inside: false };
    history.replaceState(entry, "", url.href);

    const article = document.querySelector("article[data-words]");
    if (article) {
      this.shown = url.pathname;
      this.pages.set(url.pathname, { article: article.cloneNode(true) as Element, title: document.title, overlays: stillOverlays(document).map(el => el.cloneNode(true) as Element) });
      this.tour.show(place, article);
      this.placed(place);
    }
    if (kept) this.restore(kept);

    document.addEventListener("click", this.onClick);
    window.addEventListener("popstate", this.onPop);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    document.addEventListener("focusin", this.onFocus);
    window.addEventListener("pagehide", () => this.save());
    this.tour.onMore = open => this.changeMore(open);
    this.tour.onClose = () => this.close();
    this.tour.onSettled = () => this.settled();
  }

  /** The stage settled: a control that needed the picture can take focus. */
  private settled() {
    const pending = this.pendingFocus;
    if (!pending) return;
    const target = document.getElementById(pending.id);
    if (!target) return;
    this.pendingFocus = null;
    const active = document.activeElement;
    if (active === pending.from || active === document.body || active === null) target.focus({ preventScroll: true });
  }

  // --- links are links ----------------------------------------------------

  private onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || a.hasAttribute("download") || a.hasAttribute("data-rig-ignore")) return;
    if (a.target && a.target !== "_self") return;
    const url = new URL(a.href);
    if (url.origin !== location.origin) return;
    if (!this.placeFromAddress(url)) return; // a note, or anything else: the browser's
    e.preventDefault();
    if (url.pathname === this.shown && url.hash) this.step(url);
    else void this.go(url.href);
  };

  // --- the current entry's scroll and focus --------------------------------

  /** Writes the present scroll position and focused control into the
   * current entry. */
  private save() {
    clearTimeout(this.saveTimer);
    if (!isEntry(history.state)) return;
    const active = document.activeElement as HTMLElement | null;
    const focus = active && active !== document.body && active.id ? active.id : null;
    const next = { ...history.state, scrollY: window.scrollY, focus };
    if (next.scrollY !== history.state.scrollY || next.focus !== history.state.focus)
      history.replaceState(next, "", location.href);
  }
  private onScroll = () => {
    clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => this.save(), 120);
  };
  private onFocus = () => this.save();

  // --- go -------------------------------------------------------------------

  async go(address: string, pop: Entry | null = null): Promise<Outcome> {
    const id = ++this.seq;
    this.counts.requests += 1;
    this.controller?.abort();
    const controller = (this.controller = new AbortController());
    const url = new URL(address, location.href);
    if (!pop) this.save();

    let page = pop ? this.pages.get(url.pathname) : undefined;
    if (!page) {
      let response: Response;
      try {
        response = await fetch(url.pathname, { signal: controller.signal, headers: { accept: "text/html" } });
      } catch (err) {
        if (id !== this.seq || (err as Error).name === "AbortError") return "overtaken";
        return this.offline(url, pop);
      }
      if (id !== this.seq) return "overtaken";
      if (!response.ok) return this.fullLoad(url, pop);
      let html: string;
      try {
        html = await response.text();
      } catch (err) {
        if (id !== this.seq || (err as Error).name === "AbortError") return "overtaken";
        return this.offline(url, pop);
      }
      if (id !== this.seq) return "overtaken";
      const doc = new DOMParser().parseFromString(html, "text/html");
      const article = doc.querySelector<HTMLElement>("article[data-words]");
      if (!article || article.dataset.address !== url.pathname) return this.fullLoad(url, pop);
      if (article.dataset.build !== this.build) return this.fullLoad(url, pop);
      page = { article, title: doc.title, overlays: stillOverlays(doc) };
      this.pages.set(url.pathname, { article: article.cloneNode(true) as Element, title: doc.title, overlays: page.overlays });
    }

    // Accepted: in one step, push, place, words, title and focus.
    const place = pop?.place ?? this.placeFromAddress(url)!;
    if (!pop) {
      history.pushState({ place, scrollY: 0, focus: null, inside: true, steps: 0 } satisfies Entry, "", url.href);
      this.counts.pushes += 1;
    }
    this.shown = url.pathname;
    this.pendingFocus = null;
    this.tour.show(place, document.importNode(page.article, true), page.overlays);
    this.placed(place);
    document.title = page.title;
    if (pop) this.restore(pop);
    else {
      if (place.at === "climb") window.scrollTo(0, 0);
      // On the desk the Rig flies there, at the top of the page. A phone goes on
      // to the words, which are under a picture that fills its window.
      this.tour.heading()?.focus({ preventScroll: place.at !== "climb" || this.tour.onDesk });
      if (place.at !== "climb" && place.step) this.scrollToStep(place.step);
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
  private fullLoad(url: URL, pop: Entry | null): Outcome {
    this.counts.fullLoads += 1;
    if (pop) location.replace(url.href);
    else location.assign(url.href);
    return "loading";
  }

  private changeMore(open: boolean) {
    const entry = history.state;
    if (!isEntry(entry)) return;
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
    history.pushState(sheet, "", location.href);
    this.counts.pushes += 1;
  }

  // --- Back and Forward ----------------------------------------------------

  private onPop = (e: PopStateEvent) => {
    clearTimeout(this.saveTimer); // a pending write would land on the new entry
    const url = new URL(location.href);
    const place = this.placeFromAddress(url);
    if (!place) return void location.reload();
    const entry: Entry = isEntry(e.state)
      ? e.state
      : { place, scrollY: window.scrollY, focus: null, inside: true };
    if (!isEntry(e.state)) history.replaceState(entry, "", url.href);
    if (url.pathname === this.shown) {
      // A step, or the same words: nothing to fetch.
      this.seq += 1;
      this.controller?.abort();
      this.tour.light(entry.place);
      this.placed(entry.place);
      this.restore(entry);
      return;
    }
    void this.go(url.href, entry);
  };

  /** Returns an entry's scroll position and focus. A control that exists
   * only once the picture has settled gets focus then; the heading has it
   * meanwhile. */
  private restore(entry: Entry) {
    this.tour.setMore(Boolean(entry.more));
    window.scrollTo(0, entry.scrollY);
    const found = entry.focus ? document.getElementById(entry.focus) : null;
    // A control this layout hides, or a link in a closed sheet, cannot take focus.
    const target = found?.getClientRects().length ? found : null;
    const heading = this.tour.heading();
    (target ?? heading)?.focus({ preventScroll: true });
    // A keyboard click can save the entry before the browser scrolls to the focused link.
    if (target?.closest("dialog[open]") || (target?.matches(".narrow-callouts[open] a") && labelOutsideViewport(target)))
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
    this.pendingFocus = !target && entry.focus && /^(callout|marker)-/.test(entry.focus)
      ? { id: entry.focus, from: heading }
      : null;
  }

  // --- a step is a fragment -------------------------------------------------

  private step(url: URL) {
    const place = this.placeFromAddress(url)!;
    // A step is a navigation like any other: it takes a number, so a page
    // still arriving for an earlier selection is dropped when it lands.
    this.seq += 1;
    this.controller?.abort();
    this.save();
    const from = isEntry(history.state) ? history.state : null;
    history.pushState({
      place, scrollY: window.scrollY, focus: (document.activeElement as HTMLElement)?.id || null,
      inside: from?.inside ?? false, steps: (from?.steps ?? 0) + 1,
    } satisfies Entry, "", url.href);
    this.counts.pushes += 1;
    this.tour.light(place);
    this.placed(place);
    if (place.at !== "climb" && place.step) this.scrollToStep(place.step);
  }

  private scrollToStep(step: number) {
    this.tour.current()?.querySelector(`#step-${step}`)?.scrollIntoView({ block: "nearest" });
  }

  /** The sequence stopped in a step without the visitor choosing it: the entry
   * that is there names the step, and none is added. */
  nameStep(step: number) {
    const entry = isEntry(history.state) ? history.state : null;
    if (!entry || entry.place.at !== "part") return;
    const place = { ...entry.place, step };
    history.replaceState({ ...entry, place }, "", this.addressFromPlace(place));
  }

  // --- Close ----------------------------------------------------------------

  close() {
    const entry = isEntry(history.state) ? history.state : null;
    // Close leaves the thing, not its last step: back past every step taken
    // within this address to the entry the visitor came from.
    if (entry?.inside) return history.go(-((entry.steps ?? 0) + 1));
    void this.go(this.defaultFor(entry?.place ?? this.placeFromAddress(new URL(location.href))!));
  }

  /** Where Close goes for an address opened directly: a part's level, the
   * ground for a wire and the manifest. */
  private defaultFor(place: Place): string {
    if (place.at === "part") {
      const level = this.data.parts[place.part]?.level;
      const i = ["01", "02", "03", "04"].indexOf(level ?? "");
      return i >= 0 ? this.addressOf({ level: LEVELS[i] }) : this.addressOf({ ground: true });
    }
    if (place.at === "climb") return this.addressFromPlace(place);
    return this.addressOf({ ground: true });
  }
}
