// The people, their stories, the little filmed scenes, and the things a story needs: items, gates, the nest, the lighthouse and the train.
import * as T from './three.module.min.js';
import { MODELS, PEOPLE, CREATURES, HEROES, SUITS, PLACES, spoken } from '../world/index.js';
import { build, solidGeo, plain } from './vox.js';
import { weather } from './terrain.js';
import * as X from './game.js';
import * as S from './save.js';
import { play, speak } from './sound.js';

const { G, root, hooks } = X, W = () => S.world(), $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const still = weather(plain({ roughness: .9 })), CONFETTI = ['#ff79b8', '#ffc62b', '#27b8c9', '#6fd34a', '#ff6a3a', '#ffffff'];
export const otherOf = id => id === 'one' ? 'two' : 'one';
const fill = (t, id) => t.replace(/\{me\}/g, spoken(id)).replace(/\{other\}/g, spoken(otherOf(id)) === 'friend' ? 'the other hero' : spoken(otherOf(id)));
const voiceOf = who => PEOPLE[who]?.voice || [1.45, 1.05], nameOf = s => s.hero ? HEROES.find(h => h.id === s.hero).name : PEOPLE[s.person].name;

// ------------------------------------------------------------------ talking
let Q = null; // what is being said right now: { who, lines, i, id, pic, done, auto }
export const talking = () => !!Q;
export function talk({ who, name, pic, lines, id, auto, ask, focus, done }) { const back = G.mode === 'scene' ? 'scene' : 'play'; Q = { who, name: name || PEOPLE[who]?.name || '', pic, lines: lines.map(l => fill(l, id)), i: -1, id, auto, ask, done, back, shown: 0, t: 0 }; for (const h of G.heroes) h.in = { x: 0, z: 0 }; G.mode = 'talk'; if (focus) G.focus = focus; $('say').hidden = true; $('talk').hidden = false; $('talk').querySelector('img').src = pic || ''; $('talk').querySelector('b').textContent = Q.name; say(); }
function say() {
  Q.i++; Q.t = 0; Q.shown = 0; const box = $('talk'), picks = box.querySelector('.picks'); picks.replaceChildren(); box.classList.remove('asking');
  if (Q.i < Q.lines.length) { const [pitch, rate] = voiceOf(Q.who); Q.text = Q.lines[Q.i]; speak(Q.text.replace(/\*[^*]*\*/g, ''), { pitch, rate, quiet: true }); return; }
  if (Q.ask && !Q.asked) { Q.asked = true; Q.text = Q.ask.ask; box.classList.add('asking'); speak(Q.text, { quiet: true }); picks.append(...Q.ask.of.map(([pic, label], n) => el('button', { onclick: e => { e.stopPropagation(); play('happy'); const a = Q.ask; Q.ask = null; const end = Q.done; Q.done = null; stop(); end?.(n + 1); } }, el('img', { src: pic.startsWith('data:') ? pic : G.ui.icon(pic), alt: '' }), label))); return; }
  const d = Q.done; stop(); d?.();
}
function stop() { if (!Q) return; G.mode = Q.back; Q = null; $('talk').hidden = true; if (G.mode === 'play') G.focus = null; try { speechSynthesis.cancel(); } catch { /* no voice here */ } }
export function tap() { if (!Q || Q.asked && Q.ask) return; if (Q.shown < Q.text.length) { Q.shown = Q.text.length; return; } play('tap'); say(); }
function speech(dt) {
  if (!Q) return; Q.t += dt; const n = Math.min(Q.text.length, Q.shown + dt * 42); if (Math.floor(n / 3) !== Math.floor(Q.shown / 3) && Math.floor(n / 3) % 2) play('chat', voiceOf(Q.who)[0]); Q.shown = n;
  $('talk').querySelector('p').replaceChildren(Q.text.slice(0, Math.floor(n)), el('i', { textContent: Q.text.slice(Math.floor(n)) })); if (Q.auto && Q.t > 1.4 + Q.text.length * .075) say();
}

