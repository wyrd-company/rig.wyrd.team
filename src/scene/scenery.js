import { Color, Sprite, SpriteMaterial } from "three";
import { haloTexture, sandstone } from "../proof/scenery.js";
import { C } from "../proof/primitives.js";
import { location } from "./fittings.js";

// The plain and translucent light have no picking IDs or cable fittings.
export function scenery(scene, model) {
  const stones = sandstone(), texture = haloTexture(), lights = [];
  scene.add(stones);
  // As painted faces do, a stone goes to 36% of its paint as it is shown. A
  // factor on the material would act in linear light, so mix its tones here.
  const tones = stones.geometry.attributes.color, dusk = tones.clone(), tone = new Color();
  let fallen = 0;
  function nightfall(night) {
    if (night === fallen) return;
    fallen = night;
    for (let i = 0; i < tones.count; i++) {
      tone.fromBufferAttribute(dusk, i);
      if (night) tone.convertLinearToSRGB().multiplyScalar(1 - 0.64 * night).convertSRGBToLinear();
      tones.setXYZ(i, tone.r, tone.g, tone.b);
    }
    tones.needsUpdate = true;
  }
  for (const [slug, instances] of model.instances) {
    const kind = instances[0].part.kind;
    const size = kind === "light" ? 18 : kind === "lantern" ? 1.6 :
      { xolotl: 2.8, beholder: 3, "skills-repository": 2.4 }[slug];
    if (!size) continue;
    for (const instance of instances) {
      const lamp = new Sprite(new SpriteMaterial({
        map: texture, color: C.win, transparent: true, opacity: kind === "light" ? 1 : 0.8,
        depthWrite: false, toneMapped: false,
      }));
      lamp.scale.setScalar(size);
      scene.add(lamp);
      lights.push({ lamp, instance });
    }
  }
  return {
    // `night` is from 0 to 1. `focus` lists the slugs and the slots that are
    // painted, or is null where the whole Rig is, and `names` is every slot's slug.
    pose(pose, night, focus, names) {
      stones.visible = pose.ground !== "blueprint";
      nightfall(night);
      for (const { lamp, instance } of lights) {
        // A body's machinery on the deck has a later slot than its plate on the
        // rack, and the lamp is in the machinery.
        const { slug } = instance.part;
        lamp.visible = !focus || focus.includes(slug) || focus.includes(names.lastIndexOf(slug));
        lamp.position.copy(location(instance, slug === "xolotl" ? "out" : undefined));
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
