// Question 3: what a visit costs. At 390 by 844 with an empty cache, against
// the production build served compressed, counted from the browser's own
// network protocol (Chrome DevTools Protocol: the bytes each response put on
// the wire, headers included): a cold entry on the ground until it can be
// used; each further stop of the climb, from arriving at one stop to
// arriving at the next; the whole climb; and a part opened from a stop.
// Held to the limits in docs/technical-designs/frames.yml, `budgets`.
//
// "Arriving" is the frames stage swapping in the stop's picture. A request
// counts in the view whose interval it started in, so the next stop's
// picture, fetched ahead while the visitor is at a stop, counts toward the
// view that shows it. The climb is walked by the "Climb up" link in each
// stop's words, through the navigator.
import { test, expect, type CDPSession, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import { ready, settledOn, shotOf, shown } from "./helpers.ts";

const LIMITS = { first: 350_000, further: 160_000, climb: 1_800_000 };
const CLIMB = [
  "/", "/levels/legs-and-keel/", "/levels/cabins/", "/levels/workbench/", "/levels/rigging/",
  "/landings/frame/", "/landings/own/", "/landings/prove/", "/landings/review/", "/landings/merge/",
];

// Bytes are counted as they are received, not charged to the moment a
// request began: each request keeps its chunks with the time each arrived.
type Chunk = { wall: number; bytes: number };
type Request = { id: string; url: string; wall: number; offset: number; bytes: number; chunks: Chunk[]; type: string; cached: boolean };

async function recorder(page: Page) {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  const requests = new Map<string, Request>();
  cdp.on("Network.requestWillBeSent", (e) => {
    if (!/^https?:/.test(e.request.url)) return;
    // `offset` turns the protocol's monotonic time into wall-clock time.
    requests.set(e.requestId, { id: e.requestId, url: e.request.url, wall: e.wallTime * 1000, offset: (e.wallTime - e.timestamp) * 1000, bytes: 0, chunks: [], type: e.type ?? "", cached: false });
  });
  cdp.on("Network.requestServedFromCache", (e) => {
    const r = requests.get(e.requestId);
    if (r) r.cached = true;
  });
  cdp.on("Network.dataReceived", (e) => {
    const r = requests.get(e.requestId);
    if (r && e.encodedDataLength > 0) r.chunks.push({ wall: e.timestamp * 1000 + r.offset, bytes: e.encodedDataLength });
  });
  cdp.on("Network.loadingFinished", (e) => {
    const r = requests.get(e.requestId);
    if (!r) return;
    r.bytes = e.encodedDataLength;
    // What the chunks did not account for (headers, and bodies the protocol
    // reports only at the end) arrived by the time the request finished.
    const rest = r.bytes - r.chunks.reduce((n, c) => n + c.bytes, 0);
    if (rest > 0) r.chunks.push({ wall: e.timestamp * 1000 + r.offset, bytes: rest });
  });
  // A request given up part-way still transferred what it had received.
  cdp.on("Network.loadingFailed", (e) => {
    const r = requests.get(e.requestId);
    if (r) r.bytes = r.chunks.reduce((n, c) => n + c.bytes, 0);
  });
  return requests;
}

/** The wall-clock time the stage swapped in its latest picture. */
const arrived = (page: Page) =>
  page.evaluate(() => {
    const st = (document.querySelector("the-rig") as unknown as { host: { stage: { log: { at: number }[] } } }).host.stage;
    return performance.timeOrigin + st.log.at(-1)!.at;
  });

const label = (url: string) => {
  const u = new URL(url);
  if (u.pathname.startsWith("/frames/")) return u.pathname.endsWith(".webp") ? `picture ${u.pathname.split("/")[2].split(".")[0]}` : `record ${u.pathname.split("/")[2].split(".")[0]}`;
  if (u.pathname.startsWith("/_astro/")) return `script/style ${u.pathname.slice(8)}`;
  if (/^\/rig\./.test(u.pathname)) return "data file";
  return `page ${u.pathname}`;
};

function window_(requests: Map<string, Request>, from: number, to: number) {
  const within = (r: Request) => r.chunks.filter((c) => c.wall >= from && c.wall < to).reduce((n, c) => n + c.bytes, 0);
  // A request belongs to a stretch if any of its bytes arrived in it, or,
  // for one answered from the cache, if it began in it.
  const list = [...requests.values()].filter((r) => within(r) > 0 || (r.bytes === 0 && r.wall >= from && r.wall < to));
  return {
    bytes: list.reduce((n, r) => n + within(r), 0),
    items: list.map((r) => ({ what: label(r.url), bytes: within(r), ...(r.cached ? { cached: true } : {}) })),
  };
}

test("a cold entry, each further stop and the whole climb are within their limits", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "bytes are counted from the Chrome DevTools Protocol");
  test.setTimeout(90_000);
  const requests = await recorder(page);
  const start = Date.now() - 1;
  await page.goto("/");
  await ready(page);
  await settledOn(page, await shotOf(page, "/"));
  const stops: { address: string; at: number }[] = [{ address: "/", at: await arrived(page) }];
  for (const address of CLIMB.slice(1)) {
    // A visitor reads a moment before climbing: the stage fetches ahead.
    await page.waitForTimeout(600);
    // The link up the climb in the stop's words ("Climb up: …", or on the
    // ground the first level's own link).
    await page.locator(`article[data-words] nav.neighbours a[href="${address}"]`).click();
    await shown(page, address);
    await settledOn(page, await shotOf(page, address));
    stops.push({ address, at: await arrived(page) });
  }
  // The container's step pictures are not among the climb's.
  expect([...requests.values()].filter((r) => /\/frames\/container-step-/.test(r.url))).toEqual([]);
  await page.waitForTimeout(500);
  const end = Date.now() + 1;

  const first = window_(requests, start, stops[0].at);
  const further = stops.slice(1).map((s, i) => ({ address: s.address, ...window_(requests, stops[i].at, s.at) }));
  const climb = window_(requests, start, end);
  const report = { limits: LIMITS, first, further, climb: { bytes: climb.bytes, requests: climb.items.length } };
  mkdirSync("tests/results", { recursive: true });
  writeFileSync("tests/results/visit-cost.json", JSON.stringify(report, null, 2) + "\n");
  console.log(`first view ${first.bytes} B; further ${further.map((f) => f.bytes).join(", ")} B; climb ${climb.bytes} B`);

  expect(first.bytes).toBeLessThanOrEqual(LIMITS.first);
  for (const f of further) expect(f.bytes, f.address).toBeLessThanOrEqual(LIMITS.further);
  expect(climb.bytes).toBeLessThanOrEqual(LIMITS.climb);
  // Nothing is fetched ahead before the first view can be used.
  // (The stage asks again for the picture the page's own <img> loaded; the
  // browser's cache answers, and the protocol counts no bytes for it.)
  expect(new Set(first.items.filter((i) => i.what.startsWith("picture")).map((i) => i.what))).toEqual(new Set(["picture ground"]));
  expect(first.items.filter((i) => i.what.startsWith("picture") && i.bytes > 0).length).toBe(1);
});

test("a part opened from a stop is a further view within its limit", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "bytes are counted from the Chrome DevTools Protocol");
  const requests = await recorder(page);
  await page.goto("/levels/legs-and-keel/");
  await ready(page);
  await settledOn(page, await shotOf(page, "/levels/legs-and-keel/"));
  const from = await arrived(page);
  await page.getByRole("button", { name: "2 more here" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Xolotl", exact: true }).click();
  await shown(page, "/parts/xolotl/");
  await settledOn(page, await shotOf(page, "/parts/xolotl/"));
  const to = await arrived(page);
  const view = window_(requests, from, to + 1);
  writeFileSync("tests/results/visit-cost-part.json", JSON.stringify(view, null, 2) + "\n");
  console.log(`part from a stop: ${view.bytes} B`);
  expect(view.bytes).toBeLessThanOrEqual(LIMITS.further);
});
