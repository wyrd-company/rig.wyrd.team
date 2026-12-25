// The page's own script. The Rig's element is a chunk of its own, asked for once
// the page's picture is painted and the browser is idle, so it never delays the
// picture or the words. What else is fetched, and when, is the element's: see
// live.ts. Until there is a stage this has the page's status line, and says that
// the Rig is coming, in the words the page carries.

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
  const status = document.querySelector(".rig-status")!;
  // A phone is not to have the live Rig, and is told nothing of it.
  let coming = !matchMedia("(max-width: 700px), (max-height: 500px)").matches;
  addEventListener("rig:drawn", () => {
    coming = false;
    status.textContent = "";
  });
  // What the page then says is in Page.astro.
  addEventListener("rig:failed", () => { coming = false; });

  // Loaded, decoded, and then drawn in the frame after. One that fails is waited
  // for no longer. A tab that is not shown has painted nothing.
  const picture = document.querySelector<HTMLImageElement>("img[data-frame-img]")!;
  const painted = new Promise((done) => {
    if (picture.complete) return done(0);
    for (const end of ["load", "error"]) picture.addEventListener(end, done, { once: true });
  }).then(() => picture.decode().catch(() => {}))
    .then(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));
  void painted.then(() => later(QUICK_MS)).then(() => {
    if (coming && !("ready" in dataset)) status.textContent = dataset.drawing!;
  });
  void painted.then(() => {
    const load = () => import("./the-rig.ts").catch(() => dispatchEvent(new Event("rig:failed")));
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 200);
  });
}
