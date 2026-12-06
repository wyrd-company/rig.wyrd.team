import {
  sections,
  duration,
  historySize,
  gapsBeforeRelearn,
  startupPeers,
  classifyStartup,
  isFrameGap,
  indexHz,
  indexPoints,
  configurations,
  newPhases,
  recordBuffer,
  recordCounts,
  summaries,
  report,
} from "./benchmark.js";
import { toolNames } from "./tools.js";
import { places, climb, levels, steps } from "./places.js";

const partPath = "/proof/parts/xolotl/";
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function sample(values) {
  if (!values.length) return "Waiting for frames";
  const sorted = [...values].sort((a, b) => a - b);
  return `Mean ${(values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)} ms\n95th percentile ${sorted[Math.ceil(sorted.length * 0.95) - 1].toFixed(1)} ms`;
}
export async function mount(root, signal, replaceStage, state = {}) {
  const $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)],
    on = (el, event, fn, options = {}) =>
      el.addEventListener(event, fn, { ...options, signal });
  const canvas = $(".field"),
    stage = $(".stage"),
    poster = $(".poster img"),
    meter = $(".meter"),
    labels = $(".labels"),
    leaders = $(".leaders"),
    pref = matchMedia("(prefers-reduced-motion: reduce)");
  const params = new URLSearchParams(location.search),
    direct = root.dataset.direct === "true";
  const ink = params.get("ink") === "original" ? "original" : "contour";
  const configs = configurations(params),
    matrix = configs.length > 1,
    indexEnabled = params.get("index") === "1";
  let config = configs[0],
    bench = matrix || params.get("bench") === "1",
    loadStart = 0, // Navigation start for the first configuration.
    startupMs = null,
    startupGaps = [],
    startupDraws = [],
    recentIntervals = [],
    consecutiveGaps = 0,
    afterPaceChangeMs = 0;
  const disturbances = new Set();
  function noteWindowState() {
    if (document.hidden) disturbances.add("hidden");
    if (!document.hasFocus()) disturbances.add("focus lost");
  }
  if (bench) noteWindowState();
  on(window, "blur", () => {
    if (bench) disturbances.add("focus lost");
  });
  on(document, "visibilitychange", () => {
    if (bench && document.hidden) disturbances.add("hidden");
  });
  const fixedHeading = "Fixed run, 30 s · " + ink + " ink";
  let M,
    raf = 0;
  function setLoad(load) {
    M.setLoad(load);
    $(".load-notice").hidden = load === 1;
  }
  function fallback() {
    cancelAnimationFrame(raf);
    replaceStage();
  }
  try {
    await poster.decode().catch(() => {});
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    const [module] = await Promise.all([
      import("./machine.js"),
      document.fonts.load("800 24px Syne"),
      document.fonts.load('700 14px "Martian Mono"'),
    ]);
    if (signal.aborted) return;
    M = module.machine(canvas, ink === "contour", matrix ? 4 : config.load);
    setLoad(config.load);
  } catch (error) {
    console.warn("Rig scene unavailable", error);
    fallback();
    return;
  }
  let reduced = pref.matches,
    stopped = reduced || params.has("view"),
    detail = direct ? "xolotl" : null,
    key = "",
    yaw = 0,
    origin = null,
    trigger = null;
  let last = 0,
    start = 0,
    lastActivity = 0,
    groundTime = stopped ? 5 : 0,
    pulse = 0,
    tracePlaying = true,
    previousStep = -1;
  let quality = params.get("quality") === "2",
    benchStart = 0,
    lastIndexSlot = -1,
    indexDrawn = false,
    benchSection = "",
    benchFrames = [],
    phases = bench ? newPhases() : null,
    headline = "",
    buffers = [],
    buffer,
    result = "",
    stats = {},
    timings = [],
    lastMeter = 0;
  const runs = [];
  let drawing = false,
    dirty = true,
    changedAt = 0,
    lastDraw = 0,
    immediate = true,
    labelPage = 0,
    callouts = [],
    toolTags = [],
    markerNodes = [],
    width = 0,
    height = 0,
    hidden = document.hidden,
    heldTravel = 0,
    heldGait = 0,
    idleDistance = 0;
  const audit = { renderer: M.gpu, partCosts: M.costs }; // Exposed as copyable data, including for the evidence recorder.
  if (params.has("inspect")) {
    audit.where = (k) => M.where(k);
    audit.partAt = (x, y) => M.pick(x, y);
  }
  const isPanel = () => ["xolotl", "events", "manifest"].includes(key);
  const frameAt = () =>
    clamp(
      scrollY / (Math.max(1, root.offsetHeight - height) / (climb.length - 1)),
      0,
      climb.length - 1,
    );
  const goScroll = (index) => {
    const y = ((root.offsetHeight - height) * index) / (climb.length - 1);
    window.scrollTo({ top: y, behavior: "instant" });
  };
  function wake() {
    dirty = true;
    if (!raf && !hidden && !signal.aborted) raf = requestAnimationFrame(tick);
  }
  function userAction() {
    lastActivity = performance.now();
    if (bench) {
      bench = false;
      result = (matrix ? "Benchmark matrix" : fixedHeading) + "\nInterrupted.";
      root.dataset.benchmark = "interrupted";
      $(".meter h2").textContent = "Fixed run";
    }
    wake();
  }
  function button(title, attributes = {}) {
    const node = document.createElement(attributes.href ? "a" : "button");
    node.textContent = title;
    for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, v);
    return node;
  }
  function openTool(plate) {
    if (!plate) return;
    const top = scrollY;
    plate.showModal();
    // Dialog autofocus can move the sticky stage's document scroll to ground.
    window.scrollTo({ top, behavior: "instant" });
  }
  function urlFor(next) {
    const url = new URL(location.href);
    url.pathname = next === "xolotl" ? partPath : "/proof/";
    url.searchParams.delete("view");
    return url;
  }
  function navigate(next, element, historyAction = true) {
    if (!places[next]) return;
    if (next !== detail && !climb.includes(next)) {
      origin = {
        position: frameAt(),
        yaw,
        detail,
        element: element || document.activeElement,
        previous: origin,
      };
    } else if (climb.includes(next)) origin = null;
    if (next === "xolotl" && historyAction && location.pathname !== partPath) {
      history.pushState(
        {
          rigPart: true,
          returnY: scrollY,
          position: origin?.position ?? frameAt(),
          yaw: origin?.yaw ?? yaw,
        },
        "",
        urlFor(next),
      );
    } else if (
      historyAction &&
      location.pathname === partPath &&
      next !== "xolotl"
    ) {
      history.replaceState(null, "", urlFor(next));
    }
    detail = climb.includes(next) ? null : next;
    yaw = 0;
    if (!detail) goScroll(climb.indexOf(next));
    if (next === "events") {
      pulse = 0;
      tracePlaying = true;
    }
    changedAt = performance.now();
    wake();
    updateView(next, Boolean(element));
  }
  function restore() {
    const back = origin ?? { position: direct ? 1 : frameAt(), yaw: 0 };
    detail = back.detail ?? null;
    trigger = back.element;
    origin = back.previous ?? null;
    yaw = back.yaw;
    goScroll(back.position);
    changedAt = performance.now();
    updateView(detail ?? climb[Math.round(back.position)], false);
    const restored = trigger?.isConnected
      ? trigger
      : trigger?.dataset.go
        ? all("[data-go]").find(
            (el) => el.dataset.go === trigger.dataset.go && el.offsetParent,
          )
        : null;
    (restored || canvas).focus({ preventScroll: true });
    trigger = null;
    wake();
  }
  function close() {
    if (location.pathname === partPath && history.state?.rigPart)
      history.back();
    else {
      if (location.pathname === partPath)
        history.replaceState(null, "", urlFor("legs"));
      restore();
    }
  }
  const pageSize = () => (width <= 700 ? 5 : 7);
  function showLabelPage(page) {
    const pages = Math.ceil(callouts.length / pageSize());
    labelPage = Math.min(Math.max(0, page), Math.max(0, pages - 1));
    for (const [i, c] of callouts.entries()) {
      c.el.hidden = Math.floor(i / pageSize()) !== labelPage;
      c.line.style.display = c.dot.style.display = "none";
    }
    const pager = $(".label-pages");
    if (pager) {
      pager.hidden = pages <= 1;
      pager.textContent = `Parts ${labelPage * pageSize() + 1}–${Math.min(callouts.length, (labelPage + 1) * pageSize())} of ${callouts.length} →`;
    }
  }
  function makeLabels(p) {
    previousStep = -1;
    labels.replaceChildren();
    leaders.replaceChildren();
    callouts = [];
    markerNodes = [];
    toolTags = [];
    if (key === "rack") {
      for (const name of toolNames) {
        const id = "tool-" + name.toLowerCase();
        const el = button(name, {
          "data-plate": id,
          "aria-haspopup": "dialog",
          "aria-controls": id,
        });
        el.className = "tool-tag";
        labels.append(el);
        toolTags.push({ el, anchor: "tag:" + name, edge: "tagEdge:" + name });
      }
    }
    for (const [index, [title, anchor, destination]] of (
      p.labels || []
    ).entries()) {
      const el = destination
        ? button(
            title,
            destination === "xolotl"
              ? { href: partPath, "data-go": destination }
              : { "data-go": destination },
          )
        : document.createElement("span");
      el.textContent = title;
      el.className = "callout";
      if (!destination) el.tabIndex = 0;
      el.style.setProperty("--delay", Math.min(6, index) * 100 + "ms");
      labels.append(el);
      const line = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "path",
        ),
        dot = document.createElementNS(line.namespaceURI, "circle");
      dot.setAttribute("r", "2.4");
      leaders.append(line, dot);
      callouts.push({ el, anchor, line, dot });
    }
    showLabelPage(labelPage);
    if (key === "events")
      M.routeKeys.forEach((anchor, i) => {
        const el = button(String(i + 1), {
          "data-step": i,
          "aria-label": steps[i][0],
        });
        el.className = "step-dot";
        labels.append(el);
        markerNodes.push({ el, anchor });
      });
  }
  function updateView(next, focusPanel) {
    if (next === key) return;
    $(".tool-plate[open]")?.close();
    key = next;
    cover = {};
    labelPage = 0;
    changedAt = performance.now();
    root.dataset.view = next;
    document.title =
      (next === "ground" ? "The Rig" : places[next].name + " · The Rig") +
      " · Wyrd Company";
    if (reduced && root.dataset.ready)
      canvas.animate([{ opacity: 0.75 }, { opacity: 1 }], { duration: 120 });
    root.dataset.panel = String(isPanel());
    const p = places[key];
    $(".eyebrow").textContent = p.stack;
    $("#place").textContent = p.name;
    $(".summary").textContent = p.description ?? "";
    for (const [id, k] of [
      ["xolotl-plate", "xolotl"],
      ["event-panel", "events"],
      ["manifest-panel", "manifest"],
    ])
      $("#" + id).hidden = key !== k;
    const actions = $(".place-actions");
    actions.replaceChildren();
    $("#pause").hidden = key !== "ground" || reduced;
    if (key === "ground")
      actions.append(button("Climb the Rig", { "data-go": "legs" }));
    if (key === "leg02")
      actions.append(
        button("View Xolotl", { href: partPath, "data-go": "xolotl" }),
      );
    if (detail && !isPanel())
      actions.append(button("Return to climb", { "data-close": "" }));
    if (key === "cabin") {
      const order = document.createElement("span");
      order.className = "sequence";
      actions.prepend(order);
    }
    for (const el of all(".altimeter button"))
      el.setAttribute(
        "aria-current",
        String(el.dataset.go === levels[p.level]),
      );
    for (const el of all(".modes button"))
      el.setAttribute(
        "aria-current",
        String(
          el.dataset.go ===
            (key === "events"
              ? "events"
              : key === "manifest"
                ? "manifest"
                : "ground"),
        ),
      );
    if (p.labels?.length > 5) {
      const pager = button("", {
        "data-page": "",
        "aria-label": "Show next group of parts",
      });
      pager.className = "label-pages";
      actions.append(pager);
    }
    makeLabels(p);
    layout();
    if (focusPanel && isPanel())
      $(".panel:not([hidden]) h2").focus({ preventScroll: true });
  }
  let pendingCover = false,
    coveredAt = 0,
    cover = {};
  function sampleCover(now) {
    if (pendingCover || now - coveredAt < 100 || !callouts.length) return;
    const sampled = key;
    const keys = callouts.map((c) => c.anchor);
    pendingCover = true;
    coveredAt = now;
    M.visibility(keys)
      .then((result) => {
        if (key !== sampled || signal.aborted || hidden) return;
        cover = result;
        audit.visibility = { view: key, parts: result };
        layout();
      })
      .catch((error) => {
        if (!hidden && !signal.aborted)
          console.warn("Part index read failed", error);
      })
      .finally(() => {
        pendingCover = false;
      });
  }
  function layout() {
    if (!key || !width) return;
    if (key === "rack") {
      for (const { el, anchor, edge } of toolTags) {
        const point = M.project(anchor);
        el.hidden = !point?.visible;
        if (!el.hidden) {
          const halfWidth = Math.abs(M.project(edge).x - point.x);
          el.style.maxWidth = 2 * halfWidth + "px";
          el.style.left = point.x + "px";
          el.style.top = point.y + "px";
        }
      }
      return;
    }
    M.layoutView(key);
    const phone = width <= 700;
    const obstacles = [
      $(".altimeter"),
      $(".caption"),
      $(".controls"),
      $("header"),
    ]
      .filter((el) => el.offsetWidth)
      .map((el) => el.getBoundingClientRect());
    const placed = [];
    const items = callouts
      .filter((c) => !c.el.hidden)
      .map((c) => ({
        ...c,
        point: M.project(c.anchor),
        slot: M.project(c.anchor, true),
      }))
      .sort((a, b) =>
        key === "legs"
          ? (a.slot?.y ?? 0) - (b.slot?.y ?? 0)
          : (a.slot?.x ?? 0) - (b.slot?.x ?? 0),
      );
    const gap = phone ? 4 : 10;
    const fits = (x, y, w, h) =>
      [...obstacles, ...placed].every(
        (rect) =>
          x + w + gap <= rect.left ||
          x >= rect.right + gap ||
          y + h + gap <= rect.top ||
          y >= rect.bottom + gap,
      );
    for (const [index, c] of items.entries()) {
      const { el, point, slot, line, dot } = c,
        w = el.offsetWidth,
        h = el.offsetHeight;
      line.style.display = dot.style.display = "none";
      if (!slot || !Number.isFinite(slot.x) || !Number.isFinite(slot.y))
        continue;
      el.style.visibility = cover[c.anchor] === false ? "hidden" : "";
      const cabinPart =
        key === "cabin" ? Number(c.anchor.slice("featureGroup".length)) : -1;
      let preferred = Number(index >= Math.ceil(items.length / 2));
      if (cabinPart >= 0) preferred = Number([2, 4, 5].includes(cabinPart));
      if (key === "legs")
        preferred = Number(
          c.anchor === "vaultFace" ||
            slot.x >= width * (phone ? 0.5 : places.legs.cx),
        );
      const gateKey = [1, 4].includes(cabinPart)
        ? "approach" + cabinPart
        : null;
      const approach = gateKey && M.project(gateKey, true);
      const top = phone ? obstacles[0].bottom + gap : height * 0.12;
      const bottom = height * 0.86;
      // Approach the hanging vault from open ground below the right foot.
      const foot =
        key === "legs" && c.anchor === "vaultFace" && !phone
          ? M.project("foot:postgres")
          : null;
      const underFoot = foot ? Math.max(foot.y + height * 0.08, point.y) : null;
      const aim = clamp(
        (underFoot ?? approach?.y ?? slot.y) - h / 2,
        top,
        bottom - h,
      );
      const columns = phone
        ? [16, width - w - 16]
        : [
            Math.max(
              width * 0.19,
              obstacles[0].right + 14,
              key === "cabin" || (key === "legs" && c.anchor === "foot:worker")
                ? $(".caption").getBoundingClientRect().right + 12
                : 0,
            ),
            width - w - width * 0.043,
          ];
      let position;
      // Reserve the side nearest the part, moving along its column for clearance.
      const sides =
        key === "legs" || (cabinPart >= 0 && !phone)
          ? [preferred]
          : [preferred, 1 - preferred];
      for (let dy = 0; !position && dy <= height; dy += gap + 2) {
        for (const side of sides) {
          const x = columns[side];
          for (const y of [aim - dy, aim + dy]) {
            if (y < top || y + h > bottom || !fits(x, y, w, h)) continue;
            position = { x, y, side };
            break;
          }
          if (position) break;
        }
      }
      // In a short viewport the tag still needs to be reachable.
      if (!position) {
        const side = preferred,
          x = columns[side];
        position = { x, y: clamp(aim, 0, height - h), side };
      }
      const { side } = position,
        x = Math.round(position.x),
        y = Math.round(position.y);
      el.style.transform = `translate(${x}px,${y}px)`;
      placed.push({ left: x, right: x + w, top: y, bottom: y + h });
      if (
        cover[c.anchor] === false ||
        !point?.visible ||
        !Number.isFinite(point.x) ||
        !Number.isFinite(point.y) ||
        point.x < 0 ||
        point.x > width ||
        point.y < 0 ||
        point.y > height
      )
        continue;
      const ex = side ? x : x + w,
        ey = y + h / 2;
      const bend = gateKey && M.project(gateKey);
      const via =
        bend?.visible && Number.isFinite(bend.x) && Number.isFinite(bend.y)
          ? `L${bend.x.toFixed(1)} ${bend.y.toFixed(1)}`
          : "";
      line.setAttribute(
        "d",
        `M${ex} ${ey}h${side ? -9 : 9}${via}L${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
      );
      dot.setAttribute("cx", point.x);
      dot.setAttribute("cy", point.y);
      line.style.display = dot.style.display = "";
    }
    const occupied = [];
    for (const { el, anchor } of markerNodes) {
      const p = M.project(anchor);
      el.hidden =
        !p?.visible ||
        p.x < 16 ||
        p.x > width - 16 ||
        p.y < 70 ||
        p.y > height - 60;
      if (!el.hidden) {
        let y = p.y;
        for (const other of occupied)
          if (Math.abs(p.x - other.x) < 30 && Math.abs(y - other.y) < 30)
            y = other.y - 32;
        occupied.push({ x: p.x, y });
        el.style.left = p.x + "px";
        el.style.top = y + "px";
      }
    }
  }
  function meterText(values = timings.map((t) => t.ms)) {
    const density = buffer?.capped
      ? `device DPR ${buffer.deviceDpr} · render scale ${stats.dpr.toFixed(3)}`
      : `DPR ${stats.dpr}`;
    return `${sample(values)}\n${values.length} frame intervals\n${stats.calls ?? 0} draw calls · ${(stats.triangles ?? 0).toLocaleString("en-US")} triangles\n${stats.width} × ${stats.height} pixels · ${density}\n${M.gpu}`;
  }
  function displayedReadings() {
    if (result) return result;
    if (bench) {
      const elapsed = benchStart ? (performance.now() - benchStart) / 1000 : 0;
      const current = Math.min(duration, Math.max(0, Math.floor(elapsed)));
      const progress =
        current < 30 ? fixedHeading : `Cabin and mast holds, 12 s · ${ink} ink`;
      const time = current < 30 ? current : current - 30;
      const step = matrix
        ? `Run ${runs.length + 1} of ${configs.length} · load ${config.load} · cap ${config.cap ?? "none"}\n`
        : "";
      const left = (configs.length - runs.length) * duration - current;
      return (
        `${step}${progress}\n${time} s elapsed` +
        (matrix ? ` · ${left} s left` : "")
      );
    }
    return "Live, last 5 s · " + ink + " ink\n" + meterText();
  }
  function toggleMeter(show) {
    meter.hidden = !show;
    $("#measure").setAttribute("aria-expanded", String(show));
    if (show) {
      $(".meter h2").textContent = result
        ? matrix
          ? "Benchmark matrix"
          : "Fixed run"
        : bench
          ? "Measuring"
          : "Frame meter";
      $(".meter pre").textContent = displayedReadings();
      $(".meter h2").focus({ preventScroll: true });
    } else $("#measure").focus({ preventScroll: true });
    wake();
  }
  function setStep(step) {
    pulse = M.events.stops[step] || 0;
    tracePlaying = false;
    setActiveStep(step);
    wake();
  }
  function setActiveStep(step) {
    if (step === previousStep) return;
    previousStep = step;
    all("[data-step]").forEach((el) =>
      el.setAttribute("aria-current", String(+el.dataset.step === step)),
    );
  }
  function resize() {
    if (
      benchStart &&
      bench &&
      (width !== stage.clientWidth ||
        height !== stage.clientHeight ||
        buffer?.deviceDpr !== window.devicePixelRatio)
    )
      disturbances.add("resized");
    width = stage.clientWidth;
    height = stage.clientHeight;
    buffer = M.resize(width, height, quality, config.cap);
    showLabelPage(labelPage);
    changedAt = performance.now();
    immediate = true;
    wake();
  }
  function resetRoute() {
    goScroll(0);
    detail = origin = null;
    groundTime = stopped ? 5 : 0;
    heldGait = heldTravel = idleDistance = pulse = 0;
    benchStart = last = lastDraw = 0;
    lastIndexSlot = -1;
    drawing = false;
    benchSection = headline = "";
    benchFrames = [];
    phases = newPhases();
    immediate = true;
  }
  function fixedRun(elapsed) {
    const section = sections.find(([, end]) => elapsed < end)?.[0];
    // Even a first interval that spans the whole route needs three peers
    // before its duration can be interpreted.
    if (!section && startupMs === null) return false;
    if (section === benchSection) {
      if (section === "climb") goScroll(clamp((elapsed - 6) / 11, 0, 1) * 4);
      return false;
    }
    // Preserve the old headline, including the last frame before 30 seconds.
    if (elapsed >= 30 && !headline)
      headline = fixedHeading + "\n" + meterText(benchFrames);
    if (!section) {
      const gaps = [...startupGaps, ...Object.values(phases).flatMap((p) => p.gaps)];
      const gapMs = gaps.reduce((sum, ms) => sum + ms, 0);
      const run = {
        gapMs,
        afterPaceChangeMs,
        repeat: disturbances.has("resized") || gapMs + afterPaceChangeMs > (gapMs + elapsed * 1000) / 2,
        ...config,
        indexEnabled,
        buffers,
        buffer: buffers[0],
        samples: M.samples,
        ink,
        gpu: M.gpu,
        revision: root.dataset.revision,
        reduced,
        disturbances: [...disturbances],
        seconds: elapsed,
        startupMs,
        startupGaps,
        frames: Object.values(phases).reduce(
          (sum, phase) => sum + phase.frames.length,
          0,
        ),
        headlineFrames: benchFrames.length,
        headline,
        phases: summaries(phases),
      };
      runs.push(run);
      if (runs.length === configs.length) {
        bench = false;
        result = report(runs, matrix);
        audit.benchmark = { ...run, readings: result, runs };
        root.dataset.benchmark = "complete";
        toggleMeter(true);
      } else {
        loadStart = performance.now();
        startupMs = null;
        startupGaps = [];
        config = configs[runs.length];
        buffers = [];
        setLoad(config.load);
        resetRoute();
        recentIntervals = [];
        consecutiveGaps = 0;
        afterPaceChangeMs = 0;
        disturbances.clear();
        noteWindowState();
        resize();
      }
      return true;
    }
    benchSection = section;
    if (section === "climb") {
      detail = null;
      goScroll(clamp((elapsed - 6) / 11, 0, 1) * 4);
    }
    if (["xolotl", "events", "cabin", "mast"].includes(section))
      navigate(section, null, false);
    if (section === "cabin" || section === "mast") immediate = true;
    return false;
  }
  function recordInterval(now, interval) {
    // Keep the initial route provisional. If the first four draws fit
    // their peers, keep every sample and the original camera/index schedule.
    if (startupMs === null) {
      recentIntervals.push(interval);
      if (recentIntervals.length === startupPeers + 1) {
        const { gaps, firstSteadyDraw } = classifyStartup(recentIntervals);
        startupMs = startupDraws[firstSteadyDraw] - loadStart;
        startupDraws = [];
        if (gaps.length) {
          recentIntervals = recentIntervals.filter((ms) => !gaps.includes(ms));
          disturbances.add("frame gap");
          startupGaps = gaps;
          resetRoute();
          benchStart = now;
          return true;
        }
      }
    } else {
      if (isFrameGap(interval, recentIntervals)) {
        if (consecutiveGaps < gapsBeforeRelearn) {
          consecutiveGaps++;
          disturbances.add("frame gap");
          phases[benchSection].gaps.push(interval);
          benchStart += interval;
          return true;
        }
        // Only relearn if the next draw is still slow. A return to the old
        // pace after exactly ten gaps keeps its original reference.
        recentIntervals = [];
        disturbances.add("pace changed");
      }
      if (recentIntervals.length === historySize) recentIntervals.shift();
      recentIntervals.push(interval);
      if (disturbances.has("pace changed")) afterPaceChangeMs += interval;
      consecutiveGaps = 0;
    }
    // Attribute the interval to the draw (and index pass) that preceded it.
    const phase = phases[benchSection];
    phase.frames.push(interval);
    (indexDrawn ? phase.indexFrames : phase.otherFrames).push(interval);
    return false;
  }
  function tick(now) {
    raf = 0;
    if (hidden || signal.aborted) return;
    if (!start) {
      start = now;
      lastActivity = now;
    }
    const interval = drawing ? now - lastDraw : 0;
    // A buffered rAF timestamp can predate the configuration change. Time
    // loading with the actual callback clock, and frame intervals with rAF.
    if (bench && startupMs === null) startupDraws.push(performance.now());
    if (bench && !benchStart) benchStart = now;
    const gap = bench && drawing && recordInterval(now, interval);
    indexDrawn = false;
    const dt = last && !gap ? Math.min(1, (now - last) / 1000) : 0;
    last = now;
    if (bench && fixedRun((now - benchStart) / 1000)) {
      wake();
      return;
    }
    const pos = frameAt(),
      next = detail ?? climb[Math.round(pos)];
    updateView(next, false);
    const walk = key === "ground" && !stopped && !reduced;
    if (walk) groundTime += dt;
    const idleWalk = walk && !bench && now - lastActivity > 18000;
    const arrival = clamp(groundTime / 5, 0, 1);
    if (walk) {
      if (idleWalk) idleDistance += dt * 1.8;
      heldTravel = -45 * (1 - arrival) ** 2 + idleDistance;
      heldGait = Number(arrival < 1 || idleDistance > 0);
    }
    const travel = heldTravel;
    const runMotion =
      (walk && (arrival < 1 || idleWalk)) ||
      (key === "events" &&
        tracePlaying &&
        !reduced &&
        pulse < (M.events.stops?.at(-1) ?? Infinity));
    if (key === "events" && !reduced && tracePlaying)
      pulse = Math.min(M.events.stops?.at(-1) ?? Infinity, pulse + dt * 58);
    const movingCabin =
      stats.cabinProgress !== undefined &&
      stats.cabinProgress !== Number(key === "cabin");
    const renderFrame =
      movingCabin ||
      dirty ||
      runMotion ||
      bench ||
      !meter.hidden ||
      now - changedAt < 2400 ||
      immediate;
    if (renderFrame) {
      stats = M.frame({
        key,
        position: pos,
        detail: !!detail,
        yaw,
        dt,
        reduced,
        travel,
        gait: heldGait,
        dark: idleWalk,
        focusInstant: immediate,
        measure: bench,
        hold: bench && (benchSection === "cabin" || benchSection === "mast"),
        pulse,
      });
      if (lastDraw && drawing && !gap) {
        timings.push({ at: now, ms: interval });
        if (bench && !headline) benchFrames.push(interval);
      }
      if (bench) {
        if (indexEnabled) {
          // Use the run clock so a late frame never replays missed samples.
          const slot = Math.floor(((now - benchStart) * indexHz) / 1000);
          if (slot !== lastIndexSlot) {
            lastIndexSlot = slot;
            indexDrawn = true;
            M.sampleIndex(indexPoints, stats).catch((error) => {
              disturbances.add("index read failed");
              console.warn("Part index read failed", error);
            });
          }
        }
        if (recordBuffer(buffers, stats.buffer)) disturbances.add("resized");
        recordCounts(phases[benchSection], stats);
      }
      drawing = true;
      lastDraw = now;
      timings = timings.filter((t) => now - t.at <= 5000);
      if (key === "events") {
        const step = Math.max(
          0,
          M.events.stops.findLastIndex((d) => d <= pulse + 0.001),
        );
        if (!reduced || tracePlaying) setActiveStep(reduced ? 4 : step);
      }
      if (key === "cabin")
        $(".sequence").textContent = [
          "Define",
          "Provision",
          "Build",
          "Configure",
          "Serve",
        ][reduced ? 4 : Math.min(4, Math.floor(stats.cabinProgress * 5))];
      layout();
      if (!bench) sampleCover(now);
      dirty = false;
      immediate = false;
      if (
        !meter.hidden &&
        root.dataset.benchmark !== "complete" &&
        now - lastMeter > 240
      ) {
        $(".meter pre").textContent = displayedReadings();
        lastMeter = now;
      }
      audit.frame = stats;
    } else drawing = false;
    if (!root.dataset.ready) {
      root.dataset.ready = "true";
      performance.mark("rig-interactive");
      audit.interactive = performance.now();
    }
    if (
      !raf &&
      (runMotion ||
        stats.cabinProgress !== Number(key === "cabin") ||
        bench ||
        !meter.hidden ||
        now - changedAt < 2450 ||
        walk)
    )
      raf = requestAnimationFrame(tick);
  }
  on(root, "click", (e) => {
    const el = e.target.closest("button,a");
    if (!el) return;
    if (el.dataset.go) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      userAction();
      navigate(el.dataset.go, el);
      if (el.dataset.tool)
        toolTags
          .find((tag) => tag.el.textContent === el.dataset.tool)
          ?.el.focus({ preventScroll: true });
    } else if (el.dataset.plate) {
      userAction();
      openTool($("#" + el.dataset.plate));
    } else if (el.hasAttribute("data-page")) {
      showLabelPage((labelPage + 1) % Math.ceil(callouts.length / pageSize()));
      layout();
    } else if (el.hasAttribute("data-close")) {
      e.preventDefault();
      userAction();
      close();
    } else if (el.dataset.step != null) {
      userAction();
      setStep(+el.dataset.step);
    }
  });
  on($("#pause"), "click", () => {
    userAction();
    stopped = !stopped;
    $("#pause").textContent = stopped ? "Resume walk" : "Stand still";
    if (!stopped && groundTime >= 5) lastActivity = performance.now() - 18001;
  });
  const inkMode = $(".ink-mode select");
  inkMode.value = ink;
  on(inkMode, "change", () => {
    const url = new URL(location.href);
    url.searchParams.set("ink", inkMode.value);
    if (!bench && !params.has("bench") && key !== "xolotl")
      url.searchParams.set("view", key);
    location.assign(url);
  });
  $(".quality input").checked = quality;
  on($(".quality input"), "change", () => {
    if (bench) disturbances.add("quality changed");
    quality = $(".quality input").checked;
    resize();
  });
  on($("#measure"), "click", () => toggleMeter(meter.hidden));
  on($(".hide-meter"), "click", () => toggleMeter(false));
  on($(".copy"), "click", async () => {
    const t = $(".meter pre").textContent;
    try {
      await navigator.clipboard.writeText(t);
      $(".copy-status").textContent = "Readings copied.";
    } catch {
      const r = document.createRange();
      r.selectNodeContents($(".meter pre"));
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      $(".copy-status").textContent = document.execCommand("copy")
        ? "Readings copied."
        : "Readings selected. Use Copy.";
    }
  });
  const search = $("input[type=search]");
  on(search, "input", () => {
    for (const el of all(".index-group button"))
      el.hidden = !el.textContent
        .toLowerCase()
        .includes(search.value.toLowerCase());
  });
  on(window, "keydown", (e) => {
    if ($(".tool-plate[open]")) return;
    if (
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      (e.target.matches("input:not([type=checkbox]),select") &&
        e.key !== "Escape")
    )
      return;
    if (e.key.toLowerCase() === "m") {
      e.preventDefault();
      toggleMeter(meter.hidden);
    }
    if (e.key === "Escape") {
      userAction();
      if (!meter.hidden) toggleMeter(false);
      else if (detail) close();
    }
    if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      userAction();
      yaw = clamp(yaw + (e.key === "ArrowRight" ? 0.1 : -0.1), -0.62, 0.62);
      changedAt = performance.now();
    }
  });
  let drag = null;
  on(canvas, "pointerdown", (e) => {
    userAction();
    drag = { x: e.clientX, y: e.clientY, yaw, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas, "pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) {
      yaw = clamp(drag.yaw - (dx / width) * 1.6, -0.62, 0.62);
      changedAt = performance.now();
      wake();
    }
  });
  on(canvas, "pointerup", (e) => {
    if (!drag) return;
    const tap = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7;
    drag = null;
    if (tap) {
      const rect = canvas.getBoundingClientRect();
      const picked = M.pick(e.clientX - rect.left, e.clientY - rect.top);
      if (picked) {
        const destination =
          {
            xolotlTag: "xolotl",
            xolotlTop: "xolotl",
            xolotlBack: "xolotl",
            "foot:worker": "leg02",
            rackPlan: "rack",
            "hero:top": "cabin",
          }[picked] || picked;
        if (places[destination]) navigate(destination, canvas);
        else {
          const plate =
            picked.startsWith("tool:") &&
            document.getElementById("tool-" + picked.slice(5).toLowerCase());
          if (plate) openTool(plate);
          else {
            const selected =
              $(".picked-part") || document.createElement("button");
            selected.className = "picked-part";
            selected.textContent =
              (Object.values(places)
                .flatMap((p) => p.labels || [])
                .find((row) => row[1] === picked)?.[0] || picked) + " ×";
            selected.setAttribute("aria-label", "Clear selection: " + picked);
            selected.onclick = () => selected.remove();
            $(".place-actions").append(selected);
          }
        }
      }
    }
  });
  on(canvas, "pointercancel", () => {
    drag = null;
  });
  on(
    window,
    "scroll",
    () => {
      if (!bench) lastActivity = performance.now();
      changedAt = performance.now();
      wake();
    },
    { passive: true },
  );
  on(window, "popstate", () => {
    if (location.pathname === partPath) navigate("xolotl", null, false);
    else restore();
  });
  on(pref, "change", () => {
    reduced = pref.matches;
    stopped = reduced;
    $("#pause").hidden = reduced || key !== "ground";
    $("#pause").textContent = stopped ? "Resume walk" : "Stand still";
    immediate = true;
    wake();
  });
  on(document, "visibilitychange", () => {
    hidden = document.hidden;
    if (hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      // The next benchmark tick classifies the entire interval, including
      // the time hidden. Preserve the preceding draw and its index flag.
      if (!bench) {
        last = lastDraw = 0;
        drawing = false;
      }
      wake();
    }
  });
  on(canvas, "webglcontextlost", (e) => {
    e.preventDefault();
    hidden = true;
    fallback();
  });
  const ro = new ResizeObserver(resize);
  root.style.setProperty("--places", String(climb.length));
  root.classList.add("live");
  ro.observe(stage);
  resize();
  root.proofReadings = audit;
  const initial = state.view ?? (direct ? "xolotl" : params.get("view"));
  if (initial && places[initial]) navigate(initial, null, false);
  if (state.part)
    openTool(
      document.getElementById(
        "tool-" + state.part.replace(/^tool:/, "").toLowerCase(),
      ),
    );
  if (bench) {
    root.dataset.benchmark = "running";
    toggleMeter(true);
  }
  if (direct) origin = null;
  if (stopped) $("#pause").textContent = "Resume walk";
  if (reduced) $("#pause").hidden = true;
  on(signal, "abort", () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    M.dispose();
  });
  wake();
}
