// The lay of the land: one big open valley (480 by 480 metres), plus the Heart Chamber far off to the side.
// Also everything solid you can stand on or bump into.
import { T, toon, U, INK, Kit, Batch, MAT } from './ink.js';
import { alongLine, clamp, hills, lerp, noise, seeded, smooth, TAU } from './util.js';

export const AT = { // the important places
  yard: { x: 0, z: 150 }, town: { x: 0, z: 70 }, hutch: { x: 27, z: 92 }, mills: { x: 95, z: 112 }, gate: { x: -103, z: -2 }, hand: { x: -160, z: -42 }, quarry: { x: 150, z: -25 }, door: { x: 171, z: -51 },
  lake: { x: 12, z: -48 }, face: { x: 0, z: -205 }, balcony: { x: 0, z: -148 }, woods: { x: -95, z: 145 }, geysers: { x: 95, z: -110 }, heart: { x: 400, z: 0 },
};
export const PATHS = [
  [[0, 156, 5], [4, 118, 5], [0, 92, 4], [0, 70, 4]],
  [[0, 66, 4], [-40, 54, 3.6], [-60, 42, 3.6], [-82, 18, 5], [-103, -2, 8], [-128, -14, 10], [-150, -26, 11]],
  [[0, 66, 4], [60, 42, 5], [95, 10, 8], [122, -10, 6], [150, -25, 4], [168, -46, 4]],
  [[0, 80, 4], [55, 98, 7], [95, 112, 9]],
  [[0, 62, 4], [-10, 20, 4], [-30, -3, 3.8], [-52, -32, 6], [-50, -78, 9], [-32, -112, 18], [4, -130, 27], [0, -150, 34]],
  [[95, 10, 8], [98, -45, 9], [95, -105, 10]],
  [[0, 150, 5], [-40, 138, 6], [-92, 142, 7]],
];
const RIVER = [[-10, -34], [-20, -16], [-36, 6], [-52, 24], [-66, 46], [-110, 72], [-170, 86], [-245, 92]];
export const HALF = 240, CELL = 2, N = 241;
const ring = (x, z, c) => Math.hypot(x - c.x, z - c.z);

