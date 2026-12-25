import * as T from "three";

// Weld corners within each source piece. UV seams and triangulated flat faces
// should never print. Curved edges are kept since they can become silhouettes.
export function appendEdges(geometry, transform, ink, part) {
  const points = [],
    source = [],
    welded = new Map(),
    edges = new Map();
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const p = new T.Vector3()
      .fromBufferAttribute(positions, i)
      .applyMatrix4(transform);
    const key = [p.x, p.y, p.z].map((v) => Math.round(v * 10000)).join(",");
    if (!welded.has(key)) {
      welded.set(key, points.length);
      points.push(p);
    }
    source.push(welded.get(key));
  }
  const mirrored = transform.determinant() < 0;
  const indices = geometry.index?.array,
    count = indices?.length ?? positions.count;
  const normal = new T.Vector3(),
    side = new T.Vector3();
  for (let i = 0; i < count; i += 3) {
    const a = source[indices?.[i] ?? i],
      b = source[indices?.[i + 1] ?? i + 1],
      c = source[indices?.[i + 2] ?? i + 2];
    if (a === b || b === c || c === a) continue;
    normal
      .subVectors(points[b], points[a])
      .cross(side.subVectors(points[c], points[a]))
      .normalize();
    if (mirrored) normal.negate();
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = Math.min(u, v) * points.length + Math.max(u, v);
      const edge = edges.get(key);
      if (edge) edge.other = normal.clone();
      else
        edges.set(key, {
          u: mirrored ? v : u,
          v: mirrored ? u : v,
          first: normal.clone(),
        });
    }
  }
  // Only continue a fold across a vertex if its tangent and the faces on
  // both sides agree. Thus a wheel rim wraps the full circle, but the three
  // edges meeting at a box corner remain three independently measured runs.
  const folds = new Map(),
    direction = new T.Vector3();
  for (const e of edges.values()) {
    if (!e.other || e.first.dot(e.other) >= 0.69) continue;
    e.run = ink.runCount++;
    e.parent = e;
    for (const v of [e.u, e.v]) {
      if (!folds.has(v)) folds.set(v, []);
      folds.get(v).push(e);
    }
  }
  const root = (e) => {
    while (e.parent !== e) e = e.parent = e.parent.parent;
    return e;
  };
  for (const [v, incident] of folds) {
    for (let i = 0; i < incident.length; i++) {
      const a = incident[i];
      const tangent = direction
        .subVectors(points[a.u === v ? a.v : a.u], points[v])
        .normalize();
      for (const b of incident.slice(i + 1)) {
        side.subVectors(points[b.u === v ? b.v : b.u], points[v]).normalize();
        if (tangent.dot(side) > -0.83) continue;
        const same = Math.min(a.first.dot(b.first), a.other.dot(b.other));
        const swapped = Math.min(a.first.dot(b.other), a.other.dot(b.first));
        if (Math.max(same, swapped) > 0.83) root(a).parent = root(b);
      }
    }
  }
  for (const edge of edges.values()) {
    const { u, v, first, other } = edge;
    if (other && first.dot(other) > 0.999995) continue;
    ink.runs.push(edge.parent ? root(edge).run : -1);
    ink.start.push(...points[u].toArray());
    ink.end.push(...points[v].toArray());
    ink.left.push(...first.toArray());
    ink.right.push(...(other ?? new T.Vector3()).toArray());
    ink.part.push(...part);
  }
}

