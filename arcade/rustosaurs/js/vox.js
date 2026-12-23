// Turns lists of blocks into 3D models. Everything in the world, shipped or made by the boys, goes through here.
import * as T from './three.module.min.js';

export const K = (x, y, z) => (x + 64) | ((y + 64) << 7) | ((z + 64) << 14);
export const unK = k => [(k & 127) - 64, ((k >> 7) & 127) - 64, ((k >> 14) & 127) - 64];

// A box line is "x y z  width height depth  colour [m][r][e]".  m = mirror left/right, r = rounded edges, e = egg shape. Colour "-" cuts a hole.
export function fill(boxes) {
  const v = new Map();
  for (const line of boxes) {
    const [x, y, z, w, h, d, c, f = ''] = line.trim().split(/\s+/).map((s, i) => i < 6 ? +s : s);
    const put = (px, py, pz) => { if (c === '-') v.delete(K(px, py, pz)); else v.set(K(px, py, pz), c); };
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) {
      if (f.includes('r')) { const e = (i === 0 || i === w - 1) + (j === 0 || j === h - 1) + (k === 0 || k === d - 1); if (e > 1) continue; }
      if (f.includes('e')) { const a = (i + .5) / w * 2 - 1, b = (j + .5) / h * 2 - 1, g = (k + .5) / d * 2 - 1; if (a * a + b * b + g * g > 1.08) continue; }
      put(x + i, y + j, z + k); if (f.includes('m')) put(-x - i - 1, y + j, z + k);
    }
  }
  return v;
}

const DIRS = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
const AO = [.5, .7, .86, 1], hash = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
const cache = {}; const lin = c => cache[c] ||= new T.Color(c);

export function meshVoxels(v, colors, size, pivot = [0, 0, 0], eyes = [], noise = .09) {
  const pos = [], nor = [], col = [], idx = [];
  const has = (x, y, z) => v.has(K(x, y, z));
  for (const [key, c] of v) {
    const [x, y, z] = unK(key);
    let hex = colors[c] ?? '#ff00ff', glow = 1; if (hex[0] === '*') { hex = hex.slice(1); glow = 2.2; }
    const base = lin(hex), n = glow > 1 ? glow : 1 - noise / 2 + hash(x, y, z) * noise;
    for (const [d, u, w] of DIRS) {
      if (has(x + d[0], y + d[1], z + d[2])) continue;
      const i0 = pos.length / 3, ao = [];
      const o = [0, 1, 2].map(i => [x, y, z][i] + (d[i] > 0 ? 1 : 0));
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        pos.push(...[0, 1, 2].map(i => (o[i] + u[i] * a + w[i] * b - pivot[i]) * size)); nor.push(...d);
        const sa = a ? 1 : -1, sb = b ? 1 : -1, q = [x + d[0], y + d[1], z + d[2]];
        const s1 = has(q[0] + u[0] * sa, q[1] + u[1] * sa, q[2] + u[2] * sa), s2 = has(q[0] + w[0] * sb, q[1] + w[1] * sb, q[2] + w[2] * sb);
        const s3 = has(q[0] + u[0] * sa + w[0] * sb, q[1] + u[1] * sa + w[1] * sb, q[2] + u[2] * sa + w[2] * sb);
        const l = s1 && s2 ? 0 : 3 - s1 - s2 - s3; ao.push(l);
        const k = glow > 1 ? n : n * AO[l]; col.push(base.r * k, base.g * k, base.b * k);
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else idx.push(i0 + 1, i0 + 2, i0 + 3, i0 + 1, i0 + 3, i0);
    }
  }
  // googly eyes: [x, y, z, radius, faceX, faceY, faceZ]
  for (const [x, y, z, r, fx = 0, fy = 0, fz = 1] of eyes) for (const [rr, off, c] of [[1, 0, '#ffffff'], [.62, .52, '#14101c'], [.24, .98, '#ffffff']]) {
    const s = new T.SphereGeometry(r * rr, 12, 8), p = s.attributes.position, N = s.attributes.normal, i0 = pos.length / 3, q = lin(c);
    const l = Math.hypot(fx, fy, fz) || 1, up = off > .9 ? r * .28 : 0;
    for (let i = 0; i < p.count; i++) {
      pos.push((p.getX(i) + x + fx / l * r * off - pivot[0]) * size, (p.getY(i) + y + fy / l * r * off + up - pivot[1]) * size, (p.getZ(i) + z + fz / l * r * off - pivot[2]) * size);
      nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(q.r, q.g, q.b);
    }
    for (const i of s.index.array) idx.push(i0 + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}

const geos = new Map();
// Geometry for each part of a model, cached. `paint` replaces some of its colours.
export function partsOf(model, paint, tag = '') {
  const id = model.id + '|' + tag + '|' + (paint ? JSON.stringify(paint) : '');
  let p = geos.get(id); if (p) return p;
  p = {}; const colors = { ...model.colors, ...paint };
  for (const [name, part] of Object.entries(model.parts)) {
    const eyes = (part.eyes || []).flatMap(e => [e, [-e[0], e[1], e[2], e[3], -(e[4] || 0), e[5] || 0, e[6] ?? 1]]);
    p[name] = { geo: meshVoxels(part.vox || fill(part.boxes), colors, model.size, part.pivot, eyes), at: (part.pivot || [0, 0, 0]).map(n => n * model.size) };
  }
  geos.set(id, p); return p;
}
export const forget = id => { for (const k of geos.keys()) if (k.startsWith(id + '|')) geos.delete(k); };

export const plain = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0, ...o });

