// The adventure: heroes, creatures, bonking, treasure, buildings and goals.
import * as T from './three.module.min.js';
import { MODELS, THINGS, CREATURES, RESPAWN, BONKERS, HATS, BUILDINGS, PLACES, HEROES, SUITS, HAIRS, SKINS, PEOPLE } from '../world/index.js';
import { build, solidGeo, madeModel, plain, soft, stuff, weak } from './vox.js';
import { Ground, SEA, shared, weather } from './terrain.js';
import * as S from './save.js';
import { play, speak, mood } from './sound.js';

const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k, pick = a => a[Math.floor(Math.random() * a.length)];
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .5, 260);
export const hooks = { place: [], setup: [], teardown: [], update: [], loaded: [], use: [], want: [], strike: [] }; // the story, the houses and the train plug in here
const hemi = new T.HemisphereLight(0xd6f0ff, 0xb08a68, 1.55); scene.add(hemi);
const sun = new T.DirectionalLight(0xffe0b0, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035;
Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 70 }); scene.add(sun, sun.target);

export const G = { place: null, heroes: [], foes: [], pals: [], shots: [], waves: [], spots: [], pads: [], mode: 'title', t: 0, shake: 0, stop: 0, ui: {}, idle: [], view: { zoom: 1, x: 0, z: 0 } };
// for slower devices: smaller, simpler shadows
export function lite() { G.lite = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
export const root = new T.Group(); scene.add(root);
const W = () => S.world();

// ------------------------------------------------------------------ models by name, shipped or made
const madeCache = {};
export function modelOf(id) {
  if (MODELS[id]) return MODELS[id]; const m = S.get(id); if (!m || m.gone) return null;
  if (madeCache[id]?.t !== m.t) madeCache[id] = { t: m.t, model: madeModel(m, id + '-' + m.t) }; return madeCache[id].model;
}
export function defOf(kind) {
  if (CREATURES[kind]) return { ...CREATURES[kind], kind, model: MODELS[CREATURES[kind].model] };
  const m = S.get(kind), model = modelOf(kind); if (!model) return null; const big = m.big || 0;
  return { kind, model, brain: { hop: 'hop', walk: 'charge', fly: 'buzz' }[m.move] || 'hop', move: m.move, hp: [3, 7, 14][big], speed: [2.6, 2.2, 2][big], sees: 7, bolts: [3, 6, 12][big], xp: [2, 5, 10][big], made: true, job: m.job };
}
const heroPaint = d => ({ s: SUITS[d.suit][0], o: SUITS[d.suit][1], h: HAIRS[d.hair], d: HAIRS[d.hair] === '#2a1d1a' ? '#4a3050' : '#23202f', k: SKINS[d.skin] });
export const heroDoc = id => S.get('hero-' + id) || { k: 'hero', id, xp: 0, lvl: 1, bolts: 0, bonker: 'stick', hat: null, buddy: null, ...(({ suit, hair, skin }) => ({ suit, hair, skin }))(HEROES.find(h => h.id === id)) };
export const saveHero = d => S.put('hero-' + d.id, d);
export function dressed(d, bonk = true) {
  const g = build(MODELS.hero, heroPaint(d)); g.tool = null;
  g.wear = () => {
    g.hat?.removeFromParent(); g.tool?.removeFromParent(); g.hat = g.tool = null;
    if (d.hat && MODELS[d.hat]) { g.hat = new T.Mesh(solidGeo(MODELS[d.hat]), g.mat); g.hat.castShadow = true; g.hat.position.y = -9 * .072 + .03; g.parts.head.add(g.hat); }
    if (bonk) { const m = BONKERS[d.bonker] ? MODELS[BONKERS[d.bonker].model] : modelOf(d.bonker) || MODELS.stick; g.tool = m.made ? build(m, null, g.mat) : new T.Mesh(solidGeo(m), g.mat); g.tool.traverse(o => { o.castShadow = true; }); g.tool.position.set(-.04, -.27, .02); g.tool.rotation.x = 1.25; if (!m.made) g.tool.position.z += 0; g.parts.armR.add(g.tool); }
  }; g.wear(); return g;
}
export const bonkerOf = d => { const b = BONKERS[d.bonker]; if (b) return b; let best = BONKERS.stick; for (const k in W().bonkers) if (BONKERS[k]?.power > best.power) best = BONKERS[k]; return { ...best, reach: 1.8, trick: best.trick === 'slash' ? 'slash' : undefined, own: true }; };
export const maxHearts = h => Math.min(12, 4 + W().hearts + Math.floor(h.d.lvl / 2));
export const xpFor = l => 6 + l * 5;

// ------------------------------------------------------------------ little bits: debris, dust, stars, pick-ups, comic words
const NB = 600, bitMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), stuff({ roughness: .8 }), NB), bits = []; bitMesh.frustumCulled = false; bitMesh.castShadow = true; scene.add(bitMesh);
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const O = new T.Object3D(), C = new T.Color(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < NB; i++) { bits.push({ life: 0 }); bitMesh.setMatrixAt(i, HIDE); bitMesh.setColorAt(i, C.set('#fff')); } let bi = 0;
export function burst(x, y, z, n, cols, { sp = 4, up = 4, s = .13, life = .9, g = 14, spread = .3 } = {}) {
  for (let i = 0; i < n; i++) { const b = bits[bi], a = rnd(6.283), v = rnd(.4, 1) * sp; Object.assign(b, { x: x + rnd(-spread, spread), y: y + rnd(-spread, spread) * .5, z: z + rnd(-spread, spread), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.4, 1) * up, s: s * rnd(.6, 1.4), life: life * rnd(.7, 1.2), max: life, g, r: rnd(6), vr: rnd(-9, 9) }); bitMesh.setColorAt(bi, C.set(pick(cols))); bi = (bi + 1) % NB; }
  bitMesh.instanceColor.needsUpdate = true;
}
const dust = (x, y, z, n = 5) => burst(x, y + .1, z, n, ['#fff6e0', '#eeddb8'], { sp: 2, up: 1.6, s: .15, life: .5, g: 2 });
const NP = 160, picks = [], pickMesh = { bolt: new T.InstancedMesh(solidGeo(MODELS.bolt), plain({ metalness: .35, roughness: .35, emissive: 0x6a3a00 }), NP), heart: new T.InstancedMesh(solidGeo(MODELS.heart), plain({ emissive: 0x500010 }), 30) };
for (const m of Object.values(pickMesh)) { m.frustumCulled = false; m.castShadow = true; m.count = 0; scene.add(m); }
export function drop(kind, x, y, z, n = 1) { for (let i = 0; i < n && picks.length < NP; i++) { const a = rnd(6.283), v = rnd(1.2, 3); picks.push({ kind, x, y: y + .3, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(4, 7), t: 0 }); } }
const words = []; const wordTex = {};
export function word(txt, x, y, z, { col = '#ffc62b', size = 1.1, life = .8 } = {}) {
  const k = txt + col; if (!wordTex[k]) { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 512; c.height = 160; q.font = '400 104px "Titan One",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 26; q.strokeStyle = '#2a1a2e'; q.strokeText(txt, 256, 84, 480); q.fillStyle = col; q.fillText(txt, 256, 84, 480); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; wordTex[k] = t; }
  const s = new T.Sprite(new T.SpriteMaterial({ map: wordTex[k], depthTest: false, transparent: true, toneMapped: false })); s.renderOrder = 9; s.position.set(x, y, z); scene.add(s); words.push({ s, t: 0, life, size, r: rnd(-.25, .25) });
}
const RUSTY = ['#b4532a', '#d98a4e', '#8a3a22', '#7c7f8c'], STARS = ['#ffc62b', '#fff4dc', '#ff8a1f'];

// ------------------------------------------------------------------ loading a place
const idx = (x, y) => y * G.gw + x;
export const surf = (x, z) => { const h = G.ground.h(x, z), X = Math.round(x), Z = Math.round(z); if (X < 0 || Z < 0 || X >= G.gw || Z >= G.gh) return -1; const t = G.top[idx(X, Z)]; return t > h ? t : h; };
export const block = (x, y, h) => { if (x >= 0 && y >= 0 && x < G.gw && y < G.gh) G.top[idx(x, y)] = h ? G.ground.h(x, y) + h : -9; };
export const placeById = id => { for (const f of hooks.place) { const p = f(id); if (p) return p; } return PLACES.find(p => p.id === id) || S.get('isle-' + id); };

// The light, the sky and the sea of a place. Some places have a `dawn`: how they look once a good deed is done.
export function light(p = G.place) {
  const d = p.dawn && met(p.dawn.need) ? { ...p, ...p.dawn } : p, l = d.light || { sun: ['#ffe0b0', 3.4], air: ['#d6f0ff', '#b08a68', 1.55], fog: [34, 95] }, sky = d.sky || '#bfe9f2';
  sun.color.set(l.sun[0]); sun.intensity = l.sun[1]; hemi.color.set(l.air[0]); hemi.groundColor.set(l.air[1]); hemi.intensity = l.air[2]; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, ...l.fog); G.motes = l.motes; G.dawned = d !== p; G.ground?.tint(d.sea, sky);
}
const bridgeUp = p => p.bridge ? met(p.bridge) : !!W().built.bridge;
export function load(id) {
  const p = placeById(id) || PLACES[0]; root.clear(); G.ground?.dispose();
  Object.assign(G, { place: p, foes: [], pals: G.pals.filter(q => q.owner), shots: [], waves: [], spots: [], pads: [], idle: [], people: [], things: new Map(), inst: {}, talker: null, rocket: null, meteor: null, fire: null, focus: null, reach: null, gw: p.land[0].length, gh: p.land.length }); picks.length = 0;
  G.ground = new Ground(p, bridgeUp(p)); root.add(G.ground.g); G.top = new Float32Array(G.gw * G.gh).fill(-9); light(p);
  // every spot in the map, whether or not its time has come
  const all = G.allSpots = [], seen = {};
  for (let y = 0; y < G.gh; y++) for (let x = 0; x < G.gw; x++) { const c = p.stuff[y][x]; if (c === ' ') continue; const s = p.spots?.[c]; if (!s) continue; const q = { ...s, c, id: p.id + c + (s.many ? '_' + (seen[c] = (seen[c] || 0) + 1) : ''), x, z: y }; if (s.hero && s.fire) { all.push({ c, id: q.id + 'f', x, z: y, fire: true }); delete q.fire; q.x += 1.4; q.z += .5; } all.push(q); }
  G.spots = all.filter(due); G.start = all.find(s => s.start) || { x: G.gw / 2, z: G.gh / 2 };
  scenery(); creatures();
  for (const s of G.spots) setup(s);
  if (p.id === 'crash') { for (const [k, n] of Object.entries(W().freed)) if (!CREATURES[k]?.person) for (let i = 0; i < Math.min(n, k === 'rex' ? 1 : 3); i++) villager(k); for (const m of S.list('make').filter(m => m.kind === 'creature' && m.job === 'friend').slice(-10)) villager(m.id); } if (!p.mine && !p.home) wildOnes();
  G.ui.boss?.(null); mood(p.tune || 0); G.view.x = G.start.x; G.view.z = G.start.z; for (const f of hooks.loaded) f(p);
}
// Some spots come and go with the story: `when` something is true, `until` something else is.
const due = s => (!s.when || met(s.when)) && !(s.until && met(s.until)) && !(s.hero && G.heroes.some(h => h.d.id === s.hero)) && !(s.item && W().opened[s.id]);
let duty = 0;
export function settle() {
  const leaving = s => s.person && G.foes.some(f => f.happy && !f.gone && f.def.person && f.kind === PEOPLE[s.person]?.model); // a freed boss trots off before it turns up as a neighbour
  for (const s of G.allSpots) { const on = due(s) && !leaving(s), was = G.spots.includes(s); if (on === was) continue; if (on) { G.spots.push(s); setup(s, true); } else { G.spots.splice(G.spots.indexOf(s), 1); for (const f of hooks.teardown) f(s); s.g?.removeFromParent(); s.g = null; } G.reach = null; }
  const p = G.place; if (p.dawn && !G.dawned && met(p.dawn.need)) light(p); if (p.bridge && !G.ground.bridge && met(p.bridge)) raiseBridge(); G.ui.goal?.();
}
function raiseBridge() { G.ground.bridge = true; G.ground.rebuild(); G.reach = null; play('build'); for (let y = 0; y < G.gh; y++) for (let x = 0; x < G.gw; x++) if (G.ground.at(x, y) === '=') burst(x, .5, y, 3, ['#c98a4b', '#8a5a34'], { up: 5 }); }
// scenery is drawn in bulk, one batch per kind
const sceneMat = { still: weather(plain({ roughness: .9 })), sway: weather(plain({ roughness: .9 }), { sway: true }) };
const keyThing = Object.fromEntries(Object.entries(THINGS).map(([k, t]) => [t.key, k])), keyFoe = Object.fromEntries(Object.entries(CREATURES).map(([k, t]) => [t.key, k]));
export { keyThing, keyFoe };
export function scenery() {
  for (const m of Object.values(G.inst)) root.remove(m); for (const t of G.things.values()) if (t.def.solid) block(t.x, t.z, 0); G.inst = {}; G.things.clear();
  const p = G.place, by = {}; const taken = new Set();
  for (const s of G.spots) if (s.build && BUILDINGS[s.build].wide) for (const [x, y] of footprint(s)) taken.add(idx(x, y));
  for (let y = 0; y < G.gh; y++) for (let x = 0; x < G.gw; x++) { const k = keyThing[p.stuff[y][x]]; if (!k || taken.has(idx(x, y))) continue; if (!p.mine && THINGS[k].stays && W().broke[p.id + '_' + x + '_' + y]) continue; if (G.ground.h(x, y) < 0 || p.rail && Math.abs(y - p.rail) < 2) continue; (by[k] ||= []).push([x, y]); }
  for (const [k, at] of Object.entries(by)) {
    const def = THINGS[k], m = new T.InstancedMesh(solidGeo(MODELS[def.model], null, weak.on && ['tree', 'palm', 'pine', 'bush', 'bigshroom', 'boulder', 'rock'].includes(k)), ['tree', 'palm', 'pine', 'weeds', 'bush', 'flowers', 'fernleaf'].includes(k) ? sceneMat.sway : sceneMat.still, at.length); m.castShadow = !weak.on || !!def.solid; m.receiveShadow = !weak.on; m.frustumCulled = false;
    at.forEach(([x, y], i) => { const r = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758) % 1, big = def.spin ? .85 + r * .35 : 1, t = { k, def, x, z: y, i, m, y: G.ground.h(x, y), rot: def.spin ? Math.floor(r * 40) : k === 'boulder' ? Math.floor(r * 4) * 1.57 : 0, s: big, wob: 0 }; G.things.set(idx(x, y), t); (m.list ||= []).push(t); setThing(t); if (def.solid) block(x, y, def.solid); });
    G.inst[k] = m; root.add(m);
  }
}
function setThing(t, sq = 1) { O.position.set(t.x, t.y, t.z); O.rotation.set(t.wob, t.rot, t.wob * .6); O.scale.set(t.s * (2 - sq), t.s * sq, t.s * (2 - sq)); O.updateMatrix(); (t.mx ||= new T.Matrix4()).copy(O.matrix); t.m.stale = true; }
// Only the scenery around the camera is sent to be drawn. This is what keeps slow tablets moving.
let cullT = 0;
function cull(dt) {
  cullT -= dt; const v = G.view, all = cullT <= 0, far = 15 + 9 * (v.zoom || 1) + (G.mode === 'title' ? 12 : 0); if (all) cullT = .2;
  for (const m of Object.values(G.inst)) { if (!all && !m.stale) continue; m.stale = false; let n = 0; for (const t of m.list) if (!t.gone && Math.abs(t.x - v.x) < far * 1.25 && t.z - v.z < far * .62 && v.z - t.z < far * 1.2) m.setMatrixAt(n++, t.mx); m.count = n; m.instanceMatrix.needsUpdate = true; }
}
function creatures() { const p = G.place; for (let y = 0; y < G.gh; y++) for (let x = 0; x < G.gw; x++) { const c = p.stuff[y][x], k = keyFoe[c] || p.cast?.[c]; if (!k) continue; const d = defOf(k); if (!d) continue; if (d.boss && !p.mine && (W().freed[k] || W().bonked[k])) continue; if (d.job === 'friend') villager(k, x, y); else foe(d, x, y); } }
export function reloadStuff() { for (const f of G.foes) root.remove(f.g); for (const p of G.pals) if (!p.owner) root.remove(p.g); G.foes = []; G.pals = G.pals.filter(p => p.owner); G.top.fill(-9); G.gw = G.place.land[0].length; G.gh = G.place.land.length; scenery(); creatures(); if (G.rocket) blockRocket(); }
export function wildOnes() { const mk = S.list('make').filter(m => m.kind === 'creature' && m.job === 'baddie'); if (!mk.length) return; for (const s of G.spots.filter(s => s.wild)) if (!G.foes.some(f => f.spot === s)) { const d = defOf(pick(mk).id); if (d) foe(d, s.x, s.z).spot = s; } }

