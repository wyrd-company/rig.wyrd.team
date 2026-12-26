// The byte limits on a picture. The desk's and step 11's are explained in
// docs/technical-designs/the-scene.yml, `budgets`; the phone's in frames.yml.
export const LIMITS = { desk: 138_000, phone: 150_000, phoneSet: 3_500_000 };
// The pages that show the open container, everything in it lit, hold their own weight to 10 kB.
const allowed = { "container-step-11.desk.1920": 140_000 };
export const pictureLimit = (id) => allowed[id] ?? LIMITS[id.split(".")[1]];

const over = (id, bytes, limit) => (bytes > limit ? `${id}: ${bytes} > ${limit} bytes` : null);

// Each attempt encodes the original capture with the same pinned options, at
// one quality point less, until the picture fits or reaches the floor.
export async function encodeFrame(id, { quality: initialQuality, floor }, encode) {
  if (![initialQuality, floor].every(Number.isInteger) || floor < 1 || initialQuality < floor || initialQuality > 100)
    throw Error("Expected a configured quality between its floor and 100");
  const limit = pictureLimit(id);
  let quality = initialQuality;
  let picture = await encode(quality);
  const initialBytes = picture.length;
  while (picture.length > limit && quality > floor) picture = await encode(--quality);
  return { picture, quality, initialQuality, initialBytes, overage: over(id, picture.length, limit) };
}

// What a browser that cannot show the desk's format is given instead. Its
// quality never moves: one over the limit fails the render.
export async function encodeFallback(id, encode) {
  const picture = await encode();
  return { picture, overage: over(id, picture.length, pictureLimit(id)) };
}

export function checkPictureLimits(overBudget) {
  if (overBudget.length) throw Error("Picture limits exceeded\n" + overBudget.join("\n"));
}
