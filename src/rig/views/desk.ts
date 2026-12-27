// What a desk's picture has that a phone's has not: the names of what a leg or a
// rack carries, a press on the Rig, and the way back from a turn. It is a chunk
// of its own, which a phone does not fetch.

import type { Place, Routes } from "../routes.ts";
import { fixFrom, type Fitted } from "../frame-fit.ts";
import { FramesStage, type FramesData, type Over } from "../frames-stage.ts";
import type { LiveStage } from "../../scene/live/contracts.ts";
import { carriersOf, type PartInfo } from "../shots.ts";
import { keptIn } from "../kept.ts";
import { clearOf, slideFor, type Keeps } from "../slide.ts";
import type { TheRig } from "../the-rig.ts";
import { Callouts } from "./callouts.ts";
import { clear, DeskCallouts, downward, inOrder, stand, touches } from "./desk-callouts.ts";
import { placeFoot } from "./foot.ts";
import type { Layer } from "./layer.ts";
import { plateView } from "./plate.ts";
import { placeTags } from "./tool-tags.ts";
import { wide } from "./wide.ts";
import { shotOf, type Rig, type View } from "./view.ts";
// Inline, so that it comes with this chunk. A plain import is put in every page.
import style from "./desk.css?inline";

/** A view names seven things at most. A rack names every tool. */
const MOST = 7;

/** Where a leg's callouts stand: from each pod to the middle of its name, in
 * picture widths, on open ground or sky. A pod that stands on several legs has a
 * place at those where it can be seen, and is listed at the others. */
const spots: Readonly<Record<string, Readonly<Record<string, readonly [number, number]>>>> = {
  "leg-01-infra": {
    "swarm-manager": [-0.1, -0.115],
    "caddy-gate": [-0.06, -0.07],
    "pocket-id": [-0.11, -0.04],
    "wyrwood-controller": [0.065, 0.16],
    "actions-runner": [0.055, -0.125],
  },
  "leg-02-worker": {
    grafana: [0.107, 0.231],
    "deck-pod": [-0.008, 0.215],
    "seek-pod": [0.095, -0.065],
    clickhouse: [0.05, -0.16],
    nats: [0.045, -0.105],
    "otel-gateway": [-0.11, 0.105],
    "trowel-pod": [-0.11, 0.13],
  },
  "leg-03-postgres": { postgresql: [0.16, -0.045] },
  "leg-04-menagerie": { "arcane-agent": [0.17, -0.01], "docker-socket-proxy": [0.045, -0.08] },
  "leg-05-workstation": { "docker-agent-project": [0.12, -0.075], "menagerie-pod": [0.095, -0.083], "wyrwood-agent": [0.16, 0.075] },
};
/** How far a pod reaches from the point its leader ends at, in picture widths: a
 * housing, and the two that are tanks. */
const BODY = [0.062, 0.052] as const;
const TANKS: Readonly<Record<string, readonly [number, number]>> = { postgresql: [0.09, 0.105], clickhouse: [0.078, 0.1] };
/** From a tool to the name painted under it, and that name's size, in a
 * picture's record: it holds the tool's middle and no more. In picture widths. */
const UNDER = { plain: 0.056, gh: 0.08, width: 0.081, height: 0.02 };

/** What stands on a leg or a rack: what may be named, those that are its alone
 * first, and what is only listed. */
function carriedBy(parts: Record<string, PartInfo>, carrier: string) {
  const on = (slug: string, what: string) => parts[slug].on === what || !!parts[slug].also_on?.includes(what);
  const all = Object.keys(parts).filter((slug) => on(slug, carrier));
  const rack = parts[carrier].kind === "rack";
  const own = all.filter((slug) => (rack ? ["tool", "landmark"] : ["pod"]).includes(parts[slug].kind));
  const shared = (slug: string) => Number(!!parts[slug].also_on?.length);
  return {
    named: own.sort((a, b) => shared(a) - shared(b)),
    // A landmark that a leg's role runs does not stand on the leg.
    listed: [
      ...all.filter((slug) => parts[slug].kind === "structure"),
      ...Object.keys(parts).filter((slug) => parts[slug].kind === "extension" && all.includes(parts[slug].on!)),
    ],
  };
}

let made: ReturnType<typeof make> | null = null;
/** What only a desk has, for as long as the page is open. It is asked for before a
 * desk's stage is made, so that the names are there as the visitor arrives. */
export const desk = (rig: TheRig) => (made ??= make(rig));

/** Makes the frames stage as a desk has it. */
export function deskFrames(rig: TheRig) {
  const { routes, over } = desk(rig);
  return (container: HTMLElement) => new FramesStage(container, "desk", rig.data as unknown as FramesData, routes, rig.data.states.drawing, over);
}

