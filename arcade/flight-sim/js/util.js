// Small shared helpers: numbers, noise and a kit for gluing simple shapes into one coloured mesh.
import * as T from 'three';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = t => t * t * (3 - 2 * t);
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const TAU = Math.PI * 2;
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { // value noise, 0..1
  const xi = Math.floor(x), yi = Math.floor(y), u = ease(x - xi), v = ease(y - yi);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1 + 4) * .3 + noise(x * 4.3 + 2, y * 4.3 + 7) * .15;

// ---- shape kit ----
const m4 = new T.Matrix4(), q = new T.Quaternion(), eu = new T.Euler(), col = new T.Color();
export class Kit {
  constructor() { this.parts = []; }
  // o: p position, r rotation, s scale (number or [x,y,z]), flat shading
  add(geo, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    m4.compose(V(...(o.p || [0, 0, 0])), q.setFromEuler(eu.set(...(o.r || [0, 0, 0]))), V(...s));
    g.applyMatrix4(m4);
    if (s[0] * s[1] * s[2] < 0) flip(g);
    if (o.flat) g.computeVertexNormals();
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    if (typeof color === 'function') {
      const P = g.attributes.position;
      for (let i = 0; i < n; i++) { col.set(color(P.getX(i), P.getY(i), P.getZ(i))); c.set([col.r, col.g, col.b], i * 3); }
    } else { col.set(color); for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    this.parts.push(g); return this;
  }
  geo() {
    const n = this.parts.reduce((a, g) => a + g.attributes.position.count, 0), out = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) {
      const a = new Float32Array(n * 3); let o = 0;
      for (const g of this.parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
      out.setAttribute(k, new T.BufferAttribute(a, 3));
    }
    return out;
  }
  mesh(mat = toy, shadow = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = shadow; return m; }
}
function flip(g) {
  for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, A = a.array;
    for (let i = 0; i < a.count; i += 3) for (let j = 0; j < s; j++) { const x = (i + 1) * s + j, y = (i + 2) * s + j, t = A[x]; A[x] = A[y]; A[y] = t; } }
}
export const toy = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .05, envMapIntensity: .8 });
export const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .35 });
export const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .75 });
export const glow = new T.MeshBasicMaterial({ vertexColors: true });
export const plain = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...o });

export const G = {
  ball: new T.IcosahedronGeometry(1, 3), rock: new T.IcosahedronGeometry(1, 1), gem: new T.IcosahedronGeometry(1, 0),
  box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 18), cone: new T.ConeGeometry(1, 1, 16),
  cone6: new T.ConeGeometry(1, 1, 7), cyl6: new T.CylinderGeometry(1, 1, 1, 7),
};
// Smooth body running along -z (nose at the first ring). rings: [z, width, height, yOffset]; pow > 2 gives boxier sections.
export function loft(rings, segs = 20, pow = 2) {
  const pos = [], idx = [], at = (ring, a) => {
    const c = Math.cos(a), s = Math.sin(a), e = 2 / pow;
    return [Math.sign(c) * Math.abs(c) ** e * ring[1], Math.sign(s) * Math.abs(s) ** e * ring[2] + (ring[3] || 0), ring[0]];
  };
  for (const r of rings) for (let i = 0; i < segs; i++) pos.push(...at(r, i / segs * TAU));
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < segs; i++) {
    const a = r * segs + i, b = r * segs + (i + 1) % segs, c = a + segs, d = b + segs; idx.push(a, b, c, b, d, c);
  }
  for (const end of [0, rings.length - 1]) {
    const n = pos.length / 3; pos.push(0, rings[end][3] || 0, rings[end][0]);
    for (let i = 0; i < segs; i++) { const a = end * segs + i, b = end * segs + (i + 1) % segs; end ? idx.push(n, a, b) : idx.push(n, b, a); }
  }
  // make sure the surface faces outward whichever way the rings run
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const fwd = rings[0][0] < rings[rings.length - 1][0];
  if (!fwd) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Flat shape (list of [x, z]) with thickness, lying in the xz plane: wings and fins.
export function slab(pts, thick = .3, bevel = .08) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1])));
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.translate(0, -thick / 2, 0); g.deleteAttribute('uv'); return g;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