const footprint = s => { const b = BUILDINGS[s.build], o = []; if (!b.model) return o; for (let j = 0; j < b.deep; j++) for (let i = 0; i < b.wide; i++) o.push([s.x + i - Math.floor(b.wide / 2), s.z - 2 - j]); return o; };
const ghostMat = new T.MeshBasicMaterial({ color: 0x9ff4ff, transparent: true, opacity: .3, depthWrite: false });
function setup(s, late) {
  const y = G.ground.h(s.x, s.z); s.y = y; for (const f of hooks.setup) f(s, y, late);
  if (s.build) { s.def = BUILDINGS[s.build]; s.y = y; s.pay = 0; const pad = s.pad = new T.Mesh(solidGeo(MODELS.pad), sceneMat.still); pad.position.set(s.x, y - .04, s.z); pad.receiveShadow = true; root.add(pad); s.sign = sign(); s.sign.position.set(s.x, y + 1.9, s.z); root.add(s.sign); G.pads.push(s); showBuilding(s); }
  if (s.rocket) { G.rocket = s; s.y = y; s.g = new T.Group(); s.g.position.set(s.x, y + .35, s.z); s.g.scale.setScalar(.92); root.add(s.g); s.p = {}; for (const [n, m, dy] of [['hull', 'rockethull', 0], ['nose', 'rocketnose', 2.95], ['fin', 'rocketfin', .55], ['engine', 'rocketengine', .1]]) { const q = new T.Mesh(solidGeo(MODELS[m]), sceneMat.still); q.position.y = dy; q.castShadow = true; s.p[n] = q; s.g.add(q); } blockRocket(); showRocket(); }
  if (s.talker) { const g = build(MODELS.beep); g.position.set(s.x, y, s.z); root.add(g); G.talker = { ...s, g, y }; }
  if (s.fire) { const g = build(MODELS.campfire); g.position.set(s.x, y, s.z); root.add(g); const l = new T.PointLight(0xff8a30, 9, 6); l.position.set(s.x, y + 1, s.z); root.add(l); G.fire = { ...s, g, l, y }; if (G.place.id === 'crash') for (const h of HEROES.slice(0, 2)) if (!G.heroes.some(q => q.d.id === h.id)) idler(h); }
  if (s.chest) { s.y = y; s.open = !!W().opened[s.id]; s.g = build(MODELS.chest); s.g.position.set(s.x, y, s.z); root.add(s.g); if (s.open) s.g.parts.lid.rotation.x = -1.9; }
  if (s.daily) { const k = today(); if (!W().days[k] && HEROES.some(h => heroDoc(h.id).lvl > 1)) G.meteor = { ...s, y, h: 30, wait: 6, day: k, g: build(MODELS.meteor, null, plain()) }; if (G.meteor) { G.meteor.g.visible = false; root.add(G.meteor.g); } }
}
function blockRocket() { const s = G.rocket; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (!(i && j)) block(s.x + i, s.z + j, i || j ? 0 : 5); block(s.x, s.z, 5); }
const partOn = n => !G.place || G.place.id !== 'crash' || W().fixed || W().parts[n] === 2;
function showRocket() { const s = G.rocket; for (const n of ['fin', 'engine']) { const on = partOn(n); s.p[n].material = on ? sceneMat.still : ghostMat; s.p[n].castShadow = on; } s.g.rotation.z = partOn('fin') && partOn('engine') ? 0 : .14; }
function showBuilding(s, pop) {
  const n = W().built[s.build] || 0, def = s.def; s.g?.removeFromParent();
  if (def.model) { const g = s.g = new T.Mesh(solidGeo(MODELS[def.model]), n ? sceneMat.still : ghostMat); g.position.set(s.x, s.y, s.z - 2.4); g.castShadow = g.receiveShadow = !!n; root.add(g); if (n) for (const [x, y] of footprint(s)) block(x, y, 9); if (pop) s.pop = 0; }
  if (def.home && pop) G.ui.homeGrew?.(def.home); s.done = n >= def.steps.length; s.pad.visible = s.sign.visible = !s.done; if (s.build === 'workshop') s.pad.visible = true; if (!s.done) signText(s);
}
export const stepOf = s => s.def.steps[W().built[s.build] || 0], paidKey = s => s.build + (W().built[s.build] || 0), left = s => stepOf(s) ? stepOf(s).cost - (W().paid[paidKey(s)] || 0) : 0;
function sign() { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false })); s.renderOrder = 8; s.scale.set(1.9, .95, 1); s.c = c; return s; }
export function resign(s) { signText(s); }
function signText(s) {
  const c = s.sign.c, q = c.getContext('2d'), n = left(s); q.clearRect(0, 0, 256, 128); q.fillStyle = '#2a1a2eee'; q.beginPath(); q.roundRect(14, 20, 228, 88, 44); q.fill();
  const im = G.ui.icon?.('bolt'); q.font = '400 64px "Titan One",sans-serif'; q.fillStyle = '#ffc62b'; q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillText(n, 112, 68, 122); q.fillStyle = '#ffc62b'; q.save(); q.translate(66, 64); q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(Math.cos(i * 1.047) * 30, Math.sin(i * 1.047) * 30); q.closePath(); q.moveTo(11, 0); q.arc(0, 0, 11, 0, 6.2832, true); q.closePath(); q.fill('evenodd'); q.restore(); s.sign.material.map.needsUpdate = true;
}

// ------------------------------------------------------------------ heroes
export const startOf = id => { const at = heroDoc(id).at; return at && !at.startsWith('home-') && placeById(at) ? at : HEROES.find(h => h.id === id).home; };
export function join(ids) {
  for (const h of G.heroes) { h.g.removeFromParent(); h.ring?.removeFromParent(); } for (const p of G.pals.filter(p => p.owner)) p.g.removeFromParent(); G.pals = G.pals.filter(p => !p.owner);
  G.heroes = ids.map((id, i) => { const d = heroDoc(id), h = { d, slot: i, x: G.start.x + (i ? 1.2 : 0), z: G.start.z + .3, y: 0, vx: 0, vz: 0, vy: 0, face: 0, r: .3, hp: 0, inv: 0, atk: 9, walk: 0, in: { x: 0, z: 0 }, down: 0, combo: 0, safe: null, floatT: 0 }; h.g = dressed(d); h.y = surf(h.x, h.z); h.hp = maxHearts(h); scene.add(h.g);
    h.ring = new T.Mesh(new T.RingGeometry(.42, .52, 28), new T.MeshBasicMaterial({ color: SUITS[d.suit][0], transparent: true, opacity: .85 })); h.ring.rotation.x = -Math.PI / 2; scene.add(h.ring); return h; });
  for (const m of [...G.idle]) if (ids.includes(m.id)) { m.g.removeFromParent(); G.idle.splice(G.idle.indexOf(m), 1); }
  for (const h of G.heroes) buddy(h); W().visited[G.place.id] = 1; keepAt(); settle(); G.ui.players?.();
}
export function redress(h) { h.g.removeFromParent(); h.g = dressed(h.d); scene.add(h.g); h.ring.material.color.set(SUITS[h.d.suit][0]); saveHero(h.d); G.ui.players?.(); }
function idler(h) { const i = G.idle.length, d = heroDoc(h.id), a = 2.3 + i * 1.5, g = dressed(d), x = G.fire.x + Math.cos(a) * 1.7, z = G.fire.z + Math.sin(a) * -1.5; g.position.set(x, G.fire.y - .12, z); g.rotation.y = Math.atan2(G.fire.x - x, G.fire.z - z) * .5; root.add(g); G.idle.push({ id: h.id, g, x, z }); }
export const BABY = [['#5cb87a', '#3f8a58'], ['#4fa8e8', '#2f78b8'], ['#ff79b8', '#c94a8a']];
// the baby dinosaur grows a little each real day, and with each big rescue
export const grown = () => Math.min(1.4, .8 + Math.max(0, Date.now() - (W().born || Date.now())) / 864e5 * .25 + ['crab', 'rex'].filter(k => W().freed[k]).length * .3 + (W().told['s-party'] ? .3 : 0));
export function buddy(h) {
  if (h.ride) dismount(h); const old = G.pals.find(p => p.owner === h); if (old) { old.g.removeFromParent(); G.pals.splice(G.pals.indexOf(old), 1); } h.pal = null; const k = h.d.buddy; if (!k) return; const def = defOf(k); if (!def) return;
  const g = calmModel(def); scene.add(g); h.pal = { owner: h, def, kind: k, g, x: h.x - .8, z: h.z + .8, y: h.y, vx: 0, vz: 0, vy: 0, face: 0, r: .4, walk: 0, cd: 0, lunge: 0 }; G.pals.push(h.pal); G.ui.players?.();
}
export function calmModel(def) { const pick = W().pick.baby, g = build(def.model, def.kind === 'baby' && pick ? { a: BABY[pick - 1][0], t: BABY[pick - 1][1] } : null); for (const n in g.parts) if (n.startsWith('armor')) g.parts[n].visible = false; return g; }
export function villager(kind, x, z) {
  const def = defOf(kind); if (!def) return; const barn = G.spots.find(s => s.build === (def.made ? 'workshop' : 'barn')) || G.start; const hx = x ?? barn.x + rnd(-3, 3), hz = z ?? barn.z + rnd(1, 3);
  let px = hx, pz = hz; for (let i = 0; i < 9 && surf(px, pz) > 1.2 || surf(px, pz) < 0; i++) { if (i > 8) break; px = hx + rnd(-4, 4); pz = hz + rnd(-1, 4); }
  const p = { def, kind, g: calmModel(def), x: px, z: pz, hx, hz, y: surf(px, pz), vx: 0, vz: 0, vy: 0, face: rnd(6), r: def.boss ? .9 : .4, walk: 0, wait: rnd(3), range: x === undefined ? 5 : 3 }; root.add(p.g); G.pals.push(p); return p;
}

