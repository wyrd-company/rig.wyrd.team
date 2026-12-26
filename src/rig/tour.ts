// The tour: the page furniture over the stage. It puts words where the place
// says they go, lays out callouts and markers from `where()`, lights a step,
// and owns the panel and the status line. It never touches history; the
// navigator does.
//
// Over the frames stage it shows no tags while the stage is unsettled: a
// tag is never laid over a picture that is not its own. When the stage
// settles failed, the status line gives the failed state's message with a
// link that loads the address in full.

import { placeMarkers, placeNames, clamp, type NamePlace } from "./marker-layout.ts";
import { landingTagSpots, phoneTagBox, phoneTagOffsets } from "./phone-tag-layout.ts";
import { edgeSide } from "./frame-fit.ts";
import type { Place, Routes } from "./routes.ts";
import { LEVELS, LANDINGS, spike, frameOf } from "./routes.ts";
import type { StageHost, Choice } from "./host.ts";
import type { FramesData } from "./frames-stage.ts";
import { FramesStage } from "./frames-stage.ts";
import { stepOf, markLabel } from "./shots.ts";

// Offsets in picture widths from the measured fitting to open space.
const deskOffsets: Readonly<Record<string, Readonly<Record<string, readonly [number, number]>>>> = {
  workbench: {
    "rack-plan-build-release": [-0.19, 0.04],
    "rack-agents-search-comms": [0.16, -0.035],
    "rack-evidence-publishing": [-0.09, -0.06],
    "rack-shell-data-infra": [-0.17, 0.01],
    "rack-workspace-commands": [0.02, -0.05],
    boat: [0.14, 0.065],
    beholder: [0.13, 0],
  },
  frame: {
    "operators-and-agents": [-0.14, -0.13],
    "lantern-designing": [0.17, 0.02],
    "kaizen-locker": [0.03, 0.09],
  },
  own: {
    "operators-and-agents": [-0.16, -0.13],
    "lantern-task-authoring": [0, 0.09],
    "lantern-task-ownership": [0, -0.09],
    "lantern-epic-planning": [0.08, -0.09],
    "lantern-epic-orchestration": [0.02, 0.09],
  },
  merge: {
    "operators-and-agents": [0.14, -0.14],
    "instruction-pennants": [0, 0.09],
    "skills-repository": [0.17, 0.01],
  },
  prove: {
    "operators-and-agents": [-0.13, -0.17],
    "lantern-executing": [-0.17, 0],
    "lantern-boat": [0.11, -0.05],
    "lantern-public-assets": [0.21, 0.13],
    "lantern-reporting": [0.19, 0.02],
  },
};

export type RigData = {
  build: string;
  parts: Record<string, { name: string; level: string; kind: string; on: string | null; address: string }>;
  places: Record<string, { address: string; callouts: { part: string; text: string; phoneText?: string; line: string; address: string }[] }>;
  wires: Record<string, { name: string; address: string; steps: string[] }>;
  states: Record<string, string>;
  controls: Record<string, string>;
} & Partial<FramesData>;

/** Where a place's words go: the page's own column, or the panel. */
export const slotOf = (place: Place) => (place.at === "climb" ? "page" : "panel");

export function placeSlug(place: Place): string | null {
  if (place.at !== "climb") return null;
  const s = Math.round(place.station);
  if (s === 0) return "ground";
  if (s >= 1 && s <= 4) return LEVELS[s - 1];
  if (s >= 5 && s <= 9) return LANDINGS[s - 5];
  return null;
}

type Tag = (id: string, make: () => HTMLAnchorElement | HTMLSpanElement) => HTMLElement;

