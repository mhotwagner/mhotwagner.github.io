// Each hero's own house: outside in their village, inside as a small place of its own that they furnish, and that the other can visit.
import * as T from './three.module.min.js';
import { MODELS, FURNITURE, FLOORS, WALLS, HEROES, SUITS, spoken } from '../world/index.js';
import { solidGeo, plain } from './vox.js';
import { weather } from './terrain.js';
import * as X from './game.js';
import * as S from './save.js';
import { play, speak, mood } from './sound.js';
import { svg } from './maker.js';

const { G, root, hooks, scene, cam } = X, W = () => S.world(), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const still = weather(plain({ roughness: .85 }), { hole: false }), CONFETTI = ['#ff79b8', '#ffc62b', '#27b8c9', '#6fd34a', '#ff6a3a', '#ffffff'];
export const levelOf = id => W().built['home-' + id] || 0;
export const homeOf = id => S.get('home-' + id) || (S.seed('home-' + id, { k: 'home', id, floor: 'w', wall: 0, items: [['bed', 1, 1, 0], ['rug', 3, 3, 0], ['light', 5, 1, 0]], gifts: [], opened: {} }), S.get('home-' + id));
const SIZE = [[7, 6], [10, 8], [13, 10], [17, 12]], nameOf = id => HEROES.find(h => h.id === id).name;
const mine = () => G.place.home && G.heroes.some(h => h.d.id === G.place.home);

// The inside, as a place: walls round three sides, a low one at the front, and a door mat.
hooks.place.push(pid => {
  if (!pid.startsWith('home-')) return null; const id = pid.slice(5), d = homeOf(id), [w, h] = SIZE[levelOf(id)], mat = Math.floor(w / 2), land = [], stuff = [];
  for (let y = 0; y < h + 2; y++) { land.push(y === 0 ? '#'.repeat(w + 2) : y === h + 1 ? '#' + '_'.repeat(w) + '#' : '#' + d.floor.repeat(w) + '#'); stuff.push(y === h ? ' '.repeat(mat + 1) + '@' + ' '.repeat(w - mat) : ' '.repeat(w + 2)); }
  return { id: pid, home: id, inside: true, name: nameOf(id), land, stuff, spots: { '@': { start: true, mat: true } }, wall: WALLS[d.wall] || WALLS[0], sky: '#3a2a4a', tune: 4, light: { sun: ['#ffe6c0', 2.5], air: ['#fff2e0', '#a07a60', 1.75], fog: [60, 140] } };
});
hooks.setup.push((s, y) => {
  if (s.home) { s.g = new T.Group(); outside(s); root.add(s.g); for (let i = -1; i <= 1; i++) for (const j of [1, 2]) X.block(s.x + i, s.z - j, 9); }
  if (s.mat) { const m = new T.Mesh(solidGeo(MODELS['f-rug'], { a: '#8a5a34', b: '#c98a4b', c: '#8a5a34' }), still); m.scale.set(.75, .6, .55); m.position.set(s.x, y - .03, s.z + .1); m.receiveShadow = true; root.add(m); }
});
function outside(s, pop) { const d = X.heroDoc(s.home), n = levelOf(s.home), [a, b] = SUITS[d.suit]; s.g.clear(); const m = s.house = new T.Mesh(solidGeo(MODELS['home' + n], { s: a, o: b }), still); m.position.set(s.x, s.y, s.z - 1.35); m.castShadow = m.receiveShadow = true; s.g.add(m); s.lvl = n; s.suit = d.suit; if (pop) s.pop = 0; }
hooks.update.push(dt => {
  for (const s of G.spots) if (s.home) { if (s.lvl !== levelOf(s.home) || s.suit !== X.heroDoc(s.home).suit) outside(s, s.lvl !== levelOf(s.home)); if (s.pop !== undefined) { s.pop += dt; const k = Math.min(1, s.pop / .8), e = 1 + Math.sin(k * 9) * (1 - k) * .3; s.house.scale.set(2 - e, k * e, 2 - e); if (Math.random() < dt * 40) X.burst(s.x + rnd(-1.5, 1.5), s.y + .2, s.z, 2, ['#fff6e0', '#eeddb8'], { s: .2 }); if (k >= 1) { s.house.scale.setScalar(1); s.pop = undefined; X.burst(s.x, s.y + 2, s.z, 50, CONFETTI, { up: 9, sp: 6 }); } } }
  if (G.place.home) inside(dt);
});
G.ui.homeGrew = id => { const n = levelOf(id); G.ui.say(['', 'A real house! With a door! Go in and have a look!', 'Upstairs AND downstairs! There is so much more room inside!', 'It is a CASTLE! You live in a CASTLE!'][n] || 'Bigger!', 'home' + n); G.delay.push([G.t + 2, () => X.settle()]); };