// Move a body, bumping into things that are too tall. Returns true if something was in the way.
const HOP = .5;
function move(b, dx, dz, { swim = false, lift = HOP } = {}) {
  let hit = false; const r = b.r;
  const ok = (x, z) => { const h = surf(x, z); if (h < 0) return swim || !b.ground; return h <= b.y + (b.ground ? lift : .16); };
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .3)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    if (dx) { const x = b.x + dx, e = x + Math.sign(dx) * r; if (ok(e, b.z - r * .7) && ok(e, b.z + r * .7)) b.x = x; else hit = true; }
    if (dz) { const z = b.z + dz, e = z + Math.sign(dz) * r; if (ok(b.x - r * .7, e) && ok(b.x + r * .7, e)) b.z = z; else hit = true; }
  }
  return hit;
}
function fall(b, dt, g = 25) {
  let f = surf(b.x, b.z); if (f >= 0 || !b.ground) for (const [i, j] of [[.18, 0], [-.18, 0], [0, .18], [0, -.18]]) { const s = surf(b.x + i, b.z + j); if (s <= b.y + .2) f = Math.max(f, s); }
  const was = b.ground; if (b.vy > 0 || b.y > f + .06) { b.vy -= g * dt; b.y += b.vy * dt; b.ground = false; if (b.y <= f && b.vy <= 0) { b.y = f; b.fell = b.vy; b.vy = 0; b.ground = true; } } else { b.y += (f - b.y) * Math.min(1, dt * 16); b.vy = 0; b.ground = true; }
  return !was && b.ground;
}

function hurt(h, x, z, n = 1) {
  if (h.inv > 0 || h.down > 0 || G.mode !== 'play') return; h.hp -= n; h.inv = 1.5; h.vy = 4.5; h.ground = false; const a = Math.atan2(h.x - x, h.z - z); h.kx = Math.sin(a) * 7; h.kz = Math.cos(a) * 7; play('hurt'); G.shake = .3; burst(h.x, h.y + 1, h.z, 8, STARS); G.ui.hearts?.(h);
  if (h.hp <= 0) { h.down = 2.6; if (h.ride) dismount(h); play('squeak'); word('OOF!', h.x, h.y + 2, h.z, { col: '#ff9ab0' }); }
}
function revive(h) { const o = G.heroes.find(o => o !== h && o.down <= 0), s = o || (G.fire ? { x: G.fire.x + 1.5, z: G.fire.z + .8 } : G.start); burst(h.x, h.y + .6, h.z, 14, ['#fff', '#fff4dc'], { s: .2 }); h.x = s.x; h.z = s.z + .4; if (surf(h.x, h.z) < 0) { h.x = s.x; h.z = s.z; } h.y = surf(h.x, h.z) + 2.5; h.ground = false; h.hp = maxHearts(h); h.inv = 2; play('happy'); G.ui.hearts?.(h); }

export function press(h, what) {
  if (!h || G.mode !== 'play' || h.down > 0) return;
  if (what === 'hop') { if (h.ground || h.coyote > 0) { h.vy = h.ride?.def.move === 'fly' ? 10 : 8.6; h.ground = false; h.coyote = 0; play('jump'); dust(h.x, h.y, h.z, 4); h.sq = .3; } }
  if (what === 'hit' && h.atk > .3) { h.atk = 0; h.struck = false; h.combo++; play('swing'); if (h.ride) { h.lunge = .28; } const t = nearFoe(h, 2.6 + (h.ride ? 1.2 : 0)); if (t) h.face = Math.atan2(t.x - h.x, t.z - h.z); }
  if (what === 'ride') h.ride ? dismount(h) : mount(h);
}
function mount(h) { const p = h.pal; if (!p) return; if (p.def.grows && grown() < 1.1) { p.vy = 5; p.ground = false; play('happy'); word('♥', p.x, p.y + 1.6, p.z, { col: '#ff6a8a' }); if (!h.tooSmall) { h.tooSmall = 1; G.ui.say?.('The baby is too small to ride. It grows a bit every day!', 'baby'); } return; } if (Math.hypot(p.x - h.x, p.z - h.z) > 2.2) { p.come = 3; play('tap'); word('!', h.x, h.y + 2, h.z, { size: .8 }); return; } h.ride = p; h.x = p.x; h.z = p.z; h.y = Math.max(h.y, p.y); h.r = .42; h.vy = 5; h.ground = false; play('happy'); burst(h.x, h.y + 1, h.z, 8, ['#ff79b8', '#ff3b5c']); }
function dismount(h) { const p = h.ride; h.ride = null; h.r = .3; p.x = h.x; p.z = h.z; p.y = h.y; h.vy = 6; h.ground = false; }
const nearFoe = (h, r) => { let b = null, bd = r; for (const f of G.foes) { if (f.gone || f.happy) continue; const d = Math.hypot(f.x - h.x, f.z - h.z) - f.r; if (d < bd) { bd = d; b = f; } } return b; };

function strike(h) {
  const b = bonkerOf(h.d), reach = b.reach + (h.ride ? .9 : 0), pow = b.power + Math.floor((h.d.lvl - 1) / 2) + (h.ride ? 1 : 0); let any = false;
  const inArc = (x, z, r, wide = 1.35) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); return d - r < reach && (d < r + .5 || Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - h.face), Math.cos(Math.atan2(dx, dz) - h.face))) < wide); };
  for (const f of G.foes) if (!f.gone && !f.happy && Math.abs(f.y - h.y) < 2.4 && inArc(f.x, f.z, f.r)) { bonk(f, pow, h.x, h.z, h, b.trick === 'squeak' ? 2.2 : 1); any = true; }
  for (const s of G.shots) if (!s.mine && inArc(s.x, s.z, .5)) { s.mine = h; const t = nearFoe(h, 14), a = t ? Math.atan2(t.x - s.x, t.z - s.z) : h.face; s.vx = Math.sin(a) * 13; s.vz = Math.cos(a) * 13; play('bonk'); any = true; word('ZING!', s.x, s.y + .8, s.z, { size: .8 }); }
  const X = Math.round(h.x), Z = Math.round(h.z); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const t = G.things.get(idx(X + i, Z + j)); if (t && t.def.breaks && Math.abs(t.y - h.y) < 1.4 && inArc(t.x, t.z, .4, 1.1)) any = smash(t, b.power, h) || any; }
  for (const p of [...G.pals, ...G.idle]) if (p !== h.pal && p !== h.ride && inArc(p.x, p.z, .3)) { p.vy = 5; p.ground = false; p.hop = 1; play('squeak'); any = true; }
  for (const o of G.heroes) if (o !== h && inArc(o.x, o.z, .3, .9) && o.ground) { o.vy = 5; o.ground = false; play('squeak'); word('HEY!', o.x, o.y + 1.8, o.z, { size: .7, col: '#fff' }); }
  const mt = G.meteor; if (mt?.landed && inArc(mt.x, mt.z, .6)) crack(h); for (const f of hooks.strike) if (f(h, inArc)) any = true;
  if (b.trick === 'slash') { G.shots.push(mkShot(h.x + Math.sin(h.face) * .8, h.y + .6, h.z + Math.cos(h.face) * .8, Math.sin(h.face) * 12, Math.cos(h.face) * 12, h, 'slash')); play('slash'); }
  if (b.trick === 'quake' && h.combo % 3 === 0) { ring(h.x + Math.sin(h.face), h.y, h.z + Math.cos(h.face), h, 4.5); play('stomp'); G.shake = .4; }
  if (b.trick === 'squeak' && any) play('squeak'); if (any) G.stop = .045;
}
function smash(t, power, h) {
  const d = t.def; if (d.tough && power < d.tough) { play('clonk'); t.wob = .08; t.wt = .25; burst(t.x, t.y + 1, t.z, 4, ['#a9a4b5']); if (!G.hint || G.t - G.hint > 9) { G.hint = G.t; G.ui.say?.('Too hard! We need a hammer from the smithy.'); } return true; }
  G.things.delete(idx(t.x, t.z)); t.gone = true; t.m.stale = true; if (d.solid) block(t.x, t.z, 0); play(d.solid ? 'smash' : 'swing');
  const cols = Object.values(MODELS[d.model].colors).filter(c => c[0] === '#'); burst(t.x, t.y + .4, t.z, d.solid ? 16 : 8, cols, { s: d.tough ? .22 : .13 }); if (d.solid) { G.shake = Math.max(G.shake, .12); word(pick(['CRASH!', 'SMASH!', 'POW!']), t.x, t.y + 1.5, t.z, { size: .9 }); }
  const [a, b] = d.drops?.bolts || [0, 0]; drop('bolt', t.x, t.y, t.z, Math.round(rnd(a, b))); if (Math.random() < (d.drops?.heart || 0) && G.heroes.some(h => h.hp < maxHearts(h))) drop('heart', t.x, t.y, t.z);
  if (d.stays && !G.place.mine) { W().broke[G.place.id + '_' + t.x + '_' + t.z] = 1; S.touch(); } return true;
}
export function gainXp(n) { for (const h of G.heroes) { h.d.xp += n; while (h.d.xp >= xpFor(h.d.lvl)) { h.d.xp -= xpFor(h.d.lvl); h.d.lvl++; h.hp = maxHearts(h); play('level'); word('LEVEL ' + h.d.lvl + '!', h.x, h.y + 2.6, h.z, { size: 1.7, life: 1.8, col: '#8ff06a' }); burst(h.x, h.y + .5, h.z, 26, ['#8ff06a', '#ffc62b', '#fff'], { up: 7, sp: 3 }); G.ui.hearts?.(h); } saveHero(h.d); } G.ui.stats?.(); }

