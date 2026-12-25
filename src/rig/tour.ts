// The tour: the page furniture over the stage. It puts words where the place
// says they go, lays out callouts and markers from `where()`, lights a step,
// and owns the panel, the status line and the keys that mean the same in every
// view. It never touches history; the navigator does. What is a view's own is
// in that view's module, in `views/`.
//
// It shows no tags until the visitor has arrived: a tag is never laid over a
// picture that is not its own. When a picture fails, the status line gives the
// failed state's message with a link that loads the address in full.

import type { Place } from "./routes.ts";
import { spike, frameOf } from "./routes.ts";
import type { StageHost, Choice, Why } from "./host.ts";
import type { LiveStage } from "../scene/live/contracts.ts";
import type { Seen } from "./stage.ts";
import { CABIN } from "./shots.ts";
import { Layer } from "./views/layer.ts";
import { Callouts } from "./views/callouts.ts";
import { Markers } from "./views/markers.ts";
import { More } from "./views/more.ts";
import { shotOf, stepIn } from "./views/view.ts";
import type { Rig, RigData, View } from "./views/view.ts";
import { ground } from "./views/ground.ts";
import { climb } from "./views/climb.ts";
import { plate } from "./views/plate.ts";
import { workspace } from "./views/workspace.ts";
import { wire } from "./views/wires.ts";
import { manifest } from "./views/manifest.ts";

export type { RigData };

/** What uses the arrow keys, or Escape, for itself. */
const KEYED = "input, textarea, select, [contenteditable], dialog[open]";

/** Where the parts are in a view at its own angle. The build has held each name
 * of a place to be seen there, in the picture of that view. The live stage reads
 * nine pixels, which in a small window can miss a thin part, so whether another
 * covers it is asked only of a view that has been turned. */
const asAuthored = (stage: Seen): Seen => ({
  where(part) {
    const fix = stage.where(part);
    return fix?.seen === "covered" ? { ...fix, seen: "seen" } : fix;
  },
});

export class Tour {
  readonly read: HTMLElement;
  readonly frame: HTMLElement;
  readonly panel: HTMLElement;
  readonly panelBody: HTMLElement;
  readonly status: HTMLElement;
  /** Where a view's controls over the picture stand. */
  readonly foot: HTMLElement;
  private layer: Layer;
  private callouts: Callouts;
  private markers: Markers;
  private more: More;
  private views: { ground: View; climb: View; plate: View; workspace: View; wire: View; manifest: View };
  /** The view shown, or null until the first words are. */
  private view: View | null = null;
  /** The view and the words it was told of, with what ends them. */
  private entered: { view?: View; words?: HTMLElement } = {};
  private left = new AbortController();
  private place: Place | null = null;
  /** The tag or control that lost the keyboard's focus as it went, and what has
   * it meanwhile. */
  private unfocused: { id: string; from: HTMLElement | null } | null = null;
  /** Whether tags stand on the picture, and the turn they stand for. */
  private standing = false;
  private angle = 0;
  onMore: (open: boolean) => void = () => {};
  private stillOverlays: Element[] | null = null;
  /** What the status line says about the stage, kept until the next load. */
  private stageNote = "";
  /** Whether the status line now reports a picture that failed. */
  private pictureFailed = false;
  onClose: () => void = () => {};
  /** Called when the visitor arrives, after the tags are laid out. */
  onSettled: () => void = () => {};
  private data: RigData;

  constructor(private rig: Rig & { readonly host: StageHost }) {
    const { data } = rig;
    this.data = data;
    this.read = document.querySelector("[data-read]")!;
    this.frame = document.querySelector("[data-frame]")!;
    this.foot = document.createElement("div");
    this.foot.className = "foot";
    this.frame.append(this.foot);
    this.layer = new Layer(this.frame);
    this.more = new More(this.frame, (open) => this.onMore(open));
    this.callouts = new Callouts(this.layer, this.more, data);
    this.markers = new Markers(this.layer, data);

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
    document.addEventListener("keydown", this.onKey);

    this.status = document.createElement("p");
    this.status.className = "rig-status";
    this.status.setAttribute("role", "status");
    document.body.append(this.panel, this.status);
    this.views = {
      ground: ground(rig), climb: climb(rig), plate: plate(rig),
      workspace: workspace(rig), wire: wire(rig), manifest: manifest(rig),
    };
  }

  private viewOf(place: Place): View {
    const { views } = this;
    switch (place.at) {
      case "climb": return Math.round(place.station) === 0 ? views.ground : views.climb;
      case "part": return place.part === CABIN ? views.workspace : views.plate;
      case "wire": return views.wire;
      case "manifest": return views.manifest;
    }
  }

  /** Whether the page is laid out for the desk, whichever stage runs there. */
  get onDesk() {
    const { choice } = this.rig.host;
    return choice === "live" || choice === "frames-desk";
  }

