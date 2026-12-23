// Shared helpers: random numbers, noise, geometry building and the lighting/fog patch used by every material.
import * as T from '../vendor/three.module.min.js';
export { T };

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

const P = new Uint8Array(512); { const r = rng(7); const p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
export function noise(x, y) { // value noise, 0..1
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const h = (i, j) => P[P[i & 255] + (j & 255)] / 255;
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, o = 4) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }

// Uniforms shared by every material in the scene.
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new T.Vector3(0, .3, -1) },   // where the light comes from (sun, later the moon)
  uGlowDir: { value: new T.Vector3(0, .1, -1) },  // where the sky is brightest
  uSunCol: { value: new T.Color(1, .8, .5) },
  uFogA: { value: new T.Color(.5, .6, .8) },
  uFogB: { value: new T.Color(1, .7, .4) },
  uPano: { value: null },                          // baked sky panorama; far things fade into exactly the sky behind them
  uFogD: { value: .0022 },
  uMist: { value: .5 },
  uBoat: { value: new T.Vector4(0, 0, 0, 0) },     // x, z, heading, speed
  uRip: { value: null },                           // live ripple/foam/flattened-grass map around the boat
  uRipC: { value: new T.Vector3(0, 0, 72) },       // its centre and size in metres
  uFlame: { value: new T.Vector4(0, 0, 0, 0) },    // rocket flame: position, brightness
};
export const GL_FOG = /* glsl */`
uniform vec3 uGlowDir, uFogA, uFogB; uniform float uFogD, uMist; uniform vec4 uFlame; uniform sampler2D uPano;
vec3 airlight(vec3 col, vec3 wp, vec3 cam){
  vec3 v = wp - cam; float d = length(v); v /= max(d,.001);
  float f = 1. - exp(-d * uFogD);
  float low = uMist * (1. - exp(-max(d-14.,0.) * .014)) * exp(-max(wp.y,0.) * .22);
  f = clamp(f + low * (1.-f), 0., 1.);
  float s = max(dot(v, uGlowDir), 0.);
  vec3 fc = mix(uFogA, uFogB, s*s*s*.75 + pow(s, 24.)*.25);
  vec3 pc = textureLod(uPano, vec2(atan(v.x, -v.z)/6.2831853 + .5, sqrt(max(asin(clamp(v.y,-1.,1.)), .012)/1.5707963)), 0.).rgb;
  fc = mix(fc, pc, smoothstep(.15, .75, f));
  vec3 tf = uFlame.xyz - cam; float fd = length(tf);
  fc += vec3(1.,.55,.22) * uFlame.w * pow(max(dot(v, tf/fd),0.), 6.) * .35;
  return mix(col, fc, f);
}`;

const GL_WIND = /* glsl */`
uniform float uTime; uniform vec4 uBoat; uniform sampler2D uRip; uniform vec3 uRipC;
vec3 windAt(vec3 p, float amt, float flex){
  float g = sin(p.x*.06 + p.z*.045 - uTime*.9)*.5+.5; g *= g;
  float a = sin(uTime*2.1 + p.x*.7 + p.z*.9) * .35 + sin(uTime*3.7 + p.x*1.9 - p.z*1.3)*.15;
  return vec3(.75, -.1, .5) * (g*.9 + a*.45*(.4+g)) * amt * flex;
}`;

/* Patch a three.js material: our fog, optional wind bend, optional leaf glow (light shining through),
   optional soft normals for leaf clumps. wind: 'grass' | 'leaf' | null (needs attribute aFlex for leaf). */
