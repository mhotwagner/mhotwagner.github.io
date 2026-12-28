// Puts things in the valley: trees, houses, junk to smash, cannons, windmills, golden gears.
import { T, Batch, MAT, inked } from './ink.js'; import { G, tell } from './state.js'; import { SHAPE } from './props.js';
import { AT, HALF, box, clear, drum, floor, height, pathDist, slope, unsolid, zone } from './land.js';
import { burst, drop, puff, spark, word } from './fx.js'; import { play } from './sound.js'; import { D, touch } from './save.js'; import { clamp, elastic, pick, rnd, seeded, TAU } from './util.js';

const batches = {};
const BIG = { tree1: 1, tree2: 1, tree3: 1, mast: 1, snowpine: 1, screw: 1, spire: 1, crystal: 1 };
export function batch(kind) { if (batches[kind]) return batches[kind]; const small = /tuft|flower/.test(kind), sway = /tree|tuft|flower|bush/.test(kind); const b = batches[kind] = new Batch(G.scene, SHAPE[kind](), { mat: sway ? MAT.sway : MAT.plain, line: small ? (kind === 'tuft' ? null : MAT.lineSway) : sway ? MAT.lineSway : MAT.line, max: small ? 700 : 420, far: small ? 48 : BIG[kind] ? 150 : 95, cast: !small }); b.kind = kind; b.small = small; G.batches.push(b); return b; }
export const put = (kind, x, z, o = {}) => batch(kind).add(x, o.y ?? height(x, z), z, o);
export function single(shape, x, y, z, ry = 0, s = 1, parent = G.scene, o) { const m = inked(typeof shape === 'string' ? SHAPE[shape]() : shape, o); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); parent.add(m); return m; }
export const use = o => { G.uses.push(o); return o; };

// ------------------------------------------------------------------ things that break
const BREAK = { barrel: { r: .5, h: 1.1, hp: 1, n: [2, 4], cols: ['#ff8a3c', '#ccd6ea'] }, crate: { r: .55, h: 1.05, hp: 1, n: [2, 4], cols: ['#d9a05a', '#b9793f'] }, tv: { r: .55, h: .9, hp: 1, n: [3, 6], cols: ['#5f6fc0', '#bff4e6'] }, boulder: { r: 2.4, h: 4, hp: 3, tough: 2, n: [4, 8], cols: ['#8d83b8', '#a79dd0'], stays: true }, bigcrystal: { r: 2, h: 5, hp: 3, tough: 2, n: [8, 12], cols: ['#ff6ad5', '#ffc4f1'], stays: true }, speaker: { r: .5, h: 2.8, hp: 3, n: [4, 6], cols: ['#c79bff', '#8a5ce0'], stays: true } };
export function smashable(kind, x, z, o = {}) {
  const d = BREAK[kind], id = o.id || (d.stays ? `${kind}${Math.round(x)}_${Math.round(z)}` : null); if (id && D()?.broke[id]) return null; const y = o.y ?? height(x, z), it = put(kind, x, z, { ry: o.ry ?? rnd(TAU), y, s: o.s || 1 });
  const s = { ...d, kind, id, x, y, z, it, left: d.hp, col: drum(x, y, z, d.r * .92, d.h), on: true, wob: 0, ...o }; G.smash.push(s); return s;
}
export function hitSmash(s, dmg, breaks = 1, from) {
  if (!s.on) return false; s.wob = .3; if (s.tough && breaks < s.tough) { play('clonk', 0, .1); spark(s.x, s.y + 1.4, s.z, 5, ['#fff', '#ffd93b']); if (G.t - (G.toughT || -9) > 8) { G.toughT = G.t; tell('tough', s); } return true; }
  s.left -= dmg; play('clank', 0, .05); burst(s.x, s.y + 1, s.z, 4, s.cols); if (s.left > 0) return true; breakNow(s, from); return true;
}
export function breakNow(s, from) {
  s.on = false; s.it.on = false; s.it.b.dirty = true; unsolid(s.col); const big = s.r > 1; play('crash', 0, .06); burst(s.x, s.y + (big ? 1.8 : .6), s.z, big ? 26 : 12, s.cols, { s: big ? .4 : .17, sp: big ? 8 : 5, spread: s.r * .6 }); puff(s.x, s.y + .5, s.z, big ? 10 : 4, { s: big ? .7 : .3, sp: 4 });
  if (big || Math.random() < .3) word(pick(['CRASH!', 'SMASH!', 'KABOOM!', 'CLANG!']), s.x, s.y + (big ? 4 : 1.8), s.z, { col: pick(['#ff4b3e', '#38a7ff', '#ff9a2e']), size: big ? 3 : 1.5 }); drop('scrap', s.x, s.y, s.z, Math.round(rnd(...s.n))); const h = G.hero; if (h && h.hp < h.max && Math.random() < .3) drop('heart', s.x, s.y, s.z);
  if (s.stays) { D().broke[s.id] = 1; touch(); } else s.back = G.t + 90; tell('broke', s, from);
}
export function fell(t) { if (t.down) return; t.down = G.t; unsolid(t.col); play('crash', 0, .12); burst(t.it.x, t.it.y + 2.4, t.it.z, 9, ['#8bdc4f', '#5fc451', '#a5704a'], { s: .3 }); t.dir = rnd(TAU); }

