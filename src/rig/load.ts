// The page's own script. The Rig's element is a chunk of its own, asked for once
// the page's picture is painted and the browser is idle, so it never delays the
// picture or the words. What else is fetched, and when, is the element's: see
// live.ts. Until there is a stage this has the page's status line, and says that
// the Rig is coming or that it cannot come, in the words the page carries.

/** After this long the script does not wait for the picture any more. */
const PATIENCE_MS = 3000;
/** How long after the picture the Rig may take before the page says it is coming. */
const QUICK_MS = 1000;

const later = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function loadRig() {
  // After a reload the browser leaves the scrolling to the navigator, which runs
  // once there is a stage. That can take a while, so the page goes back now, and
  // until then the browser keeps the place again.
  if (history.scrollRestoration === "manual") {
    history.scrollRestoration = "auto";
    scrollTo(0, history.state?.scrollY ?? 0);
  }
  const { dataset } = document.querySelector<HTMLElement>("the-rig")!;
  const status = document.createElement("p");
  status.className = "rig-status";
  status.setAttribute("role", "status");
  document.body.append(status);
  // A phone is not to have the live Rig, and is told nothing of it.
  let coming = !matchMedia("(max-width: 700px), (max-height: 500px)").matches;
  const say = (words = "") => {
    coming = false;
    status.textContent = words;
  };
  const failed = () => {
    say(dataset.cannotDraw);
    // The style gives the container's steps the pictures that the Rig stood for.
    document.documentElement.classList.add("rig-failed");
  };
  addEventListener("rig:drawn", () => say());
  addEventListener("rig:failed", failed);

  // Decoded, and then drawn in the frame after. A picture that fails is waited for
  // no longer than one that comes. A tab that is not shown has painted nothing.
  const painted = document.querySelector<HTMLImageElement>("img[data-frame-img]")!.decode().catch(() => {})
    .then(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  void painted.then(() => later(QUICK_MS)).then(() => {
    if (coming && !("ready" in dataset)) say(dataset.drawing);
  });
  void Promise.race([painted, later(PATIENCE_MS)]).then(() => {
    const load = () => import("./the-rig.ts").catch(failed);
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 200);
  });
}