// ------------------------------------------------------------------ people
const pending = id => (PEOPLE[id].talk || []).find(e => !W().told[e.id] && X.met(e.need));
const bang = () => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 128; q.font = '400 112px "Titan One",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 22; q.strokeStyle = '#2a1a2e'; q.strokeText('!', 64, 68); q.fillStyle = '#ffc62b'; q.fillText('!', 64, 68); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
let bangTex; const mark = () => { const s = new T.Sprite(new T.SpriteMaterial({ map: bangTex ||= bang(), transparent: true, toneMapped: false, depthTest: false })); s.renderOrder = 8; s.scale.set(.9, .9, 1); s.visible = false; return s; };
function person(s, y, late) {
  const me = PEOPLE[s.person || 'hero'], d = s.hero && X.heroDoc(s.hero), g = d ? X.dressed(d, false) : me.big ? X.calmModel({ model: MODELS[me.model], kind: s.person }) : build(MODELS[me.model]);
  s.g = new T.Group(); s.g.add(g); s.bang = mark(); s.bang.position.y = (MODELS[me.model || 'hero'].tall || 1.2) + .75; s.p = { g, x: s.x, z: s.z, y, face: .2, walk: 0, ground: true, hx: s.x * 1.7, def: { model: MODELS[me.model || 'hero'] } }; root.add(s.g); s.me = me; s.homeX = s.x; s.homeZ = s.z; s.bang.position.x = s.x; s.bang.position.z = s.z; s.bang.position.y += y; s.g.add(s.bang);
  if (!me.dog) tiles(s, (x, z) => X.block(x, z, s.solid || 1.8)); G.people.push(s); if (late) { X.burst(s.x, y + .8, s.z, 14, ['#fff', '#fff4dc'], { s: .2 }); }
}
const tiles = (s, f) => { const w = (s.wide || 1) - 1 >> 1, d = s.deep || 1; for (let i = -w; i <= (s.wide || 1) - 1 - w; i++) for (let j = 0; j < d; j++) f(s.x + i, s.z - j - (s.back && d > 1 ? 0 : 0)); };
function moment(s, h, e) {
  const pic = faceOf(s), id = h.d.id, far = { x: (h.x + s.p.x) / 2, z: (h.z + s.p.z) / 2 - .3, y: s.p.y + .3, zoom: s.me.big ? 1.1 : .74 }; for (const o of G.heroes) o.face = Math.atan2(s.p.x - o.x, s.p.z - o.z); play('happy');
  const end = () => { W().told[e.id] = 1; S.touch(); if (e.gives) X.give(e.gives, h); s.cool = G.t + 1.6; X.settle(); X.burst(s.p.x, s.p.y + 1.2, s.p.z, 12, CONFETTI, { up: 6 }); };
  talk({ who: s.person, pic, lines: e.lines, id, focus: far, ask: e.pick, done: n => { if (e.pick) { W().pick[e.pick.id] = n; if (n === 1) for (let i = 0; i < 3; i++) X.word('♥', s.p.x + rnd(-.6, .6), s.p.y + 1.6 + i * .3, s.p.z, { col: '#ff6a8a' }); } if (e.after) talk({ who: s.person, pic, lines: e.after, id, focus: far, done: end }); else end(); } });
}
function chat(s, h) {
  const all = s.me.chat.filter(c => X.met(c[0])).map(c => c[1]), id = h.d.id, key = 'hi-' + (s.person || s.hero), now = new Date().getHours(), hi = now < 12 ? 'Good morning' : now < 18 ? 'Hello again' : 'Good evening', w = W(), seen = (w.days[key] || 0) === stamp(), line = pick(all.filter(l => l !== s.last)) || all[0] || 'Hello!'; s.last = line;
  const lines = seen || s.me.dog ? [line] : [`${hi}, {me}!`, line, 'Oh! And I kept these bolts for you.']; if (s.me.dog) play('bark'); if (!seen) { w.days[key] = stamp(); S.touch(); }
  talk({ who: s.person || 'hero', name: nameOf(s), pic: faceOf(s), lines, id, focus: { x: (h.x + s.p.x) / 2, z: (h.z + s.p.z) / 2 - .3, y: s.p.y + .3, zoom: s.me.big ? 1.1 : .74 }, done: () => { if (!seen && !s.me.dog) X.drop('bolt', s.p.x, s.p.y + 1, s.p.z + .5, 5); } });
}
const stamp = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const faceOf = s => s.hero ? G.ui.face(X.heroDoc(s.hero)) : G.ui.icon(s.me.model);
hooks.setup.push((s, y, late) => {
  if (s.person || s.hero) person(s, y, late);
  if (s.prop) { const m = MODELS[s.prop]; s.g = new T.Group(); const q = new T.Mesh(solidGeo(m, s.paint), still); q.castShadow = q.receiveShadow = s.prop !== 'print'; q.position.set(s.x, y, s.z - (s.back || 0)); if (s.prop === 'print') { q.rotation.y = -.5 + s.x * .7 % 1; q.castShadow = false; } s.g.add(q); root.add(s.g); if (s.wide) tiles(s, (x, z) => X.block(x, z, 9)); if (s.lamp) lampOn(s, y); }
  if (s.item) { s.g = new T.Group(); s.m = build(MODELS[s.dig ? 'xmark' : s.item]); s.g.position.set(s.x, y, s.z); s.g.add(s.m); s.dug = 0; root.add(s.g); if (!s.dig && !late) s.m.position.y = .2; }
  if (s.gate) { s.g = build(MODELS.gate); s.g.position.set(s.x, y, s.z); s.g.scale.x = (s.wide || 6) / 6; root.add(s.g); for (let i = -3; i <= 3; i++) X.block(s.x + i, s.z, 3); }
  if (s.nest) { s.g = build(MODELS.nest); s.g.scale.setScalar(1.15); s.g.position.set(s.x, y, s.z); root.add(s.g); if (X.met({ told: 'hatched' })) nestling(s); }
  if (s.station) station(s, y);
});
hooks.teardown.push(s => {
  if (s.person || s.hero) { G.people.splice(G.people.indexOf(s), 1); if (!s.me.dog) tiles(s, (x, z) => X.block(x, z, 0)); if (G.mode !== 'title') X.burst(s.x, s.y + .8, s.z, 10, ['#fff', '#fff4dc'], { s: .2 }); }
  if (s.gate) { for (let i = -3; i <= 3; i++) X.block(s.x + i, s.z, 0); play('smash'); play('tada'); G.shake = .7; for (let i = -3; i <= 3; i++) X.burst(s.x + i, s.y + 1, s.z, 12, ['#7a4a3a', '#5b6170', '#e8412f'], { s: .25, up: 8 }); X.word('OPEN!', s.x, s.y + 3.4, s.z, { size: 2, life: 1.6, col: '#8ff06a' }); }
});
hooks.loaded.push(() => { if (Q) { Q.done = null; $('talk').hidden = true; Q = null; } if (F) { F = null; G.ui.bars?.(false); } });
let asleepT = 0;
hooks.update.push(dt => {
  speech(dt);
  for (const s of G.people) {
    const p = s.p, h = X.near2(p), d = h ? Math.hypot(h.x - p.x, h.z - p.z) : 99, speaking = Q && Q.who === s.person && s.person, sleeping = s.me.sleeps && X.met(s.me.sleeps); let sp = 0;
    if (s.me.dog) sp = dog(s, h, d, dt); else if (d < 5 && !sleeping) p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), dt * 5); else p.face = turn(p.face, .2 + Math.sin(G.t * .3 + s.x) * .5, dt);
    p.y = s.y + (speaking && Q.shown < Q.text.length ? Math.abs(Math.sin(G.t * 9)) * .09 : 0) + (p.up = Math.max(0, (p.up || 0) + (p.vy = (p.vy || 0) - 22 * dt) * dt)); if (p.hop) { p.hop = 0; p.vy = 5; p.up = .01; } if (!p.up) p.vy = 0; X.pose(p, dt, sp);
    const P = p.g.parts; if (speaking && P.armR) P.armR.rotation.x = -1.5 + Math.sin(G.t * 8) * .5; if (sleeping) { p.g.rotation.x = .12; p.g.scale.y = .9 + Math.sin(G.t * 1.6) * .05; if (P.head) P.head.rotation.x = .35; if (P.eyes) P.eyes.scale.y = .1; if ((asleepT -= dt) < 0) { asleepT = 1.3; X.word('Z', p.x + .8, p.y + 2.2, p.z, { col: '#fff', size: .7 + rnd(.4), life: 1.2 }); } }
    s.bang.visible = !Q && G.mode === 'play' && !!s.person && !!pending(s.person); s.bang.position.set(p.x, p.y + (p.def.model.tall || 1.2) + .7 + Math.abs(Math.sin(G.t * 3)) * .2, p.z);
  }
  for (const s of G.spots) if (s.item && s.g && !s.dig) { s.m.rotation.y += dt * 1.6; s.m.position.y = .25 + Math.sin(G.t * 2.4 + s.x) * .1; if (Math.random() < dt * 3) X.burst(s.x, s.y + .8, s.z, 1, ['#ffe04a', '#fff'], { sp: .7, up: 2, g: 3, s: .07 }); if (G.mode === 'play') for (const h of G.heroes) if (Math.hypot(h.x - s.x, h.z - s.z) < .95 && Math.abs(h.y - s.y) < 1.2) { found(s, h); break; } }
  lamp(dt); scenes(dt); trip(dt); carry();
});
function found(s, h) {
  const w = W(); w.items[s.item] = (w.items[s.item] || 0) + 1; w.opened[s.id] = 1; const n = w.items[s.item]; play(s.item === 'honk' ? 'honk' : 'tada'); X.burst(s.x, s.y + 1, s.z, 26, CONFETTI, { up: 8 }); X.word({ honk: 'HONK!', spring: 'BOING!', lens: 'WOOF!' }[s.item] || 'YES!', s.x, s.y + 2, s.z, { size: 1.5, life: 1.3 }); S.touch();
  G.ui.got(s.item, { honk: n < 3 ? `Honkberry number ${n}! ${3 - n} to go.` : 'That is all three honkberries! Now wake up Moss!', spring: n < 3 ? `A spring! ${3 - n} to go.` : 'All three springs! Take them to Tilly.', lens: n < 3 ? `A piece of the lamp! ${3 - n} to go.` : 'All three pieces! Good dog, Bucket!', egg: 'You have got the egg! Carry it home to the nest.' }[s.item] || 'You found something!'); X.settle();
}
// Bonk a red cross three times to dig up what is under it.
hooks.strike.push((h, inArc) => { let any = false; for (const s of G.spots) if (s.dig && s.g && inArc(s.x, s.z, .6)) { any = true; s.dug++; play('stomp'); X.burst(s.x, s.y + .2, s.z, 14, ['#f6d999', '#a8683c'], { up: 7 }); s.g.scale.setScalar(1 - s.dug * .15); if (s.dug > 2) { found(s, h); break; } X.word(['DIG!', 'DIG DIG!'][s.dug - 1], s.x, s.y + 1.4, s.z, { size: 1 }); } for (const s of G.people) if (inArc(s.p.x, s.p.z, .4)) { s.p.hop = 1; any = true; play('squeak'); if (s.me.sleeps && X.met(s.me.sleeps) && !s.poked) { s.poked = 1; G.ui.say('Bonking does not work. He is VERY asleep.', s.me.model); } } return any; });
// Bucket the robot dog runs ahead to the next thing that is buried, and waits for you there.
function dog(s, h, d, dt) {
  const p = s.p, dig = G.spots.filter(q => q.dig && q.g).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; let to = dig ? { x: dig.x + .9, z: dig.z + .5 } : X.met({ told: 'tilly-2' }) && h ? { x: h.x - 1, z: h.z + .9 } : { x: s.homeX, z: s.homeZ };
  const q = Math.hypot(to.x - p.x, to.z - p.z); if (dig && h && d > 7 && q > 2) { p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), dt * 6); if (Math.random() < dt) { play('bark'); X.word('WOOF!', p.x, s.y + 1.4, p.z, { size: .8 }); } return 0; }
  if (q < .5 || !dig && q < 1.6) { if (dig && Math.random() < dt * .9 && d < 14) { play('bark'); p.hop = 1; X.word('WOOF!', p.x, s.y + 1.4, p.z, { size: .8 }); } if (h && d < 6) p.face = turn(p.face, Math.atan2(h.x - p.x, h.z - p.z), dt * 6); return 0; }
  p.face = turn(p.face, Math.atan2(to.x - p.x, to.z - p.z), dt * 8); const v = Math.min(6.4, 2 + q); p.x += Math.sin(p.face) * v * dt; p.z += Math.cos(p.face) * v * dt; const f = X.surf(p.x, p.z); s.y += (Math.max(-.1, Math.min(f, s.y + 1.4)) - s.y) * Math.min(1, dt * 12); return v / 6;
}
// something big is carried on top of your head
const load = {}; function carry() { const w = W(), h = G.heroes[0], what = h && ['play', 'talk'].includes(G.mode) && (w.items.egg && !w.told.hatched ? 'egg' : w.items.bulb && !w.told.lit ? 'bulb' : null); for (const k of ['egg', 'bulb']) { if (what !== k) { load[k]?.removeFromParent(); continue; } const m = load[k] ||= build(MODELS[k]); if (!m.parent) X.scene.add(m); m.scale.setScalar(.8); m.position.set(h.x, h.g.position.y + 1.25 + Math.abs(Math.sin(h.walk)) * .08, h.z); m.rotation.set(Math.sin(G.t * 5) * .06, h.face, Math.sin(G.t * 4) * .08); } }