  /** Whether the view's picture is one to be seen whole. */
  get whole() { return !!this.view?.whole; }

  /** A press on the picture. True where the view shown has used it up. */
  pressed(part: string | null) { return !!this.view?.press?.(part); }

  /** The live stage, where it is the one that runs. */
  private get live(): LiveStage | null {
    const { stage } = this.rig;
    return stage?.kind === "live" && "turnStep" in stage ? (stage as LiveStage) : null;
  }

  /** Escape closes what is open, and with nothing open brings a turned view
   * back. The side arrows turn it. What a view does with a key comes first. */
  private onKey = (event: KeyboardEvent) => {
    const { key, target } = event;
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if ((target as Element | null)?.closest?.(KEYED)) return;
    if (key === "Escape") {
      if (this.view?.close) this.onClose();
      else if (this.live?.turned) this.rig.change({ type: "turn", yaw: 0 });
      else return;
    } else if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    else if (!this.live?.turnStep(key === "ArrowLeft" ? -1 : 1)) return;
    event.preventDefault();
  };

  /** The words element now shown for the address, if any. */
  current(): HTMLElement | null {
    if (!this.view) return null;
    const slot = this.view.close ? this.panelBody : this.read;
    return slot.querySelector("article[data-words]");
  }

  /** Puts a place's words in place, in one step. The state follows, and with it
   * the picture and its tags. */
  show(place: Place, article: Element, stillOverlays: Element[] | null = null) {
    // The page's own words move to where the Rig has them, and a visitor who is
    // in them stays there.
    const active = document.activeElement as HTMLElement | null;
    const reading = article.contains(active) ? active : null;
    this.stillOverlays = stillOverlays;
    this.more.leave();
    const view = (this.view = this.viewOf(place));
    if (!view.close) {
      this.read.replaceChildren(article);
      this.closePanel();
    } else {
      this.panel.dataset.type = (article as HTMLElement).dataset.type ?? "part";
      this.panel.querySelector<HTMLButtonElement>("#rig-close")!.textContent = this.data.controls[view.close];
      this.panel.setAttribute("aria-labelledby", article.getAttribute("aria-labelledby") ?? "");
      this.panelBody.replaceChildren(article);
      this.panel.scrollTop = 0;
      this.panel.hidden = false;
      document.documentElement.classList.add("rig-panel");
    }
    this.more.take(article);
    this.light(place);
    reading?.focus({ preventScroll: true });
    this.pictureFailed = false;
    this.say("");
  }

  /** The state has changed. */
  changed() {
    const { place } = this.rig.state;
    if (place === this.place || !this.view) return;
    this.place = place;
    this.view = this.viewOf(place);
    this.enter();
    this.light(place);
    // Where the focus is at another place is the navigator's.
    this.unfocused = null;
    this.layout(false, false);
  }

  /** Tells the view that is shown now of its words, and the last that it went. */
  private enter() {
    const { view, entered } = this, words = this.current();
    if (!view || !words || (view === entered.view && words === entered.words)) return;
    this.left.abort();
    this.left = new AbortController();
    this.entered = { view, words };
    view.enter?.(words, this.left.signal);
  }

  closePanel() {
    this.panel.hidden = true;
    this.panelBody.replaceChildren();
    document.documentElement.classList.remove("rig-panel");
  }

  /** Lights the step the place names, and no other. */
  light(place: Place) {
    this.lightStep(stepIn(place));
  }

  lightStep(step: number | null) {
    const words = this.current();
    for (const li of words?.querySelectorAll("ol.steps > li") ?? []) li.removeAttribute("aria-current");
    if (step) words?.querySelector(`#step-${step}`)?.setAttribute("aria-current", "step");
  }

  /** The heading of the words now shown. */
  heading(): HTMLElement | null {
    return this.current()?.querySelector<HTMLElement>("h1[tabindex]") ?? null;
  }

  /** Opens or closes the parts not tagged here. Reports whether they are open. */
  setMore(open: boolean): boolean {
    return this.more.set(open);
  }

