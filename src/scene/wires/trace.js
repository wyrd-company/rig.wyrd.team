import * as T from "three";
import { colors } from "../../proof/tokens.js";
import { divisions, radius } from "./span.js";

const up = new T.Vector3(0, 1, 0);

// A unit capsule per chord. The instance matrix stretches the axis between
// the sampled points. Keep the round caps round and limit the projected
// diameter at each end in frame pixels for stills and CSS pixels for live views.
function jacket(color, hidden, height, minimum) {
  return new T.ShaderMaterial({
    uniforms: {
      color: { value: color }, height, minimum, radius: { value: radius },
      backdrop: { value: null }, useBackdrop: { value: false },
    },
    vertexShader: `
      uniform float height, minimum, radius;
      varying float light;
      void main() {
        mat4 frame = modelViewMatrix * instanceMatrix;
        vec4 centre = frame * vec4(0., sign(position.y) * .5, 0., 1.);
        vec3 n = mat3(frame[0].xyz, normalize(frame[1].xyz), frame[2].xyz) * normal;
        float metres = max(.000001, -centre.z / (height * projectionMatrix[1][1]));
        float r = clamp(radius, minimum * metres, 10. * metres);
        gl_Position = projectionMatrix * (centre + vec4(r * n, 0.));
        light = .85 + .15 * dot(n, normalize(vec3(-.3, .7, .8)));
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform bool useBackdrop;
      uniform sampler2D backdrop;
      varying float light;
      void main() {
        gl_FragColor = vec4(color * light, ${hidden ? "0.5" : "1."});
        #include <colorspace_fragment>
        if (useBackdrop) {
          vec3 base = texelFetch(backdrop, ivec2(gl_FragCoord.xy), 0).rgb;
          gl_FragColor = vec4(mix(base, gl_FragColor.rgb, gl_FragColor.a), 1.);
        }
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
  let framePixels = false;
  const scaleHeight = { value: 0 }, minimum = { value: 2 };
  const visible = batch(shape, jacket(color, false, scaleHeight, minimum), size * (divisions + 2), 0);
  const buried = batch(shape, jacket(color, true, scaleHeight, minimum), visible.count, -1);
  buried.instanceMatrix = visible.instanceMatrix;
  // Without stencil, blend each fragment with the same pre-cable colour.
  // A second cap overwrites the first blend instead of adding another one.
  const { backdrop, useBackdrop } = buried.material.uniforms;
  buried.onBeforeRender = renderer => {
    const gl = renderer.getContext();
    if (framePixels) scaleHeight.value = gl.drawingBufferHeight;
    useBackdrop.value = !gl.getContextAttributes().stencil;
    if (!useBackdrop.value) return;
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    const image = backdrop.value?.image;
    if (!image || image.width !== width || image.height !== height) {
      backdrop.value?.dispose();
      backdrop.value = new T.FramebufferTexture(width, height);
    }
    renderer.copyFramebufferToTexture(backdrop.value);
  };
  buried.material.addEventListener("dispose", () => backdrop.value?.dispose());
  const sleeve = new T.CylinderGeometry(1, 1, 1, 12);
  const collars = batch(sleeve, new T.MeshBasicMaterial({ color: colors["rig-bone"] }), 2 * size, 0);
  const rings = batch(sleeve, new T.MeshBasicMaterial({ color: colors["rig-brass"] }), 2 * size, 0);
  const arms = batch(sleeve, new T.MeshBasicMaterial({ color: colors["blueprint-line"] }), size, 0);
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

  return function draw(active, cables, resolve, height, still = false) {
    for (const mesh of [visible, buried, collars, rings, arms]) {
      mesh.visible = active;
      mesh.count = 0;
    }
    if (!active) return;
    for (const { points, pins, waypoints } of cables) {
      for (let i = 1; i < points.length; ++i) put(visible, points[i - 1], points[i], 1);
      for (const [i, wp] of waypoints.entries()) {
        const p = points[pins[i]];
        if (wp.foot) put(arms, resolve({ ...wp, offset: wp.foot }), p, 0.065);
        // Each incoming lead has its own ferrule, aligned with the mouth.
        for (const next of [points[pins[i] - 1], points[pins[i] + 1]]) {
          if (!next) continue;
          const tip = next.clone().sub(p).setLength(0.22).add(p);
          put(rings, p, tip, 0.135);
          put(collars, p.clone().lerp(tip, 0.65), tip, 0.15);
        }
      }
    }
    buried.count = visible.count;
    framePixels = still;
    minimum.value = still ? 5 : 2;
    scaleHeight.value = height;
    for (const mesh of [visible, collars, rings, arms]) mesh.instanceMatrix.needsUpdate = true;
  };
}
