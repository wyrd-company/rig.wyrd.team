// The site's list of addresses, from the same list the manifest is: the
// climb, every part, every wire, the manifest and the notes.
import type { APIRoute } from "astro";
import { loadSite } from "../rig/site-pages.ts";
import { rigAddresses } from "../rig/shots.ts";
import { site } from "../rig/routes.ts";

const ORIGIN = "https://rig.wyrd.team";

export const GET: APIRoute = async () => {
  const rig = await loadSite();
  const wires = Object.fromEntries(Object.keys(rig.wires).map((w) => [w, []]));
  const addresses = [
    ...rigAddresses({ parts: rig.parts, wires }),
    ...rig.notes.map((n) => site.addressOf({ note: n.id })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((a) => `<url><loc>${ORIGIN}${a}</loc></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml" } });
};