// ------------------------------------------------------------------ planting
const keep = []; export const keepClear = (x, z, r) => keep.push([x, z, r]);
const free = (x, z, r) => { for (const [a, b, c] of keep) if ((x - a) ** 2 + (z - b) ** 2 < (c + r) ** 2) return false; return true; };
function plant() {
  const r = seeded(77), S = HALF - 14, trees = { meadow: ['tree1', 'tree1', 'tree2', 'tree3'], wood: ['mast', 'mast', 'tree1'], red: ['screw', 'spire'], violet: ['crystal', 'crystal', 'spire'], snow: ['snowpine'], yard: ['screw'] }, chance = { meadow: .3, wood: .85, red: .3, violet: .4, snow: .5, yard: .14 };
  for (let i = 0; i < 3800; i++) { const x = (r() * 2 - 1) * S, z = (r() * 2 - 1) * S, h = height(x, z), k = zone(x, z), a = r(), b = r(); if (a > chance[k] || h < 1 || h > 31.5 && k !== 'snow' || slope(x, z).g > .55 || pathDist(x, z) < 6 || !free(x, z, 2.5)) continue; const kind = trees[k][Math.floor(b * trees[k].length)]; if (!clear(x, z, 2.6)) continue; const s = .8 + r() * .6, it = put(kind, x, z, { ry: r() * TAU, s, y: h - .15 }); it.tree = { it, col: drum(x, h, z, (kind === 'spire' ? 1.3 : kind === 'crystal' ? .8 : .5) * s, 5 * s) }; G.trees.push(it.tree); }
  for (let i = 0; i < 1500; i++) { const x = (r() * 2 - 1) * S, z = (r() * 2 - 1) * S, h = height(x, z), k = zone(x, z), b = r(); if (h < 1 || slope(x, z).g > .7 || pathDist(x, z) < 4.5 || !free(x, z, 1)) continue; const kind = k === 'red' ? 'redrock' : b < .4 ? 'rock' : k === 'violet' || k === 'snow' ? 'rock' : 'bush'; if (b > .7 && kind !== 'bush') continue; const s = .5 + r() * .8; put(kind, x, z, { ry: r() * TAU, s, y: h - .1 }); if (s > .75 && kind !== 'bush') drum(x, h, z, s * .95, s); }
  for (let i = 0; i < 15000; i++) { const x = (r() * 2 - 1) * S, z = (r() * 2 - 1) * S, h = height(x, z), k = zone(x, z), b = r(); if (h < 1 || k === 'red' || k === 'yard' || slope(x, z).g > .7 || pathDist(x, z) < 3.6) continue; if (k === 'violet' || k === 'snow') { if (b > .25) continue; } const kind = b < .84 ? 'tuft' : b < .92 ? 'gearflower' : 'gearflower2'; put(kind, x, z, { ry: r() * TAU, s: .7 + r() * .7, y: h - .05 }); }
}
function junk() {
  const r = seeded(5), kinds = ['barrel', 'crate', 'tv']; const heap = (x, z, n, rad) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * rad, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (height(X, Z) > .6 && slope(X, Z).g < .6 && clear(X, Z, .6)) smashable(kinds[Math.floor(r() * 3)], X, Z); } };
  heap(-9, 146, 9, 7); heap(12, 142, 8, 6); heap(-6, 126, 5, 5); heap(9, 110, 5, 4); heap(-20, 78, 4, 4); heap(16, 48, 4, 4);
  for (const [x, z, n] of [[-34, 40, 4], [-74, 30, 5], [-90, 10, 4], [-140, -6, 6], [-176, -20, 5], [-150, -78, 6], [40, 54, 5], [80, 22, 5], [104, -2, 4], [142, -10, 5], [160, -36, 5], [70, 88, 5], [112, 118, 6], [88, 128, 5], [-60, 142, 5], [-100, 130, 6], [-112, 160, 6], [-40, -50, 5], [-56, -84, 5], [94, -60, 5], [84, -112, 6], [-22, -118, 4], [30, -96, 5], [8, 16, 4], [40, 20, 4], [-60, 90, 5], [44, 130, 5]]) heap(x, z, n, 7);
}
// steps, for going up in the world. yaw: which way is up
export function stairs(x, z, y0, y1, yaw, w = 4, kind = 'step', run = 1) { const n = Math.ceil((y1 - y0) / .46); for (let i = 0; i < n; i++) { const d = i * run, X = x + Math.sin(yaw) * d, Z = z + Math.cos(yaw) * d, h = (i + 1) * (y1 - y0) / n; box(X, y0 - 1, Z, w, h + 1, run + .02, yaw); const it = put(kind, X, Z, { y: y0 - 1, ry: yaw, s: 1 }); sized(it, w, h + 1, run + .02); } return [x + Math.sin(yaw) * n * run, z + Math.cos(yaw) * n * run]; }
export function sized(it, w, h, d) { const m = new T.Matrix4().compose(new T.Vector3(it.x, it.y, it.z), new T.Quaternion().setFromEuler(new T.Euler(0, it.ry, 0)), new T.Vector3(w, h, d)); it.m.copy(m); it.b.dirty = true; return it; }
// a platform you can stand on
export function deck(x, y, z, w, h, d, yaw = 0, kind = 'plank') { sized(put(kind, x, z, { y, ry: yaw }), w, h, d); return box(x, y, z, w, h, d, yaw); }