// ------------------------------------------------------------------ creatures
const R_OF = { rustling: .35, magmole: .5, mimic: .5, rollo: .5, puffer: .45, tinknight: .45, crab: 1.5, thorn: 1.4, machine: 1.5, scrapbot: .38, buzzbot: .4, trike: .75, raptor: .5, stego: .85, rex: 1.45 };
export function foe(d, x, z, extra) {
  const rusty = d.rusty, g = build(d.model, rusty ? d.model.rust : null); root.add(g);
  const f = { def: d, kind: d.kind, g, x, z, y: Math.max(0, G.ground.h(x, z)), hx: x, hz: z, vx: 0, vz: 0, vy: 0, face: rnd(6), hp: d.hp, r: R_OF[d.kind] || clamp((d.model.wide || .8) * .42, .3, 1.5), st: 'roam', t: rnd(1), cd: 1, walk: 0, fly: d.brain === 'buzz' || d.brain === 'puff', ground: true, ...extra }; G.foes.push(f); return f;
}
function bonk(f, n, x, z, by, push = 1) {
  if (f.gone || f.happy) return;
  if (f.buried) { f.st = 'dizzy'; f.t = 1.6; f.vy = 6; f.ground = false; for (const p of Object.values(f.g.parts)) p.visible = true; f.buried = false; play('boing'); word('POP!', f.x, f.y + 1.8, f.z, { size: 1.3 }); burst(f.x, f.y + .3, f.z, 16, ['#a8683c', '#8a5230'], { up: 7 }); return; }
  if (f.def.brain === 'shield' && f.st !== 'dizzy' && f.st !== 'go' && n < 5) { const q = Math.atan2(x - f.x, z - f.z) - f.face; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < 1.2) { f.guard = (f.guard || 0) + 1; play('clonk'); word('CLANG!', f.x, f.y + 1.9, f.z, { size: .8, col: '#d9dfe8' }); if (by?.d) { by.kx = Math.sin(q + f.face) * 5; by.kz = Math.cos(q + f.face) * 5; } if (f.guard % 3 === 0) { f.st = 'dizzy'; f.t = 1.8; word('WOBBLE!', f.x, f.y + 2.6, f.z, { size: 1.1 }); } return; } }
  if (f.def.brain === 'puff') { f.launch = .7; f.hitting = null; push *= 2.4; }
  f.hp -= n; f.flash = .12; const a = Math.atan2(f.x - x, f.z - z), k = (f.def.boss ? 1 : 6.5 / (.6 + f.r)) * push; f.kx = Math.sin(a) * k; f.kz = Math.cos(a) * k; if (!f.def.boss) { f.vy = 3.2; f.ground = false; if (f.loot) { drop('bolt', f.x, f.y + .5, f.z, f.loot); f.loot = 0; } if (f.st !== 'dizzy') { f.st = 'roam'; f.t = .4; f.cd = Math.max(f.cd, .7); } } f.awake = true;
  play('bonk'); word(pick(['BONK!', 'POW!', 'BOP!', 'CLANG!']), f.x + rnd(-.3, .3), f.y + (f.def.model.tall || 1) + .5, f.z, { size: .8 + Math.min(1, n * .12) }); burst(f.x - Math.sin(a) * f.r, f.y + .7, f.z - Math.cos(a) * f.r, 7, f.def.rusty ? RUSTY : STARS); G.shake = Math.max(G.shake, .14);
  if (f.def.boss) { const part = f.hp < f.def.hp * .34 ? 'armor2' : f.hp < f.def.hp * .67 ? 'armor1' : null; if (part && f.g.parts[part]?.visible) { f.g.parts[part].visible = false; burst(f.x, f.y + 3, f.z, 40, RUSTY, { s: .3, up: 9, sp: 7 }); play('smash'); play('roar'); drop('heart', f.x, f.y + 2, f.z, 2); f.phase = part === 'armor1' ? 1 : 2; f.st = 'dizzy'; f.t = 2; } G.ui.boss?.(f); }
  if (f.hp <= 0) beat(f);
}
function beat(f) {
  const d = f.def, w = W(); for (const k of [f.kind, G.place.id + ':' + f.kind]) w.bonked[k] = (w.bonked[k] || 0) + 1; if (f.loot) drop('bolt', f.x, f.y + .5, f.z, f.loot); drop('bolt', f.x, f.y + .5, f.z, d.bolts); if (G.heroes.some(h => h.hp < maxHearts(h)) && Math.random() < .4) drop('heart', f.x, f.y, f.z);
  const sp = f.spawn ||= { x: f.hx, z: f.hz, spot: f.spot };
  if (d.rusty) {
    w.freed[f.kind] = (w.freed[f.kind] || 0) + 1; f.happy = .01; f.g.removeFromParent(); f.g = calmModel(d); root.add(f.g); burst(f.x, f.y + 1, f.z, d.boss ? 90 : 34, RUSTY, { s: d.boss ? .32 : .18, up: 8, sp: 6 }); play('smash'); play('happy'); G.shake = .4;
    word(d.boss ? 'FREE!' : 'THANKS!', f.x, f.y + d.model.tall + 1, f.z, { size: d.boss ? 2.6 : 1.3, life: 1.8, col: '#8ff06a' });
    if (d.boss) { G.ui.boss?.(null); mood(G.place.tune || 0); play('tada'); G.shake = 1; const h = near2(f); if (d.gives?.part) w.parts[d.gives.part] ||= 0; if (d.gives) G.delay.push([G.t + 1.4, () => give(d.gives, h)]); }
  } else { if (d.boss) { G.ui.boss?.(null); mood(G.place.tune || 0); play('tada'); G.shake = 1; word('BEATEN!', f.x, f.y + 4, f.z, { size: 2.6, life: 2 }); burst(f.x, f.y + 2, f.z, 120, STARS, { s: .3, up: 12, sp: 9 }); } f.gone = true; f.g.removeFromParent(); burst(f.x, f.y + .6, f.z, 24, Object.values(d.model.colors).filter(c => c[0] === '#').slice(0, 6), { s: .16 + (f.r > .7 ? .12 : 0), up: 7, sp: 5 }); play('smash'); }
  if (!(d.boss && !G.place.mine)) (G.later ||= []).push({ at: G.t + RESPAWN, d, ...sp, place: G.place.id }); S.touch(); gainXp(d.xp); G.ui.goal?.();
}
function mkShot(x, y, z, vx, vz, mine, kind = 'zap') {
  const s = { x, y, z, vx, vz, mine, t: 0, kind }; s.m = new T.Mesh(kind === 'slash' ? new T.TorusGeometry(.7, .09, 6, 16, 2.4) : new T.IcosahedronGeometry(kind === 'blob' ? .34 : .2, 1), new T.MeshBasicMaterial({ color: kind === 'slash' ? 0x7defff : kind === 'blob' ? 0xff9ae0 : 0xff6a3a, toneMapped: false })); if (kind === 'slash') { s.m.rotation.order = 'YXZ'; s.m.rotation.set(Math.PI / 2, Math.atan2(vx, vz), Math.PI / 2 - 1.2); s.life = .4; } root.add(s.m); return s;
}
export function ring(x, y, z, mine, max = 7) { const m = new T.Mesh(new T.TorusGeometry(1, .13, 6, 48), new T.MeshBasicMaterial({ color: mine ? 0xffe04a : 0xff7a3a, transparent: true, toneMapped: false })); m.rotation.x = Math.PI / 2; m.position.set(x, y + .18, z); root.add(m); G.waves.push({ x, y, z, r: .6, max, mine, m, hit: new Set() }); burst(x, y + .2, z, 22, ['#eeddb8', '#c9a27a'], { sp: 7, up: 3, s: .2 }); }

