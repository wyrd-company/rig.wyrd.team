// Each attempt encodes the original capture with the same pinned options.
export function encodeFrame(id, limit, webpOptions, encode) {
  const options = [...webpOptions];
  const flag = options.indexOf("-q");
  const initialQuality = Number(options[flag + 1]);
  if (flag < 0 || !Number.isInteger(initialQuality) || initialQuality < 74 || initialQuality > 100)
    throw Error("Expected a configured WebP quality between 74 and 100");

  let quality = initialQuality;
  let webp = encode(options);
  const initialBytes = webp.length;
  while (webp.length > limit && quality > 74) {
    quality -= 1;
    options[flag + 1] = String(quality);
    webp = encode(options);
  }
  const overage = webp.length > limit ? `${id}: ${webp.length} > ${limit} bytes` : null;
  return { webp, quality, initialQuality, initialBytes, overage };
}

export function checkPictureLimits(overBudget) {
  if (overBudget.length) throw Error("Picture limits exceeded\n" + overBudget.join("\n"));
}
