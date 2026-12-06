import { Sprite, SpriteMaterial } from "three";
import { haloTexture, sandstone } from "../proof/scenery.js";
import { C, WIRE } from "../proof/primitives.js";
import { location } from "./fittings.js";

// The plain and translucent light have no picking IDs or cable fittings.
export function scenery(scene, model) {
  const stones = sandstone(), texture = haloTexture(), lights = [];
  scene.add(stones);
  for (const [slug, instances] of model.instances) {
    const kind = instances[0].part.kind;
    const size = kind === "light" ? 18 : kind === "lantern" ? 1.6 :
      { xolotl: 2.8, beholder: 3, "skills-repository": 2.4 }[slug];
    if (!size) continue;
    const color = { "horizon-github": WIRE.events, "horizon-models": WIRE["model-exchanges"] }[slug] ?? C.win;
    for (const instance of instances) {
      const lamp = new Sprite(new SpriteMaterial({
        map: texture, color, transparent: true, opacity: kind === "light" ? 1 : 0.8,
        depthWrite: false, toneMapped: false,
      }));
      lamp.scale.setScalar(size);
      scene.add(lamp);
      lights.push({ lamp, instance });
    }
  }
  return {
    pose(pose) {
      stones.visible = pose.ground !== "blueprint";
      for (const { lamp, instance } of lights) {
        lamp.position.copy(location(instance, instance.part.slug === "xolotl" ? "out" : undefined));
      }
    },
    dispose() {
      for (const { lamp } of lights) {
        lamp.removeFromParent();
        lamp.material.dispose();
      }
      stones.removeFromParent();
      stones.dispose();
      stones.geometry.dispose();
      stones.material.dispose();
      texture.dispose();
    },
  };
}