// ------------------------------------------------------------------ things to do at a place
const nearSpot = (s, r = 1.6, dz = 0) => G.heroes.find(h => h.down <= 0 && Math.hypot(h.x - s.x, h.z - s.z - dz) < r);
hooks.use.push(() => {
  if (G.mode !== 'play') return;
  for (const s of G.people) { const h = G.heroes.find(h => h.down <= 0 && Math.hypot(h.x - s.p.x, h.z - s.p.z) < (s.me.big ? 2.3 : 1.75) + (s.wide ? .5 : 0)); if (!h) { s.cool = 0; continue; }
    const e = s.person && pending(s.person); if (e && G.t > (s.cool || 0)) { s.cool = G.t + 1.2; moment(s, h, e); return; }
    if (s.me.sleeps && X.met(s.me.sleeps)) continue; G.near = s.me.shop && !(s.me.shop === 'odd' && !X.met({ told: 'rustler-1' })) ? { icon: s.me.model, text: 'Shop', run: () => G.ui.shop(s, h, fill(pick(s.me.chat.filter(c => X.met(c[0])))?.[1] || '', h.d.id)) } : { pic: faceOf(s), icon: s.person || s.hero, text: 'Talk', run: () => chat(s, h) }; }
  for (const s of G.spots) {
    if (s.nest && W().items.egg && !W().told.hatched) { const h = nearSpot(s, 2.1); if (h) G.near = { icon: 'egg', text: 'Put it down', run: () => hatch(s, h) }; }
    if (s.lamp && W().items.bulb && !W().told.lit) { const h = nearSpot(s, 2.4, .8); if (h) G.near = { icon: 'bulb', text: 'Light it up', run: () => relight(s, h) }; }
    if (s.station) { const h = nearSpot(s, 2.4, .8); if (h) G.near = { icon: 'engine', text: 'Train', run: () => G.ui.train() }; }
  }
});
function hatch(s, h) {
  const e = build(MODELS.egg); e.position.set(s.x, s.y + .2, s.z); root.add(e); const at = { x: s.x, z: s.z, y: .5, zoom: .7 }, col = X.BABY.map(([a, t], i) => [G.ui.tint('egg', { a, b: '#fff0c0', c: t }), ['Green', 'Blue', 'Pink'][i]]);
  talk({ who: 'fern', pic: G.ui.icon('fern'), id: h.d.id, lines: ['It is moving! It is wobbling! What colour do you think it will be?'], ask: { ask: 'What colour is the baby?', of: col }, focus: at, done: n => {
    W().pick.baby = n; G.mode = 'scene'; G.focus = at; let t = 0; const tick = dt => { t += dt; e.rotation.z = Math.sin(t * 24) * .12 * Math.min(1, t); if (Math.random() < dt * 4) play('clonk'); if (t < 2.4) return; hooks.update.splice(hooks.update.indexOf(tick), 1); e.removeFromParent(); play('smash'); play('tada'); X.burst(s.x, s.y + .8, s.z, 60, ['#fff0d0', '#ff9d5a', ...X.BABY[n - 1]], { up: 9, sp: 5, s: .2 }); X.word('POP!', s.x, s.y + 2.4, s.z, { size: 2.4, life: 1.6 });
      W().told.hatched = 1; W().born = Date.now(); h.d.buddy = 'baby'; X.saveHero(h.d); X.buddy(h); h.pal.x = s.x; h.pal.z = s.z; h.pal.y = s.y + .4; h.pal.vy = 6; h.pal.ground = false; X.gainXp(20); S.touch(); G.mode = 'play'; G.focus = null; G.ui.got('baby', 'It thinks you are its mum! It will follow you everywhere, and it will grow.'); G.ui.players(); X.settle(); }; hooks.update.push(tick);
  } });
}
function nestling() { /* the baby follows its hero, so the nest stays empty */ }
const LIGHT = ['#fff2a0', '#8ff0ff', '#ff9ae0'];
function lampOn(s, y) { const g = s.beam = new T.Group(); g.position.set(s.x, y + 5.1, s.z); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(LIGHT[(W().pick.lamp || 1) - 1]) } }, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 c;void main(){gl_FragColor=vec4(c,y*y*.26);}' }); for (const a of [0, Math.PI]) { const q = new T.Mesh(new T.CylinderGeometry(.35, 2.6, 17, 18, 1, true), m); q.rotation.z = Math.PI / 2; q.rotation.order = 'YXZ'; q.rotation.y = a; q.position.set(Math.cos(a) * 8.6, 0, -Math.sin(a) * 8.6); g.add(q); } g.add(new T.Mesh(new T.SphereGeometry(.42, 12, 8), new T.MeshBasicMaterial({ color: '#fffbe0', toneMapped: false }))); s.g.add(g); g.visible = lit(); }
const lit = () => X.met({ told: 'lit' }) || !X.met({ told: 's-lights-out' });
function lamp(dt) { for (const s of G.spots) if (s.beam) { s.beam.rotation.y += dt * .7; s.beam.visible = lit() && !s.off; } }
function relight(s, h) {
  const dot = c => { const q = document.createElement('canvas'); q.width = q.height = 96; const k = q.getContext('2d'); k.fillStyle = c; k.beginPath(); k.arc(48, 48, 44, 0, 7); k.fill(); return q.toDataURL(); };
  talk({ who: 'barnacle', pic: G.ui.icon('barnacle'), id: h.d.id, lines: ['Up she goes! Careful now, {me}...'], ask: { ask: 'What colour should the light be?', of: LIGHT.map((c, i) => [dot(c), ['Gold', 'Ice blue', 'Pink'][i]]) }, focus: { x: s.x, z: s.z - 1, y: 2.6, zoom: 1.2 }, done: n => {
    W().pick.lamp = n; W().told.lit = 1; S.touch(); s.beam.children[0].material.uniforms.c.value.set(LIGHT[n - 1]); play('tada'); play('level'); G.shake = .5; X.gainXp(20); X.word('SHINE!', s.x, s.y + 7, s.z, { size: 2.6, life: 2 }); X.burst(s.x, s.y + 5, s.z, 90, [LIGHT[n - 1], '#fff', '#ffc62b'], { up: 10, sp: 9, s: .2 }); G.ui.fade(true); setTimeout(() => { X.settle(); G.ui.fade(false); }, 450); fireworks(5); G.ui.say('It works! Look, the whole harbor woke up!', 'lighthouse');
  } });
}
export function fireworks(n, at = G.view) { for (let i = 0; i < n; i++) (G.delay ||= []).push([G.t + .4 + i * .55, () => { const x = at.x + rnd(-6, 6), z = at.z - 4 + rnd(-3, 3), c = pick(CONFETTI); play('smash'); X.burst(x, 5 + rnd(2), z, 46, [c, '#fff', c], { sp: 6, up: 6, g: 5, s: .16, life: 1.3 }); }]); }