function think(f, dt) {
  const d = f.def; let hero = null, dist = 99; for (const h of G.heroes) { if (h.down > 0) continue; const q = Math.hypot(h.x - f.x, h.z - f.z); if (q < dist) { dist = q; hero = h; } }
  if (dist > 30) { f.g.visible = false; return; } f.g.visible = true;
  if (f.happy) { f.happy += dt; if (f.ground && f.happy < 2.2) { f.vy = 6; f.ground = false; burst(f.x, f.y + d.model.tall, f.z, 3, ['#ff3b5c', '#ff9ab0'], { up: 3, sp: 1 }); } if (f.happy > 2.4) { const s = d.boss ? 5 : 6; f.face = turn(f.face, Math.atan2(G.start.x - f.x, G.start.z - f.z), dt * 5); move(f, Math.sin(f.face) * s * dt, Math.cos(f.face) * s * dt); f.walk += dt * 12; if (f.happy > (d.boss ? 4.6 : 4)) { f.gone = true; f.g.removeFromParent(); burst(f.x, f.y + 1, f.z, 16, ['#fff', '#8ff06a'], { s: .2 }); if (d.person) settle(); else if (!G.place.mine) villager(f.kind); else villager(f.kind, Math.round(f.hx), Math.round(f.hz)); G.ui.freed?.(f.kind); } } fall(f, dt); pose(f, dt, f.happy > 2.4 ? 1 : 0); return; }
  if (f.kx || f.kz) { move(f, f.kx * dt, f.kz * dt); f.kx *= 1 - dt * 7; f.kz *= 1 - dt * 7; if (Math.hypot(f.kx, f.kz) < .3) f.kx = f.kz = 0; }
  f.t -= dt; f.cd -= dt; const see = hero && dist < d.sees && Math.abs(hero.y - f.y) < 3 && Math.hypot(hero.x - f.hx, hero.z - f.hz) < (d.boss ? 14 : 13), to = hero ? Math.atan2(hero.x - f.x, hero.z - f.z) : 0; let sp = 0;
  if (see && !f.awake) { f.awake = true; word('!', f.x, f.y + d.model.tall + .7, f.z, { size: 1.1, col: '#ff6a3a' }); play(d.boss ? 'roar' : 'growl'); f.cd = Math.max(f.cd, .8); if (d.boss) { if (!f.sized) { f.sized = true; const k = (.7 + .15 * Math.max(...G.heroes.map(h => h.d.lvl))) * (G.heroes.length > 1 ? 1.4 : 1); f.def = { ...d, hp: Math.round(d.hp * k) }; f.hp *= k; } /* bosses keep up with you */ G.ui.boss?.(f); mood(1); G.shake = .8; f.st = 'roar'; f.t = 1.2; } } if (!see && dist > d.sees + 5) { if (f.awake && d.boss) { G.ui.boss?.(null); mood(G.place.tune || 0); } f.awake = false; }
  const start = (st, t) => { f.st = st; f.t = t; }, go = (v, a = f.face) => { sp = v; return move(f, Math.sin(a) * v * dt, Math.cos(a) * v * dt); };
  if (f.st === 'dizzy') { if (Math.random() < dt * 9) burst(f.x, f.y + d.model.tall + .3, f.z, 1, ['#ffc62b'], { sp: 1.4, up: 2, g: 4 }); if (f.t <= 0) { f.st = 'roam'; f.cd = 1; } }
  else if (d.brain === 'boss') {
    if (f.st === 'roam') { if (see) { f.face = turn(f.face, to, dt * 3); if (dist > 3.2) go(d.speed + (f.phase || 0) * .4); if (f.cd <= 0) { const list = d.moves || ['charge', 'quake', 'rest'], [mv, arg] = list[(f.n = (f.n ?? -1) + 1) % list.length].split(':');
      if (mv === 'rest') { start('dizzy', 2.6); f.cd = 1; } else if (mv === 'call' && G.foes.filter(o => !o.gone && o.minion).length < 2) { start('roar', 1.3); play('roar'); f.call = arg; } else if (mv === 'quake') start('raise', .95); else if (mv === 'leap') { start('crouch', .75); play('growl'); } else if (mv === 'spit') { start('puffup', .9); f.shots = +arg + (f.phase || 0); play('growl'); } else if (mv === 'pull') { start('pull', 2.4); play('zap'); word('RUN!', f.x, f.y + d.model.tall + 1, f.z, { size: 2, col: '#ff6a3a', life: 1.4 }); } else { start('aim', 1.15); play('growl'); } } } else { const hd = Math.hypot(f.hx - f.x, f.hz - f.z); if (hd > 2) { f.face = turn(f.face, Math.atan2(f.hx - f.x, f.hz - f.z), dt * 3); go(d.speed); } } }
    else if (f.st === 'aim') { if (f.t > .35) f.face = turn(f.face, to, dt * 5); if (Math.random() < dt * 20) dust(f.x - Math.sin(f.face) * 1.2, f.y, f.z - Math.cos(f.face) * 1.2, 1); if (f.t <= 0) start('charge', 1.25); }
    else if (f.st === 'charge') { const hit = go(9.5); touch(f, 1); if (Math.random() < dt * 25) dust(f.x, f.y, f.z, 1); if (hit) { start('dizzy', 2.8); play('stomp'); G.shake = .9; burst(f.x + Math.sin(f.face) * 1.6, f.y + 1.5, f.z + Math.cos(f.face) * 1.6, 24, ['#8f8a9c', '#a9a4b5'], { s: .25 }); word('OUCH!', f.x, f.y + 5, f.z, { size: 1.8 }); } else if (f.t <= 0) { f.st = 'roam'; f.cd = 1.2; } }
    else if (f.st === 'raise') { if (f.t <= 0) { ring(f.x, f.y, f.z, null, 8); if (f.phase) (G.delay ||= []).push([G.t + .55, () => f.gone || f.happy || ring(f.x, f.y, f.z, null, 8)]); play('stomp'); G.shake = .9; f.st = 'roam'; f.cd = 1.5; } }
    else if (f.st === 'crouch') { f.face = turn(f.face, to, dt * 6); if (f.t <= 0) { f.vy = 12.5; f.ground = false; start('leap', 3); play('jump'); f.lx = hero ? (hero.x - f.x) * .95 : 0; f.lz = hero ? (hero.z - f.z) * .95 : 0; const l = Math.max(1, Math.hypot(f.lx, f.lz) / 9); f.lx /= l; f.lz /= l; } }
    else if (f.st === 'leap') { move(f, f.lx * dt, f.lz * dt, { lift: 1.4 }); if (f.ground && f.t < 2.8) { ring(f.x, f.y, f.z, null, 6.5); touch(f); play('stomp'); G.shake = 1; f.st = 'roam'; f.cd = 1.1; } }
    else if (f.st === 'puffup') { f.face = turn(f.face, to, dt * 7); if (f.t <= 0) { const n = f.shots; for (let i = 0; i < n; i++) { const a = f.face + (i - (n - 1) / 2) * .34; G.shots.push(mkShot(f.x + Math.sin(a) * f.r, f.y + .75, f.z + Math.cos(a) * f.r, Math.sin(a) * 5.4, Math.cos(a) * 5.4, null, 'blob')); } play('zap'); f.st = 'roam'; f.cd = 1.3; } }
    else if (f.st === 'pull') { f.face = turn(f.face, to, dt * 3); for (const h of G.heroes) { const dx = f.x - h.x, dz = f.z - h.z, q = Math.hypot(dx, dz); if (h.down <= 0 && q < 13 && q > f.r + .4) { move(h, dx / q * 3.7 * dt, dz / q * 3.7 * dt); if (Math.random() < dt * 22) burst(h.x, h.y + rnd(1), h.z, 1, ['#ff4d6d', '#c8f4ff'], { sp: .5, up: .5, g: 0, s: .09, life: .5 }); } } if (f.t <= 0) { ring(f.x, f.y, f.z, null, 5); play('stomp'); G.shake = .8; f.st = 'roam'; f.cd = 1.2; } }
    else if (f.st === 'roar') { G.shake = Math.max(G.shake, .25); if (f.t <= 0) { if (f.call) { const helper = f.call; f.call = null; for (const s of [-1, 1]) { const x = f.x + s * 2.5, z = f.z + 2; if (surf(x, z) > 0 && surf(x, z) < 1.2) { foe(defOf(helper), x, z, { minion: true, y: 6, ground: false, awake: true, spawn: {} }); } } } f.st = 'roam'; f.cd = 1; } }
  } else if (d.brain === 'thief') {
    // creeps up, grabs a few bolts, and runs for it
    if (f.st === 'flee') { f.face = turn(f.face, to + Math.PI + f.dodge, dt * 9); if (go(5)) f.dodge += dt * 9; if (Math.random() < dt * 5) burst(f.x, f.y + .8, f.z, 1, ['#ffc62b'], { up: 2, sp: 1 }); if (f.t <= 0) { f.st = 'roam'; f.cd = 2; } }
    else if (see) { f.face = turn(f.face, to, dt * 7); if (dist > .8) go(d.speed * (f.cd > 0 ? .4 : 1)); else if (f.cd <= 0 && Math.abs(hero.y - f.y) < .9) { const n = Math.min(3, hero.d.bolts); if (n) { hero.d.bolts -= n; f.loot = (f.loot || 0) + n; saveHero(hero.d); G.ui.stats?.(); word('HEE HEE!', f.x, f.y + 1.6, f.z, { size: 1 }); play('squeak'); start('flee', 4.5); f.dodge = rnd(-.6, .6); f.vy = 5; f.ground = false; hero.vy = 3; hero.ground = false; } else { hurt(hero, f.x, f.z); f.cd = 2; } } } else wander(f, d, dt, go);
  } else if (d.brain === 'mole') {
    const P = f.g.parts, under = f.st === 'roam'; for (const n of ['body', 'head', 'eyes', 'armR', 'armL']) P[n].visible = !under; f.buried = under;
    if (under) { if (see) { f.face = turn(f.face, to, dt * 6); if (dist > .9) go(d.speed); if (Math.random() < dt * 14) burst(f.x, f.y + .2, f.z, 1, ['#a8683c', '#8a5230'], { up: 3, sp: 1.4 }); if (dist < 1.5 && f.cd <= 0) { start('up', 2.3); f.vy = 5; f.ground = false; play('boing'); burst(f.x, f.y + .3, f.z, 14, ['#a8683c', '#8a5230'], { up: 7 }); f.hot = .4; } } else wander(f, d, dt, go); }
    else { f.face = turn(f.face, to, dt * 6); f.hot -= dt; if (f.hot > 0) touch(f); else if (hero && dist < 5 && dist > .9 && hero.down <= 0) move(hero, Math.sin(to + Math.PI) * dt * 1.6, Math.cos(to + Math.PI) * dt * 1.6); if (f.t <= 0) { f.st = 'roam'; f.cd = 1.6; } }
  } else if (d.brain === 'mimic' && !f.woke) {
    const P = f.g.parts; for (const n of ['legR', 'legL', 'teeth', 'tongue']) P[n].visible = false; f.face = 0; f.awake = false; if (hero && dist < d.sees || f.hp < d.hp) { f.woke = true; f.awake = true; f.def = { ...d, brain: 'hop', sees: 9 }; for (const n of ['legR', 'legL', 'teeth', 'tongue']) P[n].visible = true; f.vy = 7; f.ground = false; f.cd = .9; word('SURPRISE!', f.x, f.y + 2, f.z, { size: 1.6, col: '#ff6a3a' }); play('growl'); play('boing'); }
  } else if (d.brain === 'puff') {
    // bat a puffer into its friends
    if (f.launch > 0) { f.launch -= dt; for (const o of G.foes) if (o !== f && !o.gone && !o.happy && Math.hypot(o.x - f.x, o.z - f.z) < f.r + o.r + .3 && f.hitting !== o) { f.hitting = o; bonk(o, 4, f.x, f.z, null, 1.2); word('STRIKE!', o.x, o.y + 2.4, o.z, { size: 1.4, col: '#8ff06a' }); } }
    else if (see) { f.face = turn(f.face, to, dt * 4); if (dist > .7) go(d.speed); if (f.cd <= 0) { touch(f); if (dist < 1) f.cd = 1.5; } } else wander(f, d, dt, go);
  } else if (d.brain === 'shield') {
    if (f.st === 'roam') { if (see) { f.face = turn(f.face, to, dt * 4); if (dist > 1.7) go(d.speed); if (dist < 2.2 && f.cd <= 0) { start('wind', .75); word('!', f.x, f.y + 2, f.z, { size: .8, col: '#ff6a3a' }); } } else wander(f, d, dt, go); }
    else if (f.st === 'wind') { if (f.t > .25) f.face = turn(f.face, to, dt * 6); if (f.t <= 0) { start('go', .3); play('swing'); } }
    else if (f.st === 'go') { go(5.5); touch(f); if (f.t <= 0) { start('dizzy', 1.5); f.cd = 1.4; } }
  } else if (d.brain === 'buzz') {
    if (f.st === 'roam') { if (see) { f.face = turn(f.face, to, dt * 6); if (dist > 4.5) go(d.speed); else if (dist < 3) go(-d.speed * .6); if (f.cd <= 0) start('wind', .6); } else wander(f, d, dt, go); }
    else if (f.st === 'wind') { f.face = turn(f.face, to, dt * 8); if (f.t <= 0) { G.shots.push(mkShot(f.x + Math.sin(f.face) * .5, f.y + .7, f.z + Math.cos(f.face) * .5, Math.sin(f.face) * 4.6, Math.cos(f.face) * 4.6, null)); play('zap'); f.st = 'roam'; f.cd = 2.6; } }
  } else {
    const wind = { hop: .5, charge: .9, dash: .45 }[d.brain], near = { hop: 1.9, charge: 5, dash: 3.6 }[d.brain], run = { hop: [.38, 6.5], charge: [.85, 9], dash: [.42, 10.5] }[d.brain];
    if (f.st === 'roam') { if (see) { if (d.brain === 'dash' && dist < 3.2) { f.face = turn(f.face, to, dt * 8); go(d.speed, to + 1.57 * (f.hx % 2 ? 1 : -1)); } else { f.face = turn(f.face, to, dt * 6); if (dist > near * .7) go(d.speed * (d.brain === 'hop' ? (f.ground ? 0 : 1.7) : 1)); } if (d.brain === 'hop' && f.ground && f.t <= 0) { f.vy = 4; f.ground = false; f.t = .5; } if (dist < near && f.cd <= 0 && f.ground) { start('wind', wind); word('!', f.x, f.y + d.model.tall + .4, f.z, { size: .8, col: '#ff6a3a' }); } } else wander(f, d, dt, go); }
    else if (f.st === 'wind') { if (f.t > .2) f.face = turn(f.face, to, dt * 8); if (d.brain === 'charge' && Math.random() < dt * 16) dust(f.x - Math.sin(f.face) * .6, f.y, f.z - Math.cos(f.face) * .6, 1); if (f.t <= 0) { start('go', run[0]); if (d.brain !== 'charge') { f.vy = 4.5; f.ground = false; } } }
    else if (f.st === 'go') { const hit = go(run[1]); touch(f); if (hit && d.brain === 'charge') { start('dizzy', 1.8); play('clonk'); G.shake = .25; word('BOING!', f.x, f.y + 2, f.z); } else if (f.t <= 0) { f.st = 'roam'; f.cd = rnd(1.1, 2); f.t = .5; } }
  }
  for (const o of G.foes) if (o !== f && !o.gone) { const dx = f.x - o.x, dz = f.z - o.z, q = Math.hypot(dx, dz), m = f.r + o.r; if (q < m && q > .01) move(f, dx / q * (m - q) * .3, dz / q * (m - q) * .3); }
  if (!f.fly) fall(f, dt); else { const b = Math.max(surf(f.x, f.z), 0) + .75 + Math.sin(G.t * 3 + f.hx) * .15; f.y += (b - f.y) * Math.min(1, dt * 5); f.ground = true; } if (f.y < -1) f.gone = true;
  pose(f, dt, sp ? Math.abs(sp) / 5 : 0);
}
function wander(f, d, dt, go) { if (f.t <= 0) { f.t = rnd(.6, 2); f.pause = !f.pause; if (!f.pause) f.want = Math.hypot(f.hx - f.x, f.hz - f.z) > 3 ? Math.atan2(f.hx - f.x, f.hz - f.z) : rnd(6.283); if (d.brain === 'hop' && f.ground) { f.vy = 3; f.ground = false; } } if (!f.pause) { f.face = turn(f.face, f.want || 0, dt * 4); if (go(d.speed * .5)) f.want = (f.want || 0) + 2; } }
function touch(f) { for (const h of G.heroes) if (Math.hypot(h.x - f.x, h.z - f.z) < f.r + h.r + .1 && Math.abs(h.y - f.y) < (f.def.model.tall || 1)) hurt(h, f.x, f.z); }

// ------------------------------------------------------------------ making models move
export function pose(b, dt, speed) {
  const g = b.g, P = g.parts, sz = b.def?.model.size || .07; b.walk += dt * (4 + speed * 9) * (speed > .02 ? 1 : 0); const w = Math.sin(b.walk) * Math.min(1, speed * 1.6 + .15) * (speed > .02 ? .7 : 0), t = G.t + (b.hx || 0);
  g.position.set(b.x, b.y, b.z); g.rotation.y = b.face; let sy = 1, rx = 0;
  if (soft() && !b.flash && !b.def?.roll && Math.floor(G.t * 12) === Math.floor((G.t - dt) * 12)) { g.scale.copy(b.sc || g.scale); return; }
  if (P.legFR) { P.legFR.rotation.x = P.legBL.rotation.x = w; P.legFL.rotation.x = P.legBR.rotation.x = -w; } else if (P.legR) { P.legR.rotation.x = w; P.legL.rotation.x = -w; }
  if (P.tail) { P.tail.rotation.y = Math.sin(t * 2.4) * .16 + w * .25; P.tail.rotation.x = Math.sin(t * 1.7) * .05; } if (P.head) { P.head.rotation.x = Math.sin(t * 2) * .04; P.head.rotation.y = Math.sin(t * .9) * .12; } if (P.jaw) P.jaw.rotation.x = Math.max(0, Math.sin(t * 1.4) - .6) * .5; if (P.spin) P.spin.rotation.y += dt * 24; if (P.armR && !P.armR.held) { P.armR.rotation.x = -w * .9; P.armL.rotation.x = w * .9; }
  const made = b.def?.made; if (made) { if (b.def.move === 'walk') g.rotation.z = Math.sin(b.walk) * .16 * (speed > .02 ? 1 : 0); else if (b.def.move === 'fly') { rx = speed * .15; sy = 1 + Math.sin(t * 9) * .05; } else { sy = b.ground ? 1 + Math.sin(t * 5) * .05 : 1.14; if (speed > .02 && b.ground && b.pal) { b.vy = 3; b.ground = false; } } }
  if (b.st === 'wind') { sy *= .82; rx -= .12; } if (b.st === 'aim') { rx = .2; if (P.head) P.head.rotation.x = .3; } if (b.st === 'crouch' || b.st === 'puffup') { sy *= .78; if (P.head) P.head.rotation.x = -.2; } if (b.st === 'leap') rx = b.vy > 0 ? -.35 : .25; if (b.st === 'pull') { if (P.magnet) P.magnet.rotation.x = .35 + Math.sin(G.t * 30) * .05; g.rotation.z = Math.sin(G.t * 40) * .02; } else if (P.magnet) P.magnet.rotation.x = 0; if (b.st === 'flee' && P.armR) P.armR.rotation.x = P.armL.rotation.x = -2.7; if (b.st === 'go' && b.def?.brain === 'shield' && P.armR) P.armR.rotation.x = -1.4 + b.t * 3; if (P.jawtop) P.jawtop.rotation.x = b.woke ? -.35 - Math.abs(Math.sin(G.t * 7)) * .5 : 0; if (b.def?.roll && b.st === 'go') { rx = G.t * 15 % 6.283; g.position.y += .5 - Math.cos(rx) * .5; g.position.x -= Math.sin(b.face) * Math.sin(rx) * .5; g.position.z -= Math.cos(b.face) * Math.sin(rx) * .5; }
  if (b.st === 'raise') { rx = -.38 * Math.min(1, (.95 - b.t) * 2.5); } if (b.st === 'roar') { rx = -.15; if (P.jaw) P.jaw.rotation.x = .65; if (P.head) P.head.rotation.x = -.25; } if (b.st === 'charge' && P.jaw) P.jaw.rotation.x = .5;
  if (b.st === 'dizzy') { g.rotation.z = Math.sin(G.t * 7) * .1; if (P.head) { P.head.rotation.x = .3; P.head.rotation.y = Math.sin(G.t * 6) * .4; } } else if (!made) g.rotation.z = 0;
  if (!b.ground && !b.fly) sy *= 1.06; g.rotation.x = rx; const gr = b.def?.grows ? grown() : 1; g.scale.set((2 - sy) * gr, sy * gr, (2 - sy) * gr); if (P.eyes) P.eyes.scale.y = (G.t * .27 + (b.hx || 0) * .37) % 1 < .035 ? .1 : 1;
  (b.sc ||= new T.Vector3()).copy(g.scale); if (b.flash > 0) { b.flash -= dt; g.mat.emissive.setRGB(1, .8, .6); g.mat.emissiveIntensity = b.flash > 0 ? .9 : 0; }
}

