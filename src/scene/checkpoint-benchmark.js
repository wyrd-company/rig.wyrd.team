import {
  classifyStartup, configurations, duration, gapsBeforeRelearn, historySize,
  indexHz, indexPoints, isFrameGap, newPhases, recordBuffer, recordCounts, report, sections,
  startupPeers, summaries,
} from "../proof/benchmark.js";
import { STOPS } from "../rig/shots.ts";

const views = { arrival: "ground", xolotl: "part-xolotl", events: "wire-events", cabin: "container-step-11", mast: "mast" };
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

// Match each submission to the interval that follows it, just as the proof
// does for index frames. A browser clock cannot time GPU completion.
function phaseReadings(phases) {
  const readings = summaries(phases);
  for (const phase of Object.values(readings)) {
    const { submissions = [] } = phase;
    delete phase.submissions;
    submissions.sort((a, b) => a - b);
    phase.submissionMs = {
      mean: submissions.length ? submissions.reduce((sum, ms) => sum + ms, 0) / submissions.length : null,
      p95: submissions[Math.ceil(submissions.length * 0.95) - 1] ?? null,
    };
  }
  return readings;
}

const ms = value => value == null ? "—" : value.toFixed(1);
function details(runs) {
  const lines = [
    "First frame ends when the opening picture is submitted. Times start at navigation or cap change.",
    "Submission is elapsed time in draw and any index submission, excluding async readback and gaps. GPU time and display time are unknown.",
    "Long frames include gaps and interrupted starts. At is the animation timestamp from the start of the run, before any gap adjustment.",
  ];
  for (const [i, run] of runs.entries()) {
    const { viewportWidth, viewportHeight } = run.buffer;
    lines.push(
      `Run ${i + 1} · window ${viewportWidth} × ${viewportHeight} CSS pixels · first frame ${ms(run.firstFrameMs)} ms`,
      `Opening intervals (ms) · ${run.openingMs.map(ms).join(", ")}`,
      "Phase\tSubmit mean (ms)\tSubmit P95 (ms)\tPeak calls with index\tPeak calls without index",
    );
    for (const [name, phase] of Object.entries(run.phases))
      lines.push([name, ms(phase.submissionMs.mean), ms(phase.submissionMs.p95), phase.callsWithIndex ?? "—", phase.callsWithoutIndex ?? "—"].join("\t"));
    lines.push(`Frames over 50 ms · ${run.longFrames.length}`);
    if (run.longFrames.length) lines.push("Phase\tAt (ms)\tInterval (ms)\tDraw (ms)\tIndex (ms)\tObservation");
    for (const frame of run.longFrames)
      lines.push([frame.phase, ms(frame.atMs), ms(frame.intervalMs), ms(frame.drawMs), ms(frame.indexMs), frame.cause].join("\t"));
  }
  return lines.join("\n");
}

