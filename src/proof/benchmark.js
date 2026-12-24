export const sections = [
  ["arrival", 6],
  ["climb", 17],
  ["xolotl", 23],
  ["events", 30],
  ["cabin", 36],
  ["mast", 42],
];
export const duration = sections.at(-1)[1];
const passes = ["paint", "shadow", "ink", "wires", "index"];
const gapFloorMs = 750;
export const gapsBeforeRelearn = 10;
const gapFactor = 5;
export const startupPeers = 3;
export const historySize = 9;

// The median resists both isolated stalls and bursts of short callbacks.
export function isFrameGap(interval, neighbors) {
  if (interval <= gapFloorMs) return false;
  const sorted = [...neighbors].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return interval > gapFactor * median;
}

export function classifyStartup(intervals) {
  const gaps = [];
  let firstSteadyDraw = 0;
  for (const [i, interval] of intervals.entries()) {
    if (isFrameGap(interval, intervals.filter((_, j) => j !== i))) {
      gaps.push(interval);
      firstSteadyDraw = i + 1;
    }
  }
  return { gaps, firstSteadyDraw };
}
export const indexHz = 10;
// Seven interior points keep the live 3 × 3 pixel readback active in every view.
export const indexPoints = [
  { x: 0.25, y: 0.25 },
  { x: 0.75, y: 0.25 },
  { x: 0.25, y: 0.5 },
  { x: 0.5, y: 0.5 },
  { x: 0.75, y: 0.5 },
  { x: 0.25, y: 0.75 },
  { x: 0.75, y: 0.75 },
];
export function configurations(params) {
  if (params.get("bench") === "matrix")
    return [1, 4].flatMap((load) =>
      [null, 8, 6, 4, 2].map((cap) => ({ load, cap })),
    );
  const cap = Number(params.get("cap")),
    load = Number(params.get("load"));
  return [
    {
      cap: Number.isFinite(cap) && cap > 0 ? cap : null,
      load: Number.isSafeInteger(load) && load > 1 ? load : 1,
    },
  ];
}
export function newPhases() {
  return Object.fromEntries(
    sections.map(([name]) => [
      name,
      {
        frames: [],
        gaps: [],
        indexFrames: [],
        otherFrames: [],
        peakDrawCalls: 0,
        peakTriangles: 0,
        trianglesWithIndex: null,
        trianglesWithoutIndex: null,
        passes: Object.fromEntries(
          passes.map((p) => [
            p,
            p === "index"
              ? { calls: 0, triangles: 0, draws: 0 }
              : { calls: 0, triangles: 0 },
          ]),
        ),
      },
    ]),
  );
}
// Record size transitions on drawn frames. A matrix cap starts a fresh history.
export function recordBuffer(buffers, current) {
  const last = buffers.at(-1);
  if (last === current || (last && last.width === current.width && last.height === current.height &&
    last.deviceDpr === current.deviceDpr && last.capped === current.capped &&
    last.viewportWidth === current.viewportWidth && last.viewportHeight === current.viewportHeight)) return false;
  buffers.push(current);
  return buffers.length > 1;
}
export function recordCounts(phase, stats) {
  const kind = stats.passes.index ? "trianglesWithIndex" : "trianglesWithoutIndex";
  phase[kind] = Math.max(phase[kind] ?? 0, stats.triangles);
  phase.peakDrawCalls = Math.max(phase.peakDrawCalls, stats.calls);
  phase.peakTriangles = Math.max(phase.peakTriangles, stats.triangles);
  for (const p of passes) {
    const peak = phase.passes[p],
      submitted = stats.passes[p];
    if (p === "index") {
      if (!submitted) continue;
      peak.draws++;
    }
    peak.calls = Math.max(peak.calls, submitted.calls);
    peak.triangles = Math.max(peak.triangles, submitted.triangles);
  }
}
// The intervals that follow a frame which drew the part index are kept
// apart from the rest, so an index frame's time can be read on its own.
function spread(frames) {
  const sorted = [...frames].sort((a, b) => a - b),
    n = frames.length;
  return {
    intervals: n,
    mean: n ? frames.reduce((a, b) => a + b, 0) / n : null,
    p95: sorted[Math.ceil(n * 0.95) - 1] ?? null,
    worst: sorted.at(-1) ?? null,
  };
}
export function summaries(phases) {
  return Object.fromEntries(
    Object.entries(phases).map(
      ([name, { frames, indexFrames, otherFrames, ...counts }]) => {
      const { intervals: n, mean, p95, worst } = spread(frames);
      return [
        name,
        {
          ...counts,
          intervals: n,
          mean,
          p95,
          worst,
          indexed: spread(indexFrames),
          others: spread(otherFrames),
          timing: n
            ? `Mean ${mean.toFixed(1)} ms\n95th percentile ${p95.toFixed(1)} ms`
            : "Waiting for frames",
        },
      ];
      },
    ),
  );
}
const ms = (n) => (n == null ? "—" : n.toFixed(1));