// ------------------------------------------------------------------ going in and out
export function enter(id, h) { if (G.going) return; G.going = true; const from = G.place.home ? null : G.place.id; play('tap'); G.ui.fade(true); setTimeout(() => { G.going = false; X.load('home-' + id); put(G.start); G.doorway = from || G.doorway || HEROES.find(q => q.id === id).home; G.ui.fade(false); G.ui.arrived(); arrive(id); }, 420); }
function leave() { if (G.going) return; G.going = true; const id = G.place.home, to = G.doorway || HEROES.find(q => q.id === id).home; play('tap'); if (editor.on) editor.close(); G.ui.fade(true); setTimeout(() => { G.going = false; X.load(to); const s = G.allSpots.find(s => s.home === id) || G.start; put({ x: s.x, z: s.z + .6 }); G.ui.fade(false); G.ui.arrived(); X.settle(); }, 420); }
function put(at) { for (const h of G.heroes) { if (h.ride) X.press(h, 'ride'); h.x = at.x + (h.slot ? .8 : 0); h.z = at.z - (G.place.home ? .5 : -.4); h.y = X.surf(h.x, h.z); h.vx = h.vz = 0; h.face = G.place.home ? Math.PI : 0; h.safe = null; h.ground = true; if (h.pal) { h.pal.x = h.x - .7; h.pal.z = h.z; h.pal.y = h.y + .5; } } G.view.x = at.x; G.view.z = at.z; }
function arrive(id) {
  const d = homeOf(id), own = mine(), n = d.gifts.length; if (own) { if (n) G.ui.say(`Somebody left you ${n > 1 ? n + ' presents' : 'a present'}!`, 'present'); else if (!d.seen) { d.seen = 1; S.keep('home-' + id); G.ui.say('Your very own house! Press the blocks button to move things around.', 'home' + levelOf(id)); } }
  else { d.guests = { ...d.guests, [G.heroes[0].d.id]: (d.guests?.[G.heroes[0].d.id] || 0) + 1 }; S.keep('home-' + id); const other = spoken(id); G.ui.say(other === 'friend' ? 'You are visiting! Look around, and leave a present by the door.' : `You are in ${other}'s house! Look around, and leave a present by the door.`, 'home' + levelOf(id)); }
}