export function makeStrokeGeometry(lines, bounds) {
  const g = new T.InstancedBufferGeometry();
  // Four pairs of corners along the edge: a cap, the edge itself and a cap.
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [0, 1, 2, 3].flatMap((x) => [x, -1, 0, x, 1, 0]),
      3,
    ),
  );
  g.setIndex([0, 2, 4].flatMap((i) => [i, i + 2, i + 3, i, i + 3, i + 1]));
  // The renderer draws a carrier's strokes twice, with a material for each.
  g.addGroup(0, 18, 0);
  g.addGroup(0, 18, 1);
  const attributes = ["start", "end", "left", "right", "part"].map((name) => {
    const source = new Float32Array(lines[name]);
    const attribute = new T.InstancedBufferAttribute(
      new Float32Array(source.length),
      3,
    );
    attribute.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, attribute);
    return { source, attribute };
  });
  const [start, end, left, right] = attributes.map((a) => a.source);
  const runs = Int32Array.from(lines.runs),
    lengths = new Float32Array(lines.runCount);
  const eye = new T.Vector3(),
    inv = new T.Matrix4(),
    clip = new T.Matrix4();
  const previous = new T.Matrix4(),
    a = new T.Vector3(),
    b = new T.Vector3();
  let previousWidth = 0,
    previousHeight = 0;
  g.boundingSphere = bounds.clone();
  g.instanceCount = 0;
  g.userData.filtered = true;
  g.userData.select = (matrix, camera, width, height) => {
    clip
      .multiplyMatrices(camera.matrixWorldInverse, matrix)
      .premultiply(camera.projectionMatrix);
    if (
      clip.equals(previous) &&
      width === previousWidth &&
      height === previousHeight
    )
      return;
    previous.copy(clip);
    previousWidth = width;
    previousHeight = height;
    eye.copy(camera.position).applyMatrix4(inv.copy(matrix).invert());
    lengths.fill(0);
    // Sum the screen-space arc length, in CSS pixels, once for the whole fold.
    const e = clip.elements;
    const depth = (p, k) =>
      e[3] * p[k] + e[7] * p[k + 1] + e[11] * p[k + 2] + e[15];
    for (let i = 0; i < runs.length; i++) {
      const k = i * 3,
        run = runs[i];
      if (
        run < 0 ||
        lengths[run] >= 12 ||
        Math.min(depth(start, k), depth(end, k)) <= 0.51
      )
        continue;
      a.fromArray(start, k).applyMatrix4(clip);
      b.fromArray(end, k).applyMatrix4(clip);
      lengths[run] += Math.hypot(
        ((a.x - b.x) * width) / 2,
        ((a.y - b.y) * height) / 2,
      );
    }
    let count = 0;
    for (let i = 0; i < runs.length; i++) {
      const k = i * 3;
      if (Math.min(depth(start, k), depth(end, k)) <= 0.51) continue;
      const x = eye.x - start[k],
        y = eye.y - start[k + 1],
        z = eye.z - start[k + 2];
      const f = left[k] * x + left[k + 1] * y + left[k + 2] * z > 0;
      const back = right[k] * x + right[k + 1] * y + right[k + 2] * z > 0;
      const rim =
        f !== back ||
        (right[k] === 0 && right[k + 1] === 0 && right[k + 2] === 0);
      if (!rim && !(f && runs[i] >= 0 && lengths[runs[i]] >= 12)) continue;
      for (const { source, attribute } of attributes)
        attribute.setXYZ(count, source[k], source[k + 1], source[k + 2]);
      count++;
    }
    g.instanceCount = count;
    for (const { attribute } of attributes) {
      attribute.clearUpdateRanges();
      if (count) attribute.addUpdateRange(0, count * 3);
      attribute.needsUpdate = true;
    }
  };
  return g;
}