function shape(x, z) {
  let h = 5 + hills(x * .012 + 3, z * .012 + 9) * 5.5 + noise(x * .06, z * .06) * .5;
  h = lerp(h, 4, 1 - smooth(30, 48, ring(x, z, AT.town))); h = lerp(h, 5, 1 - smooth(24, 40, ring(x, z, AT.yard)));
  h = lerp(h, 9 + hills(x * .03, z * .03, 2) * 2.2, 1 - smooth(34, 62, ring(x, z, AT.mills)));
  // canyon in the west: a flat red floor inside a ring of cliffs
  const cn = ring(x, z, { x: -152, z: -38 }), wob = noise(x * .04, z * .04) * 7; h = lerp(h, 11, 1 - smooth(50, 66, cn + wob)); h = Math.max(h, (24 + noise(x * .05, z * .05) * 5) * smooth(56, 61, cn + wob) * (1 - smooth(74, 90, cn + wob)));
  // quarry in the east: steps going down
  const q = ring(x, z, AT.quarry) + noise(x * .05 + 9, z * .05) * 5; if (q < 86) { const up = q > 50 ? 19 : q > 33 ? 12 : 4; const s = lerp(up === 4 ? 4 : up === 12 ? 4 : 12, up, up === 12 ? smooth(33, 35.5, q) : up === 19 ? smooth(50, 52.5, q) : 1); h = lerp(s, h, smooth(62, 86, q)); }
  // the mountain in the north
  h = lerp(h, 34 + noise(x * .05, z * .05) * 1.5, 1 - smooth(66, 104, ring(x, z, AT.face)));
  for (const p of PATHS) { const [d, , ph] = alongLine(p, x, z); h = lerp(h, ph, 1 - smooth(3.5, 13, d)); }
  const e = Math.max(Math.abs(x), Math.abs(z)); h = Math.max(h, (30 + noise(x * .03, z * .03) * 9) * smooth(208, 226, e + noise(x * .05, z * .05) * 5));
  const [rd] = alongLine(RIVER, x, z); h = lerp(-3, h, smooth(4, 10.5, rd)); h = lerp(-5, h, smooth(24, 40, ring(x, z, AT.lake) + noise(x * .07, z * .07) * 5));
  return h;
}
export const grid = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = shape(i * CELL - HALF, j * CELL - HALF);
export const inHeart = x => x > 300;
export function height(x, z) { // the same two triangles per square that are drawn
  if (inHeart(x)) return -4; const u = clamp((x + HALF) / CELL, 0, N - 1.001), v = clamp((z + HALF) / CELL, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  const p = grid[k], q = grid[k + 1], r = grid[k + N], s = grid[k + N + 1]; return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
}
export function slope(x, z) { const e = .7, dx = (height(x + e, z) - height(x - e, z)) / (2 * e), dz = (height(x, z + e) - height(x, z - e)) / (2 * e); return { dx, dz, g: Math.hypot(dx, dz) }; }
export const wet = (x, z) => inHeart(x) ? -1 : 0;   // how high the water is (in the Heart Chamber it is sleepy goo)
export const pathDist = (x, z) => { let d = 99; for (const p of PATHS) d = Math.min(d, alongLine(p, x, z)[0]); return Math.min(d, Math.max(0, ring(x, z, AT.town) - 20)); };

// ------------------------------------------------------------------ colours
const col = h => new T.Color(h);
const GROUND = { meadow: ['#a6d948', '#86c63d'], red: ['#ffb765', '#f79f4c'], violet: ['#c3a4f5', '#a986e8'], snow: ['#e9f3ff', '#c4dcf7'], wood: ['#4fbf83', '#38a873'], yard: ['#e2c987', '#d1b26c'] };
const ROCK = { meadow: '#c98d5e', red: '#e0583f', violet: '#6b4bb8', snow: '#7f8fc4', wood: '#9a6a55', yard: '#b98355' };
for (const k in GROUND) { GROUND[k] = GROUND[k].map(col); ROCK[k] = col(ROCK[k]); }
export function zone(x, z) {
  const w = noise(x * .035 + 5, z * .035) * 9; if (inHeart(x)) return 'heart';
  if (ring(x, z, { x: -152, z: -38 }) + w < 88) return 'red'; if (ring(x, z, AT.quarry) + w < 80) return 'violet'; if (ring(x, z, AT.face) + w < 92) return 'snow';
  if (ring(x, z, AT.woods) + w < 66) return 'wood'; if (ring(x, z, AT.yard) + w * .5 < 30) return 'yard'; return 'meadow';
}
export const PATHCOL = '#f6dfa4';

export function buildLand(scene) {
  const mat = toon(), base = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => { base(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rock, tint; attribute vec2 mix2; varying vec3 vRock, vTint; varying vec2 vMix; varying float vUp, vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = rock; vTint = tint; vMix = mix2; vUp = normal.y; vY = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRock, vTint; varying vec2 vMix; varying float vUp, vY;').replace('#include <color_fragment>', `
      vec3 g = mix( vColor, vTint, step( .1, vMix.y ) ); float pd = vMix.x - 3.; g = mix( g, vec3( ${col(PATHCOL).toArray().map(v => v.toFixed(3)).join(',')} ), step( pd, 0. ) ); g *= 1. - .42 * ( 1. - smoothstep( .07, .12, abs( pd ) ) );
      g = mix( g, vec3( .95, .84, .56 ), step( vY, .75 ) );
      float cliff = step( vUp, .74 ); vec3 rk = vRock * ( .84 + .2 * step( .5, fract( vY * .21 + vMix.y * .35 ) ) + .1 * step( .82, fract( vY * .63 + vMix.y * .2 ) ) );
      g = mix( g, rk, cliff ); g *= 1. - .5 * ( 1. - smoothstep( .0, .035, abs( vUp - .74 ) ) ) * step( vUp, .80 ); diffuseColor.rgb = g;`);
  };
  mat.customProgramCacheKey = () => 'land';
  const M = 8, step = (N - 1) / M, G = new T.Group(); scene.add(G);
  for (let cj = 0; cj < M; cj++) for (let ci = 0; ci < M; ci++) {
    const n = step + 1, P = new Float32Array(n * n * 3), Nn = new Float32Array(n * n * 3), Cc = new Float32Array(n * n * 3), Rk = new Float32Array(n * n * 3), Ti = new Float32Array(n * n * 3), Mx = new Float32Array(n * n * 2), I = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gi = ci * step + i, gj = cj * step + j, k = j * n + i, x = gi * CELL - HALF, z = gj * CELL - HALF, h = (a, b) => grid[clamp(b, 0, N - 1) * N + clamp(a, 0, N - 1)]; P.set([x, h(gi, gj), z], k * 3);
      const nx = h(gi - 1, gj) - h(gi + 1, gj), nz = h(gi, gj - 1) - h(gi, gj + 1), l = Math.hypot(nx, 2 * CELL, nz); Nn.set([nx / l, 2 * CELL / l, nz / l], k * 3);
      const zn = zone(x, z); GROUND[zn][0].toArray(Cc, k * 3); GROUND[zn][1].toArray(Ti, k * 3); ROCK[zn].toArray(Rk, k * 3); Mx.set([Math.min(9, pathDist(x, z)), hills(x * .05, z * .05, 2)], k * 2);
      if (i < step && j < step) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const g = new T.BufferGeometry(); for (const [nm, a, s] of [['position', P, 3], ['normal', Nn, 3], ['color', Cc, 3], ['rock', Rk, 3], ['tint', Ti, 3], ['mix2', Mx, 2]]) g.setAttribute(nm, new T.BufferAttribute(a, s)); g.setIndex(I); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.receiveShadow = true; G.add(m);
  }
  // water, with drawn-on foam lines that follow the shore
  const half = new Uint16Array(N * N); for (let i = 0; i < N * N; i++) half[i] = T.DataUtils.toHalfFloat(clamp(grid[i], -6, 6)); const tex = new T.DataTexture(half, N, N, T.RedFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const water = new T.Mesh(new T.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), uH: { value: tex }, uT: U.t },
    vertexShader: `varying vec3 vP; #include <fog_pars_vertex>\nvoid main(){ vP = position; vec4 mvPosition = modelViewMatrix * vec4( position, 1. ); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>\n}`.replace(/ #include/g, '\n#include'),
    fragmentShader: `uniform sampler2D uH; uniform float uT; varying vec3 vP;\n#include <fog_pars_fragment>\nfloat h2( vec2 p ){ return fract( sin( dot( p, vec2( 12.99, 78.23 ) ) ) * 43758.5 ); }
      void main(){ float d = - texture2D( uH, vP.xz / ${HALF * 2}. + .5 ).r; if ( d < - .5 ) discard; float w = sin( vP.x * .6 + uT ) * .12 + sin( vP.z * .7 - uT * .8 ) * .12;
      vec3 c = mix( vec3( .20, .80, .88 ), vec3( .06, .58, .80 ), step( 1.6 + w, d ) ); c = mix( c, vec3( .05, .45, .72 ), step( 3.2 + w, d ) );
      float foam = step( d + w, .28 ) + step( .86, sin( ( d + w ) * 7. - uT * 1.4 ) ) * step( d, 1.4 ); vec2 q = vP.xz * vec2( .16, .55 ) + vec2( uT * .12, 0. ), f = fract( q ); foam += step( .86, h2( floor( q ) ) ) * step( abs( f.y - .5 ), .07 ) * step( abs( f.x - .5 ), .36 );
      c = mix( c, vec3( 1. ), min( foam, 1. ) ); gl_FragColor = vec4( c, 1. );\n#include <fog_fragment>\n#include <colorspace_fragment>\n}` }));
  water.position.y = 0; scene.add(water); return { land: G, water };
}

