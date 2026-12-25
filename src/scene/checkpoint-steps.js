// The list of the workspace container's twelve steps on the inspection page,
// the one control that plays and pauses them, and each step's address. What a
// step shows is the live stage's.
import { containerShot } from "../rig/shots.ts";

export { besideList } from "./live/container.js";

export const stepInAddress = hash => {
  const step = Number(/^#step-(\d+)$/.exec(hash ?? "")?.[1]);
  return step >= 1 && step <= 12 ? step : 0;
};

/** `container` is the live stage's. `go` takes a step's view, and whether it
 * was picked from the list. `changed` hears of each use of a control. */
export function containerSteps(root, { container, go, changed }) {
  const panel = root.querySelector("[data-steps]");
  if (!panel) return { show() {}, leave() {}, covers: () => 0 };
  const { labels } = panel.dataset, words = JSON.parse(labels);
  const play = panel.querySelector("[data-play]"), stand = panel.querySelector("[data-stand]");
  const line = panel.querySelector("[data-step-line]"), links = [...panel.querySelectorAll("a[href^='#step-']")];
  let swallowed = false, shown = "", open = false;

  // A visitor who reaches for anything has stopped watching.
  function reach(event) {
    swallowed = false;
    if (!open || container.mode !== "playing") return;
    container.pause();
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
    container.press();
    refresh();
    changed();
  };
  stand.onclick = () => {
    container.stand(container.mode !== "standing");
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
    const hash = "#step-" + container.step;
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }
  // The controls answer a press at once, and not with the next picture.
  function refresh() {
    const state = [open, container.step, container.mode, container.control].join();
    if (state === shown) return;
    shown = state;
    panel.hidden = !open;
    play.hidden = !container.control;
    if (container.control) play.textContent = words.controls[container.control];
    stand.hidden = !container.alive;
    stand.textContent = words.controls[container.mode === "standing" ? "walk_on" : "stand_still"];
    for (const link of links) {
      const own = stepInAddress(link.hash) === container.step;
      if (own) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    }
    line.textContent = words.lines[container.step - 1];
  }
  let mode = container.mode, covered = 0;
  return {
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
      if (mode === "playing" && container.mode === "held") addressStep();
      mode = container.mode;
      refresh();
    },
    /** The picture is somewhere else now, and so is the address. */
    leave() { if (stepInAddress(location.hash)) history.replaceState(null, "", location.pathname + location.search); },
  };
}
