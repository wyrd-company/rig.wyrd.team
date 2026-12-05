// The Rig's data file, named by a hash of its contents, so a page and its
// data always come from one build.
import type { APIRoute } from "astro";
import { loadRig, rigData } from "../../rig/content.ts";

export async function getStaticPaths() {
  const data = await rigData(await loadRig());
  return [{ params: { data: data.file } }];
}

export const GET: APIRoute = async () => {
  const data = await rigData(await loadRig());
  return new Response(data.json, { headers: { "content-type": "application/json" } });
};