function hero(h, dt) {
  const d = h.d, g = h.g, P = g.parts; h.inv -= dt; h.atk += dt; h.coyote = h.ground ? .12 : (h.coyote || 0) - dt; h.pal && (h.pal.come = Math.max(0, (h.pal.come || 0) - dt));
  if (h.down > 0) { h.down -= dt; fall(h, dt); g.position.set(h.x, h.y + .25, h.z); g.rotation.set(-1.4, h.face, 0, 'YXZ'); if (Math.random() < dt * 9) burst(h.x, h.y + .9, h.z, 1, ['#ffc62b'], { sp: 1.2, up: 2.4, g: 4 }); if (h.down <= 0) revive(h); return; }
  let { x, z } = h.in; const m = Math.hypot(x, z); if (m > 1) { x /= m; z /= m; } const mag = Math.min(1, m), ride = h.ride, top = ride ? 7.6 : 5.1, k = Math.min(1, dt * (h.ground ? 12 : 6));
  h.vx += (x * top - h.vx) * k; h.vz += (z * top - h.vz) * k; if (mag > .12 && h.atk > .16) h.face = turn(h.face, Math.atan2(x, z), Math.min(1, dt * 14));
  let vx = h.vx, vz = h.vz; if (h.kx || h.kz) { vx += h.kx; vz += h.kz; h.kx *= 1 - dt * 6; h.kz *= 1 - dt * 6; if (Math.hypot(h.kx, h.kz) < .3) h.kx = h.kz = 0; } if (h.lunge > 0) { h.lunge -= dt; vx += Math.sin(h.face) * 9; vz += Math.cos(h.face) * 9; } else if (h.atk < .14 && !ride) { vx += Math.sin(h.face) * 2.5; vz += Math.cos(h.face) * 2.5; }
  const o = G.heroes.find(o => o !== h); if (o) { const dx = h.x - o.x, dz = h.z - o.z, q = Math.hypot(dx, dz); if (q > 12 && vx * dx + vz * dz > 0) { vx *= .1; vz *= .1; } if (q > 17) { h.x = o.x; h.z = o.z; h.y = o.y + 1.5; h.ground = false; burst(h.x, h.y, h.z, 12, ['#fff']); } }
  move(h, vx * dt, vz * dt); const flying = ride?.def.move === 'fly'; if (flying && h.vy < -1.6 && h.hold) h.vy = -1.6;
  if (h.ground && surf(h.x, h.z) > 0) { h.safeT = (h.safeT || 0) + dt; if (h.safeT > .25) { h.safe = [h.x, h.z]; h.safeT = 0; } }
  const vy = h.vy; if (fall(h, dt)) { h.sq = -.25; if (vy < -7) { play('land'); dust(h.x, h.y, h.z, 6); } }
  if (h.y < SEA - .25 || surf(h.x, h.z) < 0 && h.ground) { play('splash'); burst(h.x, .1, h.z, 26, ['#fff', '#9ff0f4', '#19b5bd'], { up: 7 }); word('SPLASH!', h.x, 1.4, h.z, { col: '#9ff0f4' }); const s = h.safe || [G.start.x, G.start.z]; h.x = s[0]; h.z = s[1]; h.y = surf(...s) + 2.2; h.vy = 2; h.vx = h.vz = h.kx = h.kz = 0; h.ground = false; h.inv = Math.max(h.inv, .8); }
  const th = G.things.get(idx(Math.round(h.x), Math.round(h.z))); if (th?.def.bounce && h.y < th.y + .9 && h.vy <= .1) { h.vy = th.def.bounce; h.ground = false; play('boing'); th.wt = .4; th.bob = 1; burst(h.x, h.y + .5, h.z, 8, ['#ffb3c4', '#ff4d6d']); }
  if (!h.struck && h.atk > .09) { h.struck = true; if (h.atk < .5) strike(h); }
  if (ride) { const p = ride, r = h.r; p.x = h.x; p.z = h.z; p.y = h.y; p.face = h.face; p.ground = h.ground; pose(p, dt, mag * 1.5); if (flying) p.g.position.y += .5 + Math.sin(G.t * 4) * .1; if (h.lunge > 0) p.g.rotation.x = .25; g.position.set(h.x, h.y + (p.def.model.seat || (p.def.model.tall || 1) * .92) + (flying ? .5 : 0) + Math.abs(Math.sin(p.walk)) * .08, h.z); } else g.position.set(h.x, h.y, h.z);
  // hero animation
  h.walk += dt * 13 * mag; const run = h.ground && mag > .1 && !ride ? 1 : 0, s = Math.sin(h.walk) * .85 * run * mag; P.legR.rotation.x = ride ? -1.1 : h.ground ? s : -.5; P.legL.rotation.x = ride ? -1.1 : h.ground ? -s : .6; P.armL.rotation.x = h.ground ? -s * .9 : -2.4; const A = h.atk;
  P.armR.rotation.x = A < .09 ? -2.7 + A * 6 : A < .2 ? -2.2 + (A - .09) * 23 : A < .34 ? .3 - (A - .2) * 3 : h.ground ? s * .7 - .25 : -1.8; P.armR.rotation.z = A < .3 ? .2 : 0; P.body.rotation.y = A < .25 ? Math.sin(A * 12) * .35 : 0; P.head.rotation.x = Math.sin(G.t * 2 + h.slot) * .03 - (h.ground ? 0 : .15); P.eyes.scale.y = (G.t * .29 + h.slot * .4) % 1 < .035 ? .1 : 1; if (g.hat && d.hat === 'propeller') g.hat.rotation.y = h.ground ? 0 : G.t * 14;
  h.sq = (h.sq || 0) * (1 - dt * 10); const sy = 1 + h.sq + (run ? Math.abs(Math.sin(h.walk)) * .05 : Math.sin(G.t * 3) * .015); g.scale.set(2 - sy, sy, 2 - sy); g.rotation.set(run * mag * .1, h.face, 0, 'YXZ'); g.visible = h.inv <= 0 || Math.floor(G.t * 14) % 3 !== 0; h.ring.position.set(h.x, Math.max(surf(h.x, h.z), 0) + .03, h.z); h.ring.visible = surf(h.x, h.z) > 0;
  if (run && h.ground && Math.random() < dt * 5) dust(h.x, h.y - .05, h.z, 1);
  if (G.fire && Math.hypot(h.x - G.fire.x, h.z - G.fire.z) < 2.6 && h.hp < maxHearts(h)) { h.heal = (h.heal || 0) + dt; if (h.heal > .7) { h.heal = 0; h.hp++; play('heart'); word('♥', h.x, h.y + 1.8, h.z, { col: '#ff6a8a', size: .9 }); G.ui.hearts?.(h); } }
}
function pal(p, dt) {
  if (p.owner && p.owner.ride === p) return; let sp = 0; const spd = v => { sp = v; return move(p, Math.sin(p.face) * v * dt, Math.cos(p.face) * v * dt, { lift: p.owner ? 1.4 : HOP, swim: !!p.owner }); };
  if (p.owner) { const h = p.owner, d = Math.hypot(h.x - p.x, h.z - p.z), t = p.come ? null : nearFoe(h, 5); p.cd -= dt; if (d > 11) { p.x = h.x - .7; p.z = h.z + .5; p.y = h.y + 1; p.ground = false; } else if (t && d < 7) { const q = Math.hypot(t.x - p.x, t.z - p.z) - t.r - p.r; p.face = turn(p.face, Math.atan2(t.x - p.x, t.z - p.z), dt * 9); if (q > .35) spd(5); else if (p.cd <= 0) { p.cd = 1.4; p.vy = 3.5; p.ground = false; bonk(t, 1 + Math.floor(h.d.lvl / 3), p.x, p.z, h, .5); } } else if (d > (p.come ? .6 : (G.place.inside ? 2.4 : 1.7) + (p.def.boss ? 1.4 : 0))) { p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), dt * 8); spd(clamp(d * 2.2, 2, 7)); } if (surf(p.x, p.z) < 0 && p.def.move !== 'fly') p.y = Math.max(p.y, -.25); }
  else if (p.def.move !== 'still') { p.wait -= dt; if (p.wait <= 0) { p.go = !p.go; p.wait = p.go ? rnd(.8, 2.2) : rnd(1, 4); p.want = Math.hypot(p.hx - p.x, p.hz - p.z) > p.range ? Math.atan2(p.hx - p.x, p.hz - p.z) : rnd(6.283); } if (p.go) { p.face = turn(p.face, p.want, dt * 3); if (spd(1.4)) p.want += 1.5; } }
  if (p.def.move === 'fly') { const b = Math.max(surf(p.x, p.z), 0) + .7 + Math.sin(G.t * 3 + p.x) * .15; if (p.vy > 0) { p.y += p.vy * dt; p.vy -= 20 * dt; } p.y += (b - p.y) * Math.min(1, dt * 4); p.ground = true; } else fall(p, dt); p.pal = true; pose(p, dt, sp / 5);
}

// ------------------------------------------------------------------ treasure, building, rocket
export function give(g, h) {
  const w = W();
  if (g.bonker) { w.bonkers[g.bonker] = 1; for (const q of G.heroes) if (BONKERS[g.bonker].power >= bonkerOf(q.d).power || g.bonker === 'chicken' && q === h) { q.d.bonker = g.bonker; q.g.wear(); saveHero(q.d); } G.ui.got?.(BONKERS[g.bonker].model, BONKERS[g.bonker].say || { hammer: 'A hammer! It can smash boulders!', lasersword: 'A laser sword!', thunder: 'The thunder hammer!', chicken: 'A rubber chicken? A rubber chicken!' }[g.bonker] || 'New bonker!'); }
  if (g.hat) { w.hats[g.hat] = 1; h.d.hat = g.hat; h.g.wear(); saveHero(h.d); G.ui.got?.(g.hat, 'A new hat!'); }
  if (g.part) { w.parts[g.part] ||= 1; G.ui.got?.('rocket' + g.part, 'You found the rocket ' + g.part + '!'); }
  if (g.bolts) drop('bolt', h.x + Math.sin(h.face), h.y + .6, h.z + Math.cos(h.face), g.bolts); if (g.hearts) { w.hearts += g.hearts; for (const q of G.heroes) { q.hp = maxHearts(q); G.ui.hearts?.(q); } G.ui.got?.('heart', 'An extra heart!'); }
  if (g.item) { w.items[g.item] = (w.items[g.item] || 0) + 1; G.ui.got?.(g.item, { bulb: 'You got the giant light bulb! Take it to the lighthouse!' }[g.item] || 'You found something!'); }
  if (g.map) { w.map[g.map] = 1; const both = w.map.a && w.map.b; G.delay.push([G.t + (g.hat ? 3 : 0), () => G.ui.got?.('map' + g.map, both ? 'The whole map! It shows a fort, way up in the clouds!' : 'Half of a map! Where is the other half?')]); }
  if (g.own) { w.own[g.own] = 1; G.ui.got?.('f-' + g.own, 'Something new for your house!'); }
  if (g.opens === 'bridge') { raiseBridge(); G.ui.say?.('The bridge is fixed! The jungle is this way.'); }
  if (g.opens === 'buddies') { G.ui.got?.('barn', 'The barn is ready! Pick a dinosaur to ride.'); const k = Object.keys(w.freed).find(k => w.freed[k]); if (k && !h.d.buddy) { h.d.buddy = k; saveHero(h.d); buddy(h); } }
  if (g.opens === 'maker') G.ui.got?.('workshop', 'The workshop is open! Make your own creature!');
  S.touch(); G.ui.players?.(); G.ui.goal?.(); settle();
}
function openChest(s, h) { s.open = true; s.lid = 0; W().opened[s.id] = 1; play('tada'); burst(s.x, s.y + .8, s.z, 26, STARS, { up: 8 }); G.delay.push([G.t + .5, () => give(s.chest, h)]); S.touch(); }
function crack(h) { const m = G.meteor; G.meteor = null; m.g.removeFromParent(); burst(m.x, m.y + .6, m.z, 40, ['#4a3f5c', '#6a5c80', '#ff8f1f', '#ffe04a'], { s: .2, up: 9 }); play('smash'); play('tada'); W().days[m.day] = 1; const left = HATS.filter(x => !W().hats[x] && !['flower', 'captain'].includes(x) && !PLACES.some(p => Object.values(p.spots).some(s => s.chest?.hat === x))); drop('bolt', m.x, m.y + .5, m.z, 12); if (left.length) give({ hat: pick(left) }, h); else S.touch(); }
function pads(dt) {
  G.near = null;
  for (const s of G.pads) {
    if (s.pop !== undefined) { s.pop += dt; const k = Math.min(1, s.pop / .7), e = 1 + Math.sin(k * 9) * (1 - k) * .35; s.g.scale.set(2 - e, k * e, 2 - e); if (Math.random() < dt * 30) dust(s.x + rnd(-1.5, 1.5), s.y, s.z - 1.3, 1); if (k >= 1) { s.pop = undefined; s.g.scale.setScalar(1); } }
    if (s.g && !W().built[s.build]) s.g.position.y = s.y + .05 + Math.sin(G.t * 2) * .06; if (!s.done) s.sign.position.y = s.y + 1.9 + Math.sin(G.t * 2.5 + s.x) * .08;
    for (const h of G.heroes) { if (h.down > 0 || Math.max(Math.abs(h.x - s.x), Math.abs(h.z - s.z)) > .95) continue;
      if (s.build === 'workshop' && W().built.workshop) G.near = { icon: 'workshop', text: 'Make', run: () => G.ui.make?.(h) }; if (s.build === 'barn' && W().built.barn) G.near = { icon: 'barn', text: 'Pick', run: () => G.ui.bag?.(h) };
      if (s.done || h.d.bolts <= 0 || !h.ground) { if (s.done || !h.ground) continue; if (!s.poor || G.t - s.poor > 6) { s.poor = G.t; play('clonk'); word('MORE BOLTS!', s.x, s.y + 2.7, s.z, { size: 1.2 }); } continue; }
      s.poor = G.t; s.pay += dt; const gap = Math.max(.03, .13 - (s.n || 0) * .006); if (s.pay < gap) continue; s.pay = 0; s.n = (s.n || 0) + 1; h.d.bolts--; const k = paidKey(s); W().paid[k] = (W().paid[k] || 0) + 1; play('pay', s.n % 24); burst(h.x, h.y + 1, h.z, 1, ['#ffc62b'], { up: 5, sp: 1.5, s: .16 }); signText(s); G.ui.stats?.(); saveHero(h.d);
      if (left(s) <= 0) { const st = stepOf(s); W().built[s.build] = (W().built[s.build] || 0) + 1; s.n = 0; play('build'); G.shake = .35; showBuilding(s, true); G.delay.push([G.t + .8, () => { play('tada'); give(st.gives || {}, h); }]); word('YES!', s.x, s.y + 3, s.z, { size: 1.8, life: 1.3, col: '#8ff06a' }); burst(s.x, s.y + 1, s.z - 1.5, 40, ['#fff', '#ffc62b', '#c98a4b'], { up: 9, sp: 5 }); }
    }
    if (!G.heroes.some(h => Math.abs(h.x - s.x) < 1 && Math.abs(h.z - s.z) < 1)) s.n = 0;
  }
  const r = G.rocket; if (r && !G.fly) for (const h of G.heroes) if (Math.hypot(h.x - r.x, h.z - r.z) < 2.6) {
    if (G.place.id === 'crash' && !W().fixed) { for (const n of ['fin', 'engine']) if (W().parts[n] === 1) { W().parts[n] = 2; showRocket(); play('build'); burst(r.x, r.y + 1, r.z, 34, ['#fff', '#ff6a2b', '#ffc62b'], { up: 8 }); word('CLUNK!', r.x, r.y + 4.4, r.z, { size: 1.6 }); if (W().parts.fin === 2 && W().parts.engine === 2) { W().fixed = 1; G.delay.push([G.t + 1, () => { play('tada'); G.ui.say?.('The rocket is fixed! Press the button and let us fly!'); }]); gainXp(20); } S.touch(); G.ui.goal?.(); } }
    if (G.place.id !== 'crash' || W().fixed) G.near = { icon: 'rockethull', text: 'Fly', run: () => G.ui.map?.() };
  }
  for (const f of hooks.use) f(dt);
}