// ------------------------------------------------------------------ furniture
let things = [], party = 0, lamps = [];
hooks.loaded.push(p => { things = []; lamps = []; party = 0; if (p.home) { furnish(); gifts(); } });
function furnish() {
  for (const t of things) { t.g?.removeFromParent(); if (t.pet) { t.pet.g.removeFromParent(); G.pals.splice(G.pals.indexOf(t.pet), 1); } } for (const l of lamps) l.removeFromParent(); things = []; lamps = []; for (let y = 1; y < G.gh - 1; y++) for (let x = 1; x < G.gw - 1; x++) X.block(x, y, 0);
  for (const it of homeOf(G.place.home).items) {
    const [k, ix, iz, r] = it, x = ix + 1, z = iz + 1; if (x >= G.gw - 1 || z >= G.gh - 1) continue; const f = FURNITURE[k];
    if (!f) { const pet = X.modelOf(k) && X.villager(k, x, z); if (pet) { pet.range = 2; things.push({ it, pet, x, z }); } continue; }
    const g = new T.Mesh(solidGeo(f.model), still), y = G.ground.h(x, z); g.position.set(x, y, z); g.rotation.y = r * Math.PI / 2; g.castShadow = !f.flat; g.receiveShadow = true; root.add(g); things.push({ it, f, g, x, z, y, k }); if (f.solid) X.block(x, z, f.solid);
    if (f.glow && lamps.length < 3) { const l = new T.PointLight('#ffd48a', 7, 7); l.position.set(x, y + 1.6, z); root.add(l); lamps.push(l); }
  }
}
const FOOD = ['PIZZA!', 'PANCAKES!', 'BUG SOUP!', 'JELLY!', 'SPAGHETTI!', 'BOLT PIE!', 'CAKE!', 'STINKY CHEESE!'], VERB = { sleep: 'Sleep', sit: 'Sit', music: 'Dance', piano: 'Play', flush: 'Flush', bounce: 'Bounce', cook: 'Cook', boom: 'BOOM', party: 'Disco', water: 'Splash' };
const DO = {
  sleep(t, h) { G.ui.fade(true, '#1a1430'); play('heart'); speak('Good night!'); setTimeout(() => { G.ui.fade(false); for (const q of G.heroes) { q.hp = X.maxHearts(q); G.ui.hearts(q); } play('happy'); X.word('GOOD MORNING!', h.x, h.y + 2, h.z, { size: 1.6, life: 1.6 }); }, 1500); },
  sit(t, h) { h.x = t.x; h.z = t.z; h.y = t.y + .55; h.face = t.g.rotation.y; h.vx = h.vz = 0; play('tap'); X.word(pick(['AHHH.', 'COMFY!', 'MY CHAIR!']), t.x, t.y + 2, t.z, { size: 1 }); },
  music(t) { t.on = !t.on; mood(t.on ? 3 : 4); G.dance = t.on; play('tada'); }, piano() { G.ui.piano(); },
  flush(t) { play('flush'); X.burst(t.x, t.y + .7, t.z, 26, ['#9fdcf0', '#fff', '#5fc0e8'], { up: 6, sp: 2 }); X.word(pick(['FLUSH!', 'WHOOOSH!', 'BYE BYE!']), t.x, t.y + 2, t.z, { size: 1.3 }); },
  bounce(t, h) { h.vy = 11; h.ground = false; h.x = t.x; h.z = t.z; play('boing'); },
  cook(t) { play('build'); X.burst(t.x, t.y + 1.4, t.z, 16, ['#fff', '#eee'], { up: 4, sp: 1, g: -1, s: .2 }); G.delay.push([G.t + .7, () => { play('happy'); X.word(pick(FOOD), t.x, t.y + 2.4, t.z, { size: 1.5, life: 1.4 }); X.drop('heart', t.x, t.y + 1, t.z + .4, 2); }]); },
  boom(t, h) { G.delay.push([G.t + .35, () => { play('stomp'); play('tada'); G.shake = .6; const a = t.g.rotation.y; X.burst(t.x + Math.sin(a), t.y + 1, t.z + Math.cos(a), 110, CONFETTI, { up: 9, sp: 7, s: .15 }); X.word('BOOM!', t.x, t.y + 2.4, t.z, { size: 2 }); }]); play('tap'); X.burst(t.x, t.y + 1, t.z, 5, ['#ffe04a']); },
  party() { party = party > 0 ? 0 : 14; play('tada'); G.dance = party > 0; }, water(t) { play('splash'); X.burst(t.x, t.y + .7, t.z, 34, ['#9fdcf0', '#fff', '#5fc0e8'], { up: 6, sp: 3 }); X.word('QUACK!', t.x, t.y + 1.9, t.z, { size: 1.1 }); play('squeak'); },
};
let hue = 0;
function inside(dt) {
  for (const t of things) { if (t.f?.does === 'bounce' && t.f.bounce) for (const h of G.heroes) if (Math.hypot(h.x - t.x, h.z - t.z) < .6 && h.y < t.y + .7 && h.vy <= .1) { h.vy = t.f.bounce * .8; h.ground = false; play('boing'); X.burst(h.x, h.y + .4, h.z, 5, ['#2f8fe0', '#fff']); } if (t.k === 'ball' && party > 0) t.g.rotation.y += dt * 2; if (t.on && Math.random() < dt * 4) X.word('♪', t.x + rnd(-.5, .5), t.y + 1.8, t.z, { col: pick(CONFETTI), size: .8 }); }
  if (party > 0) { party -= dt; hue += dt; const c = new T.Color().setHSL(hue * .5 % 1, .8, .65); lamps.forEach((l, i) => { l.color.setHSL((hue * .7 + i * .3) % 1, 1, .6); l.intensity = 16; }); scene.background.copy(c).multiplyScalar(.5); if (Math.random() < dt * 14) X.burst(rnd(G.gw), 2.6, rnd(G.gh), 1, CONFETTI, { sp: 1, up: 0, g: 2, s: .12, life: 1.6 }); if (party <= 0) { G.dance = false; scene.background.set(G.place.sky); lamps.forEach(l => { l.color.set('#ffd48a'); l.intensity = 7; }); } }
  if (G.dance) for (const h of G.heroes) if (h.ground && Math.hypot(h.in.x, h.in.z) < .1 && G.mode === 'play') { h.g.rotation.y = h.face + Math.sin(G.t * 7) * .6; h.g.parts.armR.rotation.x = -2.6 + Math.sin(G.t * 14) * .5; h.g.parts.armL.rotation.x = -2.6 - Math.sin(G.t * 14) * .5; if (Math.sin(G.t * 7) > .97) { h.vy = 3; h.ground = false; } }
  if (gift) { gift.scale.y = 1 + Math.sin(G.t * 5) * .06; }
}
let gift = null, gone = null;
function gifts() { gift?.removeFromParent(); gift = null; if (homeOf(G.place.home).gifts.length) { gift = new T.Mesh(solidGeo(MODELS.present), still); gift.position.set(G.start.x + 1.6, G.start.y ?? .4, G.start.z - .1); gift.castShadow = true; root.add(gift); } }
hooks.use.push(() => {
  if (G.mode !== 'play') return;
  if (!G.place.home) { for (const s of G.spots) if (s.home && G.heroes.some(h => h.down <= 0 && Math.abs(h.x - s.x) < 1.1 && Math.abs(h.z - s.z) < 1)) G.near = { icon: 'home' + levelOf(s.home), text: 'Go in', run: () => enter(s.home) }; return; }
  const at = (x, z, r) => G.heroes.find(h => Math.hypot(h.x - x, h.z - z) < r); let best = null, bd = 1.35, who = null; for (const t of things) if (t.f?.does) for (const h of G.heroes) { const d = Math.hypot(h.x - t.x, h.z - t.z); if (d < bd) { bd = d; best = t; who = h; } } if (best) G.near = { icon: 'f-' + best.k, text: VERB[best.f.does], run: () => DO[best.f.does](best, who) };
  if (gift && mine() && at(gift.position.x, gift.position.z, 1.2)) G.near = { icon: 'present', text: 'Open', run: unwrap }; else if (!mine() && at(G.start.x + 1.6, G.start.z, 1.1)) G.near = { icon: 'present', text: 'Leave a present', run: () => givePanel() };
  if (at(G.start.x, G.start.z, .7)) G.near = { icon: 'home' + levelOf(G.place.home), text: 'Go out', run: leave };
});

