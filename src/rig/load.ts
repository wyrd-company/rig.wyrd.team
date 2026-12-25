// The page's own script. The Rig's element is a chunk of its own, asked for
// once the page has painted and the browser is idle, so it never delays the
// words. What else is fetched, and when, is the element's: see live.ts.

export function loadRig() {
  const load = () => import("./the-rig.ts");
  if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 200);
}
