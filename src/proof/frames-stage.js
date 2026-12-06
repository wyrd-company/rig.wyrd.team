import { slugOf } from "./frame-parts.js";
import { fit, fix } from "./frame-fit.js";
import { shotFor } from "./shots.js";

export function framesStage(
  container,
  set,
  onDecode = () => {},
  width = set === "desk" ? 1920 : 780,
  indexFile = "index.json",
) {
  const prefix = "/frames/",
    cache = new Map(),
    imageRecords = new WeakMap();
  let box,
    record,
    placement,
    current,
    nextKey = "",
    version = 0,
    disposed = false,
    settled = false;
  const controller = new AbortController(),
    { signal } = controller;
  const ready = fetch(prefix + indexFile, { signal }).then((r) => {
    if (!r.ok) throw Error("Missing frame index");
    return r.json();
  });
  function position(img, record) {
    const p = fit(record, box);
    Object.assign(img.style, {
      width: p.w + "px",
      height: p.h + "px",
      transform: "translate(" + p.x + "px," + p.y + "px)",
    });
    return p;
  }
  async function load(key) {
    if (cache.has(key)) return cache.get(key);
    const task = (async () => {
      const item = (await ready)[key + "." + set + "." + width];
      if (!item) throw Error("Missing " + set + " shot " + key);
      const image = new Image();
      image.alt = "";
      image.className = "rig-frame";
      const [data] = await Promise.all([
        fetch(prefix + item.record, { signal }).then((r) => r.json()),
        (async () => {
          const blob = await fetch(prefix + item.file, {
            signal,
            cache: "force-cache",
          }).then((r) => {
            if (!r.ok) throw Error(item.file);
            return r.blob();
          });
          const url = URL.createObjectURL(blob);
          try {
            image.src = url;
            const start = performance.now();
            await image.decode();
            onDecode({
              key,
              width,
              bytes: blob.size,
              ms: +(performance.now() - start).toFixed(2),
            });
          } finally {
            URL.revokeObjectURL(url);
          }
        })(),
      ]);
      imageRecords.set(image, data);
      return { image, record: data };
    })();
    cache.set(key, task);
    for (const k of cache.keys())
      if (cache.size > 3 && k !== key && k !== current && k !== nextKey)
        cache.delete(k);
    try {
      return await task;
    } catch (e) {
      if (cache.get(key) === task) cache.delete(key);
      throw e;
    }
  }
  return {
    kind: "frames",
    ready,
    get record() {
      return record;
    },
    get settled() {
      return settled;
    },
    async show(state) {
      const key = shotFor(state),
        other = state.to && shotFor({ view: state.to });
      const n = ++version;
      nextKey = key;
      settled = false;
      const [a, b] = await Promise.all([load(key), other ? load(other) : null]);
      if (n !== version || disposed) return { settled: false };
      nextKey = "";
      current = key;
      record = a.record;
      placement = position(a.image, record);
      a.image.style.opacity = "1";
      if (b) {
        position(b.image, b.record);
        b.image.style.opacity = String(state.t);
      }
      const imgs = b ? [a.image, b.image] : [a.image];
      if (
        container.firstElementChild !== imgs[0] ||
        container.lastElementChild !== imgs.at(-1)
      )
        container.replaceChildren(...imgs);
      settled = !other;
      return { settled };
    },
    where(key) {
      const entry = record?.parts[slugOf(key)];
      if (!entry || !placement) return null;
      const [u, v, seen] = entry,
        p = placement;
      return fix(p.x + u * p.w, p.y + v * p.h, seen, p);
    },
    async preload(view) {
      if (!disposed) await load(shotFor({ view }));
    },
    partAt() {
      return null;
    },
    resize(next) {
      box = next;
      for (const img of container.children) {
        const p = position(img, imageRecords.get(img));
        if (img === container.firstElementChild) placement = p;
      }
    },
    dispose() {
      disposed = true;
      controller.abort();
      cache.clear();
      container.replaceChildren();
    },
  };
}
