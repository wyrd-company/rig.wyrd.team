// The frames stage: the second implementation of the-scene's `Stage`, which
// shows rendered pictures and answers where parts are from their records,
// as docs/technical-designs/frames.yml, `the-frames-stage`, describes it.
//
// - `show` looks the place's address up in the shots the build computed
//   with `shotFor` (the same function the page was built with). When the
//   shot changes it veils the picture at once, fetches the picture and its
//   record, decodes the picture, and only then swaps both in together.
//   `arrived` and `settled` are false from the request until the swap. Where
//   the page's own picture is of that shot, it is shown in place of the veil.
// - A picture is asked for as an image, which is how the page asks for it, so
//   that each engine answers with the one it holds. WebKit keeps no picture for
//   a `fetch`, and would load the page's a second time.
// - A picture or record that fails, or has not come within eight seconds,
//   leaves the stage veiled, settled and failed. A request overtaken by a
//   newer one is dropped. Every request ends in a picture or that state.
// - `where` reads the record through `fixFrom`, with the picture placed by
//   the same `fit`, so a sheet that rises moves the picture and its tags as one.
// - It fetches ahead only the next stop of the climb, when the browser is
//   idle and the visitor has not asked for reduced data.

import type { Place, Routes } from "./routes.ts";
import type { Stage, State, Shown, Box, Fix } from "./stage.ts";
import { fit, fixFrom } from "./frame-fit.ts";
import { slideFor, type Kept } from "./slide.ts";
import type { FrameRecord, FrameSet, Fitted } from "./frame-fit.ts";

export type FramesData = {
  frames: { base: string; files: Record<FrameSet, Record<string, [string, string]>> };
  /** For each address and step: in each set, [shot, marks, filled step index]. */
  shots: Record<string, Record<FrameSet, [string, string[], number | null]>>;
};

type Loaded = { key: string; img: HTMLImageElement; record: FrameRecord };

const isStep = (key: string | undefined) => !!key?.startsWith("container-step-");

/** How long a picture may take before the stage says it failed. */
export const PICTURE_TIMEOUT_MS = 8000;

/** Whether the visitor has asked for less to be sent. */
export function savesData() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !!connection?.saveData || matchMedia("(prefers-reduced-data: reduce)").matches;
}

/** The page's own picture, where it has come. */
export function pagePicture(container: HTMLElement) {
  const img = container.querySelector<HTMLImageElement>("img[data-frame-img]");
  return img?.complete && img.naturalWidth ? img : null;
}

/** Shows the page's own picture over the stage, where it stands, until the
 * function this gives is called. */
export function keepOver(img: HTMLImageElement) {
  const position = getComputedStyle(img).position.replace("static", "relative");
  Object.assign(img.style, { visibility: "visible", position, zIndex: "2", pointerEvents: "none" });
  return () => img.removeAttribute("style");
}

/** Loads a picture and decodes it, unless it is given up first. */
async function decodedImage(src: string, signal?: AbortSignal) {
  const img = new Image();
  const giveUp = () => img.removeAttribute("src");
  signal?.addEventListener("abort", giveUp);
  try {
    img.src = src;
    await img.decode();
    return img;
  } finally {
    signal?.removeEventListener("abort", giveUp);
  }
}

export class FramesStage implements Stage {
  readonly kind = "frames" as const;
  readonly root: HTMLDivElement;
  ready: Promise<void> = Promise.resolve();
  onsettle: (() => void) | null = null;

  /** The shot asked for, and the one shown (null while veiled). */
  private wanted = "";
  private current: Loaded | null = null;
  private version = 0;
  private settled = true;
  private failed = false;
  private timer = 0;
  private controller: AbortController | null = null;
  private box: Box = { width: 0, height: 0, clear: { top: 0, right: 0, bottom: 0, left: 0 } };
  private placed: Fitted | null = null;
  private kept: Kept | null = null;
  /** Decoded pictures, at most three: the one shown, the one before, and one fetched ahead. */
  private decoded = new Map<string, Loaded>();
  private pending = new Map<string, { task: Promise<Loaded>; signal?: AbortSignal }>();
  private veil: HTMLDivElement;
  /** Ends the showing of the page's own picture. */
  private uncover = () => {};
  private idle = 0;
  /** What was swapped in, in order, for the suite to read. */
  readonly log: { key: string; address: string; at: number }[] = [];

