// What scripts/phone-visit.mjs counts, over a small site made here: it stands in for the
// Rig where that would take luck, as in what a browser fetches once it is idle.
import { expect } from "@playwright/test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { asked, changes, visit, VISIT, WAYS } from "../../scripts/phone-visit.mjs";
import { test } from "./helpers.ts";

const SVG = `<svg xmlns="http://www.w3.org/2000/svg">${"<path d='M0 0h1v1z'/>".repeat(20)}</svg>`;
/** Its picture at `/part/` comes after a while and is asked for late, and the way home
 * fetches something ahead, which a busy page gets to as its time runs out. */
const SCRIPT = `
  const rig = document.querySelector("the-rig"), wait = (ms) => new Promise((done) => setTimeout(done, ms));
  let homes = 0;
  rig.data = { shots: { "/part/": { phone: ["part"] } } };
  rig.stage = { set: "phone", status: { settled: true, failed: false, shot: "home" } };
  rig.navigator = {};
  addEventListener("click", async (event) => {
    const link = event.target.closest("a");
    event.preventDefault();
    if (link.getAttribute("href") === "/part/") {
      rig.stage.status = { settled: false, failed: false, shot: null };
      wait(1500).then(() => fetch("/frames/part.webp")).then(() => { rig.stage.status = { settled: true, failed: false, shot: "part" }; });
    } else {
      const busy = setInterval(() => { const until = performance.now() + 40; while (performance.now() < until); }, 0);
      requestIdleCallback(() => { clearInterval(busy); fetch("/late.json"); }, { timeout: 1800 });
    }
    const page = new DOMParser().parseFromString(await (await fetch(link.pathname)).text(), "text/html");
    history.pushState(null, "", link.href);
    document.querySelector("article").replaceWith(page.querySelector("article"));
  });`;

let site = "";
test.beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "rig-visit-"));
  const file = (path: string, body: string) => {
    mkdirSync(join(site, path, ".."), { recursive: true });
    writeFileSync(join(site, path), body);
  };
  const page = (address: string) => `<!doctype html><article data-words data-address="${address}"></article><the-rig></the-rig><img src="/mark.svg"><script>${SCRIPT}</script>`;
  file("index.html", page("/"));
  file("part/index.html", page("/part/"));
  file("_astro/none.js", "");
  file("mark.svg", SVG);
  file("late.json", "{}");
  file("frames/part.webp", "a picture");
});
test.afterAll(() => rmSync(site, { recursive: true, force: true }));

test("a visit has the picture that comes late and what is fetched ahead at its last stop, each as the server sends it", async ({ browser }) => {
  const files = await visit(browser, site, WAYS.upright, ["/part/", "/"]);
  expect([...files.keys()].sort()).toEqual(["/", "/frames/part.webp", "/late.json", "/mark.svg", "/part/"]);
  expect(files.get("/mark.svg")).toBe(brotliCompressSync(SVG, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length);
  expect(files.get("/frames/part.webp")).toBe("a picture".length);
  // Where the visit ends there, nothing else keeps it until the picture has come.
  expect([...(await visit(browser, site, WAYS.upright, ["/part/"])).keys()]).toContain("/frames/part.webp");
});

test("with script off a visit has what its pages name, and nothing that script asks for", async ({ browser }) => {
  const files = await visit(browser, site, WAYS.upright, ["/part/", "/part/#there", "/"], false);
  expect([...files.keys()].sort()).toEqual(["/", "/mark.svg", "/part/"]);
});

test("a visit that cannot be made says so", async ({ browser }) => {
  await expect(visit(browser, site, WAYS.upright, ["/nowhere/"])).rejects.toThrow("/nowhere/: 404");
});

test("the addresses are the visitor's own, the way home among them, with a build to compare or none", () => {
  const way = ["/wires/events/", "/wires/events/#step-3", "/"];
  expect(asked([site, "--against", site, ...way])).toEqual({ dist: site, against: site, addresses: way });
  expect(asked([site, ...way])).toEqual({ dist: site, against: null, addresses: way });
  expect(asked([site, "/"]).addresses).toEqual(["/"]);
  expect(asked([site]).addresses).toEqual(VISIT);
  expect(() => asked([join(site, "part")])).toThrow("is not a built site");
  expect(() => asked([site, "--against"])).toThrow("is not a built site");
  expect(() => asked([site, "wires/events/"])).toThrow("is not an address");
});

test("two builds are compared file by file, and two chunks of one name do not hide each other", () => {
  const was = new Map([["/_astro/item.ABCD1234.js", 100], ["/_astro/item.EFGH5678.js", 200], ["/_astro/one.AAAAAAAA.js", 10], ["/rig.0a1b.json", 7], ["/", 50]]);
  const is = new Map([["/_astro/item.ABCD1234.js", 100], ["/_astro/item.IJKL9012.js", 250], ["/_astro/one.BBBBBBBB.js", 13], ["/rig.9f8e.json", 7], ["/", 49]]);
  expect(changes(is, was)).toEqual([
    { name: "/_astro/item.IJKL9012.js", by: 250, what: "new" },
    { name: "/_astro/one.js", by: 3, what: "" },
    { name: "/", by: -1, what: "" },
    { name: "/_astro/item.EFGH5678.js", by: -200, what: "gone" },
  ]);
  // One grows by what the other loses.
  expect(changes(new Map([["/_astro/item.a1a1a1a1.js", 150], ["/_astro/item.b1b1b1b1.js", 150]]), new Map([["/_astro/item.a0a0a0a0.js", 100], ["/_astro/item.b0b0b0b0.js", 200]]))).toHaveLength(4);
  // A second of a name is a file of its own.
  expect(changes(new Map([["/_astro/item.a1a1a1a1.js", 5], ["/_astro/item.b1b1b1b1.js", 5]]), new Map([["/_astro/item.a1a1a1a1.js", 5]]))).toEqual([{ name: "/_astro/item.b1b1b1b1.js", by: 5, what: "new" }]);
});
