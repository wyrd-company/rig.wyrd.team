// The container's joints that move of their own accord, each with a bound on
// its fastest point in metres for one step. The clearance sweep reads it, and
// motion.test.mjs holds every painted corner to it.
import { racks } from "./measures.js";
import { speeds } from "./sequence.js";

export function movers({ part: { slug } }) {
  if (slug === "new-cabin") return [
    ["side", speeds.side], ...["head", "edge"].flatMap(end => [0, 1].map(i => [`stay-${end}-${i}`, speeds.stay])),
  ];
  if (slug === "devcontainer-frame") return [["frame", speeds.frame]];
  if (racks.includes(slug)) return [["rack", speeds.rack(racks.indexOf(slug))]];
  if (slug === "wyrwood-roots") return [0, 1].map(i => ["root-" + i, speeds.root(i)]);
  return [];
}
