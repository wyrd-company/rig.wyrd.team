import { readdir } from "node:fs/promises";
import { motionPaths, pathPose } from "../../src/scene/motion-paths.js";
import { obstacles } from "./clearance.js";
import { apart, bears, clear, meets } from "./solid-geometry.js";

export async function solidLevels() {
  const root = new URL("../../src/scene/levels/", import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter(name => name.endsWith(".solids.js")).sort();
  return Promise.all(files.map(file => import(new URL(file, root))));
}

// Rest is the closed pose, with the container at its twelfth step.
const poseName = step => step === 0 ? "closed" : "step-" + step;

function evaluate(rule, expected, items, instance) {
  let absent = false, named = false;
  function find({ body, on, piece, pick }) {
    const owner = instance(body, on);
    const label = piece ? body + "." + piece : body;
    const future = label === expected.future;
    if (future) {
      named = true;
      if (pick) throw Error("future piece needs a joint " + label);
      if (!owner.joints.has(piece)) {
        absent = true;
        return [];
      }
    }
    const paint = items.filter(item => item.owner === owner);
    if (!paint.length) throw Error("missing body paint " + body);
    if (!piece) return paint;
    const nodes = pick ? pick(owner) : [owner.joints.get(piece)];
    if (!nodes?.length) throw Error("missing piece " + label);
    const selected = new Set();
    for (const node of nodes) {
      const before = selected.size;
      node?.traverse(child => {
        const item = paint.find(p => p.node === child);
        if (item) selected.add(item);
      });
      if (selected.size === before) throw Error("missing piece " + label);
    }
    return [...selected];
  }

  if (rule.kind === "clear") {
    const space = rule.space?.();
    if (!space) throw Error("missing space");
    return clear(items, instance(rule.body).frame, space, new Set(rule.allow.flatMap(find)));
  }
  // Always resolve both operands. Only the exact future joint can be absent.
  const a = find(rule.a), b = find(rule.b);
  if (expected.future && !named) throw Error("expected future joint " + expected.future);
  if (rule.kind === "apart" && (rule.gap ?? 0.02) !== (expected.gap ?? 0.02)) throw Error("wrong margin");
  if (absent) return "unbuilt";
  if (rule.kind === "bears") return bears(a, b);
  if (rule.kind === "meets") return meets(a, b, rule.joint());
  if (rule.kind === "apart") return apart(a, b, rule.gap);
  throw Error("unknown kind " + rule.kind);
}

export function checkSolids(model, levels, inventory, stops = motionPaths.container.stops) {
  const waiting = new Set(levels.flatMap(level => level.waiting ?? []));
  const report = { passed: [], waiting: [], unbuilt: [], failures: [] };
  const outstanding = new Map();
  for (const row of inventory) {
    const key = row.id + " " + poseName(row.step);
    if (outstanding.has(key)) throw Error("duplicate inventory entry " + key);
    outstanding.set(key, row);
  }
  function instance(slug, on) {
    const owner = model.instances.get(slug)?.find(i => !on || i.carrier?.part.slug === on);
    if (!owner) throw Error("missing body " + slug + (on ? " on " + on : ""));
    return owner;
  }
  for (const value of stops) {
    if (!(Number.isInteger(value) && value >= 1 && value <= 12)) throw Error("unexpected container pose " + value);
    const step = value % 12;
    model.pose(pathPose(motionPaths.container, value));
    const items = obstacles(model);
    for (const level of levels) for (const rule of level.default({ step, instance, slugs: [...model.instances.keys()] })) {
      const key = rule.id + " " + poseName(step);
      const row = outstanding.get(key);
      if (!row) throw Error(key + " unexpected or duplicate declaration");
      outstanding.delete(key);
      if (row.kind !== rule.kind) throw Error(key + " expected " + row.kind);
      let result;
      try {
        result = evaluate(rule, row, items, instance);
      } catch (error) {
        throw Error(key + " " + error.message, { cause: error });
      }
      if (result === "unbuilt") report.unbuilt.push(key + " needs " + row.future);
      else if (!result) report.passed.push(key);
      else {
        const point = result.point.toArray().map(x => x.toFixed(4)).join(", ");
        const message = key + " at (" + point + ") " + result.reason;
        if (waiting.delete(key)) report.waiting.push(message);
        else report.failures.push(message);
      }
    }
  }
  if (outstanding.size) throw Error("missing case or pose: " + [...outstanding.keys()].join(", "));
  if (waiting.size) throw Error("stale waiting case: " + [...waiting].join(", "));
  return report;
}
