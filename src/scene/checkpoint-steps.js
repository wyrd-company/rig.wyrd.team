// The workspace container on the inspection page: the list of its twelve steps,
// the one control that plays and pauses them, and each step's address. What
// plays, and when, is the sequence player's.
import { sequencePlayer } from "./levels/cabins/player.js";
import { containerShot } from "../rig/shots.ts";

/** The box for a picture that is seen whole beside the list, which covers
 * `covered` of the canvas from the right. `share` is how far the picture has
 * moved over, from 0 to 1. A picture covers its clear area and loses what is
 * over at the sides, so the area is given the picture's own shape. */
export function besideList({ width, height }, covered, share = 1, shape = 1920 / 1200) {
  const right = covered * share, room = Math.max(1, width - right);
  const over = Math.max(0, height - room / shape) / 2 * share;
  return { width, height, clear: { top: over, right, bottom: over, left: 0 } };
}

/** The step a view is of, or 0. */
export const stepOf = key => typeof key === "string" && key.startsWith("container-step-") ? Number(key.slice("container-step-".length)) : 0;
export const stepInAddress = hash => {
  const step = Number(/^#step-(\d+)$/.exec(hash ?? "")?.[1]);
  return step >= 1 && step <= 12 ? step : 0;
};

export function containerSteps(root, { reduced, go, changed }) {
  const player = sequencePlayer({ reduced });
  const panel = root.querySelector("[data-steps]");
  if (!panel) return { player, show() {}, covers: () => 0 };
  const { labels } = panel.dataset, words = JSON.parse(labels);
  const play = panel.querySelector("[data-play]"), stand = panel.querySelector("[data-stand]");
  const line = panel.querySelector("[data-step-line]"), links = [...panel.querySelectorAll("a[href^='#step-']")];
  let swallowed = false, shown = "", open = false;

  // A visitor who reaches for anything has stopped watching.
  function reach(event) {
    swallowed = false;
    if (!open || player.mode !== "playing") return;
    player.pause();
    swallowed = !!event.target?.closest?.("[data-play]");
    addressStep();
    refresh();
    changed();
  }
  document.addEventListener("pointerdown", reach, true);
  document.addEventListener("keydown", reach, true);
  play.onclick = () => {
    // The press that paused it is spent.
    if (swallowed) { swallowed = false; return; }
    player.press();
    refresh();
    changed();
  };
  stand.onclick = () => {
    player.stand(player.mode !== "standing");
    refresh();
    changed();
  };
  for (const link of links) link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const step = stepInAddress(link.hash);
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    go(containerShot(step), true);
  };
  // Back, Forward and an address typed in: held at the end of that step.
  window.addEventListener("popstate", () => {
    const step = stepInAddress(location.hash);
    if (step) go(containerShot(step), false);
  });
  // The entry that is there names the step the sequence stopped in.
  function addressStep() {
    const hash = "#step-" + player.step;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }
  // The controls answer a press at once, and not with the next picture.
  function refresh() {
    const state = [open, player.step, player.mode, player.control].join();
    if (state === shown) return;
    shown = state;
    panel.hidden = !open;
    play.hidden = !player.control;
    if (player.control) play.textContent = words.controls[player.control];
    stand.hidden = !player.alive;
    stand.textContent = words.controls[player.mode === "standing" ? "walk_on" : "stand_still"];
    for (const link of links) {
      const own = stepInAddress(link.hash) === player.step;
      if (own) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    line.textContent = words.lines[player.step - 1];
  }
  let mode = player.mode, covered = 0;
  return {
    player,
    /** How much of the canvas the list covers from the right while a step is
     * the view. On a phone it is a sheet under the container and covers none. */
    covers(canvas, wanted) {
      if (wanted) panel.hidden = false;
      // On the way out the list is gone and its place is given back.
      if (!panel.hidden) covered = Math.max(0, canvas.getBoundingClientRect().right - panel.getBoundingClientRect().left);
      return covered;
    },
    /** Called after each draw. */
    show(step) {
      open = !!step;
      if (mode === "playing" && player.mode === "held") addressStep();
      mode = player.mode;
      refresh();
    },
    /** The picture is somewhere else now, and so is the address. */
    leave() { if (stepInAddress(location.hash)) history.replaceState(null, "", location.pathname + location.search); },
  };
}
