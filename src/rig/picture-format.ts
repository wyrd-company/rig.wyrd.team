// Which of a desk picture's two files the frames stage shows: the AVIF, or the
// WebP beside it where the browser does not show AVIF. The page's own
// `picture` makes the same choice for itself, but names it (`currentSrc`) only
// once the picture begins to arrive, so the browser is asked directly.
import type { FrameSet } from "./frame-fit.ts";

/** A picture, its record and, on the desk, the WebP beside it. */
export type FrameFiles = [picture: string, record: string, fallback?: string];

// 1 pixel in the desk's own encoding. It asks the network nothing, and the
// page's own picture is already on its way.
const PIXEL = "data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAImlsb2MAAAAAREAAAQABAAAAAAD6AAEAAAAAAAAAFwAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAfbWRhdBIACgc4AAYQENBpMgoXAAAAQAB5TNgY";
let asked: Promise<boolean> | undefined;
function showsAvif() {
  if (!asked) {
    const img = new Image();
    img.src = PIXEL;
    asked = img.decode().then(() => true, () => false);
  }
  return asked;
}

export const pictureFile = async (set: FrameSet, [picture, , fallback]: FrameFiles): Promise<string> =>
  set === "phone" || !fallback || (await showsAvif()) ? picture : fallback;