function make(rig: TheRig) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(style);
  document.adoptedStyleSheets.push(sheet);
  Callouts.desk = new DeskCallouts(rig);
  wide(rig);
  const { data, routes } = rig, parts = data.parts as unknown as Record<string, PartInfo>;
  const address = (part: string) => routes.addressOf({ part, kind: parts[part].kind });
  const live = () => (rig.stage?.kind === "live" ? (rig.stage as unknown as LiveStage) : null);
  const onDesk = () => rig.stage?.set === "desk";

  // --- which leg or rack the picture is of ---------------------------------

  /** Places that keep the view they were chosen in. */
  const kept = new WeakMap<Place, Place>();
  /** The leg or rack in view, whose names are on the picture. */
  let carrier: string | null = null;
  // A place that is chosen is put in the history. Back and Forward put nothing
  // there, and come to a part by its address, which has a view of its own.
  const chosen = () => rig.navigator?.counts.pushes ?? 0;
  let before = chosen();
  const viewOf = (place: Place) => shotOf(data, routes, place)?.desk[0];

  /** A part that stands in several places is chosen in the view of one of them. */
  function pictured(place: Place): Place {
    const was = kept.get(place);
    if (was || chosen() === before || !carrier || place.at !== "part" || !onDesk()) return was ?? place;
    const { also_on } = parts[place.part] ?? {};
    if (!also_on?.length || !(parts[place.part].on === carrier || also_on.includes(carrier))) return place;
    const there: Place = { at: "part", part: carrier, step: null };
    kept.set(place, there);
    return there;
  }
  function carrierOf(place: Place) {
    if (place.at !== "part" || !onDesk()) return null;
    const shown = pictured(place), view = viewOf(shown);
    if (shown.at !== "part") return null;
    return [shown.part, ...carriersOf(shown.part, parts)].find((slug) =>
      ["leg", "rack"].includes(parts[slug].kind) && viewOf({ at: "part", part: slug, step: null }) === view) ?? null;
  }
  function look() {
    carrier = carrierOf(rig.state.place);
    // The altimeter gives a rack its room, in desk.css.
    document.documentElement.classList.toggle("rig-rack", !!carrier && parts[carrier].kind === "rack");
    if (!carrier) more.hide();
    before = chosen();
  }

  // --- what has no name on the picture -------------------------------------

  const more = moreHere(rig);

  // --- the names -----------------------------------------------------------

  /** What a leg's callouts were laid out as at the view's own angle: where each
   * stands from its pod, in pixels. A turn moves them with their pods. */
  let standing = new Map<string, { dx: number; dy: number }>();
  /** What had its name on the picture then. */
  let named = new Set<string>();

  function names(layer: Layer, area: Fitted) {
    // The state has changed, and the names go with the picture that is there.
    if (!carrier || carrier !== carrierOf(rig.state.place)) look();
    if (!carrier) return named.clear();
    const { named: own, listed } = carriedBy(parts, carrier);
    // The names keep clear of the control at the foot, so it is there before them.
    if (listed.length) more.keep();
    const here = parts[carrier].kind === "rack"
      ? tools(layer, area, own) : pods(layer, area, own);
    // What is listed is settled at the view's own angle, and a turn leaves it.
    if (!live()?.angle) {
      named = new Set(here);
      more.show([...own.filter((slug) => !named.has(slug)), ...listed], address);
    }
    more.mark(current());
  }
  const current = () => (rig.state.place.at === "part" ? rig.state.place.part : null);

  function tag(layer: Layer, slug: string, className: string) {
    const a = layer.tag(`name-${slug}`, () => {
      const a = document.createElement("a");
      a.href = address(slug);
      a.textContent = data.parts[slug].name;
      return a;
    });
    a.className = className;
    if (slug === current()) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
    return a;
  }

  function tools(layer: Layer, area: Fitted, own: string[]) {
    const stage = live();
    const tags = own.flatMap((slug) => {
      const fix = stage ? stage.painted(slug) : under(slug, area);
      if (!fix) return [];
      const el = tag(layer, slug, "tool-tag");
      el.style.width = "auto";
      el.style.minHeight = `${fix.height}px`;
      el.hidden = false;
      return [{ el, slug, fix }];
    });
    // Along the upper row and then the lower, which is the order Tab takes. A turn
    // slants the rows and leaves the order.
    if (!stage?.angle) {
      tags.sort((a, b) => (Math.abs(a.fix.y - b.fix.y) > area.h * 0.1 ? a.fix.y - b.fix.y : a.fix.x - b.fix.x));
      inOrder(tags.map(({ el }) => el));
    }
    const seen = tags.filter(({ fix }) => fix.seen === "seen");
    const sizes = seen.map(({ el, fix: { x, y, away, width } }) => ({ x, y, away, covers: width, width: el.offsetWidth, height: el.offsetHeight }));
    // Turned far enough, a tool can come under what stands round the picture.
    const occupied = clear(rig, layer.root, area, !!live()), free = ({ x, y, width }: { x: number; y: number; width: number }, height: number) =>
      !occupied.some((other) => touches(new DOMRect(x - width / 2, y - height / 2, width, height), other));
    const placed = new Map(placeTags(sizes, area).map((at, i) => [seen[i].slug, at && free(at, sizes[i].height) ? at : null]));
    return tags.filter(({ el, slug }) => {
      const at = placed.get(slug);
      el.hidden = !at;
      if (at) Object.assign(el.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${at.width}px` });
      return at;
    }).map(({ slug }) => slug);
  }
  /** A picture's record has a tool's middle, and of a landmark the machine on
   * the deck, which is not on this rack. */
  function under(slug: string, area: Fitted) {
    const fix = parts[slug].kind === "tool" && rig.stage!.where(slug);
    if (!fix) return null;
    const y = fix.y + (slug === "gh" ? UNDER.gh : UNDER.plain) * area.w;
    return { ...fix, y, away: 0, width: UNDER.width * area.w, height: UNDER.height * area.w };
  }

  function pods(layer: Layer, area: Fitted, own: string[]) {
    const turned = !!live()?.angle, places = spots[carrier!] ?? {};
    if (!turned) standing = new Map();
    const occupied = clear(rig, layer.root, area, !!live()), here: string[] = [];
    const bodyAt = (slug: string, { x, y }: { x: number; y: number }) => {
      const [across, up] = TANKS[slug] ?? BODY;
      return new DOMRect(x - across * area.w, y - up * area.w, 2 * across * area.w, 2 * up * area.w);
    };
    const pods = own.flatMap((slug) => {
      const fix = rig.stage!.where(slug);
      return fix && fix.seen !== "off" ? [bodyAt(slug, fix)] : [];
    });
    /** At the authored spot, or as near to it as is clear of every pod. */
    const settle = (slug: string, fix: { x: number; y: number }, spot: readonly [number, number], size: { width: number; height: number }) =>
      stand(fix, spot, size, area, [...occupied, bodyAt(slug, fix)], 0) ?? stand(fix, spot, size, area, [...occupied, ...pods], 0.12);
    for (const slug of own) {
      const spot = places[slug] ?? (parts[slug].also_on?.length ? null : ([0, -0.1] as const));
      if (!spot || here.length === MOST || (turned && !standing.has(slug))) continue;
      const fix = rig.stage!.where(slug);
      if (!fix) continue;
      const el = tag(layer, slug, "callout");
      el.toggleAttribute("data-angled", true);
      el.hidden = false;
      const width = el.offsetWidth, height = el.offsetHeight;
      const box = fix.seen !== "seen" ? null : turned
        ? within(fix.x + standing.get(slug)!.dx, fix.y + standing.get(slug)!.dy, width, height, area)
        : settle(slug, fix, spot, { width, height });
      el.hidden = !box || occupied.some((other) => touches(box, other));
      if (!box || el.hidden) continue;
      if (!turned) standing.set(slug, { dx: box.x - fix.x, dy: box.y - fix.y });
      occupied.push(box);
      here.push(slug);
      Object.assign(el.style, { left: `${box.x}px`, top: `${box.y}px`, transform: "none" });
      layer.leader(el.id, fix.x, fix.y, Math.min(box.right, Math.max(box.left, fix.x)), Math.min(box.bottom, Math.max(box.top, fix.y)));
    }
    if (!turned) downward([...layer.root.querySelectorAll<HTMLElement>(".callout")]);
    return here;
  }

  // --- the visitor's hand on the picture -----------------------------------

  rig.on("press", (part) => {
    if (!part || !parts[part]) return;
    const to = address(part);
    if (to !== location.pathname) void rig.navigator.go(to);
    else if (rig.state.yaw) rig.change({ type: "turn", yaw: 0 });
  });

  const reset = document.createElement("button");
  reset.type = "button";
  reset.id = "rig-reset";
  reset.className = "picture-button";
  reset.textContent = data.controls.reset_view;
  reset.hidden = true;
  reset.onclick = () => rig.change({ type: "turn", yaw: 0 });
  rig.foot.append(reset);
  // Tab goes from the top of the picture down, and the foot is the last of it.
  // Neither is moved while something in it has the focus, which would be lost.
  const tags = document.querySelector(".callouts")!;
  if (rig.foot.contains(document.activeElement)) rig.foot.before(tags);
  else tags.after(rig.foot);
  const turned = () => {
    const away = !!live() && rig.state.yaw !== 0;
    if (away === reset.hidden) rig.reveal(reset, away);
  };

  rig.on("change", () => { look(); turned(); });
  rig.on("stage", () => { look(); turned(); });
  // In a turn a name can go behind something after the last move of its part.
  let covered = 0;
  rig.on("picture", () => {
    const stage = live();
    if (stage && stage.covered !== covered) {
      ({ covered } = stage);
      rig.layout();
    }
  });
  // The controls find their place again as anything that bounds it changes, and the
  // names keep clear of it.
  const measured = new ResizeObserver(() => { if (rig.stage?.set === "desk" && placeFoot(rig)) rig.layout(); });
  const measure = () => {
    measured.disconnect();
    for (const el of [rig.foot, ...rig.foot.querySelectorAll("button"), ...document.querySelectorAll(".legend, .names, .panel, .stop-plate")]) measured.observe(el);
  };
  rig.on("change", measure);
  measure();
  // Names keep clear of what the page says while it says it.
  new ResizeObserver(() => rig.layout()).observe(document.querySelector(".rig-status")!);
  look();
  turned();

  Object.assign(plateView, {
    names,
    /** A part whose name is on the picture has no second mark. */
    marks() {
      const part = current();
      return part && part !== carrier && named.has(part) ? [] : undefined;
    },
  } satisfies Partial<View>);

  // --- the frames stage's pictures -----------------------------------------

  /** Moves a picture over, whose place `placed` has. What it keeps in sight is on it,
   * for the suite to read. */
  const over: Over & { kept?: Keeps | null } = (place, record, placed) => {
    const kept = (over.kept = keptIn(data, routes, place)), entry = kept && "part" in kept ? record.parts[kept.part] : null;
    const by = !kept ? null : "stop" in kept ? clearOf(kept.stop, placed) : entry ? slideFor(fixFrom(entry, placed), placed, kept.round) : null;
    if (!by) return;
    placed.x += by.x;
    placed.y += by.y;
  };
  /** An address shows the picture of the place it was chosen in. */
  const shown: Routes = { ...routes, addressFromPlace: (place) => routes.addressFromPlace(pictured(place)) };
  return { pictured, over, routes: shown };
}

/** A box held inside the picture. */
function within(left: number, top: number, width: number, height: number, area: Fitted) {
  return new DOMRect(Math.max(area.left + 2, Math.min(area.right - width - 2, left)),
    Math.max(area.top + 2, Math.min(area.bottom - height - 2, top)), width, height);
}
/** The control at the foot of the picture that says how many parts have no name
 * on it, and lists them as links. */
function moreHere(rig: Rig) {
  const root = document.createElement("div");
  root.className = "picture-more";
  root.hidden = true;
  const button = document.createElement("button"), list = document.createElement("ul");
  button.type = "button";
  button.id = "rig-more";
  button.className = "picture-button";
  list.id = "rig-more-list";
  list.hidden = true;
  button.setAttribute("aria-controls", list.id);
  root.append(button, list);
  rig.foot.append(root);
  const open = (is: boolean) => {
    list.hidden = !is;
    button.setAttribute("aria-expanded", String(is));
  };
  open(false);
  button.onclick = () => open(list.hidden);
  // Who chooses from the list comes back to the control, and not to a closed list.
  list.onclick = () => { button.focus({ preventScroll: true }); open(false); };
  document.addEventListener("pointerdown", ({ target }) => { if (!root.contains(target as Node)) open(false); }, true);
  // Escape closes the list and leaves the plate for the next one.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || list.hidden) return;
    event.preventDefault();
    if (list.contains(document.activeElement)) button.focus({ preventScroll: true });
    open(false);
  }, true);
  let shown = "";
  return {
    show(slugs: string[], address: (slug: string) => string) {
      if (shown !== slugs.join()) {
        shown = slugs.join();
        list.replaceChildren(...slugs.map((slug) => {
          const li = document.createElement("li"), a = document.createElement("a");
          a.id = `rig-more-${slug}`;
          a.href = address(slug);
          a.textContent = rig.data.parts[slug].name;
          li.append(a);
          return li;
        }));
        button.textContent = `${slugs.length} more here`;
      }
      if (root.hidden !== !slugs.length) rig.reveal(root, !!slugs.length);
    },
    /** Is there from now on, before what it lists is known. */
    keep() {
      button.textContent ||= "1 more here";
      if (root.hidden) rig.reveal(root, true);
    },
    /** Marks the part that is open, where it is on the list. */
    mark(part: string | null) {
      for (const a of list.querySelectorAll("a")) {
        if (a.id === `rig-more-${part}`) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      }
    },
    hide() {
      open(false);
      if (!root.hidden) rig.reveal(root, false);
    },
  };
}
