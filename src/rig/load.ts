// The page's own script. The Rig's element is a chunk of its own, asked for once
// the page's picture is painted and the browser is idle, so it never delays the
// picture or the words. What else is fetched, and when, is the element's: see
// desk-start.ts and live.ts.

/** How long after the page's picture the Rig may take before the page says so. */
const QUICK_MS = 1000;

export function loadRig() {
  // After a reload the browser leaves the scrolling to the navigator, which runs
  // once there is a stage. That can take a while, so the page goes back now, and
  // until then the browser keeps the place again.
  if (history.scrollRestoration === "manual") {
    history.scrollRestoration = "auto";
    scrollTo(0, history.state?.scrollY ?? 0);
  }
  // Loaded, decoded, and then drawn in the frame after. One that fails is waited
  // for no longer. A tab that is not shown has painted nothing.
  const picture = document.querySelector<HTMLImageElement>("img[data-frame-img]")!;
  void new Promise((done) => {
    if (picture.complete) return done(0);
    for (const end of ["load", "error"]) picture.addEventListener(end, done, { once: true });
  }).then(() => picture.decode().catch(() => {})).then(() => requestAnimationFrame(() => setTimeout(() => {
    // A desk is told that the Rig is coming where it takes a while, whatever of it
    // is late. A phone is not to have the live Rig, and is told nothing of it.
    if (!matchMedia("(max-width: 700px), (max-height: 500px)").matches) setTimeout(() => {
      const { dataset } = document.querySelector<HTMLElement>("the-rig")!;
      // Where it has failed the page has said so.
      if (!("ready" in dataset || "drawn" in dataset)) document.querySelector(".rig-status")!.textContent ||= dataset.drawing!;
    }, QUICK_MS);
    // What the page says where this fails is in Page.astro.
    const load = () => import("./the-rig.ts").catch(() => dispatchEvent(new Event("rig:failed")));
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1500 });
    else setTimeout(load, 200);
  })));
}
