// The place: a mangrove creek opening onto a wide lagoon, spoil islands, a barrier island with an inlet, and a launch pad to the north.
import { T, U, rng, clamp, lerp, smooth, noise, fbm, patch, depthFor, Geo, M4, canvasTex } from './util.js';

export const PAD = { x: 12, z: -335 };
export const creekX = z => Math.sin((z - 92) * .046) * 15 * smooth(92, 125, z);
const ISLES = [[-62, 22, 17, 1.7], [66, -28, 19, 1.9], [-112, -62, 24, 2.1], [-30, -118, 15, 1.5], [88, 62, 16, 1.6], [-128, 60, 20, 1.6], [70, -150, 20, 1.8]];
export const LIGHT = { x: 163, z: -26 };

export function height(x, z) { // ground height; water is at 0
  const wob = (fbm(x * .035, z * .035, 3) - .5);
  let h = -2.5 + (fbm(x * .013 + 5, z * .013, 3) - .42) * 5.2; h = Math.min(h, -.32); // lagoon floor with sandbars
  // mangrove flats around the creek
  const f = smooth(82, 104, z + wob * 26), c = Math.abs(x - creekX(z));
  h = lerp(h, lerp(-1.9, .12 + wob * .5, smooth(6, 10.5, c + wob * 3)), f);
  // west shore
  h = lerp(h, 1.2 + wob * 2, smooth(-188, -226, x + wob * 40));
  // barrier island, cut by the inlet
  const bx = 172 + wob * 24, d = Math.abs(x - bx), cut = smooth(24, 12, Math.abs(z + 78) + wob * 8);
  let b = lerp(3.1 + wob * 3.4, -4.5, smooth(14, 56, d)); b = lerp(b, -5, cut);
  h = Math.max(h, b); if (x > 200) h = lerp(h, -5, smooth(205, 260, x));
  for (const [ix, iz, r, t] of ISLES) { const q = Math.hypot(x - ix, z - iz) / (r * (1 + wob * .9)); if (q < 1.7) h = Math.max(h, lerp(t, -1.8, smooth(.25, 1.55, q)) + wob * .5); }
  const q = Math.hypot((x - PAD.x) * .75, z - PAD.z); h = Math.max(h, lerp(2.6, -2.5, smooth(52, 84, q + wob * 14)));
  if (q < 48) h = lerp(h, 2.6, smooth(48, 36, q));
  return h;
}

