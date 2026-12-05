// The Rig's data file, named by a hash of its contents, so a page and its
// data always come from one build.
import type { APIRoute } from "astro";
import { loadSite, siteData } from "../rig/site-pages.ts";

export async function getStaticPaths() {
  const data = await siteData(await loadSite());
  return [{ params: { data: data.file } }];
}

export const GET: APIRoute = async () => {
  const data = await siteData(await loadSite());
  return new Response(data.json, { headers: { "content-type": "application/json" } });
};
