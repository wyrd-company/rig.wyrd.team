// The live stage: the scene behind the `Stage` interface of
// docs/technical-designs/the-scene.yml, `the-stage`. It keeps the quantities
// that ease, moves them on by the frame's time and draws the pose they make.
// It has no loop of its own: frame-loop.js asks for the pictures.
import { bufferCap } from "../buffer-cap.js";
import { boundYaw, ease } from "../camera.js";
import { geometryForShot, motionPaths, motionPlayer, pathPose, rest } from "../motion-paths.js";
import { pace as startingPace } from "../pace.js";
import { shotPose } from "../shot-pose.js";
import { FADE, INSIDE } from "../levels/cabins/player.js";
import { indexPoints } from "../../proof/benchmark.js";
import { fit, wholeBox } from "../../rig/frame-fit.ts";
import { CLOSE_VIEWS, containerShot } from "../../rig/shots.ts";
import { clearOf, slideFor } from "../../rig/slide.ts";
import { climbCamera } from "./climb.js";
import { besideList, containerView, stepOf } from "./container.js";
import { cameraFlights } from "./flights.js";
import { pictureFade } from "./picture-fade.js";
import { namePlaces, watched } from "./places.js";
import { wirePulse } from "./pulse.js";
import { stepPlaces, stepSpots } from "./route.js";
import { keyTurn, viewTurn } from "./turn.js";