/** A picture of nothing, that no server is asked for. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export class Tour {
  readonly read: HTMLElement;
  readonly frame: HTMLElement;
  readonly panel: HTMLElement;
  readonly panelBody: HTMLElement;
  readonly status: HTMLElement;
  private callouts: HTMLElement;
  private place: Place | null = null;
  private more: { home: HTMLElement; button: HTMLButtonElement; dialog: HTMLDialogElement } | null = null;
  private moreHadFocus = false;
  onMore: (open: boolean) => void = () => {};
  private previousNames = new Map<string, NamePlace>();
  private stillOverlays: Element[] | null = null;
  /** Whether the window is a phone's, by the page's own markup. */
  private narrow: MediaQueryList | null = null;
  /** What the status line says about the stage, kept until the next load. */
  private stageNote = "";
  /** Whether the status line now reports a picture that failed. */
  private pictureFailed = false;
  onClose: () => void = () => {};
  /** Called when the stage settles, after the tags are laid out. */
  onSettled: () => void = () => {};

  constructor(private data: RigData, private host: () => StageHost, private routes: Routes = spike) {
    this.read = document.querySelector("[data-read]")!;
    this.frame = document.querySelector("[data-frame]")!;
    this.holdStill();
    this.callouts = document.createElement("div");
    this.callouts.className = "callouts";
    this.frame.append(this.callouts);

    this.panel = document.createElement("aside");
    this.panel.className = "panel";
    this.panel.hidden = true;
    const close = document.createElement("button");
    close.type = "button";
    close.id = "rig-close";
    close.className = "panel-close";
    close.addEventListener("click", () => this.onClose());
    this.panelBody = document.createElement("div");
    this.panel.append(close, this.panelBody);
    this.panel.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.onClose();
      }
    });

    this.status = document.createElement("p");
    this.status.className = "rig-status";
    this.status.setAttribute("role", "status");
    document.body.append(this.panel, this.status);
  }

  /** The words element now shown for the address, if any. */
  current(): HTMLElement | null {
    if (!this.place) return null;
    const slot = slotOf(this.place) === "page" ? this.read : this.panelBody;
    return slot.querySelector("article[data-words]");
  }

  /** Puts a place's words in place, in one step. */
  show(place: Place, article: Element, stillOverlays: Element[] | null = null) {
    this.stillOverlays = stillOverlays;
    this.setMore(false);
    if (this.more) {
      // The previous article can still be read behind a part's panel.
      const { home, button, dialog } = this.more;
      const details = home.querySelector("details")!;
      this.listBlockedTags(new Set());
      details.append(dialog.querySelector("ul")!);
      details.hidden = button.hidden;
      button.hidden = true;
      home.append(button);
      this.more = null;
      this.moreHadFocus = false;
    }
    this.place = place;
    if (slotOf(place) === "page") {
      this.read.replaceChildren(article);
      this.closePanel();
    } else {
      const type = (article as HTMLElement).dataset.type ?? "part";
      this.panel.dataset.type = type;
      const close = this.panel.querySelector<HTMLButtonElement>("#rig-close")!;
      close.textContent = type === "wire" ? this.label("close_panel")
        : type === "manifest" ? this.label("close_manifest") : this.label("close_plate");
      this.panel.setAttribute("aria-labelledby", article.getAttribute("aria-labelledby") ?? "");
      this.panelBody.replaceChildren(article);
      this.panel.scrollTop = 0;
      this.panel.hidden = false;
      document.documentElement.classList.add("rig-panel");
    }
    this.prepareMore(article);
    this.light(place);
    this.pictureFailed = false;
    this.say("");
    // The panel changed the clear area: the host lays the stage out again,
    // which shows the place and lays out the tags.
    this.host().resize();
  }

  private label(key: string) {
    return this.data.controls[key];
  }

  closePanel() {
    this.panel.hidden = true;
    this.panelBody.replaceChildren();
    document.documentElement.classList.remove("rig-panel");
  }

  /** Lights the step the place names, and no other. */
  light(place: Place) {
    this.place = place;
    const step = place.at === "climb" || place.at === "manifest" ? null : place.step;
    const words = this.current();
    for (const li of words?.querySelectorAll("ol.steps > li") ?? []) li.removeAttribute("aria-current");
    if (step) words?.querySelector(`#step-${step}`)?.setAttribute("aria-current", "step");
  }

  /** The heading of the words now shown. */
  heading(): HTMLElement | null {
    return this.current()?.querySelector<HTMLElement>("h1[tabindex]") ?? null;
  }

  /** Upgrade the reading page's disclosure using the same list of plain links. */
  private prepareMore(article: Element) {
    const narrow = article.querySelector<HTMLDetailsElement>(".narrow-callouts");
    if (narrow) narrow.querySelector("summary")!.onclick = event => {
      event.preventDefault();
      this.onMore(!narrow.open);
    };
    const home = article.querySelector<HTMLElement>("[data-phone-callouts]");
    const dialog = home?.querySelector("dialog");
    if (!home || !dialog?.showModal) return;
    const details = home.querySelector("details")!;
    const button = home.querySelector<HTMLButtonElement>(".more-button")!;
    const list = details.querySelector("ul")!;
    const first = list.querySelector("li:not([hidden]) a");
    first?.setAttribute("autofocus", "");
    dialog.append(list);
    details.hidden = true;
    button.hidden = !first;
    // A layout that hides the focused invoker drops focus without moving it,
    // so remember that it held focus until the reader moves on.
    button.onfocus = () => { this.moreHadFocus = true; };
    button.onblur = event => {
      if (event.relatedTarget || button.getClientRects().length) this.moreHadFocus = false;
    };
    button.onclick = () => {
      button.focus({ preventScroll: true });
      this.onMore(true);
    };
    dialog.querySelector("button")!.onclick = () => this.onMore(false);
    dialog.oncancel = event => {
      event.preventDefault();
      this.onMore(false);
    };
    this.more = { home, button, dialog };
  }

  /** Open the sheet only where its invoker is visible. Report its actual state. */
  setMore(open: boolean): boolean {
    const narrow = this.current()?.querySelector<HTMLDetailsElement>(".narrow-callouts");
    if (narrow) {
      narrow.open = open && !!narrow.getClientRects().length;
      if (narrow.open) return true;
    }
    if (!this.more) return false;
    const { button, dialog } = this.more;
    if (open && !dialog.open && button.getClientRects().length) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      dialog.querySelector('[role="status"]')!.replaceChildren();
    }
    button.setAttribute("aria-expanded", String(dialog.open));
    return dialog.open;
  }

  /** The fixed overflow and any tags crowded out by the crop share one sheet. */
  private listBlockedTags(blocked: Set<string>) {
    if (!this.more) return;
    const { button, dialog } = this.more;
    const tags = dialog.querySelectorAll<HTMLElement>("li[data-tag]");
    if (!tags.length) return;
    for (const row of tags) row.hidden = !blocked.has(row.dataset.tag!);
    const links = dialog.querySelectorAll<HTMLAnchorElement>("li:not([hidden]) a");
    dialog.querySelector("[autofocus]")?.removeAttribute("autofocus");
    if (links.length) links[0].autofocus = true;
    button.hidden = !links.length;
    button.textContent = `${links.length} more here`;
  }

  /** Only the invoker moves between the reading page and the phone picture.
   * The dialog and its focused link keep their place through a rotation. */
  private dockMore(phone: boolean) {
    if (!this.more) return;
    const { home, button, dialog } = this.more;
    const parent = phone ? this.frame : home;
    const active = document.activeElement;
    const focused = active === button || (this.moreHadFocus && (!active || active === document.body));
    if (!focused) this.moreHadFocus = false;
    if (button.parentElement !== parent) parent.append(button);
    if (focused && (document.activeElement !== button || !button.getClientRects().length)) {
      const shown = button.getClientRects().length ? button : this.heading();
      if (shown !== button) this.moreHadFocus = false;
      shown?.focus({ preventScroll: true });
    }
    if (dialog.open && !button.getClientRects().length) {
      this.setMore(false);
      this.onMore(false);
    }
  }

  /** Lays the callouts and markers out from the stage's `where()`; none
   * without a stage, and none while the stage is unsettled. A tag keeps its
   * element across layouts, so focus on it survives a stage being replaced. */
  layout(sheetMoving = false) {
    const host = this.host();
    const stage = host.stage;
    const slug = this.place ? placeSlug(this.place) : null;
    const phone = host.choice === "frames-phone" && stage instanceof FramesStage;
    if (!phone && this.more) this.listBlockedTags(new Set());
    this.dockMore(phone);
    const home = phone && slug ? this.current()?.querySelector<HTMLElement>("[data-phone-callouts]") : null;
    const primary = home?.dataset.phoneCallouts?.split(" ");
    const list = slug ? (this.data.places[slug]?.callouts ?? []) : [];
    if (stage && "setParts" in stage) (stage as { setParts(p: string[]): void }).setParts(list.map((c) => c.part));
    let settled = true;
    let failed = false;
    if (stage && this.place) {
      const r = stage.show({ place: this.place, yaw: 0, walking: false, reducedMotion: false }, 0);
      settled = r.settled;
      failed = !!r.failed;
    }
    const keep = new Set<string>();
    const tag = (id: string, make: () => HTMLAnchorElement | HTMLSpanElement) => {
      keep.add(id);
      let el = this.callouts.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
      if (!el) {
        el = make();
        el.id = id;
        this.callouts.append(el);
      }
      return el;
    };
    this.callouts.toggleAttribute("data-veiled", !settled || failed);
    this.callouts.toggleAttribute("data-landing-tags", !!(phone && slug && landingTagSpots[slug]));
    if (stage && settled && !failed) {
      const blocked = new Set<string>();
      const occupied: DOMRect[] = [];
      const offsets = slug ? (phone ? phoneTagOffsets : deskOffsets)[slug] : undefined;
      // The full rack names reach across the shelves on a narrow desk.
      const shortNames = phone || (slug === "workbench" && matchMedia("(width < 1024px)").matches);
      // Only a permanent More button occupies the corner on every crop.
      if (phone && offsets && this.more?.dialog.querySelector("li:not([data-tag])")) {
        const more = this.more.button.getBoundingClientRect();
        const layer = this.callouts.getBoundingClientRect();
        occupied.push(new DOMRect(more.x - layer.x, more.y - layer.y, more.width, more.height));
      }
      for (const c of list) {
        if (primary && !primary.includes(c.part)) continue;
        const fix = stage.where(c.part);
        if (!fix || fix.seen !== "seen") continue;
        const label = shortNames && c.phoneText ? c.phoneText : c.text;
        const a = tag(`callout-${c.part}`, () => {
          const a = document.createElement("a");
          a.className = "callout";
          a.href = c.address;
          return a;
        });
        if (a.textContent !== label) a.textContent = label;
        if (a.title !== c.line) a.title = c.line;
        a.style.left = `${fix.x}px`;
        a.style.top = `${fix.y}px`;
        const offset = offsets?.[c.part];
        a.toggleAttribute("data-angled", !!offset);
        if (stage instanceof FramesStage && offset) {
          const box = phoneTagBox(fix, offset, stage.clearArea(), a.getBoundingClientRect(), occupied);
          if (!box) {
            blocked.add(c.part);
            keep.delete(a.id);
            continue;
          }
          occupied.push(box);
          a.style.transform = `translate(${box.x - fix.x}px, ${box.y - fix.y}px)`;
          // On a narrow bench the labels span the rack ends. Fan the
          // outer leaders past the hoists and eye.
          const outside = phone && slug === "workbench" && (fix.y < box.top || fix.y > box.bottom);
          const toX = outside && c.part === "rack-plan-build-release" ? box.left + 8
            : outside && c.part === "rack-agents-search-comms" ? box.right - 8
            : clamp(fix.x, box.left, box.right);
          this.leader(tag, a.id, fix.x, fix.y, toX, clamp(fix.y, box.top, box.bottom));
        } else if (stage instanceof FramesStage) this.placeLabel(a, fix.x, fix.y, occupied);
      }
      if (phone && slug && landingTagSpots[slug]) {
        this.listBlockedTags(blocked);
        if (this.more?.dialog.open && this.more.button.hidden) {
          this.setMore(false);
          this.onMore(false);
        }
      }
      if (stage instanceof FramesStage && this.place) this.layoutMarks(stage, tag, sheetMoving);
    }
    // A focused tag that is going away hands focus to the heading; the
    // navigator returns it when the stage settles.
    for (const el of [...this.callouts.children]) if (!keep.has(el.id)) el.remove();
    if (stage instanceof FramesStage) this.reportPicture(settled, failed);
    if (!stage) this.stillForPlace();
    else if (this.routes === spike) this.spikeStill();
    else this.dropStill();
  }

  /** Keep labels clickable where several visible fittings share a few pixels.
   * The vertical leader still ends at the measured position on the part. */
  private placeLabel(label: HTMLElement, x: number, y: number, occupied: DOMRect[]) {
    const width = label.offsetWidth, height = label.offsetHeight;
    const left = Math.max(0, Math.min(this.callouts.clientWidth - width, x - width / 2));
    const limit = this.callouts.clientHeight;
    for (let gap = 10; gap <= limit; gap += height + 3) {
      for (const below of [false, true]) {
        const top = below ? y + gap : y - gap - height;
        if (top < 0 || top + height > limit) continue;
        const box = new DOMRect(left, top, width, height);
        if (occupied.some(b => b.left < box.right + 2 && box.left < b.right + 2 && b.top < box.bottom + 2 && box.top < b.bottom + 2)) continue;
        occupied.push(box);
        label.style.transform = `translate(${left - x}px, ${top - y}px)`;
        label.style.setProperty("--pin", `${x - left}px`);
        label.style.setProperty("--leader", `${gap}px`);
        label.toggleAttribute("data-below", below);
        return;
      }
    }
  }

  private leader(tag: Tag, id: string, x: number, y: number, toX: number, toY: number) {
    const line = tag(`leader-${id}`, () => {
      const el = document.createElement("span");
      el.className = "picture-leader";
      el.setAttribute("aria-hidden", "true");
      return el;
    });
    line.style.left = `${x}px`;
    line.style.top = `${y}px`;
    line.style.width = `${Math.hypot(toX - x, toY - y)}px`;
    line.style.transform = `rotate(${Math.atan2(toY - y, toX - x)}rad)`;
  }

  /** The marks `shotFor` gives the address: a marker on each that is seen,
   * an edge marker toward each that is out; a wire's are its steps, each
   * placed from the record's entry for that step (its fitting), as numbered
   * links to the steps, the chosen one filled. */
  private layoutMarks(stage: FramesStage, tag: Tag, sheetMoving: boolean) {
    const place = this.place!;
    const { marks, filled } = stage.shownMarks();
    const area = stage.clearArea();

    const visible = marks.flatMap((name, i) => {
      const fix = stage.where(name);
      if (!fix || fix.seen === "covered") return [];
      const label = markLabel(name, (w) => this.data.wires[w]?.steps, (slug) => this.data.parts[slug]?.name);
      const [x, y] = fix.seen === "off" ? fix.edge! : [fix.x, fix.y];
      const step = place.at === "wire" ? stepOf(name) : null;
      const id = step ? `marker-step-${step.n}` : `marker-${name}`;
      const el = tag(id, () => {
        const pin = document.createElement(step ? "a" : "span");
        pin.className = step ? "marker step-marker" : "marker";
        if (step) pin.append(String(step.n));
        const caption = document.createElement("span");
        caption.className = "marker-label";
        const head = document.createElement("span");
        head.className = "marker-head";
        head.setAttribute("aria-hidden", "true");
        pin.append(caption, head);
        return pin;
      });
      if (step) {
        // Reuse the focused link even if the next picture shows another wire.
        const href = this.routes.addressOf({ wire: step.wire }, `step-${step.n}`);
        const a = el as HTMLAnchorElement;
        if (a.getAttribute("href") !== href) a.href = href;
        a.setAttribute("aria-label", `Step ${step.n}: ${label}`);
        el.classList.toggle("filled", filled === i);
      }
      if (fix.edge) el.dataset.direction = edgeSide(fix, area)!;
      else delete el.dataset.direction;
      el.dataset.mark = name;
      el.dataset.seen = fix.seen;
      el.classList.toggle("edge-marker", fix.seen === "off");
      const caption = el.firstElementChild as HTMLElement;
      if (caption.textContent !== label) caption.textContent = label;
      el.hidden = false;
      caption.hidden = false;
      return [{ el, caption, x, y, edge: !!fix.edge, step: !!step, chosen: filled === i }];
    });
    // Finish all DOM writes before reading the intrinsic sizes.
    const sizes = visible.map(m => ({ ...m, pin: m.el.getBoundingClientRect(),
      text: m.caption.getBoundingClientRect() }));
    const positions = placeMarkers(sizes, area);
    const names = placeNames(positions.map(p => p.pin), sizes, area,
      sheetMoving ? visible.map(m => this.previousNames.get(m.el.id) ?? null) : []);
    this.previousNames.clear();
    visible.forEach(({ el, caption, x, y }, i) => {
      el.hidden = !positions[i];
      if (el.hidden) return;
      const { pin } = positions[i];
      el.style.left = `${pin.left + pin.width / 2}px`;
      el.style.top = `${pin.top + pin.height / 2}px`;
      const name = names[i];
      caption.hidden = !name;
      if (name) {
        this.previousNames.set(el.id, name);
        caption.style.left = `${name.box.left - pin.left}px`;
        caption.style.top = `${name.box.top - pin.top}px`;
      }
      // A part arrow touches its target unless another marker pushed it aside.
      const { dx, dy } = positions[i];
      if ((!visible[i].edge || visible[i].step || dx || dy)
        && Math.hypot(pin.left + pin.width / 2 - x, pin.top + pin.height / 2 - y) > 0.1) {
        this.leader(tag, el.id, x, y, pin.left + pin.width / 2, pin.top + pin.height / 2);
      }
    });
  }

  /** The status line follows the stage: the failed message and a link that
   * loads the address in full, until the next picture arrives. */
  private reportPicture(settled: boolean, failed: boolean) {
    if (failed && settled && this.place && !this.pictureFailed) {
      this.pictureFailed = true;
      const href = this.routes.addressFromPlace(this.place);
      this.say(this.data.states.picture_failed ?? this.data.states.failed, { href, text: href });
    } else if (!failed && this.pictureFailed) {
      this.pictureFailed = false;
      this.say("");
    }
  }

  /** Called by the host when the stage settles. */
  settled() {
    this.layout();
    this.onSettled();
  }

  /** The page's own picture: its phone source, its AVIF source and its image. */
  private still() {
    const phone = this.frame.querySelector<HTMLSourceElement>("picture source[media]");
    const avif = this.frame.querySelector<HTMLSourceElement>('picture source[type="image/avif"]');
    const img = this.frame.querySelector<HTMLImageElement>("img[data-frame-img]");
    return { phone, avif, img };
  }

  /** Takes the page's own picture off the window's width: from here on the
   * script says which set it shows. Under a stage it is covered, and a window
   * that widens must not make it fetch a picture nobody sees. A picture still
   * arriving is left to arrive, unless it is being changed anyway. */
  private holdStill(changed = false) {
    const { phone, img } = this.still();
    if (!phone || !img) return;
    this.narrow ??= matchMedia(phone.media);
    if (!changed && !img.complete) return void img.addEventListener("load", () => this.holdStill(), { once: true });
    const media = this.narrow.matches ? "all" : "not all";
    if (phone.media !== media) phone.media = media;
  }

  /** The present place's files for the page's own picture. */
  private stillFiles() {
    const frames = this.data.frames;
    if (!frames || !this.place) return null;
    const key = this.routes.addressFromPlace(this.place).slice(this.routes.base.length);
    const entry = this.data.shots?.[key] ?? this.data.shots?.[key.split("#")[0]];
    if (!entry) return null;
    const [avif, , fallback] = frames.files.desk[entry.desk[0]];
    return { phone: frames.base + frames.files.phone[entry.phone[0]][0], avif: frames.base + avif, desk: frames.base + (fallback ?? avif) };
  }

  /** Under a stage nobody sees the page's own picture. One still arriving for
   * a place the visitor has left is given up, so that a window that widens
   * finds no old picture there to choose. */
  private dropStill() {
    const { phone, avif, img } = this.still();
    const files = this.stillFiles();
    if (!img || img.complete || !files || img.src.endsWith(files.desk)) return;
    img.src = BLANK;
    for (const source of [phone, avif]) if (source) source.srcset = BLANK;
  }

  /** The reading layout has no stage: the page's own picture shows the
   * present place, from the frames the data file names. */
  private stillForPlace() {
    if (!this.place) return;
    if (this.routes === spike) return this.spikeStill();
    const files = this.stillFiles();
    if (!files) return;
    const { phone, avif, img } = this.still();
    const changed = !!img && !img.src.endsWith(files.desk);
    if (changed) {
      img.src = files.desk;
      if (phone) phone.srcset = files.phone;
      if (avif) avif.srcset = files.avif;
    }
    this.holdStill(changed);
    if (this.stillOverlays && img) {
      const still = img.closest("[data-still]")!;
      still.querySelectorAll(":scope > :is(style, .marks, .phone-still-tags)").forEach(el => el.remove());
      still.append(...this.stillOverlays.map(el => document.importNode(el, true)));
      this.stillOverlays = null;
    }
    for (const layer of this.frame.querySelectorAll<HTMLElement>(".marks")) {
      const chosen = this.place.at === "wire" ? this.place.step : null;
      layer.dataset.chosen = String(chosen ?? "");
      for (const pin of layer.querySelectorAll(".step-marker"))
        pin.classList.toggle("filled", !!chosen && pin.getAttribute("href") === `#step-${chosen}`);
    }
  }

  /** The navigation spike's stand-in picture, named by its address. */
  private spikeStill() {
    const img = this.frame.querySelector<HTMLImageElement>("img[data-frame-img]");
    if (img && this.place) {
      const src = frameOf(spike.addressFromPlace(this.place)).src;
      if (!img.src.endsWith(src)) img.src = src;
    }
  }

  /** Called by the host when it changes what runs. */
  staged(choice: Choice, why: string) {
    document.documentElement.classList.toggle("rig-staged", choice !== "reading");
    document.documentElement.dataset.layout = choice === "reading" ? "reading" : "rig";
    if (why === "refused" || why === "lost") {
      this.stageNote = this.data.states.cannot_draw;
      this.say("");
    }
    this.layout();
  }

  /** The status line: words, and optionally a link. With none, it says
   * what it knows about the stage. */
  say(text: string, link?: { href: string; text: string }) {
    const sheet = this.more?.dialog;
    const status = sheet?.open ? sheet.querySelector<HTMLElement>('[role="status"]')! : this.status;
    status.replaceChildren(text || this.stageNote);
    if (link) {
      const a = document.createElement("a");
      a.href = link.href;
      a.textContent = link.text;
      a.dataset.rigIgnore = "";
      status.append(" ", a);
      if (sheet?.open) a.focus();
    }
  }
}
