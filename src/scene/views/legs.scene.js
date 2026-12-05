import { places } from "../../proof/places.js";
import { phoneCameras } from "../../proof/shots.js";

export default function install({ defineView }) {
  for (const name of ["legs", "leg02", "events"]) {
    const { eye, target, fov, width, cx = 0.54, cy = 0.45 } = places[name];
    const [phoneEye, phoneTarget, phoneFov] = phoneCameras[name] ?? [
      eye,
      target,
      fov,
    ];
    defineView(name, {
      desk: { eye, target, fov, width, focal: [cx, cy] },
      phone: {
        eye: phoneEye,
        target: phoneTarget,
        fov: phoneFov,
        width: phoneCameras[name] ? 0 : width,
        focal: [0.5, 0.5],
      },
    });
  }
}
