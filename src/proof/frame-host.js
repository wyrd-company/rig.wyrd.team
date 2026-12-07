import { mount as live } from "./tour.js";

export function mount(root, signal) {
  const template = root.innerHTML;
  const phone = matchMedia("(max-width:700px)"),
    reading = matchMedia("(orientation:landscape) and (max-height:500px)");
  let child,
    mode,
    lost = false,
    version = 0;
  let state = {
    view:
      root.dataset.direct === "true"
        ? "xolotl"
        : new URLSearchParams(location.search).get("view") || "ground",
  };
  async function swap() {
    const kind = reading.matches
      ? "reading"
      : phone.matches || root.dataset.check === "true"
        ? "phone"
        : lost
          ? "desk"
          : "live";
    if (kind === mode) return;
    // Let the live meter publish its resize warning and readings before replacing its canvas.
    if (mode === "live" && !lost && root.dataset.benchmark === "running") return;
    const id = ++version;
    if (mode) {
      state = root.frameState?.() ?? {
        view: root.dataset.view || state.view,
        part: root.querySelector("dialog[open]")?.id.slice(5),
      };
    }
    const y = scrollY;
    child?.abort();
    child = new AbortController();
    mode = kind;
    root.innerHTML = template;
    root.className = "";
    root.removeAttribute("data-ready");
    delete root.dataset.benchmark;
    root.dataset.stage = kind;
    root.frameState = null;
    if (kind === "live") {
      await live(
        root,
        child.signal,
        () => {
          lost = true;
          swap();
        },
        state,
      );
    } else {
      const { mountFrames } = await import("./frames-tour.js");
      if (id !== version || signal.aborted) return;
      await mountFrames(root, child.signal, kind, state, y, lost);
    }
  }
  phone.addEventListener("change", swap, { signal });
  reading.addEventListener("change", swap, { signal });
  signal.addEventListener(
    "abort",
    () => {
      version++;
      child?.abort();
    },
    { once: true },
  );
  swap();
}
