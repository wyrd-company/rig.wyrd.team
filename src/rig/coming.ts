// Says to a desk that the Rig is coming, once, where it takes a while: any of its
// scripts, its data, or the drawing itself. So it is a chunk of its own, which
// waits for none of them and which a phone never asks for.

/** How long after the page's picture the Rig may take before the page says so. */
const QUICK_MS = 1000;

/** `painted` is when the page's picture was. */
export function coming(painted: number) {
  const { dataset } = document.querySelector<HTMLElement>("the-rig")!, status = document.querySelector(".rig-status")!;
  setTimeout(() => {
    // This can come later than what it speaks of.
    const known = "ready" in dataset || "drawn" in dataset || document.documentElement.matches(".rig-failed");
    if (!known) status.textContent = dataset.drawing!;
  }, QUICK_MS - (performance.now() - painted));
  addEventListener("rig:drawn", () => { status.textContent = ""; });
}
