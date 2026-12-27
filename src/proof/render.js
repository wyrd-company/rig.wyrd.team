import * as T from "three";
import { strokeVertex, strokeFragment } from "./edges.js";
import { colors } from "./tokens.js";

export const rgb = (key) => new T.Color(colors[key]).convertLinearToSRGB();
const u = (value) => ({ value });
const meshVertex = `
precision highp float;
in vec3 position, normal, paint; in vec2 uv; in vec4 part; in float owner;
uniform sampler2D selectedBodies; flat out vec2 selected;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform bool shadow;
out vec3 tone, face; out vec2 label; flat out vec4 id;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 selected=texelFetch(selectedBodies,ivec2(int(owner),0),0).rg;
 face=mat3(modelMatrix)*normal; tone=paint; label=uv; id=part;
 if(shadow){w.x-=w.y*2.45; w.z-=w.y*.62; w.y=.012;}
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const meshFragment = `
precision highp float;
in vec3 tone,face; flat in vec2 selected; in vec2 label; flat in vec4 id;
uniform sampler2D lettering;
uniform float weights[10], blueprint, night; uniform bool shadow;
uniform vec3 ghost, navy, windowBlue, shadowTint, shadeSky;
layout(location=0) out vec4 color;
#ifndef CONTOUR_INK
layout(location=1) out vec4 surface;
#endif
void main(){
 if(shadow){
  #ifdef CAST_STRENGTH
  color=vec4(selected.g,0.,0.,1.);
  #else
  color=vec4(shadowTint,1.);
  #endif
  #ifndef CONTOUR_INK
  surface=vec4(.5,.5,1.,0.);
  #endif
  return;
 }
 vec3 n=normalize(face);float sun=dot(n,normalize(vec3(.92,.51,.33)));
 vec3 p=label.x<0.?tone:texture(lettering,label).rgb;
 float k=sun>.54?1.:(sun>-.10?.70:.41);
 vec3 paint=mix(p*k,shadeSky,.09*(1.-k));
 paint=mix(paint,p,id.w); paint*=mix(1.,mix(.36,1.,id.w),night);
 #ifdef CARRIER_PAINT
 color=vec4(paint,.25);
 #else
 float keep=max(weights[0],max(weights[int(id.x)],max(id.y>0.?weights[int(id.y)]:0.,id.z*weights[9])));
 keep=max(keep,selected.r);
 vec3 drawing=mix(ghost,mix(navy,windowBlue,id.w),blueprint);
 color=vec4(mix(drawing,paint,keep),1.);
 #ifndef CONTOUR_INK
 float line=mix(mix(.42,1.,blueprint),1.,keep)*(1.-id.w);
 surface=vec4(n*.5+.5,line);
 #endif
 #endif
}`;

const quadVertex = `precision highp float; in vec3 position; out vec2 st;
void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const quadFragment = `
precision highp float; in vec2 st;out vec4 finalColor;
uniform sampler2D castStrength;
uniform vec3 shadowTint;
uniform sampler2D albedo, normals, depths; uniform vec2 pixel;uniform float blueprint,farPlane;
uniform mat4 eyeToWorld, invProj;uniform vec3 eye,ink,blueLine,ground,haze,top,mid,low,horizon,blueGround,navy;
float distAt(vec2 uv){float d=texture(depths,uv).r;return .5*farPlane/(farPlane-d*(farPlane-.5));}
float under(float top,float alt){return 1.-smoothstep(top-.001,top+.002,alt);}
vec3 atmosphere(){
 vec4 p=invProj*vec4(st*2.-1.,1.,1.);
 vec3 dir=normalize(mat3(eyeToWorld)*p.xyz); float alt=dir.y, az=atan(dir.x,dir.z);
 vec3 sky=mix(horizon,low,smoothstep(.006,.095,alt));
 sky=mix(sky,mid,smoothstep(.06,.24,alt));sky=mix(sky,top,smoothstep(.21,.54,alt));
 // A mesa's upright edge is where its level steps. One of them is where the
 // bearing comes round behind the scene, and there the roll changes sign as
 // well. Blend the two sides over the one pixel the edge falls in.
 float level=2.+1.3*sin(az*12.)+.7*sin(az*27.), side=floor(level), stepAt=floor(level+.5);
 float share=max(.5-abs(level-stepAt)/max(length(vec2(dFdx(level),dFdy(level))),1e-6),0.);
 float roll=.013*sin(az*9.5), seam=length(vec2(dFdx(dir.x),dFdy(dir.x)));
 float acrossRoll=dir.z<0.&&abs(dir.x)<seam?-roll:roll;
 float here=under(.014*side+roll-eye.y*.00068,alt);
 float across=under(.014*(2.*stepAt-1.-side)+acrossRoll-eye.y*.00068,alt);
 sky=mix(sky,mix(ground,haze,.49),mix(here,across,share));
 float ridge=.012*sin(az*12.)+.01*cos(az*19.)-eye.y*.0015;
 sky=mix(sky,mix(ground,haze,.32),1.-smoothstep(ridge,ridge+.002,alt));
 if(alt<-.0001){
  float d=-eye.y/dir.y; vec2 g=eye.xz+dir.xz*d;
  float band=sin(g.y*.112+sin(g.x*.028)*1.9)+.40*sin(g.y*.32+g.x*.055);
  float streak=smoothstep(1.15,1.30,band);
  vec3 sand=mix(ground,low,.30*streak);
  sand=mix(sand,haze,smoothstep(70.,1100.,d)*.87);
  sky=mix(sky,sand,1.-smoothstep(800.,1500.,d));
 }
 return mix(sky,mix(blueGround,navy,smoothstep(-.24,.15,alt)),blueprint);
}
void main(){
 #ifdef CONTOUR_INK
 #ifdef CAST_STRENGTH
 float amount=blueprint>=.99?0.:texelFetch(castStrength,ivec2(gl_FragCoord.xy),0).r;
 finalColor=vec4(mix(atmosphere(),shadowTint,amount),1.);
 #else
 finalColor=vec4(atmosphere(),1.);
 #endif
 #else
 float d=distAt(st);vec4 code=texture(normals,st);vec3 color=texture(depths,st).r>=1.?atmosphere():texture(albedo,st).rgb;
 vec2 o=1.0*pixel;vec2 dx=vec2(o.x,0.),dy=vec2(0.,o.y);
 vec4 a=texture(normals,st+dx),b=texture(normals,st-dx),c=texture(normals,st+dy),e=texture(normals,st-dy);
 float wd=1./d;
 float de=(abs(1./distAt(st+dx)+1./distAt(st-dx)-2.*wd)+abs(1./distAt(st+dy)+1./distAt(st-dy)-2.*wd))/wd;
 float ne=max(distance(a.rgb,b.rgb),distance(c.rgb,e.rgb));
 float strength=max(code.a,.63*max(max(a.a,b.a),max(c.a,e.a)));
 float edge=max(smoothstep(.009,.047,de),smoothstep(.33,.73,ne));
 color=mix(color,mix(ink,blueLine,blueprint),edge*strength*(1.-smoothstep(260.,900.,d)));
 finalColor=vec4(color,1.);gl_FragDepth=texture(depths,st).r;
 #endif
}`;
export function makeRenderer(canvas, batches, renderer, contourInk, { hairlineContext = false } = {}) {
  const scene = new T.Scene(),
    pass = new T.Scene();
  const cam = new T.PerspectiveCamera(32, 1, 0.5, 2400),
    screen = new T.Camera();
  const defines = contourInk ? { CONTOUR_INK: 1 } : {};
  const target = contourInk
    ? null
    : new T.WebGLRenderTarget(1, 1, {
        count: 2,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      });
  if (target) target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const weights = new Float32Array(10);
  weights[0] = 1;
  const bodyMask = new Uint8Array(batches.index.names.length);
  // Red is paint selection. Green is the current shadow strength, which
  // can still be between stops while the inspection camera is flying.
  const selection = new Uint8Array(2 * bodyMask.length);
  const selectedBodies = new T.DataTexture(
    selection,
    bodyMask.length,
    1,
    T.RGFormat,
  );
  selectedBodies.needsUpdate = true;
  const previous = new Uint8Array(bodyMask.length);
  let selectedKey = "", lastProgress = 1;
  // Each of these goes from its colour at dusk to its colour at night. They are
  // mixed once a frame, before the passes that draw with them.
  const falling = [];
  const nightfall = (dusk, night) => {
    const value = dusk.clone();
    falling.push({ value, dusk, night });
    return u(value);
  };
  const uniforms = {
    selectedBodies: u(selectedBodies),
    weights: u(weights),
    blueprint: u(0),
    night: u(0),
    shadow: u(false),
    lettering: u(batches.texture),
    ghost: nightfall(rgb("focus-line-drawing"), rgb("focus-line-drawing-night")),
    navy: u(rgb("blueprint-fill")),
    windowBlue: u(rgb("blueprint-window")),
    shadeSky: u(rgb("sky-night-low")),
    shadowTint: nightfall(
      rgb("rig-wood").lerp(rgb("sky-dusk-ground"), 0.57), rgb("sky-night-shadow"),
    ),
  };
  const paint = {
    uniforms,
    defines,
    vertexShader: meshVertex,
    fragmentShader: meshFragment,
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
  };
  const mat = new T.RawShaderMaterial(paint);
  for (const m of batches.objects) {
    m.material = mat;
    scene.add(m);
  }
  const gl = renderer.getContext();
  // Project each caster once. MAX resolves overlap before the sky pass
  // mixes the winning strength with the actual sand at that sample.
  const cast = hairlineContext && contourInk ? new T.WebGLRenderTarget(1, 1, {
    format: T.RedFormat,
    depthBuffer: false,
    samples: gl.getParameter(gl.SAMPLES),
  }) : null;
  const shadowMaterial = cast ? new T.RawShaderMaterial({
    ...paint,
    defines: { ...defines, CAST_STRENGTH: 1 },
    blending: T.CustomBlending,
    blendEquation: T.MaxEquation,
    depthTest: false,
    depthWrite: false,
  }) : null;
  const quadUniforms = {
    castStrength: u(cast?.texture ?? null),
    shadowTint: uniforms.shadowTint,
    albedo: u(target?.textures[0] ?? null),
    normals: u(target?.textures[1] ?? null),
    depths: u(target?.depthTexture ?? null),
    pixel: u(new T.Vector2()),
    eye: u(cam.position),
    eyeToWorld: u(cam.matrixWorld),
    invProj: u(cam.projectionMatrixInverse),
    farPlane: u(cam.far),
    blueprint: uniforms.blueprint,
  };
  for (const [name, token] of Object.entries({
    ink: "primary",
    blueLine: "blueprint-line",
    blueGround: "blueprint-ground",
    navy: "blueprint-surface",
  }))
    quadUniforms[name] = u(rgb(token));
  for (const name of ["ground", "haze", "top", "mid", "low", "horizon"])
    quadUniforms[name] = nightfall(rgb("sky-dusk-" + name), rgb("sky-night-" + name));
  const shader = new T.RawShaderMaterial({
    uniforms: quadUniforms,
    defines: cast ? { ...defines, CAST_STRENGTH: 1 } : defines,
    vertexShader: quadVertex,
    fragmentShader: quadFragment,
    glslVersion: T.GLSL3,
    depthTest: !contourInk,
    depthWrite: !contourInk,
    depthFunc: T.AlwaysDepth,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  pass.add(quad);
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  const gpu = gl.getExtension("WEBGL_debug_renderer_info");
  const lines = new T.Scene();
  const strokeUniforms = {
    ...uniforms,
    ink: quadUniforms.ink,
    blueLine: quadUniforms.blueLine,
    viewport: u(new T.Vector2()),
    density: u(1),
  };
  const strokeMaterialOptions = {
    uniforms: strokeUniforms,
    defines: hairlineContext ? { HAIRLINE_CONTEXT: 1 } : {},
    vertexShader: strokeVertex,
    fragmentShader: strokeFragment,
    glslVersion: T.GLSL3,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  };
  const strokeMaterial = contourInk ? new T.RawShaderMaterial(strokeMaterialOptions) : null;
  for (const stroke of batches.strokes) {
    stroke.material = strokeMaterial;
    lines.add(stroke);
  }
  // A context face marks the visible samples in stencil without covering
  // what was painted behind it. One wash over that mask gives a stack of
  // overlapping slings exactly the same tint as one sling.
  // WebGL may grant the canvas a drawing buffer without the requested stencil.
  const granted = gl.getContextAttributes();
  const canWash = hairlineContext && contourInk && granted?.stencil && granted.alpha;
  // Preserve the subject in bit 2. Bits 0–1 record the closest context
  // face. A carrier crossing the subject therefore reads 6 instead of 2.
  const subject = 4;
  const faceMask = ref => canWash ? new T.RawShaderMaterial({
    ...paint,
    colorWrite: false,
    stencilWrite: true,
    stencilWriteMask: 3,
    stencilRef: ref,
    stencilZPass: T.ReplaceStencilOp,
  }) : null;
  const mask = faceMask(1), carrierMask = faceMask(2);
  // The canvas's alpha holds what is left of the picture under the subject's
  // ink, from the time that ink is drawn until it is printed. So what tints or
  // paints the canvas in between leaves alpha as it is.
  const keepAlpha = {
    blending: T.CustomBlending,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  };
  // Replay only the carrier at the winning depth. Consume its mark so
  // even coincident triangles blend just once. Mark 6 stays for the wash.
  const carrierPaint = canWash ? new T.RawShaderMaterial({
    ...paint,
    defines: { ...defines, CARRIER_PAINT: 1 },
    transparent: true,
    ...keepAlpha,
    forceSinglePass: true,
    depthFunc: T.EqualDepth,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 2,
    stencilFuncMask: 7,
    stencilFunc: T.EqualStencilFunc,
    stencilZPass: T.ZeroStencilOp,
  }) : null;
  // Focused paint uses LEQUAL, so the last face submitted wins a tie.
  // The first replay to consume the mark must be that same face. Record
  // the actual batch order after culling, and reverse triangles within
  // each assembled batch without changing their winding or vertex data.
  const replay = new T.Scene(), copies = new Map();
  if (canWash) carrierMask.onBeforeRender = (_renderer, _scene, _camera, geometry, mesh) => {
    let copy = copies.get(mesh);
    if (!copy) {
      const reversed = new T.BufferGeometry();
      reversed.attributes = geometry.attributes;
      reversed.boundingSphere = geometry.boundingSphere;
      const index = geometry.index.clone();
      for (let i = 0; i < index.count; i += 3) {
        const j = index.count - i - 3;
        index.array[i] = geometry.index.array[j];
        index.array[i + 1] = geometry.index.array[j + 1];
        index.array[i + 2] = geometry.index.array[j + 2];
      }
      reversed.setIndex(index);
      copy = new T.Mesh(reversed, carrierPaint);
      copy.matrixAutoUpdate = copy.frustumCulled = false;
      copies.set(mesh, copy);
    }
    copy.matrix.copy(mesh.matrixWorld);
    copy.matrixWorldNeedsUpdate = true;
    copy.renderOrder = -replay.children.length;
    replay.add(copy);
  };
  const tint = (ref, bits) => canWash ? new T.MeshBasicMaterial({
    opacity: 0.08,
    transparent: true,
    ...keepAlpha,
    depthTest: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: ref,
    stencilFuncMask: bits,
    stencilFunc: T.EqualStencilFunc,
  }) : null;
  const wash = tint(1, 3), crossingWash = tint(6, 7);
  const washColor = nightfall(rgb("focus-wash"), rgb("focus-wash-night")).value;
  const carrierInk = canWash ? new T.RawShaderMaterial({
    ...strokeMaterialOptions,
    defines: { CARRIER: 1 },
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilFuncMask: subject,
  }) : null;
  const crossingInk = canWash ? new T.RawShaderMaterial({
    ...strokeMaterialOptions,
    stencilWrite: true,
    stencilFunc: T.EqualStencilFunc,
    stencilFuncMask: subject,
    stencilRef: subject,
  }) : null;
  // The subject's ink is tested against the depth of focused bodies alone, before
  // the context writes its own, so that what is pale does not hide it. Drawn
  // into the colour there it would take the tint of a pale thing behind it. So
  // only what it covers is kept, and one pass prints it once the tint is on.
  const subjectInk = canWash ? new T.RawShaderMaterial({
    ...strokeMaterialOptions,
    blending: T.CustomBlending,
    blendSrc: T.ZeroFactor,
    blendDst: T.OneFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
  }) : null;
  const print = canWash ? new T.MeshBasicMaterial({
    color: rgb("primary").convertSRGBToLinear(),
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneMinusDstAlphaFactor,
    blendDst: T.DstAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.ZeroFactor,
  }) : null;
  const contextInk = [strokeMaterial, carrierInk, crossingInk];
  let contextBodies = batches.objects, carriers = new Set();
  const frustum = new T.Frustum(),
    view = new T.Matrix4();
  let buffer, dpr = 1,
    width = 0,
    height = 0;
  return {
    cam,
    scene,
    weights,
    focusParts(parts, supports = [], progress = 1) {
      const key = (parts || []).join("|") + ":" + supports.join("|") + ":" + (cast && weights[0]);
      if (key === selectedKey && progress === lastProgress) return;
      const first = !selectedKey;
      if (key !== selectedKey) {
        for (let i = 0; i < previous.length; i++) previous[i] = selection[2 * i + 1];
        selectedKey = key;
        for (let i = 0; i < bodyMask.length; i++)
          bodyMask[i] = parts?.some(
            (k) => batches.index.contains(k, i) || batches.index.names[i] === k,
          )
            ? 255
            : 0;
        carriers = new Set(supports.filter(id => !bodyMask[id]));
        // Each assembled batch has a single owner, including mounted copies.
        if (canWash)
          contextBodies = batches.objects.filter(
            mesh => !bodyMask[mesh.geometry.attributes.owner.getX(0)],
          );
      }
      for (let i = 0; i < bodyMask.length; i++) {
        const strength = weights[0] || bodyMask[i] ? 255 : carriers.has(i) ? 128 : 64;
        if (first) previous[i] = strength;
        selection[2 * i] = bodyMask[i];
        selection[2 * i + 1] = Math.round(previous[i] + (strength - previous[i]) * progress);
      }
      lastProgress = progress;
      selectedBodies.needsUpdate = true;
    },
    gpu: gpu
      ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER),
    samples: gl.getParameter(gl.SAMPLES),
    resize(w, h, quality, cap, maxDpr = Infinity) {
      width = w;
      height = h;
      dpr = quality
        ? 2
        : Math.min(window.devicePixelRatio, contourInk ? maxDpr : 1.5);
      const windowDpr = dpr;
      if (cap) dpr = Math.min(dpr, Math.sqrt((cap * 1e6) / (w * h)));
      renderer.setDrawingBufferSize(w, h, dpr);
      target?.setSize(canvas.width, canvas.height);
      cast?.setSize(canvas.width, canvas.height);
      strokeUniforms.viewport.value.set(canvas.width, canvas.height);
      strokeUniforms.density.value = canvas.height / h;
      quadUniforms.pixel.value.set(0.75 / w, 0.75 / h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      buffer = {
        width: gl.drawingBufferWidth,
        height: gl.drawingBufferHeight,
        deviceDpr: window.devicePixelRatio,
        capped: dpr < windowDpr,
        viewportWidth: w,
        viewportHeight: h,
      };
      return buffer;
    },
    draw(blueprint, night, after, measure) {
      quadUniforms.farPlane.value = cam.far;
      uniforms.blueprint.value = blueprint;
      uniforms.night.value = night;
      for (const { value, dusk, night: dark } of falling) value.lerpColors(dusk, dark, night);
      for (const material of canWash ? [wash, crossingWash] : [])
        material.color.copy(washColor).convertSRGBToLinear();
      renderer.info.reset();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.clear();
      const passes = measure ? {} : null;
      const counts = renderer.info.render;
      let calls = 0,
        triangles = 0;
      function record(name) {
        const stage = (passes[name] ??= { calls: 0, triangles: 0 });
        stage.calls += counts.calls - calls;
        stage.triangles += counts.triangles - triangles;
        calls = counts.calls;
        triangles = counts.triangles;
      }
      if (contourInk && !cast) renderer.render(pass, screen);
      if (measure) record("paint");
      // The same silhouette projected onto the ground forms a single flat cast shadow.
      if (blueprint < 0.99) {
        uniforms.shadow.value = true;
        if (cast) {
          renderer.setRenderTarget(cast);
          renderer.clear();
          scene.overrideMaterial = shadowMaterial;
        }
        mat.uniformsNeedUpdate = true;
        renderer.render(scene, cam);
        if (cast) {
          scene.overrideMaterial = null;
          renderer.setRenderTarget(null);
        }
      }
      if (measure) record("shadow");
      if (cast) renderer.render(pass, screen);
      uniforms.shadow.value = false;
      mat.uniformsNeedUpdate = true;
      const drawWash = canWash && !weights[0] && !blueprint;
      const drawCarriers = drawWash && carriers.size > 0;
      let lineCount = 0;
      if (contourInk) {
        cam.updateMatrixWorld();
        frustum.setFromProjectionMatrix(
          view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        );
        lines.updateMatrixWorld();
        for (const stroke of batches.strokes) {
          const carrier = drawCarriers && carriers.has(stroke.userData.owner);
          if (stroke.userData.rope && !carrier) stroke.visible = false;
          if (!stroke.visible || !frustum.intersectsObject(stroke)) continue;
          // Two disjoint stencil tests split an edge at the subject's
          // silhouette, including the half of a rim outside its face.
          if (carrier && !stroke.geometry.groups.length) {
            stroke.geometry.addGroup(0, 6, 0);
            stroke.geometry.addGroup(0, 6, 1);
          }
          stroke.material = carrier ? [carrierInk, crossingInk]
            : drawWash && bodyMask[stroke.userData.owner] ? subjectInk : strokeMaterial;
          stroke.geometry.userData.select(
            stroke.matrixWorld,
            cam,
            width,
            height,
          );
          lineCount += stroke.geometry.instanceCount;
        }
      }
      mat.stencilWrite = drawCarriers;
      mat.stencilRef = subject;
      mat.stencilZPass = T.ReplaceStencilOp;
      if (drawWash)
        for (const mesh of contextBodies) {
          mesh.renderOrder = 1;
          const carrier = drawCarriers && carriers.has(mesh.geometry.attributes.owner.getX(0));
          mesh.material = carrier ? carrierMask : mask;
        }
      if (drawWash) {
        mask.visible = carrierMask.visible = false;
        renderer.render(scene, cam);
        if (measure) record("paint");
        subjectInk.visible = true;
        for (const material of contextInk) material.visible = false;
        renderer.render(lines, cam);
        subjectInk.visible = false;
        for (const material of contextInk) material.visible = true;
        if (measure) record("ink");
        mask.visible = carrierMask.visible = true;
        mat.visible = false;
      }
      renderer.render(scene, cam);
      mat.visible = true;
      mat.stencilWrite = false;
      if (drawWash) {
        if (drawCarriers) {
          renderer.render(replay, cam);
          replay.clear();
        }
        for (const mesh of contextBodies) {
          mesh.renderOrder = 0;
          mesh.material = mat;
        }
        quad.material = wash;
        renderer.render(pass, screen);
        if (drawCarriers) {
          quad.material = crossingWash;
          renderer.render(pass, screen);
        }
        quad.material = print;
        renderer.render(pass, screen);
        quad.material = shader;
      }
      if (measure) record("paint");
      if (contourInk) {
        renderer.render(lines, cam);
      } else {
        renderer.setRenderTarget(null);
        renderer.clear();
        renderer.render(pass, screen);
      }
      if (measure) record("ink");
      renderer.render(after, cam);
      if (measure) record("wires");
      return {
        buffer,
        passes,
        lines: lineCount,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        dpr,
        width: canvas.width,
        height: canvas.height,
      };
    },
    dispose() {
      selectedBodies.dispose();
      target?.dispose();
      cast?.dispose();
      shadowMaterial?.dispose();
      carrierInk?.dispose();
      crossingInk?.dispose();
      subjectInk?.dispose();
      print?.dispose();
      carrierMask?.dispose();
      carrierPaint?.dispose();
      for (const copy of copies.values()) copy.geometry.dispose();
      crossingWash?.dispose();
      mask?.dispose();
      wash?.dispose();
      strokeMaterial?.dispose();
      for (const o of batches.strokes) o.geometry.dispose();
      shader.dispose();
      quad.geometry.dispose();
      mat.dispose();
      batches.texture.dispose();
      for (const o of batches.objects) o.geometry.dispose();
      renderer.dispose();
    },
  };
}