  constructor(
    private frame: HTMLElement,
    readonly set: FrameSet,
    private data: FramesData,
    private routes: Routes,
    private veilText: string,
    /** What the desk's picture is moved over for. */
    private keptIn: (place: Place) => Kept | null = () => null,
  ) {
    this.root = document.createElement("div");
    this.root.className = "stage frames-stage";
    this.root.dataset.stage = "frames";
    this.root.dataset.set = set;
    this.veil = document.createElement("div");
    this.veil.className = "veil";
    this.veil.innerHTML = `<p class="veil-note"><svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span></span></p>`;
    this.veil.querySelector("span")!.textContent = veilText;
    this.root.append(this.veil);
    frame.append(this.root);
    this.mark();
  }

  /** The shot and marks an address shows in this set. */
  private lookup(place: Place) {
    const address = this.routes.addressFromPlace(place);
    // The table is keyed by the site's addresses, at the root.
    const key = address.slice(this.routes.base.length);
    const entry = this.data.shots[key] ?? this.data.shots[key.split("#")[0]];
    return { address, entry: entry?.[this.set] ?? null };
  }

  show(state: State): Shown {
    const { address, entry } = this.lookup(state.place);
    if (!entry) {
      // An address the build gave no frame: the stage says so, like a failure.
      this.wanted = "";
      this.veilNow();
      this.end(true);
      return this.shown();
    }
    const [shot] = entry;
    this.kept = this.set === "desk" ? this.keptIn(state.place) : null;
    if (shot === this.wanted) {
      this.place();
      return this.shown();
    }
    this.wanted = shot;
    const n = ++this.version;
    this.controller?.abort();
    clearTimeout(this.timer);
    const hit = this.decoded.get(shot);
    if (hit) {
      this.swap(hit, address);
      return this.shown();
    }
    // The place changed: veil the old picture at once, and wait.
    this.veilNow();
    const own = pagePicture(this.frame);
    if (own?.currentSrc.endsWith(`/${this.data.frames.files[this.set][shot]?.[0]}`)) this.uncover = keepOver(own);
    this.settled = false;
    this.failed = false;
    this.mark();
    const controller = (this.controller = new AbortController());
    this.timer = window.setTimeout(() => {
      if (n !== this.version) return;
      // The failed state is final for this request: retire it, so that a
      // picture arriving late, one fetched ahead included, is not swapped in.
      this.version += 1;
      controller.abort();
      this.end(true);
    }, PICTURE_TIMEOUT_MS);
    this.load(shot, controller.signal).then(
      (loaded) => {
        if (n !== this.version) return; // overtaken: dropped
        clearTimeout(this.timer);
        this.swap(loaded, address);
      },
      () => {
        if (n !== this.version) return;
        clearTimeout(this.timer);
        this.end(true);
      },
    );
    return this.shown();
  }

  /** A picture stands still, so the visitor arrives as it settles. */
  private shown(): Shown {
    return { arrived: this.settled, settled: this.settled, failed: this.failed };
  }

  /** Fetches a picture and its record and decodes the picture. */
  private load(key: string, signal?: AbortSignal): Promise<Loaded> {
    const hit = this.decoded.get(key);
    if (hit) return Promise.resolve(hit);
    // A fetch already under way for this picture is shared, unless the
    // request that started it has been abandoned.
    const inflight = this.pending.get(key);
    if (inflight && !inflight.signal?.aborted) return inflight.task;
    const files = this.data.frames.files[this.set][key];
    if (!files) return Promise.reject(new Error(`no frame ${key}`));
    const base = this.data.frames.base;
    const task = (async () => {
      const [record, img] = await Promise.all([
        fetch(base + files[1], { signal }).then((r) => {
          if (!r.ok) throw new Error(`record ${r.status}`);
          return r.json() as Promise<FrameRecord>;
        }),
        decodedImage(base + files[0], signal),
      ]);
      img.alt = "";
      img.className = "frame-picture";
      img.dataset.shot = key;
      const loaded = { key, img, record };
      this.keep(loaded);
      return loaded;
    })();
    this.pending.set(key, { task, signal });
    task.finally(() => this.pending.get(key)?.task === task && this.pending.delete(key)).catch(() => {});
    return task;
  }

  /** Keeps at most three decoded pictures: the one shown, the one wanted, and
   * the page's own or else the most recent other. The page has its own in any
   * case, and WebKit can fetch it again where the words have a copy of it. */
  private keep(loaded: Loaded) {
    const own = pagePicture(this.frame)?.currentSrc;
    this.decoded.delete(loaded.key);
    this.decoded.set(loaded.key, loaded);
    for (const [key, { img }] of this.decoded) {
      if (this.decoded.size <= 3) break;
      if (img.src !== own && key !== this.current?.key && key !== this.wanted && key !== loaded.key) this.decoded.delete(key);
    }
  }

