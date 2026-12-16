import * as T from "three";
import { colors } from "../../proof/tokens.js";
import { divisions, radius } from "./span.js";

const up = new T.Vector3(0, 1, 0);

// A unit capsule per chord. The instance matrix stretches the axis between
// the sampled points. Keep the round caps round and limit the projected
// diameter in CSS pixels at each end, independently of the drawing buffer.
function jacket(color, hidden) {
  return new T.ShaderMaterial({
    uniforms: { color: { value: color }, height: { value: 0 }, radius: { value: radius } },
    vertexShader: `
      uniform float height, radius;
      varying float light;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        vec4 centre = frame * vec4(0., sign(position.y) * .5, 0., 1.);
        vec3 n = mat3(frame[0].xyz, normalize(frame[1].xyz), frame[2].xyz) * normal;
        float metres = max(.000001, -centre.z / (height * projectionMatrix[1][1]));
        float r = clamp(radius, 2. * metres, 10. * metres);
        gl_Position = projectionMatrix * (centre + vec4(r * n, 0.));
        light = .85 + .15 * dot(n, normalize(vec3(-.3, .7, .8)));
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float light;
      void main() {
        gl_FragColor = vec4(color * light, ${hidden ? "1. / 3." : "1."});
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: !hidden,
    depthFunc: hidden ? T.GreaterDepth : T.LessEqualDepth,
    // Count an overlap between caps once, even behind several bodies.
    stencilWrite: hidden,
    stencilFunc: T.NotEqualStencilFunc,
    stencilRef: 2,
    stencilZPass: T.ReplaceStencilOp,
  });
}

export function makeTrace(scene, color, route) {
  const size = route.cables.reduce((n, run) => n + run.length, 0);
  function batch(geometry, material, count, order) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  }
  const shape = new T.CapsuleGeometry(1, 1, 3, 12);
  const visible = batch(shape, jacket(color, false), size * (divisions + 2), 0);
  const buried = batch(shape, jacket(color, true), visible.count, -1);
  buried.instanceMatrix = visible.instanceMatrix;
  const sleeve = new T.CylinderGeometry(1, 1, 1, 12);
  const collars = batch(sleeve, new T.MeshBasicMaterial({ color: colors["rig-bone"] }), 2 * size, 0);
  const hardware = batch(sleeve, new T.MeshBasicMaterial({ color: colors["rig-brass"] }), 3 * size, 0);
  const axis = new T.Vector3(), pose = new T.Object3D();

  function put(mesh, a, b, width) {
    axis.subVectors(b, a);
    const length = axis.length();
    if (!length) return;
    pose.position.copy(a).lerp(b, 0.5);
    pose.quaternion.setFromUnitVectors(up, axis.normalize());
    pose.scale.set(width, length, width);
    pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++, pose.matrix);
  }

  return function draw(active, cables, resolve, height) {
    for (const mesh of [visible, buried, collars, hardware]) {
      mesh.visible = active;
      mesh.count = 0;
    }
    if (!active) return;
    for (const { points, pins, waypoints } of cables) {
      for (let i = 1; i < points.length; ++i) put(visible, points[i - 1], points[i], 1);
      for (const [i, wp] of waypoints.entries()) {
        const p = points[pins[i]];
        if (wp.foot) put(hardware, resolve({ ...wp, offset: wp.foot }), p, 0.065);
        // Each incoming lead has its own ferrule, aligned with the mouth.
        for (const next of [points[pins[i] - 1], points[pins[i] + 1]]) {
          if (!next) continue;
          const tip = next.clone().sub(p).setLength(0.22).add(p);
          put(hardware, p, tip, 0.135);
          put(collars, p.clone().lerp(tip, 0.65), tip, 0.15);
        }
      }
    }
    buried.count = visible.count;
    for (const mesh of [buried, visible]) mesh.material.uniforms.height.value = height;
    for (const mesh of [visible, collars, hardware]) mesh.instanceMatrix.needsUpdate = true;
  };
}
