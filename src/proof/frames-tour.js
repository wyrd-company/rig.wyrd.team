import { slugOf } from "./frame-parts.js";
import { framesStage } from "./frames-stage.js";
import { stops, cabinSteps, routeKeys, wires } from "./shots.js";
import { places, levels, landingNames } from "./places.js";
import { toolNames } from "./tools.js";
import "./frames.css";

const partPath = "/proof/parts/xolotl/";
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const action = (label, attr, extra = "") =>
  `<button ${attr} ${extra}>${esc(label)}</button>`;
const names = Object.fromEntries(
  Object.values(places).flatMap((p) =>
    (p.labels || []).map(([name, k]) => [k, name]),
  ),
);
const representative = {
  ground: "ground",
  legs: "legs",
  cabins: "cabins",
  bench: "bench",
  mast: "mast",
  cabin: "cabins",
  xolotl: "legs",
};
const maxSheet = 0.77;
export async function mountFrames(root, signal, kind, initial, initialY, lost) {
  const copy = JSON.parse(root.querySelector(".frame-copy").textContent);
  const check = root.dataset.check === "true",
    desk = kind === "desk",
    land = kind === "reading";
  const on = (e, type, fn, opts = {}) =>
    e.addEventListener(type, fn, { ...opts, signal });
  const $ = (s) => root.querySelector(s);
  const stage = $(".stage"),
    xolotl = $("#xolotl-plate");
  const checks = (root.checkReadings ||= {
    started: new Date().toISOString(),
    agent: navigator.userAgent,
    decodes: [],
    seeks: [],
    directions: { fade: [], clip: [] },
    sheet: [],
    orientations: [],
  });
  if (check)
    checks.orientations.push({
      width: innerWidth,
      height: innerHeight,
      mode: kind,
    });
  let view = initial.view || "ground",
    step =
      initial.step ??
      (view === "events" &&
      !matchMedia("(prefers-reduced-motion:reduce)").matches
        ? 0
        : 4);
  let part = initial.part || new URLSearchParams(location.search).get("part"),
    sheet =
      initial.sheet ??
      (part
        ? "plate"
        : view === "cabin"
          ? "cabin"
          : view === "xolotl"
            ? "xolotl"
            : wires.includes(view)
              ? "wire"
              : view === "manifest"
                ? "manifest"
                : null);
  if (view === "rack" && part && !part.startsWith("tool:"))
    part = "tool:" + (toolNames.find((n) => n.toLowerCase() === part) || part);
  if (check && !initial.checkStarted) {
    view = "cabins";
    sheet = null;
  }
  let depth = initial.depth || 0.43,
    flightMode = initial.flightMode || "fade",
    activeIndex = Math.max(0, stops.indexOf(view));
  let guardScroll = null,
    previousY = 0,
    formKey = "",
    lastLayout = [],
    moreExcluded = [],
    drawSerial = 0,
    focusSheet = false;
  stage.className = "frame-screen";
  stage.innerHTML = `<div class="frame-pictures" aria-hidden="true"></div><video class="flight-video" muted playsinline preload="none" hidden></video>
    <div class="frame-brand">WYRD <small>stack</small></div>
    <section class="frame-caption"><p></p><h1></h1><div></div></section>
    <svg class="frame-leaders" aria-hidden="true"></svg><div class="labels frame-tags" aria-label="Parts in view"></div>
    <nav class="altimeter frame-alt" aria-label="Choose a level"></nav><div class="frame-actions"></div>
    <section class="frame-sheet" hidden><div class="sheet-bar"><button class="grip" aria-label="Expand sheet"><i></i></button><button data-close aria-label="Close sheet">×</button></div><div class="sheet-body"></div></section>
    <nav class="frame-dock" aria-label="Modes"><button data-go="ground"><i>↟</i>Climb</button><button data-menu="wires"><i class="wire-colours">${wires.map((k) => '<b style="background:var(--wire-' + k + ')"></b>').join("")}</i>Wires</button><button data-menu="manifest"><i>☰</i>Manifest</button></nav>
    <div class="frame-check" hidden></div><span class="drawing" role="status"></span>`;
  const pictures = $(".frame-pictures"),
    tags = $(".frame-tags"),
    leaders = $(".frame-leaders"),
    panel = $(".frame-sheet"),
    body = $(".sheet-body"),
    video = $("video"),
    checkPanel = $(".frame-check");
  const width = desk
    ? 1920
    : check && new URLSearchParams(location.search).get("width") === "1170"
      ? 1170
      : 780;
  const machine = framesStage(
    pictures,
    desk ? "desk" : "phone",
    (m) => {
      if (check) {
        checks.decodes.push(m);
        readout();
      }
    },
    width,
    root.dataset.frameIndex,
  );
  root.classList.add("framed");
  root.dataset.layout = kind;
  root.frameState = () => ({
    view,
    step,
    part,
    sheet,
    depth,
    flightMode,
    checkStarted: check,
  });
  root.style.setProperty("--holds", check ? 2 : 10);
  xolotl.className = "frame-xolotl";
  xolotl.hidden = true;
  stage.append(xolotl);
  $(".drawing").textContent = lost
    ? "This browser cannot draw the Rig live. Showing pictures."
    : "";
  const label = (k) => names[k] || k.replace(/^tool:/, "");
  const itemSlug = (k) => slugOf(k);
  function namedLink(key, name, field, attrs = "") {
    const destination = field === "go" ? key
      : { xolotlTag: "xolotl", "hero:top": "cabin" }[key];
    const query = new URLSearchParams({ view: destination || view });
    if (!destination) query.set("part", key);
    const href = destination === "xolotl" ? partPath : "/proof/?" + query;
    const attribute = destination ? "data-go" : "data-part";
    return `<a href="${esc(href)}" ${attribute}="${esc(destination || key)}" ${attrs}>${esc(name)}</a>`;
  }
  function items() {
    const rows = (places[view]?.labels || []).map(([name, k]) => [k, name]);
    if (view === "bench")
      rows.push(
        ...toolNames
          .filter((n) => !["Beholder", "Boat"].includes(n))
          .map((n) => ["tool:" + n, n]),
      );
    return rows;
  }
  const caption = () =>
    copy.captions[view] || {
      kicker: places[view]?.stack || "The Rig",
      title: places[view]?.name || copy.wires[view]?.name || view,
      line: places[view]?.description || "",
    };
  const hasSheet = () => Boolean(sheet);
  function geometry() {
    const r = stage.getBoundingClientRect(),
      bottom = land
        ? 0
        : hasSheet()
          ? r.height * depth + dockHeight()
          : dockHeight();
    const right = land
      ? r.width * 0.52
      : desk && hasSheet()
        ? Math.min(460, r.width * 0.38)
        : 0;
    return {
      width: r.width,
      height: r.height,
      clear: { bottom: desk ? dockHeight() : bottom, right },
      bottom: desk ? dockHeight() : bottom,
    };
  }
  function dockHeight() {
    return check ? checkPanel.offsetHeight : $(".frame-dock").offsetHeight;
  }
  function resize() {
    if (signal.aborted) return;
    const box = geometry();
    stage.style.setProperty("--dock-h", dockHeight() + "px");
    panel.style.height =
      land || desk ? "" : Math.round(box.height * depth) + "px";
    machine.resize(box);
    drawTags();
  }
  function setDepth(n) {
    depth = clamp(n, 0.24, maxSheet);
    $(".grip").setAttribute(
      "aria-label",
      depth > 0.6 ? "Lower sheet" : "Expand sheet",
    );
    resize();
  }
  function drawTags() {
    if (!machine.record || root.dataset.settled !== "true" || land) {
      tags.replaceChildren();
      leaders.replaceChildren();
      return;
    }
    let candidates = [];
    if (sheet === "wire" && view === "events")
      candidates = routeKeys.map((key, i) => ({
        key,
        title: String(i + 1),
        i,
      }));
    else if (sheet === "plate" && part) {
      const marker =
        part.startsWith("tool:") && machine.where(part)?.seen !== "seen"
          ? "rackPlan"
          : part;
      candidates = [
        { key: marker, title: marker === part ? label(part) : "Planning rack" },
      ];
    } else if (sheet === "xolotl")
      candidates = [{ key: "xolotl", title: "Xolotl" }];
    else if (sheet === "cabin") {
      const parts = [
        ["hero:shell", "Cabin shell"],
        ["hero:roots", "Wyrwood roots"],
        ["featureGroup0", "Setup and access"],
        ["featureGroup2", "Workflows and events"],
        ["hero:crate:state", "Crates"],
      ];
      candidates = parts
        .slice(0, step + 1)
        .map(([key, title]) => ({ key, title }));
    } else if (!sheet)
      candidates = items().map(([key, title]) => ({ key, title }));
    const rect = geometry(),
      limit = rect.height - rect.bottom,
      maxX = rect.width - 16;
    const shortNames = {
      rackPlan: "Plan · build · release",
      rackAgent: "Agent tools · search",
      rackEvidence: "Evidence · publishing",
      rackShell: "Shell · data · infra",
      rackCommands: "Workspace commands",
    };
    const dots = candidates
      .map((c) => ({ ...c, p: machine.where(c.key) }))
      .filter(
        (c) =>
          c.p &&
          (c.p.seen === "seen" || (c.i !== undefined && c.p.seen === "off")),
      )
      .slice(0, 5);
    const areaTop = hasSheet()
      ? 55
      : Math.max(
          230,
          $(".frame-caption").offsetTop + $(".frame-caption").offsetHeight + 6,
        );
    let slots = dots
      .map((d) => ({ d, aim: d.p.y }))
      .sort((a, b) => a.aim - b.aim);
    const bottom = limit - (sheet ? 10 : 62),
      rowHeight = 45;
    const room = Math.max(0, Math.floor((bottom - areaTop) / rowHeight));
    if (!sheet) slots = slots.slice(0, room);
    const belowFeet = view === "legs" && !sheet && rect.width >= 350;
    if (belowFeet) {
      for (let i = 0; i + 1 < slots.length; i += 2) {
        if (slots[i].d.p.x > slots[i + 1].d.p.x)
          [slots[i], slots[i + 1]] = [slots[i + 1], slots[i]];
      }
    }
    if (view === "bench" && !sheet && slots.length > 1)
      slots.forEach(
        (s, i) =>
          (s.aim =
            areaTop + 30 + (i * (bottom - areaTop - 90)) / (slots.length - 1)),
      );
    let previous = areaTop - rowHeight;
    const placed = slots.map(({ d, aim }, i) => {
      let target = d.p.edge || [d.p.x, d.p.y];
      let y = clamp(
        aim - 22,
        previous + rowHeight,
        bottom - (slots.length - i) * rowHeight,
      );
      previous = y;
      const isStep = d.i !== undefined;
      let title = shortNames[d.key] || d.title;
      const edge = d.p.seen === "off";
      if (edge)
        title =
          d.i === 0
            ? target[0] < rect.width / 2
              ? "← GitHub"
              : "GitHub →"
            : title;
      let x = 16;
      if (isStep) x = clamp(target[0] - 22, 8, maxX - (edge ? 107 : 44));
      if (belowFeet) {
        // Stand these short labels on the ground below the feet, in reading order.
        const rows = Math.ceil(slots.length / 2);
        x = i % 2 ? Math.round(rect.width * 0.46) : 16;
        y = bottom - (rows - Math.floor(i / 2)) * (rowHeight + 4);
      }
      if (isStep) y = clamp(target[1] - 16, 48, bottom - 36);
      return { d, title, x, y, target, edge, isStep };
    });
    // Spread neighbouring stops into touch-sized rows; leaders end at their exact fixes.
    for (let i = 0; i < placed.length; i++)
      if (placed[i].isStep) {
        for (const earlier of placed.slice(0, i))
          if (
            Math.abs(placed[i].x - earlier.x) < 48 &&
            Math.abs(placed[i].y - earlier.y) < 45
          )
            placed[i].y = clamp(earlier.y + 46, 48, bottom - 44);
      }
    tags.innerHTML = placed
      .map(({ d, title, x, y, isStep, edge }) => {
        const attrs = `class="${isStep ? "frame-step" : "frame-tag"}${edge ? " edge" : ""}" aria-current="${isStep ? d.i === step : !!part}" style="left:${x}px;top:${y}px"`;
        // The sheet already has the controls. These marks locate its subject.
        if (sheet) return "<span " + attrs + ">" + esc(title) + "</span>";
        return namedLink(
          d.key, title, "part",
          attrs + ' aria-label="' + esc(d.title) + '"',
        );
      })
      .join("");
    leaders.innerHTML = placed
      .map(({ target, x, y, isStep }, i) => {
        const button = tags.children[i],
          ex = clamp(target[0], x, x + button.offsetWidth),
          ey = y + 22;
        return `<path d="M${ex} ${ey}L${target[0]} ${target[1]}"/><circle cx="${target[0]}" cy="${target[1]}" r="2.6"/>`;
      })
      .join("");
    lastLayout = placed.map((p) => p.d.key);
    const more = $("[data-menu=more]");
    if (more) {
      const count = items().length - lastLayout.length;
      more.hidden = !count;
      more.textContent = count + " more here";
    }
  }
  function title(k, h) {
    return (
      '<p class="frame-kicker">' +
      esc(k) +
      '</p><h2 tabindex="-1">' +
      esc(h) +
      "</h2>"
    );
  }
  function rows(list, field) {
    return (
      '<div class="frame-list">' +
      list
        .map(([key, name]) => namedLink(key, name, field))
        .join("") +
      "</div>"
    );
  }
  function sheetHtml() {
    if (sheet === "cabin")
      return (
        title("02 · Cabins · New cabin", "How a workspace starts") +
        '<div class="frame-chips">' +
        cabinSteps
          .map((name, i) =>
            action(
              i === step ? i + 1 + " " + name : i + 1,
              'data-step="' + i + '"',
              'aria-label="' + name + '" aria-current="' + (step === i) + '"',
            ),
          )
          .join("") +
        "</div><p>" +
        esc(copy.cabin.steps?.[step]?.line ?? copy.cabin.sentence) +
        "</p>"
      );
    if (sheet === "wire") {
      const wire = copy.wires[view],
        selected = wire.steps[step] || wire.steps[0];
      return (
        title("Wire · " + wire.name, wire.title) +
        '<div class="frame-chips" id="event-panel">' +
        wire.steps
          .map((s, i) =>
            action(
              i + 1,
              'data-step="' + i + '"',
              'aria-label="' +
                esc(s.title) +
                '" aria-current="' +
                (step === i) +
                '"',
            ),
          )
          .join("") +
        "</div><p><b>" +
        esc(selected.title) +
        "</b><br>" +
        esc(selected.line) +
        "</p>"
      );
    }
    if (sheet === "plate") {
      const data = copy.plates[itemSlug(part)] || {
        name: label(part),
        kicker: places[view]?.name,
      };
      return (
        title(data.kicker, data.name) +
        (data.sentence ? "<p>" + esc(data.sentence) + "</p>" : "") +
        Object.entries({
          "What it is": data.what_it_is,
          "Carried by": data.carried_by,
          "Wired to": data.wired_to,
          Source: data.source_repo?.join(" · "),
        })
          .filter(([, v]) => v)
          .map(([k, v]) => "<h3>" + k + "</h3><p>" + esc(v) + "</p>")
          .join("")
      );
    }
    if (sheet === "more")
      return (
        title(places[view]?.name, "Parts in view") +
        rows(
          items().filter(([k]) => !moreExcluded.includes(k)),
          "part",
        )
      );
    if (sheet === "wires")
      return (
        title("Wires · six", "Ways the parts talk") +
        rows(
          wires.map((k) => [k, copy.wires[k].name]),
          "go",
        )
      );
    if (sheet === "manifest")
      return (
        title("The Rig", "Manifest") +
        rows(
          [
            ...stops.map((k) => [k, places[k].name]),
            ["cabin", "New cabin"],
            ["xolotl", "Xolotl"],
          ],
          "go",
        )
      );
    return "";
  }
  function furniture() {
    const k = [view, step, sheet, part, land].join("|");
    if (k === formKey) return;
    formKey = k;
    const c = caption();
    $(".frame-caption p").textContent = c.kicker;
    $(".frame-caption h1").textContent = c.title;
    $(".frame-caption div").textContent = c.line;
    $(".frame-caption").hidden = hasSheet() && !land;
    const onMast = landingNames.includes(view) || view === "mast";
    const chips = onMast ? ["bench", ...landingNames] : levels;
    $(".frame-alt").innerHTML = chips
      .map((key, i) =>
        action(
          onMast ? (i === 0 ? "↓" : i) : String(i).padStart(2, "0"),
          'data-go="' + key + '"',
          'aria-label="' +
            places[key].name +
            '" aria-current="' +
            (key === view) +
            '"',
        ),
      )
      .reverse()
      .join("");
    $(".frame-alt").hidden = hasSheet() || desk || check;
    $(".frame-actions").hidden = hasSheet() || check;
    $(".frame-actions").innerHTML = land
      ? "<p>Turn upright to climb.</p>" +
        action(
          "Previous level",
          'data-go="' + stops[Math.max(0, activeIndex - 1)] + '"',
        ) +
        action(
          "Next level",
          'data-go="' + stops[Math.min(9, activeIndex + 1)] + '"',
        )
      : view === "ground"
        ? action("Start the climb", 'id="pause" data-go="' + "legs" + '"') +
          (desk ? action("Xolotl", 'data-go="xolotl"') : "")
        : action("More here", 'data-menu="more"') +
          (view === "cabins" ? action("Open cabin", 'data-go="cabin"') : "") +
          (view === "mast"
            ? action("Climb the landings", 'data-go="Frame"')
            : "");
    panel.hidden = !hasSheet();
    xolotl.hidden = sheet !== "xolotl";
    if (sheet === "xolotl") {
      body.replaceChildren(xolotl);
      xolotl.hidden = false;
    } else {
      if (body.contains(xolotl)) stage.append(xolotl);
      body.innerHTML = sheetHtml();
    }
    if (focusSheet && hasSheet()) {
      body.querySelector("h2")?.focus({ preventScroll: true });
      focusSheet = false;
    }
    root.dataset.sheet = sheet || "";
    root.dataset.blueprint = String(wires.includes(view));
    document.title = (check ? "Phone check" : c.title) + " · The Rig";
    for (const el of root.querySelectorAll(".frame-dock button"))
      el.setAttribute(
        "aria-current",
        String(
          el.dataset.menu === "wires"
            ? wires.includes(view) || sheet === "wires"
            : el.dataset.menu === "manifest"
              ? sheet === "manifest"
              : !wires.includes(view) &&
                sheet !== "manifest" &&
                sheet !== "wires",
        ),
      );
    resize();
  }
  async function show(state = { view, step }) {
    const n = ++drawSerial;
    root.dataset.settled = "false";
    root.dataset.ready = "false";
    tags.replaceChildren();
    leaders.replaceChildren();
    try {
      const result = await machine.show(state);
      if (signal.aborted || n !== drawSerial) return;
      root.dataset.view = view;
      root.dataset.ready = "true";
      root.dataset.settled = String(result.settled);
      drawTags();
      readout();
    } catch (error) {
      if (!signal.aborted) {
        $(".drawing").textContent =
          "Could not load the picture. " + error.message;
      }
    }
  }
  function address(replace = false) {
    const url = new URL(location.href);
    if (!check) url.pathname = view === "xolotl" ? partPath : "/proof/";
    url.searchParams.delete("view");
    url.searchParams.delete("part");
    url.searchParams.delete("step");
    if (view !== "xolotl" && view !== "ground")
      url.searchParams.set("view", view);
    if (part) url.searchParams.set("part", part);
    if (view === "cabin" || wires.includes(view))
      url.searchParams.set("step", String(step + 1));
    history[replace ? "replaceState" : "pushState"](
      { ...root.frameState(), rigFrames: true },
      "",
      url,
    );
  }
  const scrollUnit = () =>
    Math.max(1, (root.offsetHeight - stage.offsetHeight) / (check ? 1 : 9));
  function park(index) {
    if (land) return;
    guardScroll = (check ? clamp(index - 2, 0, 1) : index) * scrollUnit();
    scrollTo({ top: guardScroll, behavior: "instant" });
    previousY = scrollY;
  }
  function go(key, push = true) {
    part = null;
    view = key;
    sheet =
      key === "xolotl"
        ? "xolotl"
        : key === "cabin"
          ? "cabin"
          : wires.includes(key)
            ? "wire"
            : key === "manifest"
              ? "manifest"
              : null;
    step =
      key === "cabin" || matchMedia("(prefers-reduced-motion:reduce)").matches
        ? 4
        : 0;
    depth = 0.43;
    focusSheet = true;
    if (stops.includes(key)) {
      activeIndex = stops.indexOf(key);
      park(activeIndex);
    }
    if (push) address();
    furniture();
    show();
  }
  function select(key) {
    if (key === "xolotlTag") return go("xolotl");
    if (key === "hero:top") return go("cabin");
    part = key;
    sheet = "plate";
    depth = 0.43;
    focusSheet = true;
    address();
    furniture();
    show();
  }
  function close() {
    if (history.state?.rigFrames && !check) {
      history.back();
      return;
    }
    go(stops[activeIndex] || representative[view] || "ground", false);
    address(true);
  }
  function restore() {
    const p = new URLSearchParams(location.search),
      s = history.state || {};
    view =
      s.view ||
      (location.pathname === partPath ? "xolotl" : p.get("view") || "ground");
    part = s.part || p.get("part");
    step = s.step ?? clamp(Number(p.get("step") || 5) - 1, 0, 4);
    sheet =
      s.sheet ??
      (part
        ? "plate"
        : view === "cabin"
          ? "cabin"
          : view === "xolotl"
            ? "xolotl"
            : wires.includes(view)
              ? "wire"
              : null);
    if (stops.includes(view)) {
      activeIndex = stops.indexOf(view);
      park(activeIndex);
    }
    depth = s.depth || 0.43;
    furniture();
    show();
  }
  function readout() {
    if (!check || !checkPanel.querySelector("output")) return;
    const last = checks.seeks.at(-1),
      dec = checks.decodes;
    checkPanel.querySelector(".all-readings").textContent = dec
      .map((d) => d.key + " · " + d.width + " px · " + d.ms + " ms")
      .join("\n");
    checkPanel.querySelector("output").textContent =
      dec
        .map((d) => d.key + " " + d.ms + " ms")
        .slice(-3)
        .join(" · ") +
      (last
        ? " · seek " + last.ms + " ms" + (last.stalled ? " (stalled)" : "")
        : "");
  }
  let desired = 0,
    seekStart = 0,
    timer = 0,
    lastSeek = 0;
  function seek() {
    if (
      video.hidden ||
      video.readyState < 1 ||
      video.seeking ||
      seekStart ||
      !Number.isFinite(video.duration)
    )
      return;
    const t = desired * Math.max(0, video.duration - 0.05);
    if (Math.abs(t - video.currentTime) < 0.023) return;
    lastSeek = t;
    seekStart = performance.now();
    video.currentTime = t;
    timer = setTimeout(() => {
      if (seekStart) {
        checks.seeks.push({ target: t, ms: 500, stalled: true, pending: true });
        readout();
      }
    }, 500);
  }
  on(video, "loadeddata", seek);
  on(video, "seeked", () => {
    clearTimeout(timer);
    if (seekStart) {
      const ms = performance.now() - seekStart;
      checks.seeks.push({
        target: +lastSeek.toFixed(3),
        ms: +ms.toFixed(1),
        stalled: ms >= 250,
      });
    }
    seekStart = 0;
    readout();
    seek();
  });
  on(video, "error", () => {
    checks.videoError = video.error?.message || "Video unavailable";
    checkPanel.querySelector("output").textContent = checks.videoError;
  });
  async function flight(position) {
    view = position < 0.5 ? "cabins" : "bench";
    step = 4;
    activeIndex = position < 0.5 ? 2 : 3;
    furniture();
    desired = position;
    const clip = check && flightMode === "clip";
    video.hidden = !clip;
    if (clip) {
      if (!video.getAttribute("src")) {
        video.preload = "auto";
        video.src = "/frames/" + (await machine.ready).flight;
        video.load();
      }
      seek();
    }
    const interior = position > 0.001 && position < 0.999;
    await show(
      interior ? { view: "cabins", to: "bench", t: position } : { view },
    );
  }
  let aheadTimer = 0;
  function fetchAhead(index, direction) {
    clearTimeout(aheadTimer);
    if (
      check ||
      navigator.connection?.saveData ||
      matchMedia("(prefers-reduced-data:reduce)").matches
    )
      return;
    const next = stops[index + direction];
    if (!next) return;
    aheadTimer = setTimeout(() => {
      const fetchNext = () => {
        if (!signal.aborted && !hasSheet() && activeIndex === index)
          machine.preload(next).catch(() => {});
      };
      if (window.requestIdleCallback) requestIdleCallback(fetchNext);
      else fetchNext();
    }, 650);
  }
  function scrolling() {
    if (land || hasSheet()) return;
    const y = scrollY;
    if (guardScroll !== null && Math.abs(y - guardScroll) < 2) {
      guardScroll = null;
      return;
    }
    guardScroll = null;
    const pos = clamp(y / scrollUnit(), 0, check ? 1 : 9),
      i = Math.floor(pos),
      t = pos - i;
    if (check) {
      const dir = y > previousY ? "up the Rig" : "down the Rig";
      if (y !== previousY && !checks.directions[flightMode].includes(dir))
        checks.directions[flightMode].push(dir);
      previousY = y;
      flight(pos);
      return;
    }
    const nearest = Math.round(pos);
    if (nearest !== activeIndex || !stops.includes(view)) {
      activeIndex = nearest;
      view = stops[nearest];
      address(true);
      furniture();
    }
    const moving = t > 0.002 && t < 0.998;
    show(moving ? { view: stops[i], to: stops[i + 1], t } : { view });
    if (!moving && y !== previousY)
      fetchAhead(nearest, Math.sign(y - previousY));
    previousY = y;
  }
  on(window, "scroll", scrolling, { passive: true });
  on(window, "popstate", restore);
  on(window, "keydown", (e) => {
    if (e.key === "Escape" && sheet) close();
  });
  let drag;
  const grip = $(".grip");
  on(grip, "pointerdown", (e) => {
    drag = { y: e.clientY, start: depth, moved: false };
    grip.setPointerCapture(e.pointerId);
  });
  on(grip, "pointermove", (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 4) drag.moved = true;
    if (drag.moved) setDepth(drag.start - dy / stage.clientHeight);
  });
  on(grip, "pointerup", (e) => {
    if (!drag) return;
    if (drag.moved) {
      grip.dataset.dragged = "1";
      if (check) checks.sheet.push({ gesture: "drag", depth });
      if (e.clientY - drag.y > 100 && depth < 0.3) close();
    }
    drag = null;
  });
  on(grip, "pointercancel", () => {
    drag = null;
  });
  on(grip, "click", () => {
    if (grip.dataset.dragged) {
      delete grip.dataset.dragged;
      return;
    }
    setDepth(depth > 0.6 ? 0.43 : maxSheet);
    if (check) checks.sheet.push({ gesture: "button", depth });
  });
  on(stage, "click", async (e) => {
    const btn = e.target.closest("button,a");
    if (!btn) return;
    if (btn.matches("a[href]") &&
        (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    if (btn.hasAttribute("data-go")) {
      e.preventDefault();
      go(btn.dataset.go);
    } else if (btn.dataset.part) {
      e.preventDefault();
      select(btn.dataset.part);
    } else if (btn.hasAttribute("data-close")) {
      e.preventDefault();
      close();
    } else if (btn.hasAttribute("data-step")) {
      step = Number(btn.dataset.step);
      address(true);
      furniture();
      show();
    } else if (btn.dataset.menu) {
      if (btn.dataset.menu === "manifest") {
        go("manifest");
        return;
      }
      moreExcluded = [...lastLayout];
      sheet = btn.dataset.menu;
      focusSheet = true;
      address();
      furniture();
      show();
    } else if (btn.dataset.check) {
      const what = btn.dataset.check;
      if (what === "toggle") {
        flightMode = flightMode === "fade" ? "clip" : "fade";
        sheet = null;
        part = null;
        checkPanel.querySelector("strong").textContent =
          flightMode === "fade" ? "Cross-fade" : "Scrubbed clip";
        flight(clamp(scrollY / scrollUnit(), 0, 1));
      }
      if (what === "sheet") {
        video.hidden = true;
        if (sheet) {
          sheet = null;
          part = null;
          furniture();
          flight(clamp(scrollY / scrollUnit(), 0, 1));
        } else {
          view = "bench";
          select("tool:gh");
          checks.sheet.push({ gesture: "opened", depth });
        }
      }
      if (what === "end") {
        const target = scrollY / scrollUnit() > 0.5 ? 2 : 3;
        park(target);
        flight(target - 2);
      }
      if (what === "copy") {
        const data = JSON.stringify(
          {
            ...checks,
            viewport: [innerWidth, innerHeight],
            stallThresholdMs: 250,
          },
          null,
          2,
        );
        try {
          await navigator.clipboard.writeText(data);
          btn.textContent = "Readings copied";
        } catch {
          const box = document.createElement("textarea");
          box.value = data;
          checkPanel.append(box);
          box.select();
          if (document.execCommand("copy")) {
            box.remove();
            btn.textContent = "Readings copied";
          }
        }
      }
    }
  });
  if (check) {
    checkPanel.hidden = false;
    $(".frame-dock").hidden = true;
    checkPanel.innerHTML =
      "<strong>" +
      (flightMode === "fade" ? "Cross-fade" : "Scrubbed clip") +
      "</strong><p>Scroll from Cabins to Workbench and back. Switch and repeat. Open the sheet, pull its handle up, then turn the phone.</p><div>" +
      action("Switch flight", 'data-check="toggle"') +
      action("Other stop", 'data-check="end"') +
      action("Test sheet", 'data-check="sheet"') +
      action("Copy readings", 'data-check="copy"') +
      '</div><output aria-live="off"></output><details><summary>Picture decode times</summary><pre class="all-readings"></pre></details>';
  }
  const paramStep = Number(new URLSearchParams(location.search).get("step"));
  if (paramStep > 0 && !initial.checkStarted) step = clamp(paramStep - 1, 0, 4);
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(stage);
  signal.addEventListener(
    "abort",
    () => {
      sizeObserver.disconnect();
      clearTimeout(timer);
      clearTimeout(aheadTimer);
      video.removeAttribute("src");
      video.load();
      machine.dispose();
    },
    { once: true },
  );
  if (check && land) video.hidden = true;
  furniture();
  resize();
  if (desk && initialY > 0) {
    guardScroll = initialY;
    scrollTo({ top: initialY, behavior: "instant" });
    previousY = scrollY;
  } else if (!land && stops.includes(view)) park(stops.indexOf(view));
  await show();
  if (check && !sheet && !land) flight(clamp(scrollY / scrollUnit(), 0, 1));
}