// ------------------------------------------------------------------ sky
export function buildSky(scene) {
  const u = { top: { value: col('#1d8fe0') }, mid: { value: col('#7fdcf0') }, low: { value: col('#fff0c2') }, sun: { value: new T.Vector3(-.45, .5, -.55).normalize() }, uDot: U.dot };
  const sky = new T.Mesh(new T.SphereGeometry(500, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1. ); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, low, sun; uniform float uDot; varying vec3 d; void main(){ vec3 v = normalize( d ); float y = v.y;
      vec2 p = mat2( .7071, -.7071, .7071, .7071 ) * gl_FragCoord.xy / ( uDot * 1.6 ), q = fract( p ) - .5; float r = length( q ) * 1.4;
      vec3 c = mix( low, mid, smoothstep( r - .1, r + .1, smoothstep( -.02, .16, y ) ) ); c = mix( c, top, smoothstep( r - .1, r + .1, smoothstep( .16, .75, y ) ) );
      float s = dot( v, sun ); c = mix( c, vec3( 1., .97, .72 ), step( .985, s ) ); gl_FragColor = vec4( c, 1. );\n#include <colorspace_fragment>\n}` }));
  sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
  const k = new Kit(), r = seeded(4); for (let i = 0; i < 9; i++) k.blob(5 + r() * 5, '#ffffff', (i - 4) * 5.4 + r() * 2, r() * 3 + (4 - Math.abs(i - 4)) * 1.3, r() * 6, { d: 2, sy: .75 });
  const b = new Batch(scene, k.geo(), { mat: toon({ fog: false, emissive: 0x6f78b8 }), line: MAT.thin, max: 24, far: 900, cast: false }), list = []; for (let i = 0; i < 20; i++) { const a = r() * TAU, d = 130 + r() * 230; list.push(b.add(Math.cos(a) * d, 75 + r() * 60, Math.sin(a) * d, { ry: r() * TAU, s: .6 + r() * 1.1 })); }
  return { sky, u, clouds: b, drift(dt) { for (const c of list) { c.x += dt * 1.6; if (c.x > 380) c.x = -380; b.set(c); } } };
}

// ------------------------------------------------------------------ solid things
const H = 8, cells = new Map(), key = (i, j) => i * 4096 + j, loose = new Set();
const reach = c => c.r ?? Math.hypot(c.w, c.d) / 2;
function eachCell(c, f) { const r = reach(c); for (let i = Math.floor((c.x - r) / H); i <= Math.floor((c.x + r) / H); i++) for (let j = Math.floor((c.z - r) / H); j <= Math.floor((c.z + r) / H); j++) f(key(i, j)); }
// box: {x,y,z,w,h,d,yaw}  drum: {x,y,z,r,h}   y is the bottom. moves: true for things that move about
export function solid(c) { c.on = true; if (c.w) { c.yaw ||= 0; c.cs = Math.cos(c.yaw); c.sn = Math.sin(c.yaw); } if (c.moves) loose.add(c); else eachCell(c, k => { (cells.get(k) || cells.set(k, []).get(k)).push(c); }); return c; }
export function unsolid(c) { if (!c) return; c.on = false; loose.delete(c); if (!c.moves) eachCell(c, k => { const a = cells.get(k), i = a?.indexOf(c); if (i >= 0) a.splice(i, 1); }); }
export const box = (x, y, z, w, h, d, yaw = 0, o = {}) => solid({ x, y, z, w, h, d, yaw, ...o });
export const drum = (x, y, z, r, h, o = {}) => solid({ x, y, z, r, h, ...o });
function* near(x, z) { const a = cells.get(key(Math.floor(x / H), Math.floor(z / H))); if (a) yield* a; yield* loose; }
export const local = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.cs - dz * c.sn, dx * c.sn + dz * c.cs]; };
const over = (c, x, z, m) => { if (c.r) return Math.hypot(x - c.x, z - c.z) < c.r + m; const [a, b] = local(c, x, z); return Math.abs(a) < c.w / 2 + m && Math.abs(b) < c.d / 2 + m; };
// the highest floor under a body whose feet are at y
export function floor(x, z, y, step = .5) { let h = height(x, z), on = null; for (const c of near(x, z)) if (c.on && !c.big_) { const t = c.y + c.h; if (t > h && t <= y + step && over(c, x, z, .12)) { h = t; on = c; } } return { h, on }; }
export function roof(x, z, y, tall) { for (const c of near(x, z)) if (c.on && c.y > y + .6 && c.y < y + tall && over(c, x, z, -.05)) return c.y; return null; }
// push a round body out of walls. Returns the last thing it touched.
export function shove(b, r, tall, step = .5, skip) {
  let hit = null; for (const c of near(b.x, b.z)) {
    if (!c.on || c === skip || c.y + c.h <= b.y + step || c.y >= b.y + tall) continue;
    if (c.r) { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz), o = c.r + r - d; if (o > 0) { b.x += (dx / (d || 1)) * o; b.z += (dz / (d || 1)) * o; hit = c; b.wx = dx / (d || 1); b.wz = dz / (d || 1); } continue; }
    const [a, q] = local(c, b.x, b.z), hw = c.w / 2, hd = c.d / 2, ca = clamp(a, -hw, hw), cq = clamp(q, -hd, hd); let nx = a - ca, nz = q - cq, d = Math.hypot(nx, nz), o; if (d >= r) continue;
    if (d > 1e-4) { nx /= d; nz /= d; o = r - d; } else { const ex = hw - Math.abs(a), ez = hd - Math.abs(q); if (ex < ez) { nx = Math.sign(a) || 1; nz = 0; o = ex + r; } else { nx = 0; nz = Math.sign(q) || 1; o = ez + r; } }
    const wx = nx * c.cs + nz * c.sn, wz = -nx * c.sn + nz * c.cs; b.x += wx * o; b.z += wz * o; b.wx = wx; b.wz = wz; hit = c;
  } return hit;
}
export const clear = (x, z, r) => { for (const c of near(x, z)) if (c.on && over(c, x, z, r)) return false; return true; };
// is this point inside something solid? (for the camera)
export function inside(x, y, z) { if (!inHeart(x) && height(x, z) > y - .3) return true; for (const c of near(x, z)) if (c.on && y > c.y && y < c.y + c.h + .2 && over(c, x, z, .2)) return true; return false; }
