// A three-part fixture using the registry line's real carrier relationship.
import { Group, Vector3 } from "three";
import { defaultBodies } from "../../src/scene/defaults.js";
import { definitions } from "../../src/scene/registry.js";
import { box, C } from "../../src/proof/primitives.js";

export const registryLineFixture = definitions([api => {
  const slugs = ["registry-line", "new-cabin", "horizon-registry"];
  api.include(p => slugs.includes(p.slug));
  const camera = { eye: [0, 6, 28], target: [0, 6, 0], fov: 42, width: 23, focal: [0.5, 0.5] };
  api.defineView("line", { desk: camera, phone: camera });
  api.placePart("horizon-registry", ({ frame }) => frame.position.set(-7, 3, 0));
  api.placePart("new-cabin", ({ frame }) => frame.position.set(7, 3, 0));
  api.defineBody("new-cabin", {
    ...defaultBodies.structure,
    shadow: undefined,
    fittings: { ...defaultBodies.structure.fittings, feed: "roof-feed", roof: "roof-pin" },
    build({ frame, joint, onPose }) {
      const roof = new Group();
      frame.add(roof);
      box(roof, 3, 0.5, 2, C.teal, 0, 0, 0);
      joint("roof-feed", roof, new Vector3(-1, 0.3, 0));
      joint("roof-pin", roof, new Vector3(1, 0.3, 0));
      onPose(p => roof.position.y = 1 + 4 * p.cabin);
    },
  });
  api.defineBody("registry-line", {
    ...defaultBodies.structure,
    anchor: "feed",
    shadow: undefined,
    build({ frame, span }) {
      const light = { at: "horizon-registry", fitting: "line" };
      const feed = { at: "new-cabin", fitting: "feed" };
      const end = { at: "new-cabin", fitting: "roof" };
      span("feed", box(frame, 0.35, 0.35, 1, C.oxide, 0, 0, 0), light, feed);
      span("return", box(frame, 0.35, 0.35, 1, C.oxide, 0, 0, 0), feed, end);
    },
  });
}]);