  /** Lays the callouts and markers out from the stage's `where()`; none
   * without a stage, and none until the visitor has arrived. `staying` is
   * false where they have just set off for another place. */
  layout(sheetMoving = false, staying = true) {
    const { host, routes } = this.rig;
    const { place, view } = this;
    const { stage } = host;
    // The navigation spike's stand-ins have no pictures of the Rig.
    const pictures = !!this.data.shots;
    const stop = (place && view?.stop?.(place)) ?? null;
    const phone = pictures && host.choice === "frames-phone";
    if (!phone) this.more.list(new Set());
    this.more.dock(phone);
    if (stage && "setParts" in stage) (stage as { setParts(p: string[]): void }).setParts(this.callouts.at(stop).map((c) => c.part));
    const { arrived, failed } = host.picture;
    const drawn = stage && arrived && !failed ? stage : null;
    const area = drawn && pictures ? host.area : null;
    this.standing = !!drawn;
    this.angle = this.live?.angle ?? 0;
    this.layer.begin();
    this.layer.root.toggleAttribute("data-veiled", !drawn);
    const named = drawn && this.live && !this.angle ? asAuthored(drawn) : drawn;
    this.callouts.layout(named, stop, phone, area);
    if (named && area && place && view) {
      const [, names, filled] = shotOf(this.data, routes, place)![stage!.set];
      this.markers.layout(named, { names: view.marks?.() ?? names, filled }, view.pin, area, sheetMoving);
    }
    const gone = this.layer.sweep();
    if (staying && gone) this.yieldFocus(gone);
    this.returnFocus();
    const { left, right } = host.box().clear;
    Object.assign(this.foot.style, { left: `${left}px`, right: `${right}px` });
    if (stage && pictures) this.reportPicture(!!failed);
    if (!stage) this.stillForPlace();
    else if (!pictures) this.spikeStill();
  }

  /** Tags go with the picture they stand on, and some controls with the stage
   * they are for. The words' heading has the focus of one that had it. */
  private yieldFocus(id: string) {
    const from = this.heading();
    this.unfocused = { id, from };
    from?.focus({ preventScroll: true });
  }

  /** What went with the focus has it back when it is there again, unless the
   * visitor has moved it. */
  private returnFocus() {
    const back = this.unfocused && document.getElementById(this.unfocused.id);
    if (!back?.getClientRects().length) return;
    const active = document.activeElement;
    if (!active || active === document.body || active === this.unfocused!.from) back.focus({ preventScroll: true });
    this.unfocused = null;
  }

  /** Shows a control or hides it, and keeps the keyboard's focus with it. */
  reveal(control: HTMLElement, shown: boolean) {
    const focused = control === document.activeElement;
    control.hidden = !shown;
    if (!shown && focused) this.yieldFocus(control.id);
    else if (shown) this.returnFocus();
  }

  /** The live stage has drawn a picture. Tags go when the visitor sets off, and
   * move only with a turn: while nothing turns, no part is asked for again. */
  drew() {
    if (!this.standing) return;
    if (!this.rig.host.picture.arrived || this.live?.angle !== this.angle) this.layout();
  }

  /** The status line follows the stage: the failed message and a link that
   * loads the address in full, until the next picture arrives. */
  private reportPicture(failed: boolean) {
    if (failed && this.place && !this.pictureFailed) {
      this.pictureFailed = true;
      const href = this.rig.routes.addressFromPlace(this.place);
      this.say(this.data.states.picture_failed ?? this.data.states.failed, { href, text: href });
    } else if (!failed && this.pictureFailed) {
      this.pictureFailed = false;
      this.say("");
    }
  }

  /** Called by the host when the visitor arrives, or a picture has failed. */
  arrived() {
    this.layout();
    this.onSettled();
  }

  /** The reading layout has no stage, and neither has a window whose live stage
   * is still to come: the page's own picture shows the present place, from the
   * frames the data file names. */
  private stillForPlace() {
    if (!this.place) return;
    const { frames } = this.data;
    const entry = shotOf(this.data, this.rig.routes, this.place);
    if (!frames || !entry) return this.spikeStill();
    const img = this.frame.querySelector<HTMLImageElement>("img[data-frame-img]");
    const source = this.frame.querySelector<HTMLSourceElement>("picture source");
    const desk = frames.base + frames.files.desk[entry.desk[0]][0];
    const phone = frames.base + frames.files.phone[entry.phone[0]][0];
    if (img && !img.src.endsWith(desk)) {
      img.src = desk;
      if (source) source.srcset = phone;
    }
    if (this.stillOverlays && img) {
      const still = img.closest("[data-still]")!;
      still.querySelectorAll(":scope > :is(style, .marks, .phone-still-tags)").forEach(el => el.remove());
      still.append(...this.stillOverlays.map(el => document.importNode(el, true)));
      this.stillOverlays = null;
    }
    for (const layer of this.frame.querySelectorAll<HTMLElement>(".marks")) {
      const chosen = this.view?.pin?.numbered ? stepIn(this.place) : null;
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
  staged(choice: Choice, why: Why) {
    document.documentElement.classList.toggle("rig-staged", !!this.rig.stage);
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
    const sheet = this.more.open;
    const status = sheet?.querySelector<HTMLElement>('[role="status"]') ?? this.status;
    status.replaceChildren(text || this.stageNote);
    if (link) {
      const a = document.createElement("a");
      a.href = link.href;
      a.textContent = link.text;
      a.dataset.rigIgnore = "";
      status.append(" ", a);
      if (sheet) a.focus();
    }
  }
}