// ------------------------------------------------------------------ zoom cannons
export const CANNONS = [{ id: 'town', name: 'Rattletown', x: -15, z: 56 }, { id: 'yard', name: 'Scrapyard', x: 14, z: 152 }, { id: 'mills', name: 'Windmills', x: 82, z: 118 }, { id: 'canyon', name: 'Red Canyon', x: -122, z: -4 }, { id: 'quarry', name: 'Crystal Quarry', x: 132, z: -2 }, { id: 'lake', name: 'North Lake', x: -56, z: -58 }, { id: 'woods', name: 'Antenna Woods', x: -84, z: 134 }, { id: 'mountain', name: 'The Mountain', x: -14, z: -141 }];
export const GEARS = [[0, 4, 104, 0], [-9, 0, 62, 7.6], [27, 0, 74, 8], [-34, 0, 98, 15], [12, 0, -48, 1.2], [-52, 0, 26, 1], [66, 0, 88, 1.2], [104, 0, 96, 12.4], [130, 0, 130, 1.2], [-118, 0, 152, 1.2], [-78, 0, 168, 1.2], [-100, 0, 120, 9], [95, 0, -110, 12], [80, 0, -128, 9], [150, 0, 26, 1.2], [104, 0, -48, 9], [-160, 0, -42, 7], [-136, 0, -70, 1.2], [-184, 0, -10, 1.2], [-40, 0, -110, 1.2], [40, 0, -108, 1.2], [60, 0, 0, 5], [-20, 0, 150, 6], [44, 0, -20, 1.2], [0, 0, -140, 1.4], [-200, 0, 88, 2]];