  /** Swaps the picture and its record in together, and settles. */
  private swap(loaded: Loaded, address: string) {
    // One of the container's steps fades over the one before it. Any other
    // picture takes the place of the last, which a veil may have covered.
    const old = this.root.querySelector<HTMLImageElement>("img.frame-picture:not(.leaving)");
    const fades = !!old && this.veil.hidden && isStep(this.current?.key) && isStep(loaded.key) && old !== loaded.img;
    for (const img of this.root.querySelectorAll("img.frame-picture")) if (img !== old || !fades) img.remove();
    this.current = loaded;
    loaded.img.classList.remove("leaving");
    this.root.prepend(loaded.img);
    if (fades) {
      // Leave a copy to fade, since the picture itself can be asked for again.
      const leaving = old.cloneNode() as HTMLImageElement;
      leaving.classList.add("leaving");
      old.replaceWith(leaving);
      leaving.addEventListener("animationend", () => leaving.remove(), { once: true });
    }
    this.place();
    this.veil.hidden = true;
    this.log.push({ key: loaded.key, address, at: performance.now() });
    this.end(false);
    this.ahead(address);
  }

  private veilNow() {
    this.uncover();
    this.veil.hidden = false;
  }

  private end(failed: boolean) {
    this.settled = true;
    this.failed = failed;
    this.uncover();
    if (failed) this.veilNow();
    this.mark();
    this.onsettle?.();
  }

  /** State on the element, for styles and for the suite. */
  private mark() {
    this.root.dataset.shot = this.veil.hidden ? (this.current?.key ?? "") : "";
    this.root.dataset.wanted = this.wanted;
    this.root.dataset.settled = String(this.settled);
    this.root.toggleAttribute("data-veiled", !this.veil.hidden);
    this.root.toggleAttribute("data-failed", this.failed);
  }

  /** Places the shown picture by `fit`. */
  private place() {
    if (!this.current || !this.box.width) return;
    const p = (this.placed = fit(this.current.record, this.box)), entry = this.kept && this.current.record.parts[this.kept.part];
    if (entry) {
      const { x, y } = slideFor(fixFrom(entry, p), p, this.kept!.round);
      p.x += x;
      p.y += y;
    }
    Object.assign(this.current.img.style, {
      width: `${p.w}px`,
      height: `${p.h}px`,
      transform: `translate(${p.x}px, ${p.y}px)`,
    });
  }

  /** Fetches the picture of a place that is about to be shown. */
  prefetch(place: Place) {
    const [shot] = this.lookup(place).entry ?? [];
    if (shot && !this.decoded.has(shot)) void this.load(shot).catch(() => {});
  }

  /** Fetches the next stop of the climb ahead, when the browser is idle. */
  private ahead(address: string) {
    const climb = this.routes.climb;
    const i = climb.indexOf(address);
    if (i < 0 || i >= climb.length - 1) return;
    if (savesData()) return;
    const next = this.data.shots[climb[i + 1].slice(this.routes.base.length)]?.[this.set]?.[0];
    if (!next || this.decoded.has(next)) return;
    const run = () => void this.load(next).catch(() => {});
    if ("requestIdleCallback" in window) this.idle = requestIdleCallback(run, { timeout: 2000 });
    else this.idle = globalThis.setTimeout(run, 200) as unknown as number;
  }

  clearArea() { return this.placed!; }

  where(part: string): Fix | null {
    const entry = this.current?.record.parts[part];
    if (!entry || !this.placed || !this.veil.hidden) return null;
    return fixFrom(entry, this.placed);
  }

  partAt(): string | null {
    return null; // a picture is not hit-tested; every selection is a named link
  }

  resize(box: Box) {
    this.box = box;
    this.place();
  }

  dispose() {
    this.version += 1;
    this.controller?.abort();
    clearTimeout(this.timer);
    if ("cancelIdleCallback" in window) cancelIdleCallback(this.idle);
    this.decoded.clear();
    this.uncover();
    this.root.remove();
  }

  /** For the suite: whether the stage is settled and failed. */
  get status() {
    return { settled: this.settled, failed: this.failed, shot: this.veil.hidden ? (this.current?.key ?? null) : null, wanted: this.wanted };
  }
}
