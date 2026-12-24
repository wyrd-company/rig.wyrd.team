// Bodies draw their plates on canvas. A scene assembled in Node needs the
// meshes and not the pixels.
export function withoutPixels(t) {
  const ink = new Proxy({ measureText: () => ({ width: 0 }) }, { get: (ctx, key) => ctx[key] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ink }) };
  t.after(() => { delete globalThis.document; });
}