export function patch(mat, { wind = null, amt = 1, trans = 0, soft = false, frag = '', fragPars = '', vert = '' } = {}) {
  mat.fog = false;
  mat.customProgramCacheKey = () => [wind, trans, soft, frag, vert, fragPars].join('|');
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uAmt: { value: amt }, uTrans: { value: trans } });
    s.vertexShader = s.vertexShader.replace('void main() {', `varying vec3 vWPos; uniform float uAmt; ${wind ? GL_WIND : ''} ${wind === 'leaf' ? 'attribute float aFlex;' : ''}\nvoid main() {`)
      .replace('#include <project_vertex>', /* glsl */`
      vec4 wp4 = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
      #endif
      wp4 = modelMatrix * wp4;
      ${vert}
      ${wind === 'grass' ? /* glsl */`
        float hh = max(position.y, 0.); float fl = hh*hh*.16;
        vec3 root = (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz;
        wp4.xyz += windAt(root, uAmt, fl);
        vec2 ruv = (root.xz - uRipC.xy)/uRipC.z + .5;
        if (all(lessThan(abs(ruv-.5), vec2(.48)))) {
          vec4 rp = texture2D(uRip, ruv); vec2 away = root.xz - uBoat.xy; float ad = length(away)+.01;
          float squash = clamp(rp.a, 0., .92);
          wp4.y -= hh * squash * .85; wp4.xz += away/ad * hh * squash * .7;
        }` : ''}
      ${wind === 'leaf' ? 'wp4.xyz += windAt(wp4.xyz, uAmt, aFlex);' : ''}
      vWPos = wp4.xyz;
      vec4 mvPosition = viewMatrix * wp4;
      gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP) || defined(USE_SHADOWMAP)\nvec4 worldPosition = wp4;\n#endif');
    if (!s.fragmentShader.includes('#include <fog_fragment>')) return; // shadow-map material
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWPos; uniform float uTrans; uniform float uTime; ${GL_FOG} ${fragPars}\nvoid main() {`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = airlight(gl_FragColor.rgb, vWPos, cameraPosition);');
    if (frag) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag);
    if (soft) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    if (trans) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
      float thru = pow(saturate(dot(-geometryViewDir, directLight.direction)), 3.);
      reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.25,1.1,.4) * (thru*1.1 + .16) * uTrans * RECIPROCAL_PI;`);
  };
  return mat;
}
export function depthFor(mat, opts = {}) { // matching shadow material so shadows sway with the plants
  const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: mat.map || null, alphaTest: mat.alphaTest || 0, side: T.DoubleSide });
  return patch(d, opts);
}

// ---- geometry kit -------------------------------------------------------------------------------
export class Geo { // collects triangles with position / normal / uv / colour / flex
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.f = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(p, n, u = [0, 0], c = [1, 1, 1], f = 0) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u[0], u[1]); this.c.push(c[0], c[1], c[2]); this.f.push(f); return this.count - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  add(geo, m, col = [1, 1, 1], flex = 0) { // merge a three geometry
    const g = geo.index ? geo : geo, o = this.count, P = g.attributes.position, N = g.attributes.normal, Q = g.attributes.uv, v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); const p = v.toArray(); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.v(p, v.toArray(), Q ? [Q.getX(k), Q.getY(k)] : [0, 0], col, flex); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(o + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(o + k);
    return this;
  }
  tube(pts, rad, seg = 7, col = [1, 1, 1], flex = null, vs = 1) { // pts: Vector3[], rad(t, angle)
    const up = new T.Vector3(0, 1, 0), t = new T.Vector3(), a = new T.Vector3(1, 0, 0), b = new T.Vector3(), q = new T.Vector3(); let prev = -1, len = 0;
    for (let k = 0; k < pts.length; k++) {
      t.subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize();
      if (Math.abs(t.y) < .98 && k === 0) a.crossVectors(up, t).normalize(); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a);
      if (k) len += pts[k].distanceTo(pts[k - 1]); const s = this.count, tt = k / (pts.length - 1);
      for (let j = 0; j <= seg; j++) {
        const an = j / seg * Math.PI * 2, r = rad(tt, an); q.copy(a).multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an));
        const c = typeof col === 'function' ? col(tt, an, pts[k]) : col;
        this.v([pts[k].x + q.x * r, pts[k].y + q.y * r, pts[k].z + q.z * r], q.toArray(), [j / seg * 2, len * vs], c, flex ? flex(tt) : 0);
      }
      if (prev >= 0) for (let j = 0; j < seg; j++) this.i.push(prev + j, prev + j + 1, s + j, prev + j + 1, s + j + 1, s + j);
      prev = s;
    }
    return this;
  }
  build(flex = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    if (flex) g.setAttribute('aFlex', new T.Float32BufferAttribute(this.f, 1)); g.setIndex(this.i); return g;
  }
}
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz));

export function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}
// Full-screen pass helper
const fsGeo = new T.BufferGeometry(); fsGeo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export class Pass {
  constructor(frag, uniforms, extra = {}) {
    this.m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms, depthTest: false, depthWrite: false, ...extra,
      vertexShader: 'in vec3 position; out vec2 uv; void main(){ uv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }',
      fragmentShader: 'precision highp float; precision highp sampler3D; in vec2 uv; out vec4 o;\n' + frag });
    this.u = uniforms; this.q = new T.Mesh(fsGeo, this.m); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q);
  }
  draw(r, rt) { r.setRenderTarget(rt); r.render(this.s, fsCam); }
}