// ------------------------------------------------------------------ little films
let F = null;
export function film(id, sc) { F = { id, steps: sc.steps, i: -1, act: {}, wait: 0 }; G.mode = 'scene'; for (const h of G.heroes) h.in = { x: 0, z: 0 }; G.ui.bars(true); nextStep(); }
const where = c => G.allSpots.find(s => s.c === c) || G.start, model = k => MODELS[k];
function nextStep() {
  const st = F.steps[++F.i]; if (!st) { for (const a of Object.values(F.act)) a.g.removeFromParent(); W().told['s-' + F.id] = 1; F = null; G.focus = null; G.mode = 'play'; S.touch(); X.settle(); G.ui.bars(false); G.ui.goal(); return; }
  const [op, a, b, c, d, e] = st; let hold = 0;
  if (op === 'cam') { const s = where(a); G.focus = { x: s.x, z: s.z, y: a === 'H' ? 2.4 : .5, zoom: a === 'H' ? 1.25 : .85, k: 1.6 }; hold = .7; }
  if (op === 'actor') { const s = where(c), g = build(model(b)), y = G.ground.h(s.x, s.z) + (d || 0); root.add(g); F.act[a] = { g, x: s.x, z: s.z + (e || 0), y, ground: true, face: 0, walk: 0, hx: 3, def: { model: model(b) } }; X.pose(F.act[a], .1, 0); }
  if (op === 'go') { const s = where(b), k = F.act[a]; k.to = { x: s.x, z: s.z + (d || 0) }; k.v = c; hold = -1; F.move = k; }
  if (op === 'lift') { F.act[a].on = F.act[b]; hold = .5; }
  if (op === 'off') { F.act[a]?.g.removeFromParent(); delete F.act[a]; }
  if (op === 'say') { const me = PEOPLE[a], h = G.heroes[0]; talk({ who: a, pic: G.ui.icon(me.model), lines: [b], id: h.d.id, auto: true, done: () => F && nextStep() }); return; }
  if (op === 'sound') play(a); if (op === 'dark') { G.allSpots.forEach(s => { s.off = true; }); play('clonk'); hold = .6; } if (op === 'party') fireworks(a || 8); if (op === 'cheer') { for (const s of G.people) s.p.hop = 1; play('happy'); hold = .8; }
  if (op === 'word') { const s = where(a); X.word(b, s.x, s.y + (a === 'H' ? 7 : 2.4), s.z, { size: 1.8, life: 1.2 }); hold = .7; } if (op === 'wait') hold = a;
  F.wait = hold; if (!hold) nextStep();
}
function scenes(dt) {
  if (!F) return; for (const k of Object.values(F.act)) { let sp = 0; if (k.to) { const dx = k.to.x - k.x, dz = k.to.z - k.z, q = Math.hypot(dx, dz), v = Math.min(q, k.v * dt); if (q < .1) k.to = null; else { k.face = turn(k.face, Math.atan2(dx, dz), dt * 12); k.x += dx / q * v; k.z += dz / q * v; k.y = Math.max(.2, Math.min(1.4, X.surf(k.x, k.z))); sp = k.v / 5; } } if (k.on) { k.x += (k.on.x - k.x) * Math.min(1, dt * 8); k.z += (k.on.z - k.z) * Math.min(1, dt * 8); k.y += (k.on.y + (k.on.def.model.tall || 1.5) + .15 - k.y) * Math.min(1, dt * 8); } X.pose(k, dt, sp); if (Q && k.def.model.id === PEOPLE[Q.who]?.model && Q.shown < Q.text.length) k.g.position.y += Math.abs(Math.sin(G.t * 9)) * .09; }
  if (G.mode === 'talk' || F.wait === 0) return; if (F.wait < 0) { if (!F.move.to) { F.wait = 0; nextStep(); } return; } F.wait -= dt; if (F.wait <= 0) { F.wait = 0; nextStep(); }
}
export const filming = () => !!F;
// films that start by themselves: the opening of each place, and anything in `auto`
export function curtain() { const p = G.place, t = W().told; if (F || G.mode !== 'play' || !p.scenes) return; if (p.start && !t['s-' + p.start]) return film(p.start, p.scenes[p.start]); for (const a of p.auto || []) if (!t['s-' + a.scene] && X.met(a.need)) return film(a.scene, p.scenes[a.scene]); }
let cueT = 0; hooks.update.push(dt => { if ((cueT -= dt) < 0) { cueT = .4; curtain(); } });

