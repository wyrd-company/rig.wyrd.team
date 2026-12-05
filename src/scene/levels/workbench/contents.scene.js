import { installTools } from "./tools.js";
import { installLandmarks } from "./landmarks.js";

export default function install(api) {
  installTools(api);
  installLandmarks(api);
}
