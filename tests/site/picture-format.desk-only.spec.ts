// A desk picture has two files: an AVIF, and a smaller WebP for a browser
// that cannot show one. The page's own `picture`, the script that swaps it and
// the frames stage each ask for pictures, and between them each picture is
// asked for once, in one format. What is counted is what the server is asked,
// through a proxy of its own: it leaves the browser's cache as it is.
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { test as base, expect, type Page } from "@playwright/test";
import { ready, settledOn, shown } from "./helpers.ts";

type Counted = {
  url: string;
  /** Every picture the server was asked for, in order, as "shot.set.type". */
  asked: string[];
  /** Holds each picture back this long. */
  delay: number;
  /** Holds back only the first picture asked for, until this is done. */
  first: Promise<void> | null;
  /** Serves the site as a browser that does not know AVIF would take it. */
  unknown: boolean;
};

const test = base.extend<{ server: Counted }>({
  server: async ({ baseURL }, use) => {
    const counted: Counted = { url: "", asked: [], delay: 0, first: null, unknown: false };
    const proxy: Server = createServer((from, to) => {
      const picture = /\/frames\/([^/.]+\.(?:desk|phone))\.\d+\.[0-9a-f]{12}\.(avif|webp)$/.exec(from.url!);
      if (picture) counted.asked.push(`${picture[1]}.${picture[2]}`);
      const rewrite = counted.unknown && /(\/|\.js)$/.test(from.url!);
      const headers = rewrite ? { ...from.headers, "accept-encoding": "identity" } : from.headers;
      const held = picture && counted.asked.length === 1 ? counted.first : null;
      // Each request has a connection of its own. One that breaks, or that the
      // page has given up, ends there and not in the test that runs next.
      const send = () => to.destroyed || from.pipe(request(new URL(from.url!, baseURL), { method: from.method, headers, agent: false }, (answer) => {
        answer.on("error", () => to.destroy());
        if (!rewrite) {
          to.writeHead(answer.statusCode!, answer.headers);
          return answer.pipe(to);
        }
        const body: Buffer[] = [];
        answer.on("data", (part) => body.push(part)).on("end", () => {
          // A type it has never heard of, and a picture it cannot decode.
          const text = Buffer.concat(body).toString().replaceAll('type="image/avif"', 'type="image/unknown"').replaceAll("data:image/avif;base64,", "data:image/unknown;base64,AA");
          const { "content-length": _, ...rest } = answer.headers;
          to.writeHead(answer.statusCode!, rest);
          to.end(text);
        });
      }).on("error", () => to.destroy()));
      if (held) void held.then(send);
      else setTimeout(send, picture ? counted.delay : 0);
    });
    await new Promise<void>((done) => proxy.listen(0, "127.0.0.1", done));
    counted.url = `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`;
    await use(counted);
    proxy.closeAllConnections();
    proxy.close();
  },
});

const EVENTS = "/wires/events/", MODEL = "/wires/model-exchanges/";
const PHONE = { width: 390, height: 844 }, DESK = { width: 1280, height: 800 };
// At most 500 pixels tall the page has no stage: the script moves its picture.
const READING = { width: 900, height: 480 }, READING_NARROW = { width: 600, height: 400 };

const go = async (page: Page, address: string) => {
  await page.evaluate((a) => (document.querySelector("the-rig") as unknown as { navigator: { go(a: string): Promise<string> } }).navigator.go(a), address);
  await shown(page, address);
};
const stageIs = (page: Page, choice: string) => expect(page.locator("the-rig")).toHaveAttribute("data-stage", choice);
/** Everything asked for has arrived, and nothing more is about to be. */
const quiet = async (page: Page) => {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(700);
};
const pageLoaded = (page: Page) => expect.poll(() => page.locator("[data-frame] img[data-frame-img]").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);

