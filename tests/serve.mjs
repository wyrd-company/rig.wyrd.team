#!/usr/bin/env node
// Serves a built site the way the intended host, Cloudflare Pages, serves
// one: `/a/` is `/a/index.html`, `/a` redirects to `/a/` when that page
// exists, and a missing address gets the nearest `404.html` above it, with a
// 404 status. Pages are revalidated; hashed assets are immutable. Text is
// sent compressed, as the host sends it: Brotli where the browser accepts
// it, else gzip. Pictures are sent as they are.
//
//   node tests/serve.mjs [dir] [port]

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, resolve, dirname } from "node:path";
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dir = resolve(process.argv[2] ?? join(here, "../node_modules/.navspike/dist"));
const port = Number(process.argv[3] ?? 4391);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".ico": "image/x-icon",
};

const isFile = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

async function resolveRequest(pathname) {
  const path = join(dir, decodeURIComponent(pathname));
  if (!path.startsWith(dir)) return { status: 400 };
  if (pathname.endsWith("/") && (await isFile(join(path, "index.html"))))
    return { status: 200, file: join(path, "index.html") };
  if (!pathname.endsWith("/") && (await isFile(path))) return { status: 200, file: path };
  if (!pathname.endsWith("/") && !extname(pathname) && (await isFile(join(path, "index.html"))))
    return { status: 308, location: `${pathname}/` };
  // The nearest 404.html, walking up.
  let at = pathname.endsWith("/") ? pathname : pathname.slice(0, pathname.lastIndexOf("/") + 1);
  for (;;) {
    const candidate = join(dir, at, "404.html");
    if (await isFile(candidate)) return { status: 404, file: candidate };
    if (at === "/") return { status: 404 };
    at = at.slice(0, at.slice(0, -1).lastIndexOf("/") + 1);
  }
}

// Brotli at quality 5 and gzip at level 6: near what a host compresses on
// the fly. Each file is compressed once.
const packed = new Map();
function compressed(file, how, body) {
  const key = `${how}:${file}`;
  if (!packed.has(key))
    packed.set(key, how === "br"
      ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
      : gzipSync(body, { level: 6 }));
  return packed.get(key);
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const found = await resolveRequest(url.pathname);
  if (found.location) {
    res.writeHead(found.status, { location: found.location + url.search });
    return res.end();
  }
  if (!found.file) {
    res.writeHead(found.status, { "content-type": "text/plain" });
    return res.end("Not found");
  }
  let body = await readFile(found.file);
  const immutable = url.pathname.startsWith("/_astro/") || url.pathname.startsWith("/frames/") || /\/rig\.[0-9a-f]+\.json$/.test(url.pathname);
  const type = TYPES[extname(found.file)] ?? "application/octet-stream";
  const headers = {
    "content-type": type,
    "cache-control": immutable ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
    vary: "accept-encoding",
  };
  const accepts = String(req.headers["accept-encoding"] ?? "");
  if (/^(text\/|application\/json|image\/svg)/.test(type) && body.length > 0) {
    if (/\bbr\b/.test(accepts)) {
      body = compressed(found.file, "br", body);
      headers["content-encoding"] = "br";
    } else if (/\bgzip\b/.test(accepts)) {
      body = compressed(found.file, "gzip", body);
      headers["content-encoding"] = "gzip";
    }
  }
  headers["content-length"] = body.length;
  res.writeHead(found.status, headers);
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(port, "127.0.0.1", () => console.log(`serving ${dir} at http://127.0.0.1:${port}/`));