export async function runBenchmark({ params, stage, prepare, resize, resizeCount, draw, reset, reduced, revision, show }) {
  const matrix = params.get("bench") === "matrix", indexEnabled = params.get("index") === "1";
  // The registry is the entire load. Repeat the proof’s buffer caps at native load.
  const configs = matrix ? configurations(params).filter(config => config.load === 1) : [{ ...configurations(params)[0], load: 1 }];
  const runs = [];
  for (const config of configs) {
    const start = runs.length ? performance.now() : 0;
    reset();
    resize(config.cap);
    const buffers = [], initialResizes = resizeCount();
    let phases = newPhases(), phase, indexed = false, slot = -1, last, clock, elapsed;
    let startupMs = null, startupDraws = [], startupGaps = [], consecutive = 0, afterPaceChangeMs = 0;
    let recent = [], headline = "";
    const disturbances = new Set(), pending = new Set();
    const longFrames = [], openingMs = [];
    const firstFrameMs = await prepare(indexEnabled) - start;
    let previous;
    let lastStatus = -1;
    while (true) {
      const now = await nextFrame();
      if (document.hidden) disturbances.add("hidden");
      if (!document.hasFocus()) disturbances.add("focus lost");
      if (startupMs === null) startupDraws.push(performance.now());
      let interval = last === undefined ? 0 : now - last;
      last = now;
      clock ??= now;
      if (phase) {
        // Keep the original timestamps even if the proof restarts the clock.
        if (openingMs.length < startupPeers + 1) openingMs.push(interval);
        if (interval > 50) {
          const cause = document.hidden ? "hidden" : !document.hasFocus() ? "focus lost"
            : previous.drawMs > 50 ? "draw took over 50 ms"
            : previous.indexMs > 50 ? "index submission took over 50 ms" : "";
          longFrames.push({ ...previous, intervalMs: interval, cause: cause ? cause + ", cause not known" : "cause not known" });
        }
        if (startupMs === null) {
          recent.push(interval);
          if (recent.length === startupPeers + 1) {
            const { gaps, firstSteadyDraw } = classifyStartup(recent);
            startupMs = startupDraws[firstSteadyDraw] - start;
            startupGaps = gaps;
            if (gaps.length) {
              disturbances.add("frame gap");
              recent = recent.filter(value => !gaps.includes(value));
              clock = now;
              phases = newPhases();
              phase = null;
              interval = 0;
              indexed = false;
              slot = -1;
              reset();
            }
          }
        } else if (isFrameGap(interval, recent) && consecutive < gapsBeforeRelearn) {
          phase.gaps.push(interval);
          disturbances.add("frame gap");
          clock += interval;
          consecutive++;
          interval = 0;
        } else {
          if (consecutive === gapsBeforeRelearn && isFrameGap(interval, recent)) {
            recent = [];
            disturbances.add("pace changed");
          }
          consecutive = 0;
          if (recent.length === historySize) recent.shift();
          recent.push(interval);
          if (disturbances.has("pace changed")) afterPaceChangeMs += interval;
        }
        if (phase && interval) {
          phase.frames.push(interval);
          (phase.submissions ??= []).push(previous.drawMs + (previous.indexMs ?? 0));
          (indexed ? phase.indexFrames : phase.otherFrames).push(interval);
        }
      }
      elapsed = (now - clock) / 1000;
      if (elapsed >= 30 && !headline) {
        const frames = Object.values(phases).flatMap(p => p.frames).sort((a, b) => a - b);
        const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
        headline = `Fixed run, 30 s · contour ink\nMean ${mean.toFixed(1)} ms\n95th percentile ${frames[Math.ceil(frames.length * 0.95) - 1]?.toFixed(1)} ms`;
      }
      if (elapsed >= duration && startupMs !== null) break;
      const name = sections.find(([, end]) => elapsed < end)?.[0] ?? "mast";
      phase = phases[name];
      let camera = views[name], track;
      if (name === "climb") {
        const pos = Math.min(4, (elapsed - 6) * 4 / 11), i = Math.floor(pos);
        camera = STOPS[Math.round(pos)];
        track = { from: STOPS[i], to: STOPS[Math.min(4, i + 1)], t: pos - i };
      }
      const before = performance.now();
      const stats = draw(camera, Math.min(1, interval / 1000), track);
      const submitted = performance.now();
      previous = { phase: name, atMs: now - start, drawMs: submitted - before, indexMs: null };
      if (recordBuffer(buffers, stats.buffer)) disturbances.add("resized");
      const currentSlot = Math.floor(elapsed * indexHz);
      // On a slow renderer retain a reference frame between sampled frames.
      indexed = indexEnabled && currentSlot !== slot && !indexed;
      if (indexed) {
        slot = currentSlot;
        const beforeIndex = performance.now();
        const read = stage.sampleIndex(indexPoints, stats).catch(() => disturbances.add("index read failed"));
        previous.indexMs = performance.now() - beforeIndex;
        pending.add(read);
        read.then(() => pending.delete(read));
      }
      recordCounts(phase, stats);
      const calls = indexed ? "callsWithIndex" : "callsWithoutIndex";
      phase[calls] = Math.max(phase[calls] ?? 0, stats.calls);
      if (lastStatus !== Math.floor(elapsed)) {
        lastStatus = Math.floor(elapsed);
        show(`Measuring the assembled Rig · run ${runs.length + 1} of ${configs.length}\n${name} · ${lastStatus} of ${duration} seconds`);
      }
    }
    // Two resizes between draws can restore the original size and still interrupt timing.
    if (resizeCount() !== initialResizes) disturbances.add("resized");
    await Promise.all(pending);
    const gapMs = [...startupGaps, ...Object.values(phases).flatMap(p => p.gaps)].reduce((a, b) => a + b, 0);
    runs.push({ ...config, buffer: buffers[0], buffers, indexEnabled, ink: "contour", samples: stage.samples, gpu: stage.gpu, reduced,
      startupMs, startupGaps, afterPaceChangeMs, gapMs, seconds: elapsed, disturbances: [...disturbances], revision,
      repeat: disturbances.has("resized") || gapMs + afterPaceChangeMs > (gapMs + elapsed * 1000) / 2,
      headline, firstFrameMs, openingMs, longFrames, phases: phaseReadings(phases) });
  }
  const readings = report(runs, matrix) + "\n\n" + details(runs);
  show(readings);
  return { runs, readings };
}