// ------------------------------------------------------------------ presents
function givePanel() {
  const h = G.heroes[0], id = G.place.home, give = (what, cost = 0) => () => { if (h.d.bolts < cost) return play('clonk'); h.d.bolts -= cost; X.saveHero(h.d); const d = homeOf(id); d.gifts.push({ id: h.d.id + Date.now().toString(36), from: h.d.id, what }); S.keep('home-' + id); G.ui.close(); gifts(); play('tada'); X.burst(gift.position.x, 1, gift.position.z, 24, CONFETTI, { up: 7 }); G.ui.say(spoken(id) === 'friend' ? 'A present! What a surprise that will be!' : `A present for ${spoken(id)}! What a surprise that will be!`, 'present'); };
  const t = (ic, lab, f) => el('button', { className: 'tile', onclick: f }, el('img', { src: G.ui.icon(ic), alt: '' }), lab), pals = S.list('make').filter(m => m.kind === 'creature').slice(-8);
  G.ui.open('Leave a present', el('div', { className: 'row big' }, t('bolt', '10 bolts', give('bolts', 10)), t('f-cannon', 'Confetti bomb', give('confetti')), t('f-toilet', 'Stink bomb', give('stink')), ...pals.map(m => t(m.id, 'A pet', give(m.id))))); speak('What will you leave?');
}
function unwrap() {
  const id = G.place.home, d = homeOf(id), g = d.gifts.shift(), h = G.heroes.find(h => h.d.id === id) || G.heroes[0], x = gift.position.x, z = gift.position.z; if (!g) return gifts(); d.opened = { ...d.opened, [g.id]: 1 }; play('tada'); X.burst(x, 1, z, 30, CONFETTI, { up: 9 }); const from = spoken(g.from), who = from === 'friend' ? 'A friend' : from;
  if (g.what === 'bolts') { X.drop('bolt', x, 1, z, 10); G.ui.say(`${who} left you ten bolts!`, 'bolt'); } else if (g.what === 'stink') { play('poot'); X.burst(x, .8, z, 60, ['#9fd04a', '#6f9a2a', '#c8e86a'], { up: 3, sp: 3, g: -.6, s: .3, life: 2 }); X.word('POOT!', x, 2.2, z, { size: 2.2, life: 1.6, col: '#b8e84a' }); G.ui.say(`Pee-yew! ${who} left you a STINK BOMB!`, 'f-toilet'); }
  else if (g.what === 'confetti') { G.delay.push([G.t + .5, () => { play('stomp'); G.shake = .7; X.burst(x, 1.4, z, 200, CONFETTI, { up: 11, sp: 8, s: .15 }); X.word('BOOM!', x, 2.6, z, { size: 2.4 }); }]); G.ui.say(`${who} left you a confetti bomb!`, 'f-cannon'); }
  else if (X.modelOf(g.what)) { d.items.push([g.what, Math.max(1, Math.floor(G.gw / 2) - 2), Math.max(1, Math.floor(G.gh / 2) - 1), 0]); furnish(); G.ui.say(`${who} made you a pet! It lives here now.`, g.what); }
  S.put('home-' + id, d); gifts();
}
export const presents = id => (S.get('home-' + id)?.gifts || []).length;