export function buildWorld() {
  G.trees = [];
  for (const [x, z, r] of [[0, 70, 25], [27, 92, 13], [-34, 98, 9], [0, 150, 22], [-160, -42, 34], [-103, -2, 11], [171, -51, 10], [0, -150, 18], [0, -205, 62], [-62, 40, 13], [-30, -3, 13], [78, 104, 7], [104, 96, 7], [100, 130, 7], [95, -110, 12], [150, -25, 8], [122, -58, 6], [152, 14, 6]]) keepClear(x, z, r);
  for (const c of CANNONS) keepClear(c.x, c.z, 4); quarrySteps(); town(); mills(); yard(); landmarks(); plant(); junk();
  for (const c of CANNONS) { const y = height(c.x, c.z); c.y = y; c.g = single('cannon', c.x, y, c.z, Math.atan2(-c.x, -c.z)); drum(c.x, y, c.z, 1.5, 2.3); use({ x: c.x, y, z: c.z, r: 4, icon: 'cannon', label: () => 'Zoom Cannon', fn: () => G.ui.cannon(c) }); }
  GEARS.forEach(([x, , z, up], i) => { const y = Math.max(height(x, z), 0) + (up || 1.2), g = { i, x, y, z, m: single('gear', x, y, z), t: i }; G.gears.push(g); });
  return batches;
}
// Big steps from the bottom of the quarry up to the first ledge, one for each miner up there.
function quarrySteps() { const Q = AT.quarry; for (const [tx, tz] of [[186, -10], [158, 14], [122, -58]]) { const a = Math.atan2(tx - Q.x, tz - Q.z), sx = Math.sin(a), cz = Math.cos(a); let r = 14; while (r < 60 && height(Q.x + sx * r, Q.z + cz * r) < 11.4) r += .5; const low = r - 11.5; stairs(Q.x + sx * low, Q.z + cz * low, height(Q.x + sx * low, Q.z + cz * low), height(Q.x + sx * (r + 1), Q.z + cz * (r + 1)), a, 5, 'step', .72); keepClear(Q.x + sx * (r - 6), Q.z + cz * (r - 6), 8); } }
const wall = (x, z, r, h) => drum(x, height(x, z), z, r, h);
function town() {
  const at = (s, x, z, ry, r, h) => { single(s, x, height(x, z), z, ry); wall(x, z, r, h); };
  at('clocktower', 0, 52, 0, 1.9, 9.5); at('canhouse', -20, 66, 1.35, 3.1, 5.2); at('kettle', -14, 84, 2.4, 2.9, 4.9); at('bolthouse', 19, 62, -1.2, 2.7, 6); at('dish', 14, 50, -.5, 2.1, 4); at('vending', 11, 82, -2.4, 1.9, 5.5); G.shopAt = { x: 11, z: 82 };
  for (const [x, z] of [[-6, 60], [6, 60], [-8, 76], [8, 73], [0, 92], [-24, 58], [20, 80]]) { put('lamp', x, z); wall(x, z, .3, 3.5); }
  for (const [x, z, ry] of [[-5, 90, 2.6], [-30, 52, -1.7]]) put('sign', x, z, { ry });
  for (const [x, z, ry, l, y] of [[-61.8, 39.8, .742, 25, 4], [-29.8, -2.8, .7, 27, 4.1]]) { const b = single('bridge', x, y, z, ry); b.scale.z = l / 19; box(x, y - .5, z, 5, .5, l, ry); }
  // the Scrap Stack: a wobbly tower to climb
  const X = -34, Z = 98, y = height(X, Z); G.stack = { x: X, z: Z, y }; const cols = ['crate', 'plank', 'slab']; drum(X, y, Z, 2, 12.4); for (let i = 0; i < 9; i++) sized(put(cols[i % 3 ? 1 : 2], X, Z, { y: y + i * 1.38, ry: i * .5 }), 3.4 - i * .06, 1.36, 3.4 - i * .06);
  for (let i = 0; i < 15; i++) { const a = i * .74, r = 3.7; deck(X + Math.cos(a) * r, y + i * .92, Z + Math.sin(a) * r, 2.5, .5, 2.2, -a, i % 2 ? 'plank' : 'slab'); }
}
export const MILLS = [{ x: 78, z: 104 }, { x: 104, z: 96 }, { x: 100, z: 130 }];
function mills() { for (const m of MILLS) { m.y = height(m.x, m.z); const ry = Math.atan2(95 - m.x, 112 - m.z); m.g = single('mill', m.x, m.y, m.z, ry); drum(m.x, m.y, m.z, 2.3, 9.4); m.s = single('sails', m.x + Math.sin(ry) * 2.4, m.y + 9, m.z + Math.cos(ry) * 2.4, ry); m.v = 0; m.draft = { x: m.x - Math.sin(ry) * 5, z: m.z - Math.cos(ry) * 5, r: 2.6, y0: m.y, y1: m.y + 17, v: 9, on: false }; G.drafts.push(m.draft); } }
function yard() { // where you wake up
  const b = single('crate', 0, 5, 156, 0, 1); b.scale.setScalar(3); b.visible = false; G.birthBox = b; for (const [x, z, s, ry] of [[-14, 160, 1, .4], [16, 162, .9, 2], [-20, 146, .8, 1.2]]) { single('cogarch', x, height(x, z) - 1, z, ry, s); box(x, height(x, z) - 2, z, 11 * s, 9 * s, 1.4 * s, ry); }
  for (const [x, z] of [[-10, 158], [10, 157]]) { single('cart', x, height(x, z), z, x); wall(x, z, 1.2, 1.4); }
}
function landmarks() {
  // giant pipes that dip in and out of the ground (they turn out to be veins)
  for (const [x, z, ry, s] of [[-70, -40, .5, 1.1], [-95, -52, .3, 1], [60, -70, 2.5, 1.2], [92, -50, 2.7, 1], [-24, -90, 1.4, 1.1], [36, -118, 1.8, 1.2], [118, -40, 2.7, .8]]) { const y = height(x, z) - 1.5; single('veinpipe', x, y, z, ry, s); for (const k of [-1, 1]) drum(x + Math.cos(ry) * 8 * s * k, y - 4, z - Math.sin(ry) * 8 * s * k, 1.2 * s, 8 * s); G.veins = (G.veins || []).concat({ x, y, z, ry, s }); }
  for (const [x, z, ry, s] of [[46, 20, .4, 1], [-120, 104, 1.1, 1.2], [150, 90, 2, 1.3], [30, 178, .2, 1.2]]) { const y = height(x, z) - 1.6; single('cogarch', x, y, z, ry, s); box(x, y, z, 11.5 * s, 7.4 * s, 1.3 * s, ry); }
  G.geysers = [[95, -110], [84, -126], [106, -124]].map(([x, z], i) => { const y = height(x, z); single('geyser', x, y, z); const d = { x, z, r: 2.2, y0: y, y1: y + 17, v: 13, on: false, wet: true, ph: i * 2.6 }; G.drafts.push(d); return d; });
}