/** How a cut is faded: `control` of DESIGN.md. */
const CUT = { seconds: 0.12, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** The lettering is engraved as the scene is built. Wait for this first. */
export const lettering = () =>
  Promise.all(['800 24px Syne', '700 14px "Martian Mono"'].map(font => document.fonts.load(font)));

const subjects = Object.fromEntries(Object.entries(CLOSE_VIEWS)
  .map(([set, views]) => [set, new Map(Object.entries(views).map(([slug, view]) => [view, slug]))]));
/** The wire a view traces, or null. */
const wireOf = view => view?.startsWith("wire-") ? view.slice("wire-".length) : null;
// A part's view can want the container as an earlier step left it.
const emptied = view => !stepOf(view) && geometryForShot(view).container.step < INSIDE;

/** `viewOf(place, set)` names the view a place shows, as the build's table of
 * shots does for the frames stage. The rest is for a page that has it:
 * - `kept(place)` is the part that the picture is moved over for, and what stands
 *   round it that it is to be clear of, as src/rig/slide.ts says.
 * - `setFor(box)` picks the cameras. The site gives a phone the frames stage.
 * - `pace()` is read as a flight sets off.
 * - `covers(open)` is how much of the canvas the page's own list of steps covers
 *   from the right, asked at each picture while the list is there or on its way
 *   out. It is for a page that gives the whole canvas as its box. Without it a
 *   step is seen in the box's clear area, as any other view is.
 * - `inPage` is for a page that scrolls and has a use of its own for the keys.
 *   It has the arrows and Escape, and a finger that moves up or down. The Rig
 *   stands at the ground there, as the page's picture does.
 * @param {HTMLCanvasElement} canvas
 * @param {import("../contracts.ts").PartsList} parts
 * @param {import("./contracts.ts").LiveOptions} options */
export function createLiveStage(canvas, parts, {
  createScene, scene, viewOf, kept = () => null, setFor = () => "desk", pace = () => startingPace, covers, inPage = false,
}) {
  const built = watched(scene), drawing = createScene(canvas, parts, built.scene);
  const fade = canvas.after ? pictureFade(canvas, FADE) : null;
  const flights = cameraFlights(scene.views), container = containerView();
  const pulse = wirePulse({ stops: () => stepPlaces(scene.routes.get(wireOf(goal)), built.copies, scene.points) });
  const turn = viewTurn({ bound: yaw => boundYaw(scene.views, set, goal, yaw), reduced: () => reduced });
  const geometryTo = motionPlayer();
  const climb = climbCamera(scene.views, station => viewOf({ at: "climb", station }, set));
  // The stops that the page has come to by scrolling. None is a choice.
  const passed = new WeakSet();
  // Whether the last choice is a cut that this fades itself.
  let fades = false;
  let set, box, reduced = false;
  // The place and the turn the last state asked for, and the view shown for it.
  let place, asked = 0, goal;
  // The step that was picked to play, until the state names it, and the place
  // that the visitor has come back to.
  let picked = 0, back;
  let elapsed = 0, focusSeconds = 0.6;
  // Since one step's picture began to fade over another's.
  let crossSeconds = FADE;
  let drawn = null, drawnFocus;
  // The clear area that the picture set off from and how far it was slid, until it
  // has arrived. It goes along the flight, or where the view stays the same in the
  // least time that a camera's move takes.
  let left = null, since = 0, slid = { x: 0, y: 0 }, size;
  // What the place keeps in sight, asked again in another box.
  let keeps = null;
  const share = () => flights.flying ? flights.share : climb.handed ? climb.share : reduced ? 1 : ease("flight", Math.min(1, since / 0.4));

  // A page that opens a panel beside the picture gives it less room, or more, as
  // the picture sets off. It moves over along the flight, and does not jump.
  function room() {
    if (!left && !slid.x && !slid.y) return box;
    const clear = { ...box.clear }, so = share();
    if (left) for (const edge in clear) clear[edge] = left.clear[edge] + (clear[edge] - left.clear[edge]) * so;
    return { ...box, clear: over(clear, slide()) };
  }
  /** The clear area that puts a picture this much further over. */
  const over = ({ left, right, top, bottom }, by) => ({ left: left + by.x, right: right - by.x, top: top + by.y, bottom: bottom - by.y });
  function slide() {
    if (!left) return slid;
    const so = share();
    return { x: left.slid.x + (slid.x - left.slid.x) * so, y: left.slid.y + (slid.y - left.slid.y) * so };
  }
  const movesOver = () => !!left && (left.slid.x !== slid.x || left.slid.y !== slid.y || Object.keys(left.clear).some(edge => left.clear[edge] !== box.clear[edge]));
  /** How far the picture is to be slid where it comes to stand. */
  function aim() {
    if (!climb.leads) return keeping(keeps, goal);
    // Between two stops it is between where the two have it.
    const [from, to, t] = climb.span, at = station => {
      const stop = { at: "climb", station };
      return keeping(kept(stop), viewOf(stop, set));
    };
    const a = at(from), b = t ? at(to) : a;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  /** The same for a view, and what is to be kept in sight there. */
  function keeping(keeps, view) {
    if (set !== "desk" || !keeps) return { x: 0, y: 0 };
    const { focal } = scene.views.get(view).desk, placed = fit({ width: 1920, height: 1200, focal }, box);
    if ("stop" in keeps) return clearOf(keeps.stop, placed);
    const at = names.standing(keeps.part, view, box);
    return at ? slideFor(at, placed, keeps.round) : { x: 0, y: 0 };
  }
  const framed = () => container.beside && set === "desk"
    ? besideList(box, covers(!!stepOf(goal)), container.beside) : room();
  const names = namePlaces({
    drawing, copies: built.copies, views: scene.views, parts,
    carrier: () => subjects[set].get(goal),
    step(name) {
      const [wire, n] = name.split("/");
      return n && wire === wireOf(goal) ? stepSpots(scene.routes.get(wire), built.copies, scene.points)[n - 1] : null;
    },
    turned: () => turn.moving || turn.drawn !== 0,
  });
  // Keep the picture that is showing, to fade it over the one drawn next.
  function keep(how) {
    if (!drawn || !fade) return;
    drawing.drawPose(drawn, drawnFocus);
    fade.hold(how);
  }
  /** The next picture is of another step. */
  function cross() {
    keep();
    if (drawn && fade) crossSeconds = 0;
  }

  /** Stands at a view, as when the page opens on it. */
  function stand(view) {
    const step = stepOf(view);
    goal = view;
    flights.camera = view;
    geometryTo.from(step ? container.open(step) : emptied(view) ? rest : geometryForShot(view));
  }

  /** Sets off for a view. False where the picture stays with the container. */
  function go(view) {
    const step = stepOf(view), before = stepOf(goal), { player } = container;
    if (goal === view) {
      // A step that is chosen is held at its end. The sequence can be part of
      // the way through it, or in another while the camera is on its way.
      if (step && (player.step !== step || !["held", "standing"].includes(player.mode))) {
        if (!flights.flying) cross();
        player.hold(step);
      }
      return false;
    }
    if (step && before) {
      cross();
      // The picture is another one, and nothing of the last has still to move.
      geometryTo.from(container.open(step));
      goal = view;
      flights.stop();
      turn.stand();
      return false;
    }
    if (step) {
      if (step < INSIDE) keep();
      geometryTo.from(container.arrive(step));
    } else if (before) {
      const closing = container.leave();
      if (!closing) keep();
      geometryTo.from(closing ?? rest);
    } else if (emptied(view) || emptied(goal)) keep();
    // Reduced motion has ended the last flight, if there was one.
    if (!reduced) flights.leave(set, view, pace(), turn.drawn);
    container.setOff();
    turn.stand();
    pulse.stop();
    goal = view;
    elapsed = focusSeconds = 0;
    return true;
  }

  /** The view of the stop that the page is nearest to. Without a journey it is that of the
   * stop where the page has the camera, which can come after the state's. */
  const pictured = () => viewOf(reduced && climb.leads ? { at: "climb", station: climb.nearest } : place, set);
  /** The page has come to be nearest to another stop. The paint moves to what is in
   * focus there, and the camera goes on after the page. */
  function pass(view) {
    if (view === goal) return;
    // Without a journey there is a cut, which is faded as a control changes.
    if (reduced) keep(CUT);
    goal = view;
    elapsed = focusSeconds = 0;
  }
  /** What is on screen, for the picture to set off from without a jump. */
  function setsOff() {
    // Without the slide in it.
    const by = slide();
    left = { clear: over(room().clear, { x: -by.x, y: -by.y }), slid: by };
    since = 0;
  }

  function take(state) {
    if (state.reducedMotion !== reduced) {
      // The camera is at a stop from here on, and may be on its way between two.
      if (!reduced && climb.leads && flights.camera !== goal) keep(CUT);
      reduced = state.reducedMotion;
      // The sequence has the step. The view can still be the one before it.
      container.motion(reduced, stepOf(goal) && container.player.step);
      if (reduced) {
        flights.stop();
        if (climb.leads) climb.stand(climb.nearest);
        turn.stand(turn.target);
        pulse.rest();
      }
    }
    let moved = fades = false;
    if (passed.has(state.place)) {
      const was = goal;
      place = state.place;
      pass(pictured());
      // Without a journey nobody is there until the new picture is, and the names wait for
      // it: they would stand where their parts were in the last one.
      moved = fades = reduced && (goal !== was || goal !== viewOf(place, set));
    } else if (state.place !== place) {
      if (goal) setsOff();
      place = state.place;
      keeps = kept(place);
      const view = viewOf(place, set), away = climb.leads && !flights.flying && flights.camera !== goal;
      // The camera can be on its way to the stop that is chosen, or a little way off.
      if (goal === view && away && !reduced) climb.take(flights.orbit(set, turn.drawn), 0, 0);
      climb.stand(place.at === "climb" ? place.station : null, goal === view);
      if (!goal) stand(view);
      // A step that was picked plays already, and this is its name.
      else if (!picked || stepOf(view) !== picked) moved = go(view);
      picked = 0;
      // A page that scrolls from stop to stop fades each cut between them in one way,
      // however the visitor comes there, and whatever the browser can do by itself.
      if (moved && reduced && inPage && climb.leads && fade) {
        keep(CUT);
        fades = true;
      }
      if (place.at === "wire") {
        pulse.goes(place.step);
        if (place === back || reduced) pulse.rest();
      }
    }
    if (state.yaw !== asked) {
      asked = state.yaw;
      if (asked !== turn.target) turn.to(asked, asked === 0);
    }
    return moved;
  }

  // The hull does not travel yet, so the step ends with the feet ahead of it.
  const steps = () => goal === "ground" && !reduced && !inPage;

  function show(state, dtSeconds, sinceDrawn = dtSeconds) {
    take(state);
    const seconds = Math.min(0.1, dtSeconds);
    elapsed += seconds;
    const arrival = flights.advance(goal, dtSeconds, sinceDrawn);
    if (arrival !== null) turn.stand(arrival);
    turn.advance();
    if (climb.leads && !flights.flying) flights.camera = reduced ? goal : climb.advance(set, dtSeconds, turn.yaw);
    since += dtSeconds;
    const step = stepOf(goal), before = slid;
    slid = aim();
    // The picture makes room for the list on the same flight that opens it.
    const roomMade = covers && container.makeRoom(step, flights.share);
    if (roomMade || movesOver() || slid.x !== before.x || slid.y !== before.y) drawing.frame(framed());
    const slides = movesOver() && share() < 1;
    if (share() === 1) left = null;
    const straightening = turn.returning && container.player.mode === "playing";
    if (step) {
      const at = container.advance(seconds, straightening);
      // A flight ends at the step it set off for, whatever is pressed on the way.
      if (!flights.flying) goal = containerShot(at);
    }
    const pose = shotPose(goal, flights.camera, set, subjects[set].get(goal), scene, parts);
    const target = steps() ? pathPose(motionPaths.walk, Math.min(1, elapsed / 3))
      : step ? pathPose(motionPaths.container, Math.max(INSIDE, step)) : emptied(goal) ? rest : pose;
    const geometry = { ...geometryTo(target, seconds, reduced) };
    const short = ["stride", "apart"].some(key => Math.abs(geometry[key] - target[key]) > 1e-7)
      || Math.abs(geometry.container.step - target.container.step) > 1e-7;
    if (step) {
      geometry.container = container.draw(step, geometry.container.step, !short && !flights.flying);
      flights.camera = container.camera(set, straightening) ?? flights.camera;
    } else if (emptied(goal)) geometry.container = pose.container;
    focusSeconds += dtSeconds;
    crossSeconds += dtSeconds;
    const next = { ...pose, ...geometry, camera: flights.camera, yaw: turn.yaw };
    const measure = !reduced && pose.focus?.wire ? pulse.place(next, dtSeconds, !flights.flying && !short) : undefined;
    const { follows } = container;
    if (container.cuts(step, next.container)) follows ? keep() : cross();
    drawn = next;
    drawnFocus = reduced ? undefined : focusSeconds;
    let stats = drawing.drawPose(next, drawnFocus, measure);
    // The bodies stood elsewhere as this was placed, where a cut takes them from
    // the manifest's levels, and no other picture need come.
    const { x, y } = aim();
    if (!left && (x !== slid.x || y !== slid.y)) {
      slid = { x, y };
      drawing.frame(framed());
      stats = drawing.drawPose(next, drawnFocus, measure);
    }
    turn.shown();
    const reading = names.drew(next, framed(), box);
    // On the way: the camera, the levels, the container's side, the walk, or
    // the sequence from one step to another.
    const { mode } = container.player;
    const coming = flights.flying || slides || short || (steps() && elapsed < 3)
      || (!!step && (mode === "playing" || (mode === "held" && crossSeconds < FADE)));
    // What can go on moving once the visitor is there.
    const moving = coming || turn.moving || reading || (!reduced && focusSeconds < 0.6) || (!!step && container.moving)
      || (next.pulse != null && pulse.moving);
    turn.hand();
    if (arrival) stage.onturn?.();
    // Between two stops nobody has arrived, and the camera can be still there. Nor has
    // anybody at a stop that it is passing, or whose picture has still to come.
    const { moving: travels } = climb, between = climb.leads && (flights.camera !== goal || goal !== viewOf(place, set));
    return { arrived: !coming && !travels && !between, settled: !moving && !travels, stats };
  }

  function resize(value) {
    const resized = !box || box.width !== value.width || box.height !== value.height;
    box = value;
    const next = setFor(box);
    if (set !== next) {
      set = next;
      canvas.style.touchAction = set === "phone" ? "auto" : inPage ? "pan-y pinch-zoom" : "none";
      turn.stand();
      flights.stop();
      // Both sets have every step, and a play can be past the place's own.
      if (place && !stepOf(goal)) goal = viewOf(place, set);
      flights.camera = goal;
    }
    pulse.resized();
    if (place) keeps = kept(place);
    // Another window has its picture where it is to stand at once. What it was moved
    // from there was of the last one.
    if (resized && !flights.flying) left = null;
    // The next picture is of another place. The last one stays where it is.
    if (!resized && movesOver()) return size;
    slid = aim();
    // A running pulse needs the new camera's pace. Redrawing the old pose would
    // put the bead back on a possibly hidden stretch, so it is measured again. In
    // another frame set it is the next tick's, which has that set's camera.
    const { running } = pulse;
    size = drawing.resize(framed(), bufferCap, !running);
    if (running && drawn.set === set) drawing.drawPose(drawn, drawnFocus, pulse.place(drawn, 0, true));
    // The picture stands elsewhere, and the page asks where its names are at once.
    if (drawn) names.drew(drawn, framed(), box);
    return size;
  }

  // It plays from where its camera stands, and not from where a visitor turned
  // it. A picture that fades in is at its own angle. One that plays on turns
  // back to it first, and the sequence waits for that.
  function straighten() {
    if (container.follows) turn.to(0, true);
    else turn.stand();
  }
  /** A control of the sequence that a visitor has used. */
  const control = use => value => {
    const { player } = container;
    use(player, value);
    if (player.mode === "playing") straighten();
    if (player.mode === "paused") fade?.pause();
    else fade?.play();
  };

  const canTurn = () => !flights.flying && set === "desk" && goal !== "manifest" && typeof flights.camera === "string";
  const deaf = turn.listen(canvas, {
    inPage,
    can: canTurn,
    turned: () => stage.onturn?.(),
    pressed: (x, y) => stage.onpress?.(names.pressed(x, y)),
  });
  /** @type {import("./contracts.ts").LiveStage} */
  const stage = {
    kind: "live",
    get set() { return set; },
    ready: Promise.resolve(),
    onsettle: null, onturn: null, onpress: null,
    show, take, resize,
    prepare(state) {
      // The real passes at rest, including the shadow and contour overrides
      // a compile of the main scene alone would miss. The index read waits
      // for the picture ahead of it on the same context.
      const { stats } = show(state, 0, null);
      stage.ready = Promise.resolve(drawing.sampleIndex(indexPoints, stats)).then(() => turn.restart());
      return stage.ready;
    },
    get view() { return goal; },
    get flying() { return flights.flying; },
    get fades() { return fades; },
    get yaw() { return turn.target; },
    get turned() { return turn.yaw !== 0; },
    get angle() { return turn.drawn; },
    turnStep(side) {
      if (!canTurn()) return false;
      turn.by(side * keyTurn);
      stage.onturn?.();
      return true;
    },
    get pose() { return drawn && { container: drawn.container }; },
    climb: {
      passes(value) { passed.add(value); },
      to(station) {
        if (!climb.leads) return false;
        if (flights.flying) {
          setsOff();
          const { from, left: seconds, speed } = flights.handOver(set);
          climb.take(from, seconds, speed);
        }
        return climb.goes(station, reduced);
      },
    },
    container: {
      get step() { return container.player.step; },
      get mode() { return container.player.mode; },
      get control() { return container.player.control; },
      get alive() { return container.player.alive; },
      press: control(player => player.press()),
      pause: control(player => player.pause()),
      stand: control((player, still) => player.stand(still)),
      recorded(value) {
        place = value;
        picked = 0;
      },
      pick(step) {
        if (!stepOf(goal)) return;
        picked = step;
        container.player.pick(step);
        goal = containerShot(step);
        flights.stop();
        straighten();
      },
    },
    wire: {
      get step() { return wireOf(goal) ? pulse.step : null; },
      rest(value) {
        back = value;
        if (value === place) pulse.rest();
      },
    },
    where(part) {
      const [carrier, fitting] = part.split(".");
      return fitting ? names.fitting(carrier, fitting) : names.where(part);
    },
    painted: part => names.painted(part),
    get covered() { return names.changes; },
    partAt: (x, y) => drawing.partAt(x, y),
    drawPose: pose => drawing.drawPose(pose),
    fixAll: () => drawing.fixAll(),
    dispose() {
      deaf();
      fade?.dispose();
      drawing.dispose();
    },
  };
  resize(wholeBox({ width: canvas.clientWidth, height: canvas.clientHeight }));
  return stage;
}