// A single text representation for the screen, clipboard and spreadsheets.
// Pad to the widest value in each column; tabs keep numeric cells separate.
function table(rows) {
  const cells = rows.map((row) => row.map(String));
  const widths = cells[0].map((_, col) =>
    Math.max(...cells.map((row) => row[col].length)),
  );
  return cells
    .map((row) =>
      row
        .map((value, col) =>
          col === row.length - 1 ? value : value.padEnd(widths[col]),
        )
        .join("\t"),
    )
    .join("\n");
}
export function report(runs, matrix) {
  const first = runs[0];
  const warnings = runs.flatMap((run, i) => {
    if (!run.repeat) return [];
    if (run.disturbances.includes("resized"))
      return [`Run ${i + 1} resized during measurement. Repeat this run at a fixed window size.`];
    const totalSeconds = run.seconds + run.gapMs / 1000;
    return [`Run ${i + 1} is unusable for performance comparison. Repeat this run. Of ${totalSeconds.toFixed(1)} s in timed intervals, ${(run.gapMs / 1000).toFixed(1)} s were gaps and ${(run.afterPaceChangeMs / 1000).toFixed(1)} s were measured after a pace change.`];
  });
  const rows = [
    ...(matrix ? [`Benchmark matrix · ${runs.length} runs × ${duration} s`, ...warnings] : [...warnings, first.headline]),
    "",
    `Ink: ${first.ink} · MSAA: ${first.samples} samples · Reduced motion: ${first.reduced}`,
    `Renderer: ${first.gpu}`,
    first.indexEnabled
      ? `Part index: drawn at a target of ${indexHz} Hz · ${indexPoints.length} points per draw`
      : "Part index: skipped (0 Hz)",
    `Build: ${first.revision}`,
  ];
  const buffers = new Map();
  for (const [i, run] of runs.entries()) {
    for (const { width, height, deviceDpr } of run.buffers ?? [run.buffer]) {
      const description = `${width} × ${height} pixels · ${((width * height) / 1e6).toFixed(3)} MP · device DPR ${deviceDpr}`;
      if (!buffers.has(description)) buffers.set(description, new Set());
      buffers.get(description).add(i + 1);
    }
  }
  for (const [description, ids] of buffers)
    rows.push(`Buffer: ${description} (run ${[...ids].join(", ")})`);
  rows.push(
    "",
    "Frame intervals in ms · P95 is the 95th percentile",
    `A gap exceeds both ${gapFloorMs} ms and ${gapFactor} times the median of up to ${historySize} preceding accepted intervals. After ${gapsBeforeRelearn} consecutive gaps, a continued slowdown establishes a new pace and its frames are retained.`,
    "Gaps are excluded from frame statistics. A phase is extended by the full gap. Focus loss alone keeps all frames.",
    "The first four intervals are compared with their three peers. Start-up is timed from navigation (or a configuration change) to the start of the first steady timed draw after any start-up gaps.",
    "Caps in MP · window uses the full window buffer",
  );
  const overview = [
    [
      "Run",
      "Load",
      "Cap",
      "Used",
      "Disturbance",
      ...sections.flatMap(([name]) => [name, ""]),
    ],
    ["", "", "", "", "", ...sections.flatMap(() => ["Mean", "P95"])],
  ];
  for (const [i, run] of runs.entries())
    overview.push([
      i + 1,
      run.load,
      run.cap ?? "none",
      run.buffers?.length > 1 ? "varied" : run.buffer.capped ? run.cap : "window",
      [...run.disturbances, ...(run.repeat ? ["repeat run"] : [])].join(", ") || "none",
      ...Object.values(run.phases).flatMap((p) => [ms(p.mean), ms(p.p95)]),
    ]);
  rows.push(
    table(overview),
    "",
    "Phase details · total and pass peaks in triangles / draw calls, measured independently",
  );
  for (const [i, run] of runs.entries()) {
    const details = [
      ["Phase", "Intervals", "Measured (s)", "Gaps", "Gap lengths (ms)", "Worst (ms)", "Total", "With index (triangles)", "Without index (triangles)", ...passes, "Index draws"],
    ];
    for (const [name, p] of Object.entries(run.phases))
      details.push([
        name,
        p.intervals,
        ((p.intervals * p.mean) / 1000).toFixed(3),
        p.gaps.length,
        p.gaps.map(ms).join(", ") || "—",
        ms(p.worst),
        `${p.peakTriangles} / ${p.peakDrawCalls}`,
        p.trianglesWithIndex ?? "—",
        p.trianglesWithoutIndex ?? "—",
        ...passes.map((k) => `${p.passes[k].triangles} / ${p.passes[k].calls}`),
        p.passes.index.draws,
      ]);
    const draws = Object.values(run.phases).reduce(
      (sum, p) => sum + p.passes.index.draws,
      0,
    );
    const gapCount = Object.values(run.phases).reduce(
      (sum, phase) => sum + phase.gaps.length, run.startupGaps.length,
    );
    rows.push(
      `Run ${i + 1} · load ${run.load} · cap ${run.cap ?? "none"}` +
        (run.indexEnabled
          ? ` · measured index rate ${(draws / run.seconds).toFixed(2)} Hz`
          : ""),
      `Gaps in run: ${gapCount} · Start-up: ${ms(run.startupMs)} ms · Start-up gaps: ${run.startupGaps.length}` +
        (run.startupGaps.length ? ` (${run.startupGaps.map(ms).join(", ")} ms)` : ""),
      table(details),
    );
    if (run.indexEnabled) {
      // An index frame is the interval after a frame that drew the index.
      const split = [
        ["Phase", "Index frames", "Mean", "P95", "Worst", "Other frames", "Mean", "P95", "Worst"],
      ];
      for (const [name, p] of Object.entries(run.phases))
        split.push([
          name,
          p.indexed.intervals,
          ms(p.indexed.mean),
          ms(p.indexed.p95),
          ms(p.indexed.worst),
          p.others.intervals,
          ms(p.others.mean),
          ms(p.others.p95),
          ms(p.others.worst),
        ]);
      rows.push("Index frames and other frames · intervals in ms", table(split));
    }
  }
  return rows.join("\n");
}