// A living copy of a model: one mesh per part so it can be animated.
export function build(model, paint, mat = plain()) {
  const g = new T.Group(); g.parts = {}; g.mat = mat; g.model = model;
  for (const [n, p] of Object.entries(partsOf(model, paint))) {
    const m = new T.Mesh(p.geo, mat); m.position.set(...p.at); m.castShadow = m.receiveShadow = true; g.add(m); g.parts[n] = m;
  }
  return g;
}
// One merged geometry, for scenery drawn in bulk.
const flat = new Map();
export function solidGeo(model, paint) {
  const id = model.id + '|' + (paint ? JSON.stringify(paint) : ''); if (flat.has(id)) return flat.get(id);
  const pos = [], nor = [], col = [], idx = [];
  for (const { geo, at } of Object.values(partsOf(model, paint))) {
    const o = pos.length / 3, p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) pos.push(p[i] + at[0], p[i + 1] + at[1], p[i + 2] + at[2]);
    for (const n of geo.attributes.normal.array) nor.push(n); for (const n of geo.attributes.color.array) col.push(n); for (const n of geo.index.array) idx.push(n + o);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
  flat.set(id, g); return g;
}

// ---- models the boys make: a 16 x 16 x 22 grid stored as a short string, 4 letters per block ----
export const GRID = [16, 16, 22], B36 = '0123456789abcdefghijklmnopqrstuvwxyz';
export const CRAYONS = ['#ff4d3d', '#ff8f1f', '#ffd23b', '#6fd34a', '#1f9d63', '#27b8c9', '#2f66e8', '#8a4fe0', '#ff79b8', '#ffffff', '#9aa3b2', '#2a2433', '#8a5a34', '#f3c091'];
export const EYE = 'e';
export function pack(v) { let s = ''; for (const [k, c] of v) { const [x, y, z] = unK(k); s += B36[x] + B36[y] + B36[z] + c; } return s; }
export function unpack(s) { const v = new Map(); for (let i = 0; i + 3 < s.length; i += 4) v.set(K(B36.indexOf(s[i]), B36.indexOf(s[i + 1]), B36.indexOf(s[i + 2])), s[i + 3]); return v; }
const crayonColors = Object.fromEntries([...CRAYONS.map((c, i) => [B36[i], c]), [EYE, '#ffffff']]);
export function madeModel(m, id = m.id) {
  const all = unpack(m.vox), v = new Map(), eyes = []; let lo = [99, 99, 99], hi = [-1, -1, -1];
  for (const [k, c] of all) { const p = unK(k); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i] + 1); } if (c !== EYE) v.set(k, c); }
  if (hi[0] < 0) { lo = [7, 0, 10]; hi = [9, 1, 12]; }
  for (const [k, c] of all) if (c === EYE) {
    const [x, y, z] = unK(k), H = (a, b, d) => all.has(K(a, b, d)) && all.get(K(a, b, d)) !== EYE; v.set(k, 'e');
    const f = !H(x, y, z + 1) ? [0, 0, 1] : x >= 8 && !H(x + 1, y, z) ? [1, 0, .4] : x < 8 && !H(x - 1, y, z) ? [-1, 0, .4] : !H(x, y + 1, z) ? [0, 1, .3] : [0, 0, 1];
    eyes.push([x + .5 + f[0] * .55, y + .5 + f[1] * .55, z + .5 + f[2] * .55, 1.05, ...f]);
  }
  const size = [.085, .15, .27][m.big || 0], piv = m.kind === 'bonker' ? [8, lo[1] + 1.5, 11] : [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const model = { id, size: m.kind === 'bonker' ? .075 : size, colors: crayonColors, tall: (hi[1] - lo[1]) * size, wide: Math.max(hi[0] - lo[0], hi[2] - lo[2]) * size, made: true, parts: { body: { vox: v, pivot: piv, rawEyes: eyes } } };
  const p = { body: { geo: meshVoxels(v, crayonColors, model.size, piv, eyes, .05), at: [0, 0, 0] } }; geos.set(id + '||', p); flat.delete(id + '|');
  return model;
}