export const strokeVertex = `
precision highp float;
in vec3 position,start,end,left,right,part;
uniform mat4 modelViewMatrix,projectionMatrix;
uniform vec2 viewport;
uniform float weights[10], blueprint, density;uniform sampler2D selectedBodies;
flat out float opacity,segmentLength,halfWidth;
out vec2 coord;
void main() {
  vec3 a=(modelViewMatrix*vec4(start,1.)).xyz, b=(modelViewMatrix*vec4(end,1.)).xyz;
  vec3 n=mat3(modelViewMatrix)*left, m=mat3(modelViewMatrix)*right;
  float front=dot(n,-a), back=dot(m,-a);
  bool rim=dot(right,right)<.1 || (front>0.)!=(back>0.);
  bool crease=dot(left,right)<.69 && (front>0. || back>0.);
  if ((!rim && !crease) || max(a.z,b.z)>-.51) {gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 p=projectionMatrix*vec4(a,1.), q=projectionMatrix*vec4(b,1.);
  vec2 delta=(q.xy/q.w-p.xy/p.w)*viewport*.5;
  segmentLength=max(.0001,length(delta));
  vec2 tangent=delta/segmentLength;
  float focus=max(weights[0],max(weights[int(part.x)],max(weights[int(part.y)],mod(part.z,2.)*weights[9])));
  focus=max(focus,texelFetch(selectedBodies,ivec2(int(part.z)/2,0),0).r);
  #ifdef CARRIER
  halfWidth=.5625*density;
  float strength=.60;
  #elif defined(HAIRLINE_CONTEXT)
  halfWidth=mix(.375,.75,focus)*density;
  float strength=mix(.32,.78,blueprint);
  #else
  halfWidth=.75*density;
  float strength=mix(.24,.78,blueprint);
  #endif
  float extent=halfWidth+.5;
  // A cap keeps the depth of the end it is on. An edge that runs away from the
  // camera would otherwise sink into its body, or come out through another.
  bool last=position.x>1.5;
  float cap=(position.x==0.||position.x==3. ? extent : .375)*(last ? 1. : -1.);
  float along=cap+(last ? segmentLength : 0.);
  // A tangent surface approaches the camera faster than a depth bias can
  // follow. Print the contour outside that surface, with its inner edge on it.
  float rimOffset=rim ? (front>0. ? -halfWidth : halfWidth) : 0.;
  // A fitted rope uses one centred line in place of two silhouette edges.
  bool rope=dot(left,left)==0. && dot(right,right)==0.;
  if(rope) rimOffset=0.;
  vec2 shift=tangent*cap + vec2(-tangent.y,tangent.x)*(position.y*extent+rimOffset);
  gl_Position=last ? q : p;
  gl_Position.xy+=2.*shift/viewport*gl_Position.w;
  // Bring the stroke in front of what it lies on, and of no more than that.
  // One pixel here is how much nearer a face at 45 degrees comes across one.
  float w=gl_Position.w;
  float pixel=-2.*projectionMatrix[3][2]/(projectionMatrix[1][1]*viewport.y*w);
  float most=.000008+.00006/w, nearer=min(most,.75*pixel);
  if(rope) nearer=most;
  else if(rim) {
   // Outside its own body a contour may lie on another that comes nearer.
   if(position.y*rimOffset>0.) nearer=min(most,4.*pixel);
  } else {
   // How fast each face in sight comes nearer from the edge to the left.
   vec2 across=2.*projectionMatrix[3][2]*vec2(-tangent.y,tangent.x)
    /(viewport*vec2(projectionMatrix[0][0],projectionMatrix[1][1]));
   float l=front>0. ? dot(n.xy,across)/front : 0., r=back>0. ? dot(m.xy,across)/back : 0.;
   // A pixel's samples lie up to half a pixel from where the edge crosses it.
   float steep=max(abs(q.z/q.w-p.z/p.w)/segmentLength,max(abs(l),abs(r)));
   // Half of a centred stroke may lie on a face that comes nearer.
   nearer+=.5*steep+extent*max(0.,position.y*(position.y>0. ? l : r));
   nearer=min(nearer,clamp(most,2.*pixel,4.*pixel));
  }
  gl_Position.z-=nearer*w;
  // Bring the centre line to the visible side of the rope's section.
  if(rope) gl_Position.z-=.01/gl_Position.w;
  coord=vec2(along,position.y*extent)*gl_Position.w;
  opacity=mix(strength,1.,focus)*(1.-smoothstep(260.,900.,-a.z));
}`;
export const strokeFragment = `
precision highp float;
flat in float opacity,segmentLength,halfWidth;
in vec2 coord;
uniform vec3 ink,blueLine;
uniform float blueprint;
out vec4 color;
void main(){
 vec2 p=coord*gl_FragCoord.w;
 float dist=length(vec2(p.x-clamp(p.x,0.,segmentLength),p.y));
 float coverage=clamp(halfWidth+.5-dist,0.,1.);
 color=vec4(mix(ink,blueLine,blueprint),coverage*opacity);
}`;
