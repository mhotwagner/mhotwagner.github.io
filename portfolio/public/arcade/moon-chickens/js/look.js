// The drawing style: flat cartoon shading, dark outlines, and a kit for gluing simple shapes into one coloured mesh.
import * as T from 'three';
export const C = { ink: '#2b1a33', cream: '#fff1cf', red: '#d93a2b', dark: '#a3242a', corn: '#ffc21f', gold: '#f29a12', teal: '#17988f', mint: '#8fd9c4', grass: '#86b83a', leaf: '#4f8f2f', wood: '#b0713a', plank: '#d39a58', brown: '#7a4a2a', tin: '#c9d3d6', steel: '#8b9aa6', pink: '#ff9db0', orange: '#ff8420', night: '#1c1747', white: '#fffaf0' };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), rand = (a, b) => a + Math.random() * (b - a);
export const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function rng(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const steps = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 196, 196, 196, 255, 255, 255, 255, 255]), 3, 1); steps.minFilter = steps.magFilter = T.NearestFilter; steps.needsUpdate = true;
export const toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps }), toonPlain = (color, o = {}) => new T.MeshToonMaterial({ color, gradientMap: steps, ...o });
export const bright = new T.MeshBasicMaterial({ vertexColors: true });
// Outline: the same shape again, inside out and pushed outward by a fixed number of pixels.
export const inkMat = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: new T.Vector2(.004, .006) }, c: { value: new T.Color(C.ink) } },
  vertexShader: 'uniform vec2 w; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); vec3 n = normalMatrix * normal; p.xy += normalize(n.xy + 1e-5) * w * p.w * min(1., 60. / p.w); gl_Position = p; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}' });

// The same outline, thick and yellow, for a picked part.
export const glowMat = inkMat.clone(); glowMat.uniforms.w.value = new T.Vector2(.01, .015); glowMat.uniforms.c.value = new T.Color('#ffffff');
export const glow = (o, on) => o?.traverse(m => { if (m.userData.ink) m.material = on ? glowMat : inkMat; });
const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), col = new T.Color();
export const G = { ball: new T.IcosahedronGeometry(1, 3), rock: new T.IcosahedronGeometry(1, 1), box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 20), cone: new T.ConeGeometry(1, 1, 18), cyl8: new T.CylinderGeometry(1, 1, 1, 8), cone8: new T.ConeGeometry(1, 1, 8), half: new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), torus: new T.TorusGeometry(1, .16, 8, 24) };
export const lathe = (pts, n = 24) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(p => new T.Vector2(p[0], p[1])), n);
export function flat(pts, depth = .2, bevel = .05) { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 5 }); g.translate(0, 0, -depth / 2); return g; }
const LITE = new Map([[G.ball, G.rock], [G.cyl, G.cyl8], [G.cone, G.cone8], [G.torus, new T.TorusGeometry(1, .16, 4, 10)]]);
export class Kit {
  constructor(lite) { this.list = []; this.lite = lite; } // lite: simpler shapes, for things drawn hundreds of times
  // p: place, r: turn, s: size. color can be a function of (x, y, z).
  add(geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
    if (this.lite) geo = LITE.get(geo) || geo; const g = geo.index ? geo.toNonIndexed() : geo.clone(), k = typeof s === 'number' ? [s, s, s] : s; m4.compose(V(...p), q.setFromEuler(eu.set(...r)), V(...k)); const P0 = g.attributes.position, n = P0.count, c = new Float32Array(n * 3);
    if (typeof color === 'function') for (let i = 0; i < n; i += 3) { const x = (P0.getX(i) + P0.getX(i + 1) + P0.getX(i + 2)) / 3, y = (P0.getY(i) + P0.getY(i + 1) + P0.getY(i + 2)) / 3, z = (P0.getZ(i) + P0.getZ(i + 1) + P0.getZ(i + 2)) / 3; col.set(color(x, y, z)); for (let j = 0; j < 3; j++) c.set([col.r, col.g, col.b], (i + j) * 3); }
    else { col.set(color); for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3); }
    g.applyMatrix4(m4); if (k[0] * k[1] * k[2] < 0) for (const a of [g.attributes.position, g.attributes.normal]) { const A = a.array; for (let i = 0; i < n * 3; i += 9) for (let j = 0; j < 3; j++) { const t = A[i + 3 + j]; A[i + 3 + j] = A[i + 6 + j]; A[i + 6 + j] = t; } if (a === g.attributes.normal) g.normalizeNormals(); }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); this.list.push(g); return this;
  }
  geo() { const n = this.list.reduce((a, g) => a + g.attributes.position.count, 0), out = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of this.list) { a.set(g.attributes[k].array, o); o += g.attributes[k].count * 3; } out.setAttribute(k, new T.BufferAttribute(a, 3)); } return out; }
  mesh(mat = toon) { return drawn(this.geo(), mat); }
}
// A mesh with its outline. Corners share one averaged direction there, so the outline has no gaps.
export function drawn(geo, mat = toon, ink = true) {
  const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (ink) { if (!geo.userData.ink) geo.userData.ink = hull(geo); const o = new T.Mesh(geo.userData.ink, inkMat); o.userData.ink = true; o.raycast = () => {}; m.add(o); } return m;
}
function hull(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, sum = new Map(), key = i => `${Math.round(P.getX(i) * 200)},${Math.round(P.getY(i) * 200)},${Math.round(P.getZ(i) * 200)}`, keys = [];
  for (let i = 0; i < P.count; i++) { const k = keys[i] = key(i), s = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); s[0] += N.getX(i); s[1] += N.getY(i); s[2] += N.getZ(i); }
  const a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const s = sum.get(keys[i]), l = Math.hypot(...s) || 1; a.set([s[0] / l, s[1] / l, s[2] / l], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', new T.BufferAttribute(a, 3)); return g;
}
