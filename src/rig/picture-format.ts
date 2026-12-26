// Which of a desk picture's two files this browser shows: the AVIF, or the
// smaller WebP beside it. The page's own `picture` has already made that
// choice by the time any script runs, so the script reads it there. That adds
// no wait before the first picture, and the stage asks for the very file the
// page is loading.
import type { FrameSet } from "./frame-fit.ts";

/** A picture, its record and, on the desk, the WebP beside it. */
export type FrameFiles = [picture: string, record: string, fallback?: string];

let avif: boolean | undefined;
let asked = false;

// A page opened at a phone's width chose among phone pictures, which says
// nothing about AVIF. This one, 1 pixel in the desk's own encoding, is asked
// in the background in case the window widens. Nothing waits for it.
const PIXEL = "data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAImlsb2MAAAAAREAAAQABAAAAAAD6AAEAAAAAAAAAFwAAACNpaW5mAAAAAAABAAAAFWluZmUCAAAAAAEAAGF2MDEAAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAfbWRhdBIACgc4AAYQENBpMgoXAAAAQAB5TNgY";
function ask() {
  if (asked) return;
  asked = true;
  const img = new Image();
  img.src = PIXEL;
  img.decode().then(() => (avif ??= true), () => (avif ??= false));
}

export function pictureFile(set: FrameSet, [picture, , fallback]: FrameFiles): string {
  if (set === "phone" || !fallback) {
    ask();
    return picture;
  }
  const chosen = document.querySelector<HTMLImageElement>("[data-frame] img[data-frame-img]")?.currentSrc ?? "";
  if (/\.desk\.\d+\./.test(chosen)) avif = chosen.endsWith(".avif");
  return avif === false ? fallback : picture;
}