const MAP = { x: -10, z: -90, s: 760 };
export function heightTexture(N) {
  const a = new Uint16Array(N * N), t = new T.DataTexture(a, N, N, T.RedFormat, T.HalfFloatType);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = T.DataUtils.toHalfFloat(height(MAP.x + ((i + .5) / N - .5) * MAP.s, MAP.z + ((j + .5) / N - .5) * MAP.s));
  t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
export const HMAP = new T.Vector3(MAP.x, MAP.z, MAP.s);

// ---- painted textures ---------------------------------------------------------------------------
function leafAtlas() { // 2x2: two mangrove sprays, a fan-palm leaf, a coconut frond
  const S = 1024, H = S / 2;
  const paint = (g, solid) => {
    const r = rng(3); g.fillStyle = solid ? '#2f4a1c' : 'rgba(0,0,0,0)'; g.fillRect(0, 0, S, S); g.lineCap = 'round'; g.fillStyle = '#8d7a66'; g.fillRect(0, 0, 40, 40); // bark patch for distant trunks
    const leaf = (x, y, a, L, W, hue, sat, lit) => {
      g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -W, 0, W); gr.addColorStop(0, `hsl(${hue},${sat}%,${lit + 9}%)`); gr.addColorStop(.48, `hsl(${hue},${sat}%,${lit}%)`); gr.addColorStop(.52, `hsl(${hue + 4},${sat}%,${lit - 8}%)`); gr.addColorStop(1, `hsl(${hue + 6},${sat}%,${lit - 3}%)`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -W, L * .75, -W, L, 0); g.bezierCurveTo(L * .75, W, L * .25, W, 0, 0); g.fill();
      g.strokeStyle = `hsla(${hue - 10},${sat}%,${lit + 20}%,.55)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(2, 0); g.lineTo(L * .92, 0); g.stroke(); g.restore();
    };
    for (let k = 0; k < 2; k++) { // sprays
      g.save(); g.beginPath(); g.rect(k * H, 0, H, H); g.clip(); g.translate(k * H + H / 2, H / 2);
      for (let b = 0; b < 9; b++) {
        const a = b / 9 * 6.28 + r() * .5, R = 120 + r() * 70; g.strokeStyle = '#4d3a26'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke();
        for (let i = 0; i < 9; i++) { const t = .3 + i / 9 * .8, s = i % 2 ? 1 : -1, old = r() < (k ? .035 : .01); leaf(Math.cos(a) * R * t, Math.sin(a) * R * t, a + s * (.55 + r() * .5), 52 + r() * 28, 13 + r() * 5, old ? 48 : 84 + r() * 22, old ? 62 : 40 + r() * 18, old ? 45 : 20 + r() * 17); }
      } g.restore();
    }
    g.save(); g.beginPath(); g.rect(0, H, H, H); g.clip(); g.translate(H / 2, S - 26); // fan
    for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (i / 45 - .5) * 3.5, L = 420 * (1 - .32 * Math.abs(i / 45 - .5) * 2) * (.92 + r() * .1); leaf(0, -70, a, Math.min(L, 440), 11, 78 + r() * 16, 34 + r() * 14, 24 + (i % 2) * 7 + r() * 5); }
    g.fillStyle = '#6d7a36'; g.fillRect(-6, -80, 12, 110); g.restore();
    g.save(); g.beginPath(); g.rect(H, H, H, H); g.clip(); g.translate(H + H / 2, S - 4); // feather frond, tip up
    for (let i = 0; i < 74; i++) { const t = i / 74, y = -t * 495, L = Math.sin(Math.PI * Math.min(1, t * .86 + .16)) * 235 + 16; for (const s of [-1, 1]) leaf(0, y, -Math.PI / 2 + s * (1.12 - t * .5) + (r() - .5) * .08, L, 6.5, 74 + r() * 18, 42 + r() * 14, 23 + r() * 13); }
    g.strokeStyle = '#8a8a45'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -480); g.stroke(); g.restore();
  };
  const mk = solid => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); paint(g, solid); return g.getImageData(0, 0, S, S).data; };
  const rgb = mk(true), al = mk(false), out = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, o = ((S - 1 - y) * S + x) * 4; out[o] = rgb[i]; out[o + 1] = rgb[i + 1]; out[o + 2] = rgb[i + 2]; out[o + 3] = al[i + 3]; }
  const t = new T.DataTexture(out, S, S); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const CELL = [[0, .5], [.5, .5], [0, 0], [.5, 0]];
export function normalFrom(N, hf, k) { // tileable normal map from a height function
  const h = new Float32Array(N * N), o = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = hf(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * k, l = 1 / Math.hypot(dx, dy, 1), i = (y * N + x) * 4; o[i] = (-dx * l * .5 + .5) * 255; o[i + 1] = (-dy * l * .5 + .5) * 255; o[i + 2] = (l * .5 + .5) * 255; o[i + 3] = clamp(h[y * N + x]) * 255; }
  const t = new T.DataTexture(o, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---- plants -------------------------------------------------------------------------------------
function card(g, c, dir, up, w, h, cell, col, flex, ctr) { // one leaf cluster quad whose normals puff outward
  const s = new T.Vector3().crossVectors(up, dir).normalize(), u = new T.Vector3().crossVectors(dir, s).normalize(), [cu, cv] = CELL[cell], n = new T.Vector3(); const ids = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(s, a * w).addScaledVector(u, b * h); n.subVectors(p, ctr).normalize(); n.y += .25; n.normalize(); ids.push(g.v(p.toArray(), n.toArray(), [cu + (a * .49 + .5) * .5, cv + (b * .49 + .5) * .5], col, flex)); }
  g.quad(...ids);
}
const V = (x, y, z) => new T.Vector3(x, y, z);
function mangrove(seed, tall, near, low) { // low = same tree with far fewer triangles, for distance and reflections
  const r = rng(seed), r2 = rng(seed + 500), wood = new Geo(), leaf = new Geo(), bark = (t, a, p) => { const k = clamp(.3 + p.y * .28, .25, 1) * (.8 + r2() * .2); return [k * .98, k * .92, k * .85]; };
  const H = tall * (.85 + r() * .3), lean = V((r() - .5) * 1.6, 0, (r() - .5) * 1.6), top = V(lean.x, H * .62, lean.z), base = V(0, 1.7, 0), hi = near && !low;
  wood.tube([V(0, .9, 0), base, V(lean.x * .4, H * .4, lean.z * .4), top], t => .17 - t * .08, hi ? 7 : 4, bark, t => t * t * .05);
  const nr = near ? 15 : 6;
  for (let i = 0; i < nr; i++) { // arching prop roots
    const a = i / nr * 6.283 + r() * .5, R = 1.1 + r() * 2.3, y0 = 1 + r() * 1.7, pts = [], n = hi ? 6 : 3, ex = r() < .5, a2 = a + (r() - .5) * 2;
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push(V(Math.cos(a + t * .15) * R * (1 - (1 - t) ** 1.9), y0 * (1 - t ** 2.3) + .35 * Math.sin(t * 3.14) - t * 1.5, Math.sin(a + t * .15) * R * (1 - (1 - t) ** 1.9))); }
    wood.tube(pts, t => .062 - t * .026, hi ? 5 : 3, bark);
    if (hi && ex) { const m = pts[3], q = []; for (let k = 0; k <= 3; k++) { const t = k / 3; q.push(V(m.x + Math.cos(a2) * t * .9, m.y + .15 * Math.sin(t * 3) - t * t * (m.y + 1), m.z + Math.sin(a2) * t * .9)); } wood.tube(q, () => .03, 3, bark); }
  }
  const blobs = []; const nb = near ? 9 : 4;
  for (let i = 0; i < nb; i++) { const a = i / nb * 6.283 + r(), d = 1.1 + r() * 2.1, y = H * (.44 + r() * .42); const e = V(lean.x + Math.cos(a) * d, y, lean.z + Math.sin(a) * d), R = 1.15 + r() * .75, f = .3 + r() * .5; blobs.push([e, R]); if (hi) wood.tube([base.clone().lerp(top, f), e.clone().lerp(top, .5).setY(y - .5), e], t => .07 - t * .045, 4, bark, t => t * .1); }
  blobs.push([V(lean.x, H * .86, lean.z), 1.7]);
  if (near) for (let i = 0; i < 4; i++) { const a = r() * 6.283; blobs.push([V(Math.cos(a) * 2.7, 1.9 + r() * .9, Math.sin(a) * 2.7), .75 + r() * .3]); }
  const ctr = V(lean.x * .8, H * .5, lean.z * .8);
  for (const [c, R] of blobs) { const n = Math.round((hi ? 15 : near ? 6 : 8) * R); for (let i = 0; i < n; i++) {
    const d = V(r2() * 2 - 1, r2() * 1.7 - .75, r2() * 2 - 1).normalize(), p = c.clone().addScaledVector(d, R * (.45 + r2() * .5)); p.y = c.y + (p.y - c.y) * .75;
    const f = d.clone().add(V(r2() - .5, r2() * .9, r2() - .5)).normalize(), ao = clamp(.42 + (p.y - H * .3) / H * .95 + d.y * .22, .34, 1.08), s = (hi ? .78 : near ? 1.2 : 1.3) * (.8 + r2() * .5), nc = ctr.clone().lerp(c, .55);
    card(leaf, p, f, V(r2() - .5, 1, r2() - .5), s, s, r2() < .5 ? 0 : 1, [ao, ao * (.95 + r2() * .1), ao * .92], .12 + p.y * .035, nc); } }
  return pack(wood, leaf, hi);
}
function pack(wood, leaf, hi) { // up close wood and leaves are separate materials; far away they are one
  if (hi) return [wood.build(), leaf.build()];
  const o = leaf.count; leaf.p.push(...wood.p); leaf.n.push(...wood.n); leaf.c.push(...wood.c); leaf.f.push(...wood.f); for (let i = 0; i < wood.count; i++) leaf.u.push(.018, .982); for (const i of wood.i) leaf.i.push(o + i); return [null, leaf.build()];
}
function palm(seed, coco, low) {
  const r = rng(seed), wood = new Geo(), leaf = new Geo(), H = coco ? 8 + r() * 3 : 6 + r() * 4, bend = coco ? 2.6 + r() * 1.6 : .5 + r() * .7, pts = [];
  for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(V(bend * t * t, H * t - .4, 0)); }
  wood.tube(pts, t => (coco ? .15 : .21) + .13 * Math.exp(-t * 14) + (coco ? 0 : .05 * smooth(.75, .95, t)), low ? 4 : 8, (t) => { const k = (.72 + .2 * Math.sin(t * H * 14)) * (coco ? 1 : .85); return [k, k * .95, k * .88]; }, t => t * t * .22, .6);
  const top = pts[9], n = coco ? 20 : low ? 22 : 30;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * .3, el = lerp(1.25, coco ? -.55 : -.95, Math.pow(i / n, .85)), L = coco ? 3.3 + r() * .6 : 1.0, dir = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), side = V(-Math.sin(a), 0, Math.cos(a)), dead = i > n - (coco ? 2 : 5);
    const sh = lerp(1.05, .62, i / n), col = dead ? [1.5 * sh, .95 * sh, .55 * sh] : [sh, sh, sh * .9], segs = low ? 2 : 4, W = coco ? .72 : 1.05, [cu, cv] = CELL[coco ? 3 : 2]; let p = top.clone(), d = dir.clone(), rows = [];
    if (!coco) { if (!low) wood.tube([top, top.clone().addScaledVector(dir, .7).add(V(0, .05, 0)), top.clone().addScaledVector(dir, 1.25)], () => .022, 3, [.7, .75, .4], t => .22 + t * .2); p.addScaledVector(dir, 1.15); }
    const step = (coco ? L : 1.75) / segs;
    for (let k = 0; k <= segs; k++) { const t = k / segs, nrm = V().crossVectors(side, d).normalize(), row = []; if (nrm.y < 0) nrm.negate(); const m = nrm.clone().multiplyScalar(.7).add(p.clone().sub(top).normalize().multiplyScalar(.5)).normalize();
      for (const s of [-1, 0, 1]) { const q = p.clone().addScaledVector(side, s * W).addScaledVector(nrm, Math.abs(s) * (coco ? -.18 : .20)); row.push(leaf.v(q.toArray(), m.toArray(), [cu + (s * .49 + .5) * .5, cv + (.01 + t * .98) * .5], col, .22 + t * (coco ? .55 : .3))); }
      rows.push(row); p.addScaledVector(d, step); d.y -= (coco ? 1.3 : 1) / segs; d.normalize(); }
    for (let k = 0; k < segs; k++) for (let j = 0; j < 2; j++) leaf.quad(rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]);
  }
  if (coco) for (let i = 0; i < 6; i++) wood.add(new T.IcosahedronGeometry(.15, 1), M4(top.x + Math.cos(i * 1.05) * .24, top.y - .22 - (i % 2) * .12, top.z + Math.sin(i * 1.05) * .24), [.55, .5, .2], .22);
  return pack(wood, leaf, !low);
}
function palmetto(seed) { const r = rng(seed), g = new Geo(); for (let i = 0; i < 13; i++) { const a = i * 2.4, el = .35 + r() * .8, d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), c = d.clone().multiplyScalar(.75 + r() * .3), k = .65 + r() * .4; card(g, c, V(-d.x * .5, 1, -d.z * .5).normalize(), d, .62, .62, 2, [k * .9, k, k * .85], .12, V(0, -.3, 0)); } return g.build(); }
function grass(seed, oats) { // a clump of curved blades (sea oats get seed heads)
  const r = rng(seed), g = new Geo(), n = oats ? 6 : 7;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, R = r() * .28, x = Math.cos(a) * R, z = Math.sin(a) * R, H = (oats ? 1.0 : .95) * (.55 + r() * .6), b = .18 + r() * .4, w = .024 + r() * .017, dx = Math.cos(a), dz = Math.sin(a), rows = [], head = oats && i < 3, hh = head ? H * 1.35 : H;
    for (let k = 0; k <= 2; k++) { const t = k / 2, px = x + dx * b * t * t * hh, pz = z + dz * b * t * t * hh, py = hh * (t - .12 * t * t), ww = head ? .008 : w * (1 - t * .92), k2 = .3 + t * .75, c = oats ? [k2 * 1.05, k2 * .98, k2 * .5] : [k2 * .72, k2 * .82, k2 * .34];
      rows.push([g.v([px - dz * ww, py, pz + dx * ww], [dx * .4, .9, dz * .4], [0, t], c, t), g.v([px + dz * ww, py, pz - dx * ww], [dx * .4, .9, dz * .4], [1, t], c, t)]); }
    for (let k = 0; k < 2; k++) g.quad(rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0]);
    if (head) { const px = x + dx * b * hh, pz = z + dz * b * hh, py = hh * .88; for (let q = 0; q < 2; q++) { const c = [1.5, 1.15, .62], sx = q ? dx : dz, sz = q ? dz : -dx; g.quad(...[[-.05, -.16], [.05, -.16], [.03, .16], [-.03, .16]].map(([u, v]) => g.v([px + sx * u + dx * (v + .1) * .5, py + v, pz + sz * u + dz * (v + .1) * .5], [0, 1, 0], [0, 0], c, 1))); } }
  } return g.build();
}

// ---- assemble -----------------------------------------------------------------------------------
export function makeLand(q) {
  const G = new T.Group(), solid = [], R = rng(99), perches = [];
  // ground (only what pokes out of the water; the water shader paints the bottom itself)
  { const st = 2.4, X0 = -330, X1 = 250, Z0 = -430, Z1 = 262, nx = Math.round((X1 - X0) / st), nz = Math.round((Z1 - Z0) / st), hs = new Float32Array((nx + 1) * (nz + 1)), id = new Int32Array(hs.length).fill(-1), g = new Geo();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) hs[j * (nx + 1) + i] = height(X0 + i * st, Z0 + j * st);
    const vert = (i, j) => { const k = j * (nx + 1) + i; if (id[k] < 0) { const x = X0 + i * st, z = Z0 + j * st, e = 1.2, n = V(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); id[k] = g.v([x, hs[k], z], n.toArray(), [x * .25, z * .25]); } return id[k]; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; if (Math.max(hs[k], hs[k + 1], hs[k + nx + 1], hs[k + nx + 2]) < -.35) continue; g.quad(vert(i, j), vert(i, j + 1), vert(i + 1, j + 1), vert(i + 1, j)); }
    const nm = normalFrom(256, (x, y) => { let s = 0; const w = (a, b, p) => Math.sin((a * x + b * y) * 6.2832 + p); s = w(3, 14, 0 + 2 * w(2, 1, 0)) * .3 + w(9, 21, w(1, 3, 1) * 2) * .15 + (noise(x * 64, y * 64)) * .5; return s * .5 + .3; }, 1.6);
    const m = patch(new T.MeshStandardMaterial({ roughness: .95, normalMap: nm, normalScale: new T.Vector2(.32, .32), envMapIntensity: .5 }), {
      fragPars: 'float hh2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float vn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh2(i),hh2(i+vec2(1,0)),f.x),mix(hh2(i+vec2(0,1)),hh2(i+vec2(1,1)),f.x),f.y); }',
      frag: /* glsl */`{
        float n = vn2(vWPos.xz*.35)*.6 + vn2(vWPos.xz*1.7)*.28 + vn2(vWPos.xz*9.)*.12; float y = vWPos.y + (n-.5)*.7;
        vec3 sand = mix(vec3(.55,.43,.28), vec3(.72,.60,.42), n); vec3 mud = vec3(.13,.095,.06)*(.7+n*.7); vec3 grn = mix(vec3(.10,.13,.04), vec3(.23,.24,.08), n);
        float beach = smoothstep(120., 135., vWPos.x) ; float creek = smoothstep(84.,100.,vWPos.z)*(1.-beach);
        vec3 c = mix(sand, grn, smoothstep(.75,1.35,y) * mix(1., smoothstep(196.,184.,vWPos.x)*smoothstep(1.6,2.4,y), beach));
        c = mix(c, mud, creek*.9);
        c *= mix(.45, 1., smoothstep(.02,.34, y));            // wet edge
        diffuseColor.rgb = c; }` });
    const mesh = new T.Mesh(g.build(false), m); mesh.receiveShadow = true; G.add(mesh); }

  const atlas = leafAtlas(); q.atlas = atlas;
  const barkN = normalFrom(128, (x, y) => .5 + .25 * Math.sin((x * 5 + Math.sin(y * 12.566) * .25) * 6.2832) * Math.sin(y * 6.2832 * 3) + .25 * noise(x * 32, y * 32), 2.4);
  const leafO = { wind: 'leaf', amt: 1, trans: 1.5, soft: true, frag: 'diffuseColor.a *= 1. + max(0., .5*log2(max(dot(dFdx(vMapUv),dFdx(vMapUv)), dot(dFdy(vMapUv),dFdy(vMapUv)))*1048576.))*.32;' };
  const leafM = patch(new T.MeshLambertMaterial({ map: atlas, color: new T.Color(1.4, 1.38, 1.25), vertexColors: true, alphaTest: .42, side: T.DoubleSide, alphaToCoverage: true }), leafO);
  const leafD = depthFor(leafM, { wind: 'leaf', amt: 1 });
  const woodM = patch(new T.MeshStandardMaterial({ color: 0x9a8670, vertexColors: true, roughness: .9, normalMap: barkN, envMapIntensity: .4 }), { wind: 'leaf', amt: 1 });
  const woodD = depthFor(woodM, { wind: 'leaf', amt: 1 });
  const grassO = { wind: 'grass', amt: 1, trans: 1.3, soft: true };
  const grassM = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), grassO);

  // instanced placement, split into tiles so off-screen plants cost nothing
  const lots = {}; const TILE = 70, tiles = [];
  const put = (kind, x, z, y, s, ry, tint = 1) => { const k = kind + '|' + Math.floor(x / TILE) + '|' + Math.floor(z / TILE); (lots[k] ||= []).push([x, y, z, s, ry, tint]); };
  const KIND = {}, LOW = {};
  for (let i = 0; i < 2; i++) { for (const [K, lo] of [[KIND, false], [LOW, true]]) { K['mn' + i] = mangrove(20 + i, 7.8 + i * .9, true, lo); K['sb' + i] = palm(60 + i, false, lo); K['co' + i] = palm(81 + i, true, lo); } KIND['mf' + i] = mangrove(40 + i, 8.6, false); }
  KIND.pt0 = [null, palmetto(5)]; KIND.pt1 = [null, palmetto(6)]; KIND.gr0 = [null, null, grass(1, false)]; KIND.oa0 = [null, null, grass(3, true)];
  const free = (x, z, d) => solid.every(s => (s.x - x) ** 2 + (s.z - z) ** 2 > d * d);
  const tree = (kind, x, z, s, r) => { put(kind + (R() * 2 | 0), x, z, Math.max(height(x, z), -.7), s, R() * 6.283, .85 + R() * .3); if (r) solid.push({ x, z, r }); };
  // the creek: a tunnel of mangroves
  for (let z = 246; z > 92; z -= 3.9) for (const s of [-1, 1]) { const w = 9.2 + R() * 1.8 + smooth(108, 92, z) * 7; tree('mn', creekX(z) + s * w, z + R() * 2, .92 + R() * .25, 1.1); tree('mn', creekX(z) + s * (w + 4.5 + R() * 2), z + R() * 3, 1 + R() * .25, 1.2); }
  for (let i = 0; i < 420; i++) { const x = (R() - .5) * 230, z = 100 + R() * 150, d = Math.abs(x - creekX(z)); if (d > 18 && height(x, z) > -.2 && free(x, z, 4.4)) tree('mf', x, z, 1 + R() * .3, 1.3); }
  // mangrove fringe on islands and lagoon shores
  for (let i = 0, n = 0; i < 9000 && n < 190; i++) { const x = -215 + R() * 375, z = -190 + R() * 285, h = height(x, z); if (h > -.25 && h < .35 && (noise(x * .03, z * .03) > .42) && free(x, z, 3.7)) { tree(R() < .6 ? 'mn' : 'mf', x, z, .55 + R() * .35, .9); n++; } }
  for (let i = 0, n = 0; i < 6000 && n < 150; i++) { const x = -260 + R() * 60, z = -260 + R() * 420; if (height(x, z) > .4 && free(x, z, 4.6)) { tree('mf', x, z, 1 + R() * .5, 0); solid.push({ x, z, r: 1 }); n++; } }
  // palms, palmetto and grasses on dry ground
  for (let i = 0, n = 0; i < 9000 && n < 135; i++) { const x = -215 + R() * 415, z = -200 + R() * 330, h = height(x, z), isl = x > 130; if (h > (isl ? 1.3 : .95) && !(isl && x > 192) && free(x, z, isl ? 4.2 : 3.4) && Math.hypot(x - LIGHT.x, z - LIGHT.z) > 13) { tree(R() < (isl ? .55 : .3) ? 'co' : 'sb', x, z, .85 + R() * .35, .5); n++; } }
  for (let i = 0, n = 0; i < 9000 && n < 330; i++) { const x = -225 + R() * 420, z = -200 + R() * 330; if (height(x, z) > .95 && x < 190) { put('pt' + (R() * 2 | 0), x, z, height(x, z) - .1, .8 + R() * .9, R() * 6.283, .8 + R() * .35); n++; } }
  for (let i = 0, n = 0; i < 60000 && n < q.grass; i++) { const x = -200 + R() * 390, z = -200 + R() * 320, h = height(x, z), oat = x > 150; if (oat ? h > 1.2 : (h > -.18 && h < 1.4 && noise(x * .06 + 9, z * .06) > .40 && Math.abs(x - creekX(z)) > 8)) { put(oat ? 'oa0' : 'gr0', x, z, h - .04, .9 + R() * .8, R() * 6.283, .8 + R() * .4); n++; } }
  for (let i = 0; i < 130; i++) { const a = R() * 6.283, d = 40 + R() * 22, x = PAD.x + Math.cos(a) * d / .75, z = PAD.z + Math.sin(a) * d; if (height(x, z) > .7 && Math.abs(x - PAD.x) > 16) tree(R() < .5 ? 'sb' : 'mf', x, z, .8 + R() * .3, 0); }

  const dummy = new T.Matrix4(), col = new T.Color(), UP = V(0, 1, 0);
  for (const key in lots) { // layers: 0 always, 1 small stuff not mirrored, 2 mirror only, 3 close-up detail not mirrored
    const [kind] = key.split('|'), L = lots[key]; let shared = null; const T_ = { near: [], low: [], grass: [], c: null, r: 0 };
    for (const lo of [false, true]) { const src = lo ? LOW[kind] : KIND[kind]; if (!src) continue; const hasLow = !!LOW[kind];
      src.forEach((geo, gi) => { if (!geo) return; const [mat, dep] = [[woodM, woodD], [leafM, leafD], [grassM, null]][gi], m = new T.InstancedMesh(geo, mat, L.length);
        L.forEach((p, i) => { m.setMatrixAt(i, dummy.compose(V(p[0], p[1], p[2]), new T.Quaternion().setFromAxisAngle(UP, p[4]), V(p[3], p[3] * (.9 + (i % 5) * .05), p[3]))); if (mat !== woodM) m.setColorAt(i, col.setRGB(p[5], p[5] * (.96 + (i % 7) * .012), p[5] * .95)); });
        m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.receiveShadow = true; T_.c = m.boundingSphere.center; T_.r = m.boundingSphere.radius;
        const minor = mat === grassM || kind.startsWith('pt'); if (dep && !minor) { m.castShadow = true; m.customDepthMaterial = dep; }
        if (minor) { m.layers.set(1); T_.grass.push([m, L.length, mat === grassM]); } else if (hasLow) (lo ? T_.low : T_.near).push(m); G.add(m); }); }
    tiles.push(T_); }

  // far shores: soft tree lines that fade into the haze
  { const g = new Geo(); const line = (pts, h0, seed, c) => { let prev = null; for (let i = 0; i <= 260; i++) { const t = i / 260, x = lerp(pts[0], pts[2], t), z = lerp(pts[1], pts[3], t), h = h0 * (.55 + .5 * fbm(i * .16 + seed, seed, 4) + .25 * noise(i * .9, seed)); const a = [g.v([x, -.2, z], [0, .5, 1], [0, 0], [c * .5, c * .6, c * .3]), g.v([x, h, z], [0, 1, .4], [0, 0], [c, c * 1.15, c * .6])]; if (prev) g.quad(prev[0], a[0], a[1], prev[1]); prev = a; } };
    line([-300, 300, -300, -700], 15, 3, .085); line([-420, -520, -80, -700], 13, 8, .08); line([-300, 268, 220, 268], 13, 5, .07); line([70, -690, 215, -470], 9, 14, .08);
    const m = new T.Mesh(g.build(false), patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), { soft: true })); G.add(m); }

  // man-made things: lighthouse, channel markers, dock, jetty rocks
  const std = (o, p) => patch(new T.MeshStandardMaterial(o), p), kit = new Geo(), W = [1, 1, 1];
  const ly = height(LIGHT.x, LIGHT.z), red = [.62, .075, .045], cyl = (a, b, h, s = 18) => new T.CylinderGeometry(a, b, h, s), box = (a, b, c) => new T.BoxGeometry(a, b, c);
  kit.add(cyl(2.1, 3.3, 25, 26), M4(LIGHT.x, ly + 12, LIGHT.z), red).add(cyl(2.9, 2.5, .5, 26), M4(LIGHT.x, ly + 24.7, LIGHT.z), [.05, .05, .06]).add(cyl(2.8, 2.8, .1, 26), M4(LIGHT.x, ly + 25.8, LIGHT.z), [.05, .05, .06]).add(cyl(.15, 2.0, 1.9, 20), M4(LIGHT.x, ly + 28.9, LIGHT.z), [.05, .05, .06]).add(cyl(1.55, 1.55, .3, 20), M4(LIGHT.x, ly + 25.1, LIGHT.z), W);
  for (let i = 0; i < 10; i++) kit.add(cyl(.05, .05, 2.7, 5), M4(LIGHT.x + Math.cos(i * .628) * 1.55, ly + 26.6, LIGHT.z + Math.sin(i * .628) * 1.55), [.05, .05, .06]);
  kit.add(box(9, 3.4, 6), M4(LIGHT.x + 9, ly + 1.2, LIGHT.z + 4), [.85, .82, .74]).add(cyl(.1, 5.6, 2.6, 4), M4(LIGHT.x + 9, ly + 4.1, LIGHT.z + 4, 0, .785, 0, 1.15, 1, .85), [.35, .1, .07]); solid.push({ x: LIGHT.x, z: LIGHT.z, r: 4 });
  const marks = [[-9, 84, 0], [10, 84, 1], [-22, 40, 0], [24, 30, 1], [-20, -30, 0], [22, -62, 1], [-6, -150, 0], [40, -120, 1], [104, -72, 0], [112, -92, 1]];
  for (const [x, z, k] of marks) { kit.add(cyl(.17, .2, 5.6, 8), M4(x, 1.2, z, .03, 0, .02), [.3, .22, .15]); kit.add(k ? new T.ConeGeometry(.72, 1.1, 3).toNonIndexed() : box(.95, .95, .07), M4(x, 3.5, z + .22, 0, 0, 0, 1, 1, k ? .12 : 1), k ? [.72, .05, .03] : [.02, .34, .12]); solid.push({ x, z, r: .5, post: true }); perches.push(V(x, 4.02, z)); }
  { const X = 134, Z = 26; for (let i = 0; i < 15; i++) { kit.add(box(1.15, .1, 2.4), M4(X - 10 + i * 1.25, .95, Z), [.42 + (i % 3) * .05, .36, .29]); if (i % 3 === 0) for (const s of [-1, 1]) kit.add(cyl(.13, .13, 3.4, 7), M4(X - 10 + i * 1.25, .4, Z + s * 1.15), [.3, .25, .2]); } solid.push({ x: X - 8, z: Z, r: 2 }, { x: X - 4, z: Z, r: 2 }, { x: X, z: Z, r: 2 });
    kit.add(cyl(.1, 4.4, 1.9, 4), M4(X + 14, height(X + 14, Z) + 4.1, Z, 0, .785, 0), [.38, .22, .14]); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.add(cyl(.12, .12, 4, 6), M4(X + 14 + a * 2.4, height(X + 14, Z) + 1.6, Z + b * 2.4), [.4, .33, .26]); perches.push(V(X - 10, 2.1, Z + 1.15)); }
  const kitM = new T.Mesh(kit.build(false), std({ vertexColors: true, roughness: .72, normalMap: null, envMapIntensity: .6 })); kitM.castShadow = kitM.receiveShadow = true; G.add(kitM);
  { const rg = new T.IcosahedronGeometry(1, 1), P = rg.attributes.position; for (let i = 0; i < P.count; i++) { const v = V().fromBufferAttribute(P, i), k = .72 + .5 * noise(v.x * 2.1 + 9, v.y * 2.1 + v.z * 3.3 + 7); P.setXYZ(i, v.x * k, v.y * k * .75, v.z * k); } rg.computeVertexNormals();
    const L = []; for (const z0 of [-96, -58]) for (let i = 0; i < 46; i++) L.push([132 + i * 2.1 + R(), z0 + (R() - .5) * 5 + (z0 < -80 ? -1 : 1) * 1.5, 1 + R() * 1.3]);
    const m = new T.InstancedMesh(rg, std({ color: 0x8a7a64, roughness: .9, flatShading: true, envMapIntensity: .5 }), L.length); L.forEach(([x, z, s], i) => { m.setMatrixAt(i, M4(x, -.2 + R() * .5, z, R() * 3, R() * 6, 0, s * 1.3, s, s)); if (i % 2) solid.push({ x, z, r: s }); }); m.castShadow = m.receiveShadow = true; G.add(m); }
  const lamp = new T.Mesh(new T.SphereGeometry(.7, 12, 10), new T.MeshBasicMaterial({ color: 0xffe2a0 })); lamp.position.set(LIGHT.x, ly + 26.6, LIGHT.z); G.add(lamp);
  const beamG = new T.ConeGeometry(9, 170, 24, 1, true); beamG.translate(0, -85, 0); beamG.rotateX(Math.PI / 2); // apex at the lamp, opening along +z... flipped below
  const beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float t; varying vec3 n, w; void main(){ t = length(position)/170.; n = normalize(mat3(modelMatrix)*normal); vec4 p = modelMatrix*vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'varying float t; varying vec3 n, w; uniform float k; void main(){ vec3 v = normalize(cameraPosition-w); float e = pow(abs(dot(normalize(n),v)), 1.6); gl_FragColor = vec4(vec3(1.,.86,.58)*k*e*pow(1.-min(t,1.),1.8)*.55, 1.); }' });
  const beam = new T.Group(); for (const s of [0, Math.PI]) { const b = new T.Mesh(beamG, beamM); b.rotation.y = s; beam.add(b); } beam.position.copy(lamp.position); G.add(beam);

  return { group: G, tiles, lod(x, z, near) { for (const t of tiles) { const d = Math.hypot(t.c.x - x, t.c.z - z) - t.r; if (t.near.length) { const n = d < near; for (const m of t.near) { m.visible = n; m.layers.set(3); } for (const m of t.low) m.layers.set(n ? 2 : 0); } for (const [m, n, g] of t.grass) { const k = clamp(1.25 - Math.max(0, d) / (g ? 62 : 120)); m.visible = k > .02; m.count = Math.ceil(n * k); } } }, solid, perches, leafM, woodM, lamp, beam, std, height, marks,
    update(t, night) { beam.rotation.y = t * .42; beamM.uniforms.k.value = night; beam.visible = night > .02; lamp.material.color.setRGB(1, .86, .6).multiplyScalar(.8 + night * 7); } };
}
