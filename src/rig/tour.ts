// The tour: the page furniture over the stage. It puts words where the place
// says they go, lays out callouts and markers from `where()`, lights a step,
// and owns the panel and the status line. It never touches history; the
// navigator does. What is a view's own is in that view's module, in `views/`.
//
// Over the frames stage it shows no tags while the stage is unsettled: a
// tag is never laid over a picture that is not its own. When the stage
// settles failed, the status line gives the failed state's message with a
// link that loads the address in full.

import type { Place, Routes } from "./routes.ts";
import { spike, frameOf } from "./routes.ts";
import type { StageHost, Choice } from "./host.ts";
import { FramesStage } from "./frames-stage.ts";
import { CABIN } from "./shots.ts";
import { Layer } from "./views/layer.ts";
import { Callouts } from "./views/callouts.ts";
import { Markers } from "./views/markers.ts";
import { More } from "./views/more.ts";
import type { RigData, View } from "./views/view.ts";
import { ground } from "./views/ground.ts";
import { climb } from "./views/climb.ts";
import { plate } from "./views/plate.ts";
import { workspace } from "./views/workspace.ts";
import { wire } from "./views/wires.ts";
import { manifest } from "./views/manifest.ts";

export type { RigData };

function viewOf(place: Place, routes: Routes): View {
  switch (place.at) {
    case "climb": return Math.round(place.station) === 0 ? ground : climb(place.station);
    case "part": return place.part === CABIN ? workspace(place.step) : plate;
    case "wire": return wire(place.step, routes);
    case "manifest": return manifest;
  }
}

export class Tour {
  readonly read: HTMLElement;
  readonly frame: HTMLElement;
  readonly panel: HTMLElement;
  readonly panelBody: HTMLElement;
  readonly status: HTMLElement;
  private layer: Layer;
  private callouts: Callouts;
  private markers: Markers;
  private more: More;
  private place: Place | null = null;
  private view: View | null = null;
  onMore: (open: boolean) => void = () => {};
  private stillOverlays: Element[] | null = null;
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
    if (!this.view) return null;
    const slot = this.view.close ? this.panelBody : this.read;
    return slot.querySelector("article[data-words]");
  }

  private go(place: Place): View {
    this.place = place;
    return (this.view = viewOf(place, this.routes));
  }

  /** Puts a place's words in place, in one step. */
  show(place: Place, article: Element, stillOverlays: Element[] | null = null) {
    this.stillOverlays = stillOverlays;
    this.more.leave();
    const view = this.go(place);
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
    this.pictureFailed = false;
    this.say("");
    // The panel changed the clear area: the host lays the stage out again,
    // which shows the place and lays out the tags.
    this.host().resize();
  }

  closePanel() {
    this.panel.hidden = true;
    this.panelBody.replaceChildren();
    document.documentElement.classList.remove("rig-panel");
  }

  /** Lights the step the place names, and no other. */
  light(place: Place) {
    const { step } = this.go(place);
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
   * without a stage, and none while the stage is unsettled. */
  layout(sheetMoving = false) {
    const host = this.host();
    const stage = host.stage;
    const { place, view } = this;
    const stop = view?.stop ?? null;
    const phone = host.choice === "frames-phone" && stage instanceof FramesStage;
    if (!phone) this.more.list(new Set());
    this.more.dock(phone);
    if (stage && "setParts" in stage) (stage as { setParts(p: string[]): void }).setParts(this.callouts.at(stop).map((c) => c.part));
    let settled = true;
    let failed = false;
    if (stage && place) {
      const r = stage.show({ place, yaw: 0, walking: false, reducedMotion: false }, 0);
      settled = r.settled;
      failed = !!r.failed;
    }
    const drawn = settled && !failed;
    this.layer.root.toggleAttribute("data-veiled", !drawn);
    this.layer.begin();
    this.callouts.layout(drawn ? stage : null, stop, phone);
    if (drawn && stage instanceof FramesStage && view) this.markers.layout(stage, view.pin, sheetMoving);
    this.layer.sweep();
    if (stage instanceof FramesStage) this.reportPicture(settled, failed);
    if (!stage) this.stillForPlace();
    else if (this.routes === spike) this.spikeStill();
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

  /** The reading layout has no stage: the page's own picture shows the
   * present place, from the frames the data file names. */
  private stillForPlace() {
    if (!this.place) return;
    if (this.routes === spike) return this.spikeStill();
    const frames = this.data.frames;
    const key = this.routes.addressFromPlace(this.place).slice(this.routes.base.length);
    const entry = this.data.shots?.[key] ?? this.data.shots?.[key.split("#")[0]];
    if (!frames || !entry) return;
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
      const chosen = this.view?.pin?.numbered ? this.view.step : null;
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
