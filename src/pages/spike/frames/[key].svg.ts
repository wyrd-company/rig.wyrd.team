// The stand-in frames: one picture per Rig address, a flat dusk sky and
// ground with the place's name and an ink ring at each part the place
// shows. They stand where `frames` will put rendered pictures.
import type { APIRoute } from "astro";
import { loadRig, frameFor, climbAddresses } from "../../../rig/content.ts";
import { addressOf } from "../../../rig/routes.ts";
import { spotsFor } from "../../../rig/where-table.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

async function pictures() {
  const rig = await loadRig();
  const list: { key: string; name: string; parts: string[] }[] = [];
  const push = (address: string, name: string, parts: string[]) => list.push({ key: frameFor(address).key, name, parts });
  push(climbAddresses[0], "The Rig", []);
  for (const [slug, p] of Object.entries(rig.places))
    push(p.kind === "level" ? addressOf({ level: slug }) : addressOf({ landing: slug }), p.rig_name, p.callouts.map((c) => c.part));
  for (const [slug, p] of Object.entries(rig.parts))
    if (p.kind !== "landing") push(rig.partAddress(slug), p.name, [slug]);
  for (const [slug, w] of Object.entries(rig.wires))
    push(addressOf({ wire: slug }), w.name, w.steps.map((s) => s.at).filter((a) => a !== "visitor"));
  return list;
}

export async function getStaticPaths() {
  return (await pictures()).map((p) => ({ params: { key: p.key }, props: p }));
}

export const GET: APIRoute = ({ props }) => {
  const { key, name, parts } = props as { key: string; name: string; parts: string[] };
  const spots = spotsFor(key, parts);
  const rings = Object.entries(spots)
    .filter(([, [x]]) => x >= 0 && x <= 1)
    .map(([, [x, y]]) => `<circle cx="${x * 1600}" cy="${y * 900}" r="14" fill="none" stroke="#1c1a30" stroke-width="3"/>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
<rect width="1600" height="300" fill="#24456b"/><rect y="300" width="1600" height="200" fill="#7fa1a6"/>
<rect y="500" width="1600" height="120" fill="#f2bd8d"/><rect y="620" width="1600" height="280" fill="#daa377"/>
<path d="M560 640 L620 300 L980 300 L1040 640 Z" fill="#efe3c8" stroke="#1c1a30" stroke-width="3"/>
${rings}
<text x="64" y="840" font-family="monospace" font-size="44" letter-spacing="6" fill="#1c1a30">${esc(name.toUpperCase())}</text>
<text x="64" y="96" font-family="monospace" font-size="24" fill="#f6ecd4">STAND-IN FRAME · ${esc(key)}</text>
</svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml" } });
};