for (const type of ["avif", "webp"] as const) for (const delay of [0, 350]) {
  test.describe(`${type}, each picture ${delay ? `${delay} ms late` : "at once"}`, () => {
    test.beforeEach(({ server }) => Object.assign(server, { delay, unknown: type === "webp" }));
    const events = `wire-events.desk.${type}`, model = `wire-model-exchanges.desk.${type}`;

    test("a page and its stage ask for one file", async ({ page, server }) => {
      await page.goto(server.url + EVENTS);
      await ready(page);
      await settledOn(page, "wire-events");
      await quiet(page);
      expect(server.asked).toEqual([events]);
    });

    test("moving between places asks for each picture once, in one format", async ({ page, server }) => {
      await page.goto(server.url + EVENTS);
      await ready(page);
      await settledOn(page, "wire-events");
      for (const [address, shot] of [["/levels/workbench/", "bench"], [MODEL, "wire-model-exchanges"], [EVENTS, "wire-events"]]) {
        await go(page, address);
        await settledOn(page, shot);
      }
      await quiet(page);
      // The stage also fetches the next stop of the climb ahead.
      expect(server.asked).toEqual(expect.arrayContaining([events, model, `bench.desk.${type}`]));
      expect(server.asked).toEqual([...new Set(server.asked)]);
      expect(server.asked.filter((picture) => !picture.endsWith(`.desk.${type}`))).toEqual([]);
    });

    test("without a stage, the picture the script swaps in is asked for once", async ({ page, server }) => {
      await page.setViewportSize(READING);
      await page.goto(server.url + EVENTS);
      await ready(page);
      await stageIs(page, "reading");
      await go(page, MODEL);
      await expect.poll(() => server.asked.at(-1)).toBe(model);
      await pageLoaded(page);
      await quiet(page);
      expect(server.asked).toEqual([events, model]);
    });

    test("a phone's width widened asks for one desk picture", async ({ page, server }) => {
      await page.setViewportSize(PHONE);
      await page.goto(server.url + EVENTS);
      await ready(page);
      await settledOn(page, "wire-events");
      await page.setViewportSize(DESK);
      await stageIs(page, "frames-desk");
      await settledOn(page, "wire-events");
      await quiet(page);
      expect(server.asked).toEqual(["wire-events.phone.webp", events]);
    });

    test("a phone's width, moved on and then widened, asks for the present place's desk picture only", async ({ page, server }) => {
      await page.setViewportSize(PHONE);
      await page.goto(server.url + EVENTS);
      await ready(page);
      await settledOn(page, "wire-events");
      await go(page, MODEL);
      await settledOn(page, "wire-model-exchanges");
      await page.setViewportSize(DESK);
      await stageIs(page, "frames-desk");
      await settledOn(page, "wire-model-exchanges");
      await quiet(page);
      expect(server.asked).toEqual(["wire-events.phone.webp", "wire-model-exchanges.phone.webp", model]);
    });

    for (const [name, from, first] of [["narrow", READING_NARROW, ["wire-events.phone.webp"]], ["wide", READING, []]] as const) {
      test(`a ${name} page without a stage, given one, asks for one desk picture`, async ({ page, server }) => {
        await page.setViewportSize(from);
        await page.goto(server.url + EVENTS);
        await ready(page);
        await stageIs(page, "reading");
        await pageLoaded(page);
        await page.setViewportSize(DESK);
        await stageIs(page, "frames-desk");
        await settledOn(page, "wire-events");
        await quiet(page);
        expect(server.asked).toEqual([...first, events]);
      });
    }

    test("a stage given up for the page's own picture shows the present place, once", async ({ page, server }) => {
      await page.goto(server.url + EVENTS);
      await ready(page);
      await settledOn(page, "wire-events");
      await go(page, MODEL);
      await settledOn(page, "wire-model-exchanges");
      await page.setViewportSize(READING);
      await stageIs(page, "reading");
      await expect.poll(() => page.locator("[data-frame] img[data-frame-img]").evaluate((i: HTMLImageElement) => i.currentSrc)).toContain("wire-model-exchanges.desk.");
      await pageLoaded(page);
      await quiet(page);
      expect(server.asked).toEqual([events, model]);
    });
  });
}

for (const type of ["avif", "webp"] as const) {
  test.describe(`${type}, a phone's first picture still arriving`, () => {
    let arrive = () => {};
    test.beforeEach(({ server }) => {
      server.unknown = type === "webp";
      server.first = new Promise((done) => { arrive = done; });
    });
    const opened = async (page: Page, url: string) => {
      await page.setViewportSize(PHONE);
      await page.goto(url + EVENTS, { waitUntil: "commit" });
      await ready(page);
    };

    test("moved on and then widened, only the present place's desk picture is asked for", async ({ page, server }) => {
      await opened(page, server.url);
      await go(page, MODEL);
      await settledOn(page, "wire-model-exchanges");
      await page.setViewportSize(DESK);
      await stageIs(page, "frames-desk");
      await settledOn(page, "wire-model-exchanges");
      arrive();
      await quiet(page);
      expect(server.asked).toEqual(["wire-events.phone.webp", "wire-model-exchanges.phone.webp", `wire-model-exchanges.desk.${type}`]);
      // Without a stage again, the page's own picture shows the present place.
      await page.setViewportSize(READING);
      await stageIs(page, "reading");
      await expect.poll(() => page.locator("[data-frame] img[data-frame-img]").evaluate((i: HTMLImageElement) => i.currentSrc)).toContain("wire-model-exchanges.desk.");
      await pageLoaded(page);
    });

    test("widened where it is, one desk picture is asked for", async ({ page, server }) => {
      await opened(page, server.url);
      await page.setViewportSize(DESK);
      await stageIs(page, "frames-desk");
      await settledOn(page, "wire-events");
      arrive();
      await quiet(page);
      expect(server.asked).toEqual(["wire-events.phone.webp", `wire-events.desk.${type}`]);
    });
  });

  test.describe(`${type}, script off`, () => {
    test.use({ javaScriptEnabled: false });
    test.beforeEach(({ server }) => { server.unknown = type === "webp"; });
    test("the page asks for one picture", async ({ page, server }) => {
      await page.goto(server.url + EVENTS);
      await quiet(page);
      expect(server.asked).toEqual([`wire-events.desk.${type}`]);
    });
  });
}

// Chromium can have its AVIF turned off, which is nearer to an older browser
// than a page rewritten for one. It also stops its cache answering for a
// picture, so a picture asked for twice is sent twice.
for (const [name, first] of [["opened late", DESK], ["opened at a phone's width and widened", PHONE]] as const)
  test(`with the browser's own AVIF turned off, a page ${name} asks for one desk picture`, async ({ page, server, browserName }) => {
    test.skip(browserName !== "chromium", "only the Chrome DevTools Protocol can turn AVIF off");
    await (await page.context().newCDPSession(page)).send("Emulation.setDisabledImageTypes", { imageTypes: ["avif"] });
    server.delay = 350;
    await page.setViewportSize(first);
    await page.goto(server.url + EVENTS);
    await ready(page);
    await settledOn(page, "wire-events");
    await page.setViewportSize(DESK);
    await stageIs(page, "frames-desk");
    await settledOn(page, "wire-events");
    await quiet(page);
    expect(server.asked.filter((picture) => picture.includes(".desk."))).toEqual(["wire-events.desk.webp"]);
  });
