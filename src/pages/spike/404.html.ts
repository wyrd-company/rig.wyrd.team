// The site's page for an address that does not exist, written as
// /spike/404.html, which a static host serves with a 404 status for a missing
// address under /spike/. (Astro writes a 404 page as 404.html only at the
// root; under the spike's prefix it would land at /spike/404/index.html.)
import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { addressOf } from "../../rig/routes.ts";

export const GET: APIRoute = async () => {
  const site = (await getEntry("interface", "site"))!.data;
  const ground = addressOf({ ground: true });
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${site.not_found!.title} — The Rig</title>
<style>html{background:#f6ecd4;color:#1c1a30;font:500 1rem/1.5 "Instrument Sans",system-ui,sans-serif}body{margin:0;padding:16px 56px}h1{font:800 2.4rem/1.05 Syne,system-ui,sans-serif}a{color:#1c1a30}:focus-visible{outline:2px solid #1c1a30;outline-offset:2px}</style>
</head>
<body>
<header><a href="${ground}">WYRD</a></header>
<main id="main" data-not-found>
<h1>${site.not_found!.title}</h1>
<p>${site.not_found!.sentence}</p>
<p><a href="${ground}">${site.not_found!.link_label}</a></p>
</main>
</body>
</html>
`;
  return new Response(html, { headers: { "content-type": "text/html" } });
};