// ------------------------------------------------------------------ the little train
const R = { g: null }; let rails;
function railGeo() { if (rails) return rails; const pos = [], nor = [], col = [], idx = []; for (const [w, h, d, x, y, z, c] of [[.14, .1, 1.05, -.27, .08, 0, '#8a5a34'], [.14, .1, 1.05, .27, .08, 0, '#8a5a34'], [1.02, .1, .1, 0, .17, -.33, '#c2cad6'], [1.02, .1, .1, 0, .17, .33, '#c2cad6']]) { const b = new T.BoxGeometry(w, h, d), o = pos.length / 3, k = new T.Color(c), p = b.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); col.push(k.r, k.g, k.b); } nor.push(...b.attributes.normal.array); idx.push(...Array.from(b.index.array, n => n + o)); } rails = new T.BufferGeometry(); rails.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); rails.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); rails.setAttribute('color', new T.Float32BufferAttribute(col, 3)); rails.setIndex(idx); return rails; }
function station(s, y) {
  const g = s.g = new T.Group(), b = new T.Mesh(solidGeo(MODELS.station), still), rail = G.place.rail; b.position.set(s.x, y, s.z - .4); b.castShadow = b.receiveShadow = true; g.add(b); for (let i = -1; i <= 1; i++) X.block(s.x + i, s.z - .4, 9);
  const n = G.gw + 60, line = new T.InstancedMesh(railGeo(), still, n), leg = new T.InstancedMesh(new T.BoxGeometry(.16, 1.2, .16), new T.MeshStandardMaterial({ color: '#8a5a34' }), n), o = new T.Object3D(), up = .46; let k = 0; line.receiveShadow = true; line.frustumCulled = leg.frustumCulled = false;
  for (let i = 0; i < n; i++) { const x = i - 30; o.position.set(x, up, rail); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); line.setMatrixAt(i, o.matrix); if (X.surf(x, rail) < 0 && x % 2 === 0) for (const z of [-.35, .35]) if (k < n) { o.position.set(x, up - .6, rail + z); o.scale.setScalar(1); o.updateMatrix(); leg.setMatrixAt(k++, o.matrix); } } leg.count = k; g.add(line, leg);
  R.x = s.x + 2.4; R.z = rail; R.y = up + .12; R.engine = build(MODELS.engine); R.wagon = build(MODELS.wagon); for (const q of [R.engine, R.wagon]) { q.rotation.y = Math.PI / 2; q.scale.setScalar(.86); g.add(q); } place(R.x); root.add(g);
}
function place(x) { R.at = x; R.engine.position.set(x, R.y, R.z); R.wagon.position.set(x - 2.75, R.y, R.z); for (const q of [R.engine, R.wagon]) for (const w of ['w1', 'w2', 'w3']) if (q.parts[w]) q.parts[w].rotation.x = x * 3; }
export function ride(id) { G.trip = { id, t: 0, v: 0, out: true }; G.mode = 'trip'; for (const h of G.heroes) { if (h.ride) X.press(h, 'ride'); h.ring.visible = false; if (h.pal) h.pal.g.visible = false; } play('toot'); G.ui.flying(true); }
function trip(dt) {
  const t = G.trip; if (!t) return; t.t += dt; if (t.out) { t.v = Math.min(13, t.v + dt * (t.t > .6 ? 6 : 0)); place(R.at + t.v * dt); if (t.t > 2.7 && !t.fade) { t.fade = true; G.ui.fade(true); } if (t.t > 3.3) { t.out = false; t.t = 0; X.load(t.id); W().visited[t.id] = 1; S.touch(); X.keepAt(); place(R.x - 20); G.ui.fade(false); play('toot'); } }
  else { const left = R.x - R.at; place(R.at + Math.max(.4, Math.min(12, left * 2.2)) * dt); if (left < .05) { G.trip = null; G.mode = 'play'; const s = G.allSpots.find(s => s.station); for (const h of G.heroes) { h.x = s.x - 1 + h.slot * 1.4; h.z = s.z + 1.1; if (X.surf(h.x, h.z) < 0 || X.surf(h.x, h.z) > 1) { h.x = G.start.x; h.z = G.start.z; } h.y = X.surf(h.x, h.z) + 1.4; h.vy = 5; h.ground = false; h.safe = null; h.ring.visible = true; if (h.pal) { h.pal.g.visible = true; h.pal.x = h.x - .8; h.pal.z = h.z; h.pal.y = h.y; } } play('land'); G.ui.flying(false); G.ui.arrived(); return; } }
  G.focus = { x: t.out ? Math.min(R.at, R.x + 8) - 1 : R.x - 3, z: R.z - 1.2, y: .8, zoom: .95, k: 1.2 }; if (Math.floor(R.at * .9) !== t.c) { t.c = Math.floor(R.at * .9); play('chug'); X.burst(R.at + 1.3, R.y + 2.2, R.z, 3, ['#fff', '#eee'], { sp: .8, up: 2.4, g: -1, s: .3, life: 1 }); }
  G.heroes.forEach((h, i) => { h.g.visible = true; h.g.position.set(R.at - 2.45 - i * .75, R.y + .45 + Math.abs(Math.sin(R.at * 2 + i)) * .05, R.z); h.g.rotation.set(0, Math.PI / 2 - .5, 0); h.g.scale.setScalar(1); h.g.parts.legR.rotation.x = h.g.parts.legL.rotation.x = -1.4; h.g.parts.armR.rotation.x = h.g.parts.armL.rotation.x = -2.6 + Math.sin(G.t * 9 + i) * .4; }); if (!G.trip) G.focus = null;
}
hooks.update.push(() => { if (!G.trip && !Q && !F && G.mode === 'play') G.focus = null; });

// ------------------------------------------------------------------ what to do when a place has no more goals of its own
hooks.want.push(() => {
  if (!G.place.goals || G.place.id === 'fort') return null; const m = W().map, by = G.spots.some(s => s.station), t = say => ({ need: { never: 1 }, icon: 'engine', find: { spot: 't' }, say }); if (!by) return null; const here = G.place.id;
  if (!m.a && here !== 'hollow') return t('Take the train to Mossy Hollow. Somebody there needs help!'); if (!m.b && here !== 'harbor') return t('Take the train to Cog Harbor. It is very dark over there!'); if (!W().fixed && here !== 'crash') return t('Take the train to Crash Island. We need that rocket!'); if (!X.met({ told: 'rustler-1' }) && here !== 'crash' && m.a && m.b) return t('Take the train to Crash Island, and fly the rocket to the Junk Fort!'); if (here === 'crash' && X.met({ told: 'rustler-1' }) && !X.met({ told: 's-party' })) return t('Everybody is waiting for you at home. Take the train!'); return null;
});
