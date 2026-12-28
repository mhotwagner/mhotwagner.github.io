// The comic-book look: flat colour in two tones with printed dots between them, and an ink line around everything.
// Models are made here from simple shapes with a Kit. No model or picture files.
import * as T from '../vendor/three.module.min.js';
import { TAU } from './util.js';

export const INK = '#1b1538', U = { t: { value: 0 }, dot: { value: 7 }, hero: { value: new T.Vector3() }, line: { value: 1 } };
const C = new T.Color();

// ------------------------------------------------------------------ materials
const DOTS = `uniform float uDot;
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  vec2 p = mat2( .7071, -.7071, .7071, .7071 ) * gl_FragCoord.xy / uDot, c = fract( p ) - .5;
  float r = length( c ) * 1.45, k = smoothstep( -.12, .3, d );
  return vec3( mix( .02, 1., smoothstep( r - .16, r + .16, k * 1.3 - .12 ) ) );
}`;
// Colours brighter than 2 glow: the kit stores a glowing colour as itself plus 2.
export function toon({ shine = 0, sway = 0, rim = 0, ...o } = {}) {
  const m = new T.MeshToonMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uDot = U.dot;
    s.fragmentShader = s.fragmentShader.replace('#include <gradientmap_pars_fragment>', DOTS)
      .replace('#include <color_fragment>', `#include <color_fragment>\n vec3 glow = vec3( 0. ); if ( vColor.r > 1.5 ) { glow = vColor.rgb - 2.; diffuseColor.rgb = vec3( 0. ); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += glow;
        ${shine ? `{ vec3 v = normalize( vViewPosition ), hv = normalize( v + normalize( vec3( -.35, .9, .45 ) ) ); float sp = pow( max( dot( normal, hv ), 0. ), 40. ); outgoingLight = mix( outgoingLight, vec3( 1. ), step( .42, sp ) * ${shine.toFixed(2)} * step( glow.r + glow.g + glow.b, .01 ) ); }` : ''}
        ${rim ? `{ float f = 1. - max( dot( normal, normalize( vViewPosition ) ), 0. ); outgoingLight += vec3( .5, .8, 1. ) * step( .72, f ) * ${rim.toFixed(2)}; }` : ''}
        #include <opaque_fragment>`);
    if (sway) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${SWAY(sway)}`);
  };
  m.customProgramCacheKey = () => `toon${shine}|${sway}|${rim}`;
  return m;
}
const SWAY = k => `{ float ph = 0.;
#ifdef USE_INSTANCING
 ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17;
#endif
 float up = max( position.y, 0. ); transformed.x += sin( uT * 1.6 + ph ) * up * ${k.toFixed(3)}; transformed.z += cos( uT * 1.2 + ph ) * up * ${(k * .6).toFixed(3)}; }`;
export function outline({ width = 1, sway = 0, color = INK } = {}) {
  const m = new T.MeshBasicMaterial({ color, side: T.BackSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uLine = U.line;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT, uLine; attribute vec3 puff;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway ? SWAY(sway) : ''}`)
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4( transformed, 1. ); vec3 pn = puff;
#ifdef USE_INSTANCING
 mvPosition = instanceMatrix * mvPosition; pn = mat3( instanceMatrix ) * pn;
#endif
 mvPosition = modelViewMatrix * mvPosition; pn = normalize( mat3( modelViewMatrix ) * pn + 1e-6 );
 mvPosition.xyz += pn * uLine * ${width.toFixed(2)} * .0030 * clamp( - mvPosition.z, 5., 46. );
 gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => `line${width}|${sway}`;
  return m;
}
export const MAT = { bot: toon({ shine: .85 }), plain: toon(), sway: toon({ sway: .018 }), line: outline(), thin: outline({ width: .7 }), lineSway: outline({ width: .8, sway: .018 }), ghost: new T.MeshBasicMaterial({ color: 0x9ff4ff, transparent: true, opacity: .35, depthWrite: false }) };

