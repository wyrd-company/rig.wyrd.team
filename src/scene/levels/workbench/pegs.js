import { racks } from "./racks.scene.js";

// The proof hangs these plates from opposite ends of the two rails. If two
// landmarks share an end, the second hangs one plate-width farther in.
const upperEnd = ["beholder", "deck-horn"];
const lowerEnd = ["boat", "seek-light"];
const pitch = 0.9;

export function landmarkPeg({ part, siblings, carrier }) {
  const edge = racks[carrier.part.slug].width / 2 - 0.75;
  const upper = upperEnd.includes(part.slug);
  const end = upper ? upperEnd : lowerEnd;
  const column = siblings.filter(p => end.includes(p.slug)).indexOf(part);
  const x = edge - column * pitch;
  return [upper ? -x : x, upper ? 3 : 1.52, 0.19];
}

export function toolColumn({ carrier, count, index }) {
  const edge = racks[carrier.part.slug].width / 2 - 0.75;
  const upperCount = Math.ceil(count / 2);
  const upper = index < upperCount;
  const tools = upper ? upperCount : count - upperCount;
  const column = upper ? index : index - upperCount;
  const end = upper ? upperEnd : lowerEnd;
  const occupied = end.filter(slug => {
    const landmark = carrier.primary(slug)?.part;
    return landmark?.on === carrier.part.slug || landmark?.also_on?.includes(carrier.part.slug);
  }).length;

  // Space the tools between the innermost occupied peg and the free end.
  const inset = Math.max(0, occupied - 1) * pitch;
  const left = upper ? -edge + inset : -edge;
  // Stagger the rightmost pair to leave the Skills socket a clear approach from above.
  const right = upper ? edge - (carrier.part.slug === "rack-workspace-commands" ? 0.6 : 0) : edge - inset;
  const gaps = tools - 1 + Number(occupied > 0);
  const position = column + Number(upper && occupied > 0);
  return { upper, x: gaps ? left + (right - left) * position / gaps : 0 };
}