// ------------------------------------------------------------------ goals: the first one not done yet
export function met(n) {
  if (!n) return true; if (Array.isArray(n)) return n.every(met); const w = W();
  if (n.not) return !met(n.not); if (n.bolts) return (w.got || 0) >= n.bolts; if (n.built) return !!w.built[n.built]; if (n.bonked) return (w.bonked[n.bonked[0]] || 0) >= n.bonked[1]; if (n.freed) return (w.freed[n.freed[0]] || 0) >= n.freed[1]; if (n.part) return !!w.parts[n.part]; if (n.fixed) return !!w.fixed; if (n.visited) return !!w.visited[n.visited];
  if (n.told) return !!w.told[n.told]; if (n.item) return (w.items[n.item[0]] || 0) >= n.item[1]; if (n.map) return !!w.map[n.map]; if (n.own) return !!w.own[n.own]; if (n.home) return (w.built['home-' + n.home[0]] || 0) >= n.home[1]; return true;
}
// The first goal that is not done. Then whatever the bigger story wants. Goals marked `later` wait until last.
export const goal = () => { const l = G.place?.goals?.filter(g => (!g.if || met(g.if)) && !met(g.need)); return l && (l.find(g => !g.later) || hooks.want.map(f => f()).find(Boolean) || l[0]); };
export function goalCount(g) { const n = g.need, w = W(); if (n.bolts) return [Math.min(n.bolts, w.got || 0), n.bolts]; if (n.bonked) return [w.bonked[n.bonked[0]] || 0, n.bonked[1]]; if (n.item && n.item[1] > 1) return [w.items[n.item[0]] || 0, n.item[1]]; if (n.home) { const id = 'home-' + n.home[0], l = w.built[id] || 0, st = BUILDINGS[id].steps[l]; if (!st) return null; const p = w.paid[id + l] || 0; return [Math.min(st.cost, p + Math.max(0, ...G.heroes.map(h => h.d.bolts))), st.cost, true]; } if (n.built) { const s = BUILDINGS[n.built].steps[0].cost, p = w.paid[n.built + '0'] || 0; return [Math.min(s, p + Math.max(0, ...G.heroes.map(h => h.d.bolts))), s, true]; } return null; }
// Where can this hero get to on foot? Used so the arrow never points across water or through a wall.
function reach(h) {
  const W = G.gw, n = W * G.gh, seen = new Uint8Array(n), q = [clamp(Math.round(h.z), 0, G.gh - 1) * W + clamp(Math.round(h.x), 0, W - 1)]; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(), x = k % W, y = (k - x) / W, a = Math.max(surf(x, y), 0); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, m = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= G.gh || seen[m]) continue; const b = surf(X, Y); if (b < 0) continue; if (b - a > 1.25) { seen[m] = 2; continue; } seen[m] = 1; q.push(m); } }
  return seen;
}
export function goalSpot(from) {
  const w = goalFor(from); if (!w) return null; if (!G.reach || G.t - G.reachT > 1.5 || G.t < G.reachT) { G.reach = reach(from); G.reachT = G.t; }
  const can = t => G.reach[clamp(Math.round(t.z), 0, G.gh - 1) * G.gw + clamp(Math.round(t.x), 0, G.gw - 1)]; const near = a => a.sort((p, q) => Math.hypot(p.x - from.x, p.z - from.z) - Math.hypot(q.x - from.x, q.z - from.z))[0];
  if (Array.isArray(w)) { const r = near(w.filter(can)); if (r) return r; } else if (can(w)) return w;
  return near([...G.things.values()].filter(t => t.def.tough && can(t))) || (Array.isArray(w) ? near(w) : w);
}
function goalFor(from) {
  const g = goal(); if (!g) return null; if (g.find?.spot) return G.spots.filter(s => s.c === g.find.spot); if (g.need.built) return G.pads.find(s => s.build === g.need.built); if (g.find === 'rocket') return G.rocket; if (g.find === 'fin') return G.spots.find(s => s.chest?.part === 'fin'); return g.find === 'crate' ? [...G.things.values()].filter(t => t.k === 'crate') : G.foes.filter(f => !f.gone && !f.happy && f.kind === g.find);
}
const arrow = new T.Group(); { const m = new T.MeshBasicMaterial({ color: 0xffc62b, toneMapped: false }), d = new T.MeshBasicMaterial({ color: 0x2a1a2e }); const sh = (k, y, mat) => { const s = new T.Shape(); s.moveTo(0, .42 * k); s.lineTo(.34 * k, -.12 * k); s.lineTo(0, .02); s.lineTo(-.34 * k, -.12 * k); const q = new T.Mesh(new T.ShapeGeometry(s), mat); q.rotation.x = Math.PI / 2; q.position.y = y; q.material.side = T.DoubleSide; return q; }; arrow.add(sh(1, .02, m), sh(1.35, 0, d)); scene.add(arrow); }
const beam = new T.Mesh(new T.CylinderGeometry(.5, .5, 7, 20, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;void main(){gl_FragColor=vec4(1.,.75,.2,(1.-y)*(1.-y)*.55);}' })); scene.add(beam);

// ------------------------------------------------------------------ one tick
export function update(dt) {
  shared.time.value += dt; shared.dent.value = soft() && !G.lite ? 1 + shared.time.value % 60 : 0; if (G.stop > 0) { G.stop -= dt; dt *= .12; } G.t += dt; G.delay ||= [];
  if (G.mode === 'play') { for (const h of G.heroes) hero(h, dt); }
  if (G.mode !== 'build') for (const f of G.foes) if (!f.gone) think(f, dt); G.foes = G.foes.filter(f => !f.gone);
  for (const p of G.pals) pal(p, dt);
  for (const m of G.idle) { const P = m.g.parts; m.vy = (m.vy || 0) - 25 * dt; m.up = Math.max(0, (m.up || 0) + m.vy * dt); if (!m.up) m.vy = 0; if (m.hop) { m.hop = 0; m.vy = 5; m.up = .02; } P.legR.rotation.x = P.legL.rotation.x = -1.35; m.g.position.y = G.fire.y - .2 + m.up; P.head.rotation.x = Math.sin(G.t * 1.3 + m.x) * .08; P.armL.rotation.x = -1 + Math.sin(G.t * 2 + m.x) * .15; P.armR.rotation.x = -.7; }
  for (const [k, t] of G.things) { if (t.wt > 0) { t.wt -= dt; t.wob = t.bob ? 0 : Math.sin(G.t * 50) * .06 * Math.max(0, t.wt * 4); setThing(t, t.bob ? 1 - Math.sin(t.wt * 16) * t.wt : 1); if (t.wt <= 0) { t.wob = 0; t.bob = 0; setThing(t); } } }
  for (const s of G.spots) if (s.chest) { if (!s.open) { s.g.scale.y = 1 + Math.max(0, Math.sin(G.t * 3 + s.x)) * .08; if (Math.random() < dt * 1.5) burst(s.x, s.y + .8, s.z, 1, ['#ffe04a'], { sp: .6, up: 2, g: 3, s: .07 }); for (const h of G.heroes) if (G.mode === 'play' && Math.hypot(h.x - s.x, h.z - s.z) < 1.05 && Math.abs(h.y - s.y) < 1) { openChest(s, h); break; } } else if (s.lid !== undefined && s.lid < 1) { s.lid = Math.min(1, s.lid + dt * 4); s.g.parts.lid.rotation.x = -1.9 * s.lid; } }
  if (G.mode === 'play') { pads(dt); G.ui.near?.(G.near); } else if (G.near) { G.near = null; G.ui.near?.(null); }
  G.delay = G.delay.filter(([t, f]) => t > G.t || (f(), false));
  if (G.later?.length && G.mode === 'play') G.later = G.later.filter(l => { if (l.place !== G.place.id) return false; if (l.at > G.t || l.x === undefined || G.heroes.some(h => Math.hypot(h.x - l.x, h.z - l.z) < 13)) return l.x !== undefined; if (l.spot) wildOnes(); else foe(l.d, l.x, l.z); return false; });
  const mt = G.meteor; if (mt && !mt.landed && G.mode === 'play' && G.t) { mt.wait -= dt; if (mt.wait < 0) { mt.g.visible = true; mt.h -= dt * 26; mt.g.position.set(mt.x + mt.h * .4, mt.y + Math.max(0, mt.h), mt.z - mt.h * .3); mt.g.rotation.x += dt * 9; burst(mt.g.position.x, mt.g.position.y + .4, mt.g.position.z, 2, ['#ff8f1f', '#ffe04a', '#ff4a2a'], { sp: 1, up: 1, g: 0, s: .22, life: .5 }); if (mt.h <= 0) { mt.landed = true; mt.g.rotation.x = 0; play('stomp'); G.shake = 1; burst(mt.x, mt.y + .3, mt.z, 40, ['#eeddb8', '#ff8f1f'], { sp: 7, up: 6 }); G.ui.say?.('A meteor! There is a new one every day. Bonk it!'); } } } else if (mt?.landed && Math.random() < dt * 6) burst(mt.x, mt.y + .9, mt.z, 1, ['#ff8f1f', '#8b8f9c'], { sp: .4, up: 2, g: 0, s: .12 });
  if (G.fire) { const s = 1 + Math.sin(G.t * 11) * .12; G.fire.g.parts.flame.scale.set(1, s, 1); G.fire.g.parts.flame.rotation.y = G.t * 1.5; G.fire.l.intensity = 8 + Math.sin(G.t * 9) * 2; if (Math.random() < dt * 4) burst(G.fire.x, G.fire.y + .8, G.fire.z, 1, ['#ff8f1f', '#ffe04a'], { sp: .4, up: 2.4, g: -.5, s: .06, life: 1.2 }); }
  if (G.talker) { const b = G.talker, h = near2(b); b.g.position.y = b.y + .12 + Math.abs(Math.sin(G.t * 2.4)) * .16; if (h) b.g.rotation.y = turn(b.g.rotation.y, Math.atan2(h.x - b.x, h.z - b.z), dt * 5); b.g.parts.armR.rotation.x = G.ui.talking?.() ? -2.6 + Math.sin(G.t * 12) * .4 : -.2; if (h && Math.hypot(h.x - b.x, h.z - b.z) < 1.5) { if (!b.met) { b.met = true; G.ui.sayGoal?.(); } } else b.met = false; }
  // shots and shock rings
  G.shots = G.shots.filter(s => { s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z); if (s.kind === 'slash') s.m.scale.setScalar(1 + s.t * 1.5); let end = s.t > (s.life || 3.4) || surf(s.x, s.z) > s.y + .3; if (s.mine) { for (const f of G.foes) if (!f.gone && !f.happy && Math.hypot(f.x - s.x, f.z - s.z) < f.r + .55 && !s['h' + f.hx + f.hz]) { s['h' + f.hx + f.hz] = 1; bonk(f, s.kind === 'slash' ? 1 : 3, s.x - s.vx, s.z - s.vz, s.mine, .6); if (s.kind !== 'slash') end = true; } } else for (const h of G.heroes) if (Math.hypot(h.x - s.x, h.z - s.z) < .5 && Math.abs(h.y + .6 - s.y) < .9) { hurt(h, s.x - s.vx, s.z - s.vz); end = true; } if (end) { root.remove(s.m); burst(s.x, s.y, s.z, 5, ['#ff6a3a', '#ffe04a'], { s: .08 }); } return !end; });
  G.waves = G.waves.filter(w => { w.r += dt * 7; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = 1 - w.r / w.max; if (w.mine) { for (const f of G.foes) if (!w.hit.has(f) && Math.abs(Math.hypot(f.x - w.x, f.z - w.z) - w.r) < .6 + f.r) { w.hit.add(f); bonk(f, 3, w.x, w.z, w.mine); } } else for (const h of G.heroes) if (!w.hit.has(h) && Math.abs(Math.hypot(h.x - w.x, h.z - w.z) - w.r) < .35) { if (h.y < w.y + .35) { w.hit.add(h); hurt(h, w.x, w.z); } else if (!w.hit.has(h)) { w.hit.add(h); word('NICE!', h.x, h.y + 1.8, h.z, { col: '#8ff06a', size: .9 }); } } if (w.r > w.max) { root.remove(w.m); return false; } return true; });
  // pick-ups fly to whoever is near
  let nb = 0, nh = 0; for (let i = picks.length - 1; i >= 0; i--) { const p = picks[i]; p.t += dt; let h = null, bd = p.t > 8 ? 99 : 3.1; if (p.t > .45) for (const q of G.heroes) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && q.down <= 0) { bd = d; h = q; } } if (h) { const k = Math.min(1, dt * (6 + p.t * 3)); p.x += (h.x - p.x) * k; p.z += (h.z - p.z) * k; p.y += (h.y + .7 - p.y) * k; if (Math.hypot(h.x - p.x, h.z - p.z) < .5) { picks.splice(i, 1); if (p.kind === 'bolt') { h.d.bolts++; W().got = (W().got || 0) + 1; play('bolt'); saveHero(h.d); if (W().got <= 6) { S.touch(); G.ui.goal?.(); } } else { h.hp = Math.min(maxHearts(h), h.hp + 1); play('heart'); G.ui.hearts?.(h); } G.ui.stats?.(); continue; } } else { p.vy -= 18 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const f = Math.max(0, surf(p.x, p.z)) + .3; if (p.y < f && p.vy < 0) { p.y = f; p.vy *= -.45; p.vx *= .6; p.vz *= .6; } } O.position.set(p.x, p.y, p.z); O.rotation.set(0, G.t * 4 + i, 0); O.scale.setScalar(1); O.updateMatrix(); if (p.kind === 'bolt') pickMesh.bolt.setMatrixAt(nb++, O.matrix); else if (nh < 30) pickMesh.heart.setMatrixAt(nh++, O.matrix); }
  pickMesh.bolt.count = nb; pickMesh.heart.count = nh; pickMesh.bolt.instanceMatrix.needsUpdate = pickMesh.heart.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < NB; i++) { const b = bits[i]; if (b.life <= 0) { if (!b.off) { bitMesh.setMatrixAt(i, HIDE); b.off = true; } continue; } b.off = false; b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.vr * dt; const f = Math.max(0, surf(b.x, b.z)); if (b.g > 3 && b.y < f + .05 && b.vy < 0) { b.y = f + .05; b.vy *= -.4; b.vx *= .7; b.vz *= .7; } O.position.set(b.x, b.y, b.z); O.rotation.set(b.r, b.r * .7, 0); O.scale.setScalar(Math.max(.001, b.s * Math.min(1, b.life * 4))); O.updateMatrix(); bitMesh.setMatrixAt(i, O.matrix); } bitMesh.instanceMatrix.needsUpdate = true;
  for (let i = words.length - 1; i >= 0; i--) { const w = words[i]; w.t += dt; const k = Math.min(1, w.t * 9), e = w.t < .25 ? k * (1.3 - w.t) : 1; w.s.scale.set(w.size * 2.5 * e, w.size * .78 * e, 1); w.s.position.y += dt * .7; w.s.material.rotation = w.r * .6; w.s.material.opacity = Math.min(1, (w.life - w.t) * 5); if (w.t > w.life) { scene.remove(w.s); w.s.material.dispose(); words.splice(i, 1); } }
  duty -= dt; if (duty <= 0) { duty = .3; if (G.mode !== 'build' && G.mode !== 'title') settle(); }
  if (G.motes && Math.random() < dt * 5) burst(G.view.x + rnd(-11, 11), rnd(.8, 3), G.view.z + rnd(-9, 7), 1, G.motes, { sp: .5, up: .5, g: -.05, s: .055, life: 3.5 });
  for (const f of hooks.update) f(dt);
  if (G.fly) flying(dt);
  const a = G.heroes[0], tgt = a && G.mode === 'play' && !G.fly && G.place.goals ? goalSpot(a) : null; arrow.visible = beam.visible = false; if (tgt) { const c = mid(), dx = tgt.x - c.x, dz = tgt.z - c.z, d = Math.hypot(dx, dz); beam.visible = true; beam.position.set(tgt.x, (tgt.y ?? 0) + 3.4, tgt.z); if (d > 3.4) { arrow.visible = true; const q = 1.7 + Math.sin(G.t * 6) * .12, g = G.heroes.length > 1 ? a : a; arrow.position.set(g.x + dx / d * q, Math.max(surf(g.x, g.z), 0) + .12, g.z + dz / d * q); arrow.rotation.y = Math.atan2(dx, dz); } }
  G.shake = Math.max(0, G.shake - dt * 1.9); cull(dt || .02);
}
export const near2 = b => { let r = null, d = 99; for (const h of G.heroes) { const q = Math.hypot(h.x - b.x, h.z - b.z); if (q < d) { d = q; r = h; } } return r; };
export const mid = () => { const n = G.heroes.length || 1; return { x: G.heroes.reduce((s, h) => s + h.x, 0) / n, y: G.heroes.reduce((s, h) => s + Math.max(h.y, 0), 0) / n, z: G.heroes.reduce((s, h) => s + h.z, 0) / n }; };