// ------------------------------------------------------------------ every frame
let cullT = 0; const look = new T.Vector3();
export function stepWorld(dt) {
  for (const m of MILLS) { m.v += ((m.on ? 1.5 : 0) - m.v) * Math.min(1, dt * .8); m.s.rotation.z += m.v * dt; }
  for (const d of G.geysers) { const p = (G.t + d.ph) % 7.8, on = p < 3.4; if (on && !d.on) play('splash', 0, .2); d.on = on; }
  for (const d of G.drafts) if (d.on && Math.random() < dt * 26) { const a = rnd(TAU), r = rnd(d.r); const h = G.hero; if (h && Math.abs(h.x - d.x) + Math.abs(h.z - d.z) < 90) d.wet ? puff(d.x + Math.cos(a) * r * .4, d.y0 + 1, d.z + Math.sin(a) * r * .4, 1, { s: .5, up: 0, life: 1 }) : 0, spark(d.x + Math.cos(a) * r, d.y0 + rnd(d.y1 - d.y0) * .7, d.z + Math.sin(a) * r, 1, ['#ffffff', '#c9f6ff'], { sp: .1, up: 0, g: -16, s: .09, life: .9 }); }
  for (const g of G.gears) { if (!g.m.visible) continue; g.m.rotation.y += dt * 2; g.m.position.y = g.y + Math.sin(G.t * 2 + g.t) * .15; }
  for (const s of G.smash) { if (s.wob > 0 && s.on) { s.wob -= dt; s.it.rz = Math.sin(s.wob * 50) * Math.max(0, s.wob) * .4; s.it.b.set(s.it); } if (!s.on && s.back && G.t > s.back && G.hero && Math.hypot(G.hero.x - s.x, G.hero.z - s.z) > 40) { s.on = s.it.on = true; s.back = 0; s.left = s.hp; s.it.rz = 0; s.it.b.set(s.it); s.col = drum(s.x, s.y, s.z, s.r * .92, s.h); } }
  for (const t of G.trees) if (t.down) { const a = G.t - t.down, it = t.it; if (a < 1) { it.rx = Math.min(1.5, a * a * 2.4) * Math.cos(t.dir); it.rz = Math.min(1.5, a * a * 2.4) * Math.sin(t.dir); it.b.set(it); } else if (a < 1.5) { it.sy = it.s0 = it.s0 || it.s; it.b.set(it); } else if (a > 45) { if (a > 46.2) { t.down = 0; it.s = it.sy = it.s0; it.rx = it.rz = 0; it.b.set(it); t.col.on = true; t.col = drum(t.col.x, t.col.y, t.col.z, t.col.r, t.col.h); } else { it.rx = it.rz = 0; it.s = it.sy = it.s0 * Math.max(.01, elastic((a - 45) / 1.2)); it.b.set(it); } } else if (a > 4 && it.s > .02) { it.s = it.sy = .01; it.b.set(it); puff(it.x, it.y + .6, it.z, 5); } }
  G.sky.drift(dt); cullT -= dt; const c = G.cam, now = cullT <= 0; if (now) cullT = .15; c.getWorldDirection(look); const l = Math.hypot(look.x, look.z) || 1, kx = c.position.x - look.x / l * 6, kz = c.position.z - look.z / l * 6;
  for (const b of [...G.batches, G.sky.clouds]) if (now || b.dirty) b.cull(kx, kz, look.x / l, look.z / l, b.far > 500 ? 1 : G.far || 1);
}
export const standAt = (x, z) => floor(x, z, 200, 200).h;
