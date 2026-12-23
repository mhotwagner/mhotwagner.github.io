// Turns a place's LAND map into ground, cliffs, grass and sea.
import * as T from './three.module.min.js';
import { LAND } from '../world/index.js';
import { soft, setFinish, stuff, weak } from './vox.js';

export const SEA = -.02;
const hash = (x, y, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
export const shared = { time: { value: 0 }, dent: { value: 0 }, heroes: { value: [new T.Vector4(0, -99, 0, 0), new T.Vector4(0, -99, 0, 0)] }, view: { value: [new T.Vector3(-9999, 0, 0), new T.Vector3(-9999, 0, 0)] }, peek: { value: 90 } };

// Thumb marks, pressed into anything made of clay. They shift a little a few times a second, like stop-motion film.
export function clayMat(mat, { scale = 1 } = {}) { const was = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { was?.call(mat, s, r); dents(s, scale); }; mat.customProgramCacheKey = () => 'clay' + scale + (was ? was.toString().length : 0); return mat; }
function dents(s, scale) {
  s.uniforms.uDent = shared.dent;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;\n#ifdef USE_INSTANCING\nvO+=instanceMatrix[3].xyz;\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uDent;')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(uDent>0.){vec3 q=vO*${(8 * scale).toFixed(1)}+floor(uDent*7.)*.37;
      vec3 w=q+1.7*sin(q.yzx*.63+1.3);vec3 dn=cos(w)*.6+cos(w.yzx*2.3+q)*.4+cos(w.zxy*5.1)*.22;normal=normalize(normal+dn*.115);}`)
    .replace('#include <opaque_fragment>', `if(uDent>0.){float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight+=diffuseColor.rgb*rim*.45;}
      #include <opaque_fragment>`);
}
// Slow cloud shadows, and a see-through hole wherever scenery is between the camera and a hero.
export function weather(mat, { hole = true, sway = false } = {}) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = shared.time; s.uniforms.uView = shared.view; s.uniforms.uPeek = shared.peek;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);
        ${sway ? 'float sw=max(0.,transformed.y-.3)*.035;transformed.x+=sin(uTime*1.5+wp.x*.7+wp.z)*sw;transformed.z+=cos(uTime*1.1+wp.z*.6)*sw;' : ''}
        #else
        vec4 wp=modelMatrix*vec4(transformed,1.);
        #endif
        vW=wp.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uTime,uPeek;uniform vec3 uView[2];')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${hole ? 'for(int i=0;i<2;i++){float d=distance(gl_FragCoord.xy,uView[i].xy);if(vViewPosition.z<uView[i].z&&d<uPeek){float k=smoothstep(uPeek*.55,uPeek,d);if(fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25))+.1)>k*.9+.08)discard;}}' : ''}
        float c1=sin(vW.x*.16+uTime*.11)+sin(vW.z*.21-uTime*.07+vW.x*.07)+sin((vW.x+vW.z)*.09+uTime*.05);
        diffuseColor.rgb*=mix(1.,.72,smoothstep(.75,1.5,c1));`);
  }; return clayMat(mat);
}

setFinish(m => clayMat(m, { scale: 1.6 }));

export class Ground {
  constructor(place, bridge) {
    this.g = new T.Group(); this.place = place; this.bridge = bridge;
    this.mat = weather(stuff({ vertexColors: true, roughness: .95 }));
    this.mesh = new T.Group(); this.g.add(this.mesh);
    this.makeGrass(); this.makeSea(place); this.rebuild();
  }
  at(x, y) { const r = this.place.land[y]; return (r && r[x]) || '.'; }
  tile(x, y) {
    const c = this.at(x, y);
    if (c === '.') return -1; if (c === '=') return this.bridge ? .4 : -1;
    if (this.place.inside && (c === '#' || c === '_')) return 2.3;
    if (c === '#') return 2.6 + Math.floor(hash(x >> 1, y >> 1, 3) * 3) * .45 + Math.floor(hash(x, y, 9) * 2) * .22;
    if (c === '/') return .85;
    const low = c.toLowerCase(); return (low === 's' ? .22 : .4) + (c !== low ? .9 : 0);
  }
  h(x, z) { return this.heights[(Math.round(z) + 1) * (this.w + 2) + Math.round(x) + 1] ?? -1; }

  rebuild() {
    const { land } = this.place, H = this.d = land.length, W = this.w = land[0].length;
    const hs = this.heights = new Float32Array((W + 2) * (H + 2)).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) hs[(y + 1) * (W + 2) + x + 1] = this.tile(x, y);
    const at = (x, y) => x < -1 || y < -1 || x > W || y > H ? -1 : hs[(y + 1) * (W + 2) + x + 1];
    if (soft()) return this.rebuildClay(at);
    const pos = [], col = [], idx = [], c = new T.Color(), cc = {}, C = h => cc[h] ||= new T.Color(h);
    const quad = (p, colr, k) => { const i = pos.length / 3; p.forEach((v, j) => { pos.push(v[0], v[1], v[2]); const s = k[j]; col.push(colr.r * s, colr.g * s, colr.b * s); }); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const B = .09, tufts = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = at(x, y), ch = this.at(x, y); if (h < 0) continue;
      const kind = LAND[ch.toLowerCase()], rock = ch === '#', plank = ch === '=';
      const tops = rock ? ['#9a93a8', '#8d869b', '#a7a0b3'] : plank ? ['#c98a4b', '#bd7f42', '#d39858'] : ch === '/' ? ['#c9925a', '#be8850', '#d39d66'] : (kind || LAND.g).top;
      const N = (i, j) => at(x + i, y + j), low = (i, j) => N(i, j) < h - .1, hi = (i, j) => N(i, j) > h + .1;
      if (plank) { for (let i = 0; i < 3; i++) { const z0 = y - .5 + i / 3, z1 = z0 + .29, q = C(tops[(i + y) % 3]); quad([[x - .56, h, z0], [x - .56, h, z1], [x + .56, h, z1], [x + .56, h, z0]], q, [1, 1, 1, 1]); quad([[x - .56, h, z1], [x - .56, h - .16, z1], [x + .56, h - .16, z1], [x + .56, h, z1]], q, [.6, .5, .5, .6]); }
        const s = N(-1, 0) < 0 ? -1 : 1, px = x + s * .5; for (const [a, b] of [[-.06, .06]]) quad([[px + a, h + .55, y + .2], [px + a, h - .9, y + .2], [px + b, h - .9, y + .2], [px + b, h + .55, y + .2]], C('#8a5a34'), [1, .6, .6, 1]); quad([[px - .04, h + .55, y - .5], [px - .04, h + .55, y + .5], [px + .06, h + .55, y + .5], [px + .06, h + .55, y - .5]], C('#a87446'), [1, 1, 1, 1]); continue; }
      const g = [-.5, -.5 + B, 0, .5 - B, .5];
      const vy = (i, j) => { const ex = i === 0 ? -1 : i === 4 ? 1 : 0, ez = j === 0 ? -1 : j === 4 ? 1 : 0; return h - ((ex && low(ex, 0)) || (ez && low(0, ez)) || (ex && ez && low(ex, ez) && 1) ? .07 : 0); };
      const ao = (i, j) => { let k = 1; const ex = i <= 1 ? -1 : i >= 3 ? 1 : 0, ez = j <= 1 ? -1 : j >= 3 ? 1 : 0, edge = i === 0 || i === 4 || j === 0 || j === 4 ? .62 : .84; if ((ex && hi(ex, 0)) || (ez && hi(0, ez)) || (ex && ez && hi(ex, ez))) k = edge; return k; };
      let flat = true; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (low(i, j) || hi(i, j)) flat = false;
      if (flat) { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) quad([[x - .5 + i / 2, h, y - .5 + j / 2], [x - .5 + i / 2, h, y + j / 2], [x + i / 2, h, y + j / 2], [x + i / 2, h, y - .5 + j / 2]], C(tops[Math.floor(hash(x * 2 + i, y * 2 + j, 1) * tops.length)]), [1, 1, 1, 1]); }
      else for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        c.copy(C(tops[Math.floor(hash(x * 2 + (i > 1), y * 2 + (j > 1), 1) * tops.length)]));
        quad([[x + g[i], vy(i, j), y + g[j]], [x + g[i], vy(i, j + 1), y + g[j + 1]], [x + g[i + 1], vy(i + 1, j + 1), y + g[j + 1]], [x + g[i + 1], vy(i + 1, j), y + g[j]]], c, [ao(i, j), ao(i, j + 1), ao(i + 1, j + 1), ao(i + 1, j)]);
      }
      const side = rock ? '#7f788e' : (kind || LAND.g).side, lip = tops[1];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = Math.max(N(dx, dz), -1.4); if (n >= h - .04) continue;
        let t = h - .07, band = 0;
        while (t > n) {
          const b = Math.max(n, band === 0 && !rock ? t - .12 : t - .34 - hash(x + dx, y + dz, band) * .16), k = b <= n + .01 && n > -1 ? .62 : 1, sh = .9 + hash(x * 3 + dx, y * 3 + dz, band + 5) * .16;
          c.copy(C(band === 0 && !rock ? lip : side)); if (band) c.multiplyScalar(sh);
          const a = [x + (dx ? dx * .5 : -.5), y + (dz ? dz * .5 : -.5)], e = [x + (dx ? dx * .5 : .5), y + (dz ? dz * .5 : .5)];
          const [p, q] = dx > 0 || dz < 0 ? [e, a] : [a, e];
          quad([[p[0], t, p[1]], [p[0], b, p[1]], [q[0], b, q[1]], [q[0], t, q[1]]], c, [1, k, k, 1]); t = b; band++;
        }
      }
      if (kind?.grass) { const s = this.stuffAt?.(x, y); if (s && s !== ' ') continue; const n = ch.toLowerCase() === 'j' ? 5 : 4; for (let i = 0; i < n; i++) if (hash(x, y, i + 20) < .62) tufts.push([x + hash(x, y, i) - .5, h, y + hash(y, x, i + 7) - .5, ch.toLowerCase() === 'j', hash(x, y, i + 40)]); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx.length / 3 && pos.length / 3 > 65535 ? new T.Uint32BufferAttribute(idx, 1) : idx);
    geo.computeVertexNormals(); this.lay([geo]);
    this.sow(tufts); this.coast((x, y) => at(Math.round(x), Math.round(y)) > -.5);
  }
  lay(geos) { for (const m of this.mesh.children) m.geometry.dispose(); this.mesh.clear(); for (const g of geos) { const m = new T.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; this.mesh.add(m); } }
  sow(tufts) {
    const c = new T.Color(), m = new T.Object3D(), gr = this.grass; this.plant(weak.on ? tufts.filter((_, i) => i % 3 === 0) : tufts, c, m, gr);
  }
  plant(tufts, c, m, gr) {
    const n = Math.min(tufts.length, 5000);
    for (let i = 0; i < n; i++) { const [a, b, d, jung, r] = tufts[i]; m.position.set(a, b, d); m.rotation.y = r * 6.28; m.scale.setScalar(.75 + r * .7); m.updateMatrix(); gr.setMatrixAt(i, m.matrix); gr.setColorAt(i, c.set(jung ? '#4fb35c' : '#93db55').multiplyScalar(.88 + r * .3)); }
    gr.count = n; gr.instanceMatrix.needsUpdate = true; if (gr.instanceColor) gr.instanceColor.needsUpdate = true;
  }

  // The same map as one soft sheet of clay: rounded coasts, slumped cliffs, paths with wandering edges.
  rebuildClay(at) {
    const H = this.d, W = this.w, OFF = [-.41, -.14, .14, .41], n = (W + 2) * 4, m = (H + 2) * 4, pos = [], nor = [], col = [], idx = [], cc = {}, C = h => cc[h] ||= new T.Color(h), c = new T.Color(), tufts = [];
    const wob = (x, z) => Math.sin(x * 1.9 + z * .7) * .5 + Math.sin(z * 2.3 - x * 1.1) * .5, H0 = (x, y) => { const ch = this.at(x, y); return ch === '=' ? -1 : ch === '_' ? .85 : at(x, y); };
    const X = new Float32Array(n * m), Y = new Float32Array(n * m), Z = new Float32Array(n * m), use = new Uint8Array(n * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const tx = (i >> 2) - 1, ty = (j >> 2) - 1, k = j * n + i, h = H0(tx, ty), wx = tx + OFF[i & 3], wz = ty + OFF[j & 3], bend = this.place.inside ? 0 : .17, x = wx + Math.sin(wz * 1.3 + wx * .4) * bend, z = wz + Math.sin(wx * 1.45 - wz * .3 + 2) * bend; X[k] = x; Z[k] = z; Y[k] = h < -.5 ? -1.3 : h + wob(x, z) * (this.at(tx, ty) === '#' ? .1 : this.place.inside ? 0 : .025); }
    const X0 = X.slice(), Y0 = Y.slice(), Z0 = Z.slice(), cl = (v, o, r) => Math.max(o - r, Math.min(o + r, v));
    for (let q = 0; q < 9; q++) { const A = X.slice(), B = Y.slice(), D = Z.slice(); for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, l = k - 1, r = k + 1, u = k - n, d = k + n; const hi = Math.max(B[l], B[r], B[u], B[d], B[k]), lo = Math.min(B[l], B[r], B[u], B[d], B[k]); if (hi - lo < .12) continue; X[k] = cl(A[k] * .45 + (A[l] + A[r] + A[u] + A[d]) * .1375, X0[k], .34); Z[k] = cl(D[k] * .45 + (D[l] + D[r] + D[u] + D[d]) * .1375, Z0[k], .34); Y[k] = cl(B[k] * .45 + (B[l] + B[r] + B[u] + B[d]) * .1375, Y0[k], .1); } }
    const NX = new Float32Array(n * m), NY = new Float32Array(n * m), NZ = new Float32Array(n * m), F = new Float32Array(n * m).fill(1);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, l = i ? k - 1 : k, r = i < n - 1 ? k + 1 : k, u = j ? k - n : k, d = j < m - 1 ? k + n : k, ax = X[r] - X[l], ay = Y[r] - Y[l], az = Z[r] - Z[l], bx = X[d] - X[u], by = Y[d] - Y[u], bz = Z[d] - Z[u]; let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const q = Math.hypot(nx, ny, nz) || 1; NX[k] = nx / q; NY[k] = ny / q; NZ[k] = nz / q; F[k] = 1 - Math.max(0, Math.min(.4, ((Y[l] + Y[r] + Y[u] + Y[d]) / 4 - Y[k]) * 1.4)); }
    const patch = (x, z) => Math.max(-1, Math.min(.99, (Math.sin(x * .8 + Math.sin(z * .6) * 1.7) + Math.sin(z * .9 + Math.sin(x * .7 + 1) * 1.6)) * .62));
    const tops = ch => ch === '#' ? ['#9a93a8', '#8d869b', '#a7a0b3'] : ch === '/' ? ['#c9925a', '#be8850', '#d39d66'] : ch === '_' ? ['#c98a4b', '#bd7f42', '#d39858'] : (LAND[ch.toLowerCase()] || LAND.g).top, wall = this.place.wall;
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i, b = a + n, d = b + 1, e = a + 1, hi = Math.max(Y[a], Y[b], Y[d], Y[e]), lo = Math.min(Y[a], Y[b], Y[d], Y[e]); if (hi < -1.1) continue;
      let k = a; for (const q of [b, d, e]) if (Y[q] > Y[k]) k = q; const mx = (X[a] + X[d]) / 2, mz = (Z[a] + Z[d]) / 2, steep = hi - lo > .17; let tx = ((k % n) >> 2) - 1, ty = (Math.floor(k / n) >> 2) - 1, ch = this.at(tx, ty);
      if (!steep && !this.place.inside) { const w = .32, wx = Math.round(mx + wob(mz * 2.1, mx) * w), wz = Math.round(mz + wob(mx * 1.7, mz) * w), o = this.at(wx, wz); if (LAND[o.toLowerCase()] && LAND[ch.toLowerCase()] && Math.abs(H0(wx, wz) - H0(tx, ty)) < .3) { ch = o; tx = wx; ty = wz; } }
      const rock = ch === '#', kind = LAND[ch.toLowerCase()]; if (steep) { const t = (hi + lo) / 2, lip = !rock && !wall && kind && at(tx, ty) - t < .12; c.copy(C(lip ? kind.top[1] : rock ? wall || '#7f788e' : ch === '_' ? '#a87446' : (kind || LAND.g).side)); } else c.copy(C(rock && wall ? wall : tops(ch)[this.place.inside && kind ? (tx + ty) & 1 : Math.floor((patch(mx, mz) * .5 + .5) * 2.99)]));
      if (!this.place.inside) c.multiplyScalar(.96 + hash(i, j, 2) * .07); const i0 = pos.length / 3;
      for (const q of [a, b, d, e]) { pos.push(X[q], Y[q], Z[q]); nor.push(NX[q], NY[q], NZ[q]); col.push(c.r * F[q], c.g * F[q], c.b * F[q]); } idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
    const box = (x, y, z, w, h, d, hex) => { const q = C(hex); for (const [nx, ny, nz, v] of [[0, 1, 0, [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]], [0, 0, 1, [[-1, 1, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1]]], [1, 0, 0, [[1, 1, 1], [1, -1, 1], [1, -1, -1], [1, 1, -1]]], [-1, 0, 0, [[-1, 1, -1], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1]]]]) { const i0 = pos.length / 3; for (const p of v) { pos.push(x + p[0] * w, y + p[1] * h, z + p[2] * d); nor.push(nx * .7 + p[0] * .3, ny * .7 + p[1] * .3, nz * .7 + p[2] * .3); const s = p[1] < 0 ? .7 : 1; col.push(q.r * s, q.g * s, q.b * s); } idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); } };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const h = at(x, y), ch = this.at(x, y); if (ch === '=' && h > 0) { for (let i = 0; i < 3; i++) box(x, h - .07 + hash(x, y, i) * .03, y - .34 + i / 3, .57, .08, .14, ['#c98a4b', '#bd7f42', '#d39858'][(i + y) % 3]); for (const s of [-1, 1]) if (at(x + s, y) < 0) { box(x + s * .56, .5, y, .07, .55, .07, '#8a5a34'); box(x + s * .56, .95, y, .05, .05, .55, '#a87446'); } }
      const kind = LAND[ch.toLowerCase()]; if (h > 0 && kind?.grass) { const g = kind.tuft || 4; for (let i = 0; i < g; i++) if (hash(x, y, i + 20) < .62) tufts.push([x + (hash(x, y, i) - .5) * .8, h, y + (hash(y, x, i + 7) - .5) * .8, ch.toLowerCase() === 'j', hash(x, y, i + 40)]); }
    }
    // cut the sheet into squares, so only the ones on screen are drawn
    const parts = new Map(); for (let q = 0; q < idx.length; q += 6) { const v = idx[q] * 3, key = Math.floor((pos[v] + 1) / 11) + Math.floor((pos[v + 2] + 1) / 11) * 100; let l = parts.get(key); if (!l) parts.set(key, l = []); l.push(idx[q] * 1); }
    this.lay([...parts.values()].map(l => { const n = l.length, A = new Float32Array(n * 12), B = new Float32Array(n * 12), D = new Float32Array(n * 12), I = new Uint16Array(n * 6); l.forEach((f, q) => { for (let a = 0; a < 12; a++) { A[q * 12 + a] = pos[f * 3 + a]; B[q * 12 + a] = nor[f * 3 + a]; D[q * 12 + a] = col[f * 3 + a]; } const o = q * 4; I.set([o, o + 1, o + 2, o, o + 2, o + 3], q * 6); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(A, 3)); g.setAttribute('normal', new T.BufferAttribute(B, 3)); g.setAttribute('color', new T.BufferAttribute(D, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; }));
    this.sow(tufts); this.coast((x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, q = (i, j) => H0(x0 + i, y0 + j) > -.5 ? 1 : 0; return q(0, 0) * (1 - u) * (1 - v) + q(1, 0) * u * (1 - v) + q(0, 1) * (1 - u) * v + q(1, 1) * u * v > .47; });
  }

  makeGrass() {
    const pos = [], nor = [], col = [];
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4, r = .07, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .035, l = .24 + (i % 2) * .08, lx = Math.cos(a) * .1, lz = Math.sin(a) * .1, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
      pos.push(x - px, 0, z - pz, x + px, 0, z + pz, x + lx, l, z + lz); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); col.push(.6, .6, .6, .6, .6, .6, 1.12, 1.12, 1.12); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const mat = stuff({ vertexColors: true, side: T.DoubleSide, roughness: 1 });
    mat.onBeforeCompile = s => { s.uniforms.uTime = shared.time; s.uniforms.uH = shared.heroes;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;uniform vec4 uH[2];').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.);float k=position.y*position.y*9.;vec2 push=vec2(sin(uTime*2.+wp.x*.8+wp.z*.5),cos(uTime*1.6+wp.z*.9))*.09;
        for(int i=0;i<2;i++){vec2 d=wp.xz-uH[i].xz;float l=length(d);if(l<.85&&abs(uH[i].y-wp.y)<.7)push+=normalize(d+.001)*(.85-l)*1.1;}
        vec4 off=inverse(instanceMatrix)*vec4(push.x*k,0.,push.y*k,0.);transformed+=off.xyz;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);'); 
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
    this.grass = new T.InstancedMesh(g, mat, 5000); this.grass.frustumCulled = false; this.grass.receiveShadow = true; this.g.add(this.grass);
  }

  // how far each bit of sea is from land, so the shader can draw shallows and foam
  coast(at) {
    const S = 4, P = 12, W = (this.w + P * 2) * S, H = (this.d + P * 2) * S, D = new Float32Array(W * H).fill(99);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at((i + .5) / S - P - .5, (j + .5) / S - P - .5)) D[j * W + i] = 0;
    const st = (i, a, w) => { const v = D[a] + w; if (v < D[i]) D[i] = v; };
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; st(k, k - 1, 1); st(k, k - W, 1); st(k, k - W - 1, 1.414); st(k, k - W + 1, 1.414); }
    for (let j = H - 2; j > 0; j--) for (let i = W - 2; i > 0; i--) { const k = j * W + i; st(k, k + 1, 1); st(k, k + W, 1); st(k, k + W + 1, 1.414); st(k, k + W - 1, 1.414); }
    const data = new Uint8Array(W * H * 4); for (let i = 0; i < D.length; i++) { data[i * 4] = Math.min(255, D[i] / S * 25); data[i * 4 + 3] = 255; }
    this.dist?.dispose(); const t = this.dist = new T.DataTexture(data, W, H); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
    this.seaMat.uniforms.uD.value = t; this.seaMat.uniforms.uR.value.set(-P - .5, -P - .5, this.w + P * 2, this.d + P * 2);
  }
  makeSea(place) {
    const [shallow, deep] = place.sea || ['#19b5bd', '#0b5f9a'];
    this.seaMat = new T.ShaderMaterial({ uniforms: { uTime: shared.time, uD: { value: null }, uR: { value: new T.Vector4() }, a: { value: new T.Color(shallow) }, b: { value: new T.Color(deep) }, sky: { value: new T.Color(place.sky || '#bfe9f2') } },
      vertexShader: 'varying vec3 vW;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: `varying vec3 vW;varying float vZ;uniform float uTime;uniform sampler2D uD;uniform vec4 uR;uniform vec3 a,b,sky;
        float n2(vec2 p){return sin(p.x*1.3+uTime*.7)*sin(p.y*1.7-uTime*.5)+.5*sin(p.x*2.9-p.y*2.1+uTime*.9);}
        void main(){vec2 u=(vW.xz-uR.xy)/uR.zw;float d=texture2D(uD,clamp(u,0.,1.)).r*10.2;vec2 e=max(abs(u-.5)-.5,0.)*uR.zw;d+=length(e);
        float w=n2(vW.xz)*.16+n2(vW.xz*2.3+4.)*.07;
        vec3 c=mix(a,b,smoothstep(.3,7.,d+w*2.));c=mix(c+vec3(.16,.2,.12),c,smoothstep(0.,1.5,d+w));
        float cell=floor(vW.x*3.)+floor(vW.z*3.)*57.;
        float foam=smoothstep(.24,.17,d+w*.55);
        float r=fract(uTime*.16+w*.25);float ring=smoothstep(.1,.02,abs(d-.2-(1.-r)*1.5))*(1.-abs(r*2.-1.));
        float sp=pow(max(0.,n2(vW.xz*vec2(1.1,2.6)+uTime*.2)),7.)*.35*smoothstep(.6,2.,d);
        c=mix(c,vec3(1.),clamp(foam*.9+ring*.55+sp*.4,0.,1.));
        c=mix(c,sky,smoothstep(45.,120.,vZ));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    const m = new T.Mesh(new T.PlaneGeometry(500, 500), this.seaMat); m.rotation.x = -Math.PI / 2; m.position.set(30, SEA, 20); this.g.add(m); this.sea = m;
  }
  tint(sea, sky) { const u = this.seaMat.uniforms, [a, b] = sea || ['#19b5bd', '#0b5f9a']; u.a.value.set(a); u.b.value.set(b); u.sky.value.set(sky || '#bfe9f2'); this.sea.visible = !this.place.inside; }
  dispose() { this.lay([]); this.mat.dispose(); this.grass.dispose(); this.grass.geometry.dispose(); this.dist?.dispose(); this.seaMat.dispose(); this.sea.geometry.dispose(); }
}