// ------------------------------------------------------------------ shapes
function chamfer(w, h, d, r) {
  if (!r) return new T.BoxGeometry(w, h, d); r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], q = v.map((c, k) => Math.sign(c) * (half[k] - r)), e = v.map(c => Math.abs(c) > .4 ? Math.sign(c) : 0), l = Math.hypot(...e) || 1;
    p.setXYZ(i, ...q.map((c, k) => c + e[k] / l * r)); n.setXYZ(i, ...e.map(c => c / l));
  } return g;
}
export class Kit {
  constructor() { this.parts = []; this.M = new T.Matrix4(); }
  add(g, col, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s, sx = 1, sy = 1, sz = 1, glow } = {}) {
    if (s) sx = sy = sz = s; const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));
    g.applyMatrix4(m); C.set(col); const c = [C.r, C.g, C.b].map(v => v + (glow ? 2 : 0)); this.parts.push({ g, c }); return this;
  }
  box(w, h, d, col, x, y, z, o = {}) { return this.add(chamfer(w, h, d, o.r ?? Math.min(w, h, d) * .18), col, x, y, z, o); }
  cyl(r1, r2, h, col, x, y, z, o = {}) { return this.add(new T.CylinderGeometry(r1, r2, h, o.n || 14, 1, !!o.open), col, x, y, z, o); }
  cone(r, h, col, x, y, z, o = {}) { return this.add(new T.ConeGeometry(r, h, o.n || 12), col, x, y, z, o); }
  ball(r, col, x, y, z, o = {}) { return this.add(new T.SphereGeometry(r, o.n || 14, o.m || 10, 0, TAU, 0, o.half ? Math.PI / 2 : Math.PI), col, x, y, z, o); }
  blob(r, col, x, y, z, o = {}) { return this.add(new T.IcosahedronGeometry(r, o.d ?? 1), col, x, y, z, o); }
  ring(r, t, col, x, y, z, o = {}) { return this.add(new T.TorusGeometry(r, t, o.m || 7, o.n || 18, o.arc || TAU), col, x, y, z, o); }
  pill(r, l, col, x, y, z, o = {}) { return this.add(new T.CapsuleGeometry(r, l, 4, o.n || 12), col, x, y, z, o); }
  gear(r, h, teeth, col, x, y, z, o = {}) {
    const s = new T.Shape(), hole = new T.Path(); for (let i = 0; i < teeth * 4; i++) { const a = i / (teeth * 4) * TAU, q = (i % 4 < 2 ? 1 : .78) * r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath();
    hole.absarc(0, 0, r * (o.hole ?? .3), 0, TAU, true); s.holes.push(hole); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -h / 2); return this.add(g, col, x, y, z, o);
  }
  // one shape, coloured, with "puff" = the direction its ink line grows
  geo() {
    let nv = 0, ni = 0; for (const { g } of this.parts) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), puff = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
    for (const { g, c } of this.parts) {
      const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`;
      for (let i = 0; i < p.count; i++) { const q = key(i), a = sum.get(q) || sum.set(q, [0, 0, 0]).get(q); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
      for (let i = 0; i < p.count; i++) { const j = (v + i) * 3, a = sum.get(key(i)), l = Math.hypot(...a) || 1; pos.set([p.getX(i), p.getY(i), p.getZ(i)], j); nor.set([n.getX(i), n.getY(i), n.getZ(i)], j); col.set(c, j); puff.set([a[0] / l, a[1] / l, a[2] / l], j); }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[k++] = g.index.getX(i) + v; else for (let i = 0; i < p.count; i++) idx[k++] = i + v; v += p.count; g.dispose();
    }
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.setAttribute('normal', new T.BufferAttribute(nor, 3)); o.setAttribute('color', new T.BufferAttribute(col, 3)); o.setAttribute('puff', new T.BufferAttribute(puff, 3)); o.setIndex(new T.BufferAttribute(idx, 1)); o.computeBoundingSphere(); this.parts = []; return o;
  }
  mesh(o) { return inked(this.geo(), o); }
}
export const kit = f => { const k = new Kit(); f(k); return k; };
// a mesh and its ink line, as one object
export function inked(g, { mat = MAT.plain, line = MAT.line, cast = true, receive = true } = {}) {
  const m = new T.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = receive; if (line) { const l = new T.Mesh(g, line); l.isLine2 = true; m.add(l); m.ink = l; } return m;
}

// ------------------------------------------------------------------ scenery drawn in bulk: only what is near the camera is sent to be drawn
export class Batch {
  constructor(scene, geo, { mat = MAT.plain, line = MAT.line, max = 400, far = 120, cast = true, receive = false } = {}) {
    this.far = far; this.items = []; this.mesh = new T.InstancedMesh(geo, mat, max); this.mesh.castShadow = cast; this.mesh.receiveShadow = receive; this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh); this.max = max;
    if (line) { this.ink = new T.InstancedMesh(geo, line, 1); this.ink.instanceMatrix = this.mesh.instanceMatrix; this.ink.frustumCulled = false; this.ink.count = 0; scene.add(this.ink); }
  }
  add(x, y, z, { ry = 0, rx = 0, rz = 0, s = 1, sy } = {}) { const it = { x, y, z, ry, rx, rz, s, sy: sy ?? s, on: true, m: new T.Matrix4(), b: this }; this.set(it); this.items.push(it); return it; }
  set(it) { O.position.set(it.x, it.y, it.z); O.rotation.set(it.rx, it.ry, it.rz, 'YXZ'); O.scale.set(it.s, it.sy, it.s); O.updateMatrix(); it.m.copy(O.matrix); this.dirty = true; }
  cull(cx, cz, dx, dz, scale = 1) { // c: camera, d: the way it looks
    let n = 0; const f = this.far * scale, f2 = f * f;
    for (const it of this.items) { if (!it.on) continue; const x = it.x - cx, z = it.z - cz, d = x * x + z * z; if (d > f2) continue; if (d > 500 && x * dx + z * dz < Math.sqrt(d) * .25) continue; if (n >= this.max) break; this.mesh.setMatrixAt(n++, it.m); }
    this.mesh.count = n; if (this.ink) this.ink.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.dirty = false;
  }
}
const O = new T.Object3D();
export { T };