// remember where each hero is, so they start there next time
export const keepAt = () => { for (const h of G.heroes) { h.d.at = G.place.id; saveHero(h.d); } };
export function takeOff(id) { if (G.fly) return; G.fly = { t: 0, id, up: true }; G.mode = 'fly'; for (const h of G.heroes) { if (h.ride) dismount(h); h.g.visible = h.ring.visible = false; if (h.pal) h.pal.g.visible = false; } play('rocket'); G.ui.flying?.(true); }
function flying(dt) {
  const f = G.fly, r = G.rocket; f.t += dt; const k = f.up ? Math.max(0, f.t - .9) : Math.max(0, 2.2 - f.t), y = k * k * 4.5; r.g.position.set(r.x + (f.t < .9 && f.up ? rnd(-.05, .05) : 0), r.y + .35 + y, r.z); if (f.up || f.t < 2.2) { burst(r.x, r.y + .5 + y, r.z, 4, ['#ffe04a', '#ff8f1f', '#fff', '#ff4a2a'], { up: -6, sp: 2.4, g: 0, s: .32, life: .6 }); G.shake = Math.max(G.shake, y < 6 ? .4 : .1); }
  if (f.up && f.t > 2.7 && !f.fading) { f.fading = true; G.ui.fade?.(true); }
  if (f.up && f.t > 3.3) { f.up = false; f.t = 0; load(f.id); if (G.place.mine) W().visited.islands = 1; W().visited[G.place.id] = 1; S.touch(); keepAt(); for (const h of G.heroes) { h.x = G.start.x + h.slot * 1.1; h.z = G.start.z; h.y = surf(h.x, h.z); h.safe = null; } G.ui.fade?.(false); play('rocket'); }
  else if (!f.up && f.t > 2.4) { G.fly = null; G.mode = 'play'; for (const h of G.heroes) { h.g.visible = true; h.x = G.rocket.x + (h.slot ? 1.6 : -1.6); h.z = G.rocket.z + 1.2; if (surf(h.x, h.z) < 0) { h.x = G.start.x; h.z = G.start.z; } h.y = surf(h.x, h.z) + 2; h.ground = false; h.vy = 4; if (h.pal) { h.pal.g.visible = true; h.pal.x = h.x; h.pal.z = h.z; h.pal.y = h.y; } } play('stomp'); dust(G.rocket.x, G.rocket.y, G.rocket.z, 20); G.ui.flying?.(false); G.ui.arrived?.(); }
}

// ------------------------------------------------------------------ camera
const V = new T.Vector3(), look = new T.Vector3();
export function camera(dt, w, h, dpr) {
  const v = G.view, asp = w / h; cam.aspect = asp; let zoom = asp < .8 ? 1.5 : asp < 1.2 ? 1.35 : 1.22; const c = mid(); shared.peek.value = 85 * dpr;
  if (G.mode === 'title') { v.a = (v.a || 0) + dt * .1; const s = G.rocket || G.start, a = Math.sin(v.a) * .55 + .35; look.set(s.x - 3.5, 1.2, s.z - 1.8); cam.position.set(look.x + Math.sin(a) * 15 * zoom, 7.5, look.z + Math.cos(a) * 15 * zoom); cam.lookAt(look); v.y = 0; v.zoom = zoom; }
  else {
    let x = c.x, z = c.z, y = c.y, k = Math.min(1, dt * 5); if (G.mode === 'build') { x = G.cursor.x; z = G.cursor.z; y = .4; zoom *= 1.3; }
    else if (G.focus) { ({ x, z } = G.focus); y = G.focus.y ?? .4; zoom *= G.focus.zoom || 1; k *= G.focus.k || .7; } else if (G.fly) { x = G.rocket.x; z = G.rocket.z; y = 1 + Math.min(4, G.rocket.g.position.y * .4); zoom *= 1.15; } else { if (G.heroes.length > 1) zoom *= 1 + Math.max(0, Math.hypot(G.heroes[0].x - G.heroes[1].x, (G.heroes[0].z - G.heroes[1].z) * 1.5) - 6) * .055; const h = G.heroes[0]; if (h) { x += h.vx * .22; z += h.vz * .22; } if (G.place.inside) { zoom *= asp < .8 ? .8 : .74; x = x * .6 + (G.gw / 2 - .5) * .4; z = z * .6 + (G.gh / 2 - .5) * .4; } if (G.bossOn) zoom *= 1.28; if (G.heroes.some(h => h.ride?.def.boss)) zoom *= 1.3; }
    v.x += (x - v.x) * k; v.z += (z - v.z) * k; v.y = (v.y || 0) + (y - (v.y || 0)) * k * .6; v.zoom += (zoom - v.zoom) * k * .5; look.set(v.x, v.y + .7, v.z); const q = v.zoom; cam.position.set(v.x, v.y + 12.2 * q, v.z + (G.mode === 'build' ? 8 : 10.6) * q); cam.lookAt(look);
  }
  if (G.shake > .01) { const s = G.shake * G.shake * .35; cam.position.x += rnd(-s, s); cam.position.y += rnd(-s, s); }
  cam.fov = asp < .8 ? 42 : 34; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const g = 38 / 2048 * 8; sun.target.position.set(Math.round(look.x / g) * g, 0, Math.round(look.z / g) * g); sun.position.copy(sun.target.position).add(V.set(-13, 24, 11));
  for (let i = 0; i < 2; i++) { const q = G.heroes[i], u = shared.view.value[i], hv = shared.heroes.value[i]; if (!q || G.mode !== 'play') { u.set(-9999, 0, 0); hv.set(0, -99, 0, 0); continue; } hv.set(q.x, q.y, q.z, 0); V.set(q.x, q.y + .7, q.z); const dz = -V.clone().applyMatrix4(cam.matrixWorldInverse).z; V.project(cam); u.set((V.x * .5 + .5) * w * dpr, (V.y * .5 + .5) * h * dpr, dz - 1.1); }
}