// ------------------------------------------------------------------ the shop
G.ui.shop = (s, h, line) => {
  const w = W(), again = () => G.ui.shop(s, h), odd = s.me.shop === 'odd', fresh = w.bonked.machine; void fresh;
  if (line) speak(line, { pitch: s.me.voice[0], rate: s.me.voice[1] });
  const t = ([k, f]) => { const own = f.from === 'free' || w.own[k], b = el('button', { className: 'tile' + (own ? ' own' : ''), onclick: () => { if (own) return play('tap'); if (h.d.bolts < f.from) { play('clonk'); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); return; } h.d.bolts -= f.from; X.saveHero(h.d); w.own[k] = 1; S.touch(); play('tada'); speak('Good choice! Now put it in your house.', { pitch: s.me.voice[0], rate: s.me.voice[1] }); again(); } }, el('img', { src: G.ui.icon('f-' + k), alt: k })); b.append(own ? el('span', { className: 'tick', textContent: '✓' }) : el('span', { className: 'price' }, el('img', { src: G.ui.icon('bolt'), alt: '' }), String(f.from))); return b; };
  const list = Object.entries(FURNITURE).filter(([, f]) => typeof f.from === 'number').sort((a, b) => a[1].from - b[1].from);
  G.ui.open(s.me.name, el('div', { className: 'purse' }, el('img', { src: G.ui.icon('bolt'), alt: '' }), String(h.d.bolts)), el('div', { className: 'row shop' }, ...list.map(t))); void odd;
};

