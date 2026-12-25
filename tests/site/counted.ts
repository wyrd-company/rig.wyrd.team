// Counts what a page asks for where every engine asks for it: at the server. A
// browser's own report of a request says nothing certain about its cache.
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { test as base } from "./helpers.ts";

/** Stands before the suite's server, for one test. */
export type Counted = {
  /** Its address, to open pages at. */
  url: string;
  /** What has been asked for, each as often as it was. */
  asked: string[];
  /** The shots of the pictures of a set among it. */
  pictures(set: string): string[];
};

export const test = base.extend<{ counted: Counted }>({
  counted: async ({ baseURL }, use) => {
    const asked: string[] = [];
    const server = createServer((req, res) => {
      asked.push(req.url!);
      const passed = request(new URL(req.url!, baseURL), { method: req.method, headers: req.headers }, (answer) => {
        res.writeHead(answer.statusCode!, answer.headers);
        answer.pipe(res);
      });
      passed.on("error", () => res.destroy());
      req.pipe(passed);
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    await use({
      url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      asked,
      pictures: (set) => asked.flatMap((path) => new RegExp(`^/frames/([^.]+)\\.${set}\\..*\\.webp$`).exec(path)?.[1] ?? []),
    });
    server.closeAllConnections();
    server.close();
  },
});