// ------------------------------------------------------------------ moving the furniture around
export const editor = {
  on: false, brush: null, ray: new T.Raycaster(), mark: new T.Mesh(new T.BoxGeometry(1, .06, 1), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthTest: false })),
  open(done) {
    if (!mine()) return; this.on = true; this.done = done; this.id = G.place.home; this.root = document.getElementById('builder'); this.root.hidden = false; this.tab ||= 'things'; this.brush = this.brush || { put: 'chair' }; G.mode = 'build'; G.cursor = { x: G.gw / 2 - .5, z: G.gh / 2 - .5 }; scene.add(this.mark); this.mark.visible = false; for (const h of G.heroes) h.in = { x: 0, z: 0 };
    const cv = this.cv = document.getElementById('c'); this.keep = [cv.onpointerdown, cv.onpointermove, cv.onpointerup, cv.onpointercancel]; let drag = null;
    cv.onpointerdown = e => { const q = this.at(e); if (!q) return; const [x, z] = q, d = homeOf(this.id), hit = d.items.findLastIndex(i => i[1] === x && i[2] === z), b = this.brush; try { cv.setPointerCapture(e.pointerId); } catch { /* fine */ }
      if (b.rub) { if (hit >= 0) { d.items.splice(hit, 1); play('erase'); this.save(); } return; } if (hit >= 0 && !(b.put === 'rug') !== (d.items[hit][0] === 'rug')) { drag = { i: hit, x, z, moved: false }; return; }
      if (!b.put) return; if (d.items.length >= 60) return play('clonk'); d.items.push([b.put, x, z, 0]); play('place'); this.save(); drag = { i: d.items.length - 1, x, z, moved: true }; };
    cv.onpointermove = e => { const q = this.at(e); if (!q || !drag) return; const [x, z] = q; if (x === drag.x && z === drag.z) return; drag.x = x; drag.z = z; drag.moved = true; const it = homeOf(this.id).items[drag.i]; if (it) { it[1] = x; it[2] = z; play('place'); this.save(); } };
    cv.onpointerup = cv.onpointercancel = () => { if (drag && !drag.moved) { const it = homeOf(this.id).items[drag.i]; if (it) { it[3] = (it[3] + 1) % 4; play('tap'); this.save(); } } drag = null; };
    this.draw();
  },
  save() { S.put('home-' + this.id, homeOf(this.id)); furnish(); },
  at(e) { const c = this.cv; this.ray.setFromCamera(new T.Vector2(e.clientX / c.clientWidth * 2 - 1, 1 - e.clientY / c.clientHeight * 2), cam); const p = this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -.4), new T.Vector3()); if (!p) return null; const x = Math.round(p.x) - 1, z = Math.round(p.z) - 1; const ok = x >= 0 && z >= 0 && x < G.gw - 2 && z < G.gh - 2 && !(Math.abs(x + 1 - G.start.x) < 1 && z + 1 >= G.start.z - .5); this.mark.visible = ok; this.mark.position.set(x + 1, .5, z + 1); return ok ? [x, z] : null; },
  paint(f) { const d = homeOf(this.id); f(d); S.put('home-' + this.id, d); const at = G.heroes.map(h => [h.x, h.z]); X.load('home-' + this.id); G.heroes.forEach((h, i) => { [h.x, h.z] = at[i]; }); play('place'); this.draw(); },
  close() { this.on = false; this.root.hidden = true; this.mark.removeFromParent(); [this.cv.onpointerdown, this.cv.onpointermove, this.cv.onpointerup, this.cv.onpointercancel] = this.keep; G.mode = 'play'; for (const h of G.heroes) if (X.surf(h.x, h.z) > h.y + .6) { h.x = G.start.x; h.z = G.start.z; h.y = X.surf(h.x, h.z); } this.done?.(); },
  draw() {
    const w = W(), d = homeOf(this.id), same = b => JSON.stringify(b) === JSON.stringify(this.brush), btn = (b, inner, lab) => { const q = el('button', { onclick: () => { this.brush = b; play('tap'); this.draw(); } }, inner); q.setAttribute('aria-label', lab); q.setAttribute('aria-pressed', same(b)); return q; }, im = i => el('img', { src: G.ui.icon(i), alt: '' });
    const sw = (c, on, f, lab) => { const q = el('button', { className: 'sw', onclick: f }); q.style.background = c; q.setAttribute('aria-pressed', on); q.setAttribute('aria-label', lab); return q; };
    const strips = { things: () => Object.entries(FURNITURE).filter(([k, f]) => f.from === 'free' || w.own[k] || (typeof f.from === 'string' && (w.freed[f.from] || w.told[f.from + '-1']))).map(([k]) => btn({ put: k }, im('f-' + k), k)), pets: () => [...S.list('make').filter(m => m.kind === 'creature').map(m => m.id), ...['trike', 'raptor', 'stego'].filter(k => w.freed[k])].map(k => btn({ put: k }, im(k), k)),
      floor: () => Object.entries(FLOORS).map(([k, f]) => sw(`conic-gradient(${f.top[0]} 25%,${f.top[1]} 0 50%,${f.top[0]} 0 75%,${f.top[1]} 0)`, d.floor === k, () => this.paint(q => { q.floor = k; }), f.name)), walls: () => WALLS.map((c, i) => sw(c, d.wall === i, () => this.paint(q => { q.wall = i; }), 'wall ' + (i + 1))) };
    const tab = (id, pic, lab) => { const b = el('button', { className: 'tool', onclick: () => { this.tab = id; if (id === 'things' || id === 'pets') this.brush = this.brush.rub ? { put: 'chair' } : this.brush; play('tap'); this.draw(); } }, pic, lab); b.setAttribute('aria-pressed', this.tab === id); return b; }, dot = c => { const i = el('i', { className: 'chip' }); i.style.background = c; return i; }, rub = btn({ rub: 1 }, svg('cut'), 'take away'); rub.className = 'tool'; rub.append('Take away');
    const old = this.root.querySelector('.strip')?.scrollLeft || 0, was = this.shown, list = strips[this.tab](), strip = el('div', { className: 'strip' }, ...(list.length ? list : [el('p', { textContent: 'Make a creature in the workshop on Crash Island, and it can live here!' })]));
    this.root.replaceChildren(el('div', { className: 'bar top' }, el('div', { className: 'hint', textContent: 'Tap to place. Tap again to turn. Drag to move.' }), el('button', { id: 'fin', textContent: 'Done', onclick: () => { play('tada'); this.close(); } })), el('div', { className: 'dock' }, strip, el('div', { className: 'row' }, tab('things', im('f-bed'), 'Things'), tab('pets', im('trike'), 'Pets'), tab('floor', dot(FLOORS[d.floor].top[0]), 'Floor'), tab('walls', dot(WALLS[d.wall]), 'Walls'), rub))); if (was === this.tab) strip.scrollLeft = old; this.shown = this.tab;
  },
  step() { this.mark.material.opacity = .35 + Math.sin(performance.now() / 160) * .15; },
};
