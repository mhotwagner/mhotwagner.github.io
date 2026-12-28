// Screens, buttons and controls. The adventure itself is in game.js.
import * as T from './three.module.min.js';
import { MODELS, BONKERS, HATS, HEROES, SUITS, HAIRS, SKINS, CREATURES, MADE, LAND, PLACES, FURNITURE, emptyIsland } from '../world/index.js';
import * as X from './game.js';
import * as S from './save.js';
import { build, plain, look, weak } from './vox.js';
import * as Story from './story.js';
import { editor, enter, homeOf } from './house.js';
import { swapPanel } from './card.js';
import { play, speak, wake, toggle, soundOn } from './sound.js';
import { Maker } from './maker.js';
import { Builder, exportPlace } from './builder.js';

const { G } = X, $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const fail = m => { $('err').style.display = 'block'; $('err').textContent = m; };
let R; try { R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail('This browser could not start 3D graphics.'); throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
let dpr = Math.min(devicePixelRatio || 1, 2), CW = 1, CH = 1;
const size = () => { CW = innerWidth; CH = innerHeight; R.setPixelRatio(dpr); R.setSize(CW, CH, false); }; addEventListener('resize', size); size();

// ---------------------------------------------------------------- little pictures, drawn from the real models
let iconR; const iconScene = new T.Scene(), iconCam = new T.PerspectiveCamera(28, 1, .05, 100), icons = {};
iconScene.add(new T.HemisphereLight(0xe8f6ff, 0xa08a70, 2)); { const l = new T.DirectionalLight(0xffe6c0, 3); l.position.set(-3, 5, 5); iconScene.add(l); }
function shoot(g, key, near = 1) {
  if (icons[key]) return icons[key]; if (!iconR) { iconR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); iconR.setSize(168, 168); iconR.toneMapping = T.ACESFilmicToneMapping; iconR.toneMappingExposure = 1.15; }
  iconScene.add(g); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2 / near, d = r / Math.sin(.244); iconCam.position.set(c.x + d * .42, c.y + d * .28, c.z + d * .86); iconCam.lookAt(c); iconR.render(iconScene, iconCam); iconScene.remove(g); return icons[key] = iconR.domElement.toDataURL();
}
const icon = id => { if (icons[id]) return icons[id]; const m = X.modelOf(id); if (!m) return ''; const key = m.made ? m.id : id; if (icons[key]) return icons[key]; const g = build(m); for (const n in g.parts) if (n.startsWith('armor')) g.parts[n].visible = false; if (BONKERS[id]) g.rotation.z = -.5; if (id === 'bolt' || id === 'heart') g.rotation.y = .45; if (id === 'rockethull') { for (const [n, y] of [['rocketnose', 2.95], ['rocketfin', .55], ['rocketengine', .1]]) { const q = build(MODELS[n]); q.position.y = y; g.add(q); } } return shoot(g, key, 1.22); };
const face = d => { const g = X.dressed(d, false), k = 'h' + [d.suit, d.hair, d.skin, d.hat]; if (icons[k]) return icons[k]; for (const n in g.parts) if (/leg|arm/.test(n)) g.parts[n].visible = false; for (const n of ['legR', 'legL', 'armR', 'armL']) g.remove(g.parts[n]); return shoot(g, k, d.hat ? 1.05 : 1.25); };
const whole = d => shoot(X.dressed(d), 'w' + [d.suit, d.hair, d.skin, d.hat, d.bonker, S.get(d.bonker)?.t], 1.12);
const img = src => el('img', { src, alt: '' });

// ---------------------------------------------------------------- what the game tells the screen
let talkT = 0; const two = () => G.heroes.length > 1;
const say = (t, pic = 'beep', loud = true) => { const b = $('say'); b.hidden = false; b.querySelector('img').src = icon(pic); b.querySelector('span').textContent = t; talkT = 3 + t.length * .07; if (loud) speak(t); };
let lastGoal = null, lastCount = '';
Object.assign(G.ui, {
  icon, face, say, talking: () => talkT > 0, open, close: () => close(),
  tint(id, paint) { const k = id + JSON.stringify(paint); return icons[k] || shoot(build(MODELS[id], paint), k, 1.2); },
  bars(on) { document.body.classList.toggle('film', on); if (on) $('say').hidden = true; },
  piano() { const keys = [0, 2, 4, 5, 7, 9, 11, 12], b = el('div', { className: 'piano' }, ...keys.map((n, i) => { const k = el('button', { onpointerdown: e => { e.preventDefault(); play('note', n); k.classList.add('on'); setTimeout(() => k.classList.remove('on'), 160); const h = G.heroes[0]; if (h) X.word('♪', h.x + i * .25 - 1, h.y + 1.8, h.z, { col: ['#ff4d3d', '#ff8f1f', '#ffd23b', '#6fd34a', '#27b8c9', '#2f66e8', '#8a4fe0', '#ff79b8'][i], size: .8 }); } }); k.style.background = ['#ff4d3d', '#ff8f1f', '#ffd23b', '#6fd34a', '#27b8c9', '#2f66e8', '#8a4fe0', '#ff79b8'][i]; k.setAttribute('aria-label', 'Note ' + (i + 1)); return k; }), el('button', { className: 'go', textContent: 'Done', onclick: () => { b.remove(); G.mode = 'play'; } })); G.mode = 'talk'; document.body.append(b); },
  train() { const w = S.world(), h = G.heroes[0], t = p => { const b = el('button', { className: 'tile', onclick: () => { close(); Story.ride(p.id); } }, img(mapPic(p)), p.name); return b; }; open('All aboard!', row(...PLACES.filter(p => p.rail && p.id !== G.place.id).map(t))); panel.lastChild.className = 'row big'; const sw = el('button', { onclick: () => swapPanel(), textContent: 'Swap houses with another tablet' }); panel.append(row(sw)); speak('Where to? Choo choo!'); void w; void h; },
  visit(id) { close(); if (G.place.home === id) return; enter(id); },
  players() {
    const P = $('players'), D = $('pads'); P.replaceChildren(); D.replaceChildren(); document.body.classList.toggle('two', two());
    for (const h of G.heroes) {
      const box = el('div', { className: 'me p' + h.slot }), b = el('button', { onclick: () => bag(h) }, img(face(h.d))); b.setAttribute('aria-label', 'Open bag'); h.ui = { lvl: el('b'), xp: el('u'), hearts: el('div', { className: 'hearts' }), bolts: el('span') }; b.append(el('span', { className: 'xp' }, h.ui.xp), h.ui.lvl); box.append(b, h.ui.hearts, el('div', { className: 'bolts' }, img(icon('bolt')), h.ui.bolts)); P.append(box);
      const pad = el('div', { className: 'pad p' + h.slot }), W = two() ? innerWidth / 2 : innerWidth, right = (h.slot || !two()) ? 0 : innerWidth / 2;
      const mk = (cls, inner, what, r, b2) => { const q = el('button', { className: cls }, inner); q.setAttribute('aria-label', what); q.style.right = `calc(${right + r}px + ${right ? '0px' : 'var(--sar)'})`; q.style.bottom = `calc(${b2}px + var(--sab))`; q.onpointerdown = e => { e.preventDefault(); q.classList.add('on'); wake(); X.press(h, what); if (what === 'hop') h.hold = true; }; q.onpointerup = q.onpointercancel = q.onpointerleave = () => { q.classList.remove('on'); if (what === 'hop') h.hold = false; }; pad.append(q); return q; };
      const s = Math.min(innerWidth, innerHeight) < 480 ? .84 : 1; mk('hit', img(icon(h.d.bonker)), 'hit', 16, 18); const j = el('span'); j.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#2a1a2e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M5 11l7-7 7 7"/></svg>'; mk('hop', j.firstChild, 'hop', 136 * s, 14); if (h.d.buddy && X.modelOf(h.d.buddy)) mk('ride', img(icon(h.d.buddy)), 'ride', 40, 142 * s);
      if (W < 340) pad.querySelectorAll('button').forEach(q => { q.style.transform = 'scale(.8)'; q.style.transformOrigin = 'bottom right'; }); D.append(pad); this.hearts(h);
    }
    this.stats();
  },
  hearts(h) { if (!h.ui) return; const n = X.maxHearts(h); h.ui.hearts.replaceChildren(...Array.from({ length: n }, (_, i) => el('i', { className: i < h.hp ? '' : 'no' }))); },
  stats() { for (const h of G.heroes) if (h.ui) { h.ui.lvl.textContent = h.d.lvl; h.ui.bolts.textContent = h.d.bolts; h.ui.xp.style.width = h.d.xp / X.xpFor(h.d.lvl) * 100 + '%'; } this.goal(); },
  goal() {
    const g = X.goal(), b = $('goal'); b.hidden = !g || !!G.place.mine; if (!g || Story.talking() || Story.filming()) return; const c = X.goalCount(g), txt = c ? Math.min(c[0], c[1]) + '/' + c[1] : '!';
    if (g !== lastGoal || txt !== lastCount) { b.replaceChildren(img(icon(g.icon)), el('span', { textContent: txt })); lastCount = txt; } if (g.say !== lastGoal?.say) { const first = lastGoal === null; lastGoal = g; clearTimeout(this.gt); this.gt = setTimeout(() => { if (lastGoal === g && G.mode === 'play') say(g.say); else if (lastGoal === g) { lastGoal = null; this.goal(); } }, first ? 700 : 3800); }
  },
  sayGoal() { const g = X.goal(); say(g && !G.place.mine ? g.say : 'Hello! Bonk things, make things, fly to your islands!'); },
  got(id, t) { play('tada'); say(t, id); },
  freed(k) { this.players(); }, boss(f) { G.bossOn = !!f; $('boss').hidden = !f; if (f) $('boss').firstChild.style.width = Math.max(0, f.hp / f.def.hp * 100) + '%'; },
  near(n) { const b = $('use'), k = n ? n.icon + n.text : ''; if (b.k !== k) { b.k = k; b.hidden = !n; if (n) { b.replaceChildren(img(n.pic || icon(n.icon)), n.text); } } b.onclick = () => { play('tap'); n?.run(); }; },
  fade(on, c = '#fff') { $('fade').style.background = c; $('fade').style.opacity = on ? 1 : 0; }, flying(on) { $('hud').hidden = on; $('boss').hidden = true; G.bossOn = false; },
  arrived() { this.goal(); $('mBuild').hidden = !(G.place.mine || G.place.home && G.heroes.some(h => h.d.id === G.place.home)); if (G.place.mine && !G.place.touched) say('An empty island! Press the blocks button and build anything you like!'); },
  make: h => makeMenu(h), bag: h => bag(h), map: () => mapPanel(),
});

// ---------------------------------------------------------------- panels
const panel = $('panel'); let backTo = 'play';
function open(title, ...kids) { if (G.mode === 'play' || G.mode === 'title') backTo = G.mode; G.mode = 'panel'; for (const h of G.heroes) h.in = { x: 0, z: 0 }; stick.clear?.(); const x = el('button', { textContent: 'Close', onclick: close, className: 'go' }); panel.replaceChildren(el('header', {}, el('h2', { textContent: title }), x), ...kids); panel.hidden = false; panel.scrollTop = 0; play('tap'); }
function close() { const f = G.ui.onClose; G.ui.onClose = null; f?.(); panel.hidden = true; G.mode = backTo; play('tap'); if (backTo === 'play') G.ui.players(); }
const row = (...k) => el('div', { className: 'row' }, ...k);
function tile(id, on, fn, has = true, label = id) { const b = el('button', { className: 'tile', disabled: !has, onclick: fn }, img(icon(id))); b.setAttribute('aria-pressed', !!on); b.setAttribute('aria-label', label); return b; }
function bag(h) {
  const w = S.world(), d = h.d, again = () => { const y = panel.scrollTop; bag(h); panel.scrollTop = y; }, upd = f => () => { f(); X.redress(h); again(); };
  const mk = S.list('make'), bonk = mk.filter(m => m.kind === 'bonker'), pals = [...Object.keys(CREATURES).filter(k => CREATURES[k].rusty || CREATURES[k].buddy), ...mk.filter(m => m.kind === 'creature' && m.job === 'friend' && m.move !== 'still').map(m => m.id)];
  const dots = (arr, cur, f) => row(...arr.map((c, i) => { const b = el('button', { className: 'dot', onclick: upd(() => f(i)) }); b.style.background = Array.isArray(c) ? `linear-gradient(135deg,${c[0]} 60%,${c[1]} 60%)` : c; b.setAttribute('aria-pressed', i === cur); b.setAttribute('aria-label', 'Colour ' + (i + 1)); return b; }));
  open(HEROES.find(x => x.id === d.id).name,
    el('h3', { textContent: 'Bonkers' }), row(...Object.keys(BONKERS).map(k => tile(k, d.bonker === k, upd(() => { d.bonker = k; }), !!w.bonkers[k])), ...bonk.map(m => tile(m.id, d.bonker === m.id, upd(() => { d.bonker = m.id; }), true, m.id))),
    el('h3', { textContent: 'Buddies' }), row(...pals.map(k => tile(k, d.buddy === k, () => { d.buddy = d.buddy === k ? null : k; S.put('hero-' + d.id, d); X.buddy(h); again(); }, !!(S.get(k) || (CREATURES[k]?.buddy ? X.met(CREATURES[k].buddy) : w.freed[k] && (w.built.barn || CREATURES[k]?.person)))))),
    el('h3', { textContent: 'Hats' }), row(...HATS.map(k => tile(k, d.hat === k, upd(() => { d.hat = d.hat === k ? null : k; }), !!w.hats[k]))),
    el('h3', { textContent: 'Suit' }), dots(SUITS, d.suit, i => { d.suit = i; }), el('h3', { textContent: 'Hair' }), dots(HAIRS, d.hair, i => { d.hair = i; }), el('h3', { textContent: 'Skin' }), dots(SKINS, d.skin, i => { d.skin = i; }));
}
function mapPic(p) { const c = el('canvas', { width: 168, height: 168 }), q = c.getContext('2d'), n = Math.max(p.land.length, p.land[0].length), k = 168 / n, ox = (168 - p.land[0].length * k) / 2, oy = (168 - p.land.length * k) / 2; q.fillStyle = '#19b5bd'; q.beginPath(); q.arc(84, 84, 84, 0, 7); q.fill(); p.land.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.' || ch === '=') return; const l = LAND[ch.toLowerCase()]; q.fillStyle = l ? l.top[0] : ch === '#' ? '#8d869b' : '#be8850'; q.fillRect(ox + x * k, oy + y * k, k + .6, k + .6); })); return c.toDataURL(); }
function mapPanel() {
  const isles = S.list('isle'), go = id => () => { close(); X.takeOff(id); }, t = (name, pic, f, here) => { const b = el('button', { className: 'tile', disabled: false, onclick: f }, img(pic), name); if (here) b.setAttribute('aria-pressed', true); return b; };
  const grid = row(...PLACES.filter(p => X.met(p.needs) && (p.id === 'crash' || p.id === 'fort')).map(p => t(p.name, mapPic(p), go(p.id), G.place.id === p.id)), ...isles.map((p, i) => t('Island ' + (i + 1), mapPic(p), go(p.id), G.place.id === p.id)), ...(isles.length < 12 ? [t('New island', mapPic({ land: ['.........', '...gg....', '..gggg...', '..ggggg..', '...ggg...', '....g....', '.........'] }), () => { const id = Date.now().toString(36); const p = { ...emptyIsland(id, Date.now()), k: 'isle', born: Date.now() }; S.put('isle-' + id, p); go(id)(); })] : [])); grid.className = 'row big';
  open('Where to?', grid); speak('Where shall we go?');
}
function pause() {
  const sure = el('button', { textContent: 'Start the world over' }); sure.onclick = () => { if (!sure.armed) { sure.armed = true; sure.textContent = 'Tap again to erase everything'; sure.className = 'go'; return; } S.startOver(); location.reload(); };
  const box = el('textarea', { id: 'code', placeholder: 'Paste a world code here' }), note = el('p');
  const copy = async (t, ok) => { box.value = t; try { await navigator.clipboard.writeText(t); note.textContent = ok; } catch { box.select(); note.textContent = 'Copy the text in the box above.'; } };
  const A = globalThis.ARCADE, names = [0, 1].map(i => el('input', { type: 'text', maxLength: 14, autocomplete: 'off', placeholder: 'Player ' + (i + 1), value: A?.known ? globalThis.KIDS[i].replace(/^Player \d$/, '') : '', ariaLabel: 'Name of player ' + (i + 1) }));
  open('Paused', el('div', { className: 'row' }, el('button', { textContent: 'Keep playing', onclick: close, className: 'go' }), el('button', { textContent: 'Change players', onclick: () => { panel.hidden = true; title(); } }), el('button', { textContent: 'Swap houses', onclick: () => swapPanel() }), el('button', { textContent: look.name === 'clay' ? 'Look: clay' : 'Look: blocks', onclick: () => { try { localStorage.setItem('rusto-look', look.name === 'clay' ? 'blocks' : 'clay'); } catch { /* it just will not be remembered */ } S.flush(); location.reload(); } })),
    el('details', {}, el('summary', { textContent: 'Grown-ups' }), el('p', { textContent: S.blocked ? 'This browser is not letting the game save. Progress will be lost when the page closes.' : 'The world saves by itself on this device. A world code moves it to another one.' }), row(
      el('button', { textContent: 'Copy world code', onclick: () => copy(S.dump(), 'Copied the whole world.') }), el('button', { textContent: 'Load world code', onclick: () => { try { S.restore(box.value.trim()); location.reload(); } catch { note.textContent = 'That is not a world code. Nothing was changed.'; } } }),
      el('button', { textContent: 'Join world code', onclick: () => { try { S.join(box.value.trim()); location.reload(); } catch { note.textContent = 'That is not a world code. Nothing was changed.'; } } }), el('button', { textContent: 'Copy everything they made', onclick: () => copy(S.list('make').map(m => '  ' + JSON.stringify(m) + ',').join('\n'), 'Copied. Paste it into world/made.js to make it permanent.') }), ...(G.place.mine ? [el('button', { textContent: 'Copy this island as a place', onclick: () => copy(exportPlace(G.place), 'Copied. Save it as a file in world/places.') })] : [])), box, note,
      ...(A ? [el('p', { textContent: 'Names for the heroes, so everybody in the world can say hello properly. They stay on this device.' }), row(...names, el('button', { textContent: 'Save names', onclick: () => { A.put([...names.map(n => n.value), A.known ? globalThis.KIDS[2].replace(/^Player \d$/, '') : ''], globalThis.CAKE); S.flush(); history.replaceState(history.state, '', location.pathname + location.search); location.reload(); } }))] : []), row(sure)));
}
$('mHome').onclick = pause; const snd = () => { $('mSound').innerHTML = soundOn() ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8a5 5 0 010 8M18.5 5a9 9 0 010 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'; }; snd(); $('mSound').onclick = () => { wake(); toggle(); snd(); play('tap'); }; $('goal').onclick = () => G.ui.sayGoal();

// ---------------------------------------------------------------- the workshop
const maker = new Maker($('maker'), { icon, play, speak });
function makeMenu(h, done) {
  const w = S.world(), mine = S.list('make'), start = (kind, from, old) => () => { panel.hidden = true; $('hud').hidden = true; G.mode = 'maker'; maker.open(kind, from, old, m => finish(h, m, done), () => { G.mode = done ? 'build' : 'play'; $('hud').hidden = !!done; if (done) done(); }); };
  const t = (id, f, lab) => tile(id, false, f, true, lab), met = Object.keys(CREATURES).filter(k => w.bonked[k] || ['trike', 'raptor'].includes(k));
  const egg = el('button', { className: 'tile', onclick: start('creature', 'egg') }, img(maker.eggIcon ||= shoot(build(maker.preview('egg')), 'egg')));
  const big = r => { r.className = 'row pick'; return r; };
  open('Make a creature', big(row(egg, ...met.map(k => t(k, start('creature', k), k)))), el('h3', { textContent: 'Make a bonker' }), big(row(...['stick', ...Object.keys(BONKERS).filter(k => k !== 'stick' && w.bonkers[k])].map(k => t(k, start('bonker', k), k)))),
    ...(mine.length ? [el('h3', { textContent: 'Change one you made' }), row(...mine.map(m => t(m.id, start(m.kind, null, m))))] : []));
  speak('Pick one to start from. Then change it any way you like!');
}
function finish(h, m, done) {
  $('hud').hidden = !!done; G.mode = done ? 'build' : 'play'; if (!m) return done?.();
  S.put(m.id, m); if (m.gone) { for (const q of G.heroes) { if (q.d.buddy === m.id) { q.d.buddy = null; X.buddy(q); } if (q.d.bonker === m.id) { q.d.bonker = 'stick'; X.redress(q); } } if (G.place.id === 'crash') refresh(); G.ui.players(); return done?.(); }
  if (done) return done(m);
  if (m.kind === 'bonker') { h.d.bonker = m.id; X.redress(h); say('Your very own bonker!', m.id); }
  else { refresh(); if (m.job === 'friend') { if (m.move !== 'still') { h.d.buddy = m.id; S.put('hero-' + h.d.id, h.d); } for (const q of G.heroes) if (q.d.buddy === m.id) X.buddy(q); say(m.move === 'still' ? 'It is beautiful!' : 'It is alive! It will follow you and help you fight!', m.id); } else say('Uh oh. That one ran off! Go and find it, and bonk it!', m.id); }
  play('tada'); X.burst(h.x, h.y + 1, h.z, 40, ['#ffc62b', '#ff79b8', '#27b8c9', '#6fd34a'], { up: 9, sp: 5 }); G.ui.players();
}
const refresh = () => { const at = G.heroes.map(h => [h.x, h.z]); if (G.place.mine) return X.reloadStuff(); X.load(G.place.id); G.heroes.forEach((h, i) => { [h.x, h.z] = at[i]; }); G.idle = G.idle.filter(m => !G.heroes.some(h => h.d.id === m.id) || (m.g.removeFromParent(), false)); };

// ---------------------------------------------------------------- the island builder
const builder = new Builder($('builder'), { icon, play, make: cb => { const h = G.heroes[0]; makeMenu(h, cb); } });
$('mBuild').onclick = () => { $('hud').hidden = true; if (G.place.home) return editor.open(() => { $('hud').hidden = false; G.ui.players(); }); builder.open(() => { $('hud').hidden = false; G.ui.players(); }); };

// ---------------------------------------------------------------- title
let chosen = [];
function title() {
  G.mode = 'title'; $('hud').hidden = true; $('title').hidden = false; $('say').hidden = true; try { speechSynthesis.cancel(); } catch {}
  for (const h of G.heroes) { h.g.removeFromParent(); h.ring.removeFromParent(); h.pal?.g.removeFromParent(); } G.pals = G.pals.filter(p => !p.owner); G.heroes = []; G.focus = G.trip = null; $('talk').hidden = true; G.ui.bars(false); X.load(X.startOf(HEROES.slice().sort((a, b) => (S.get('hero-' + b.id)?.t || 0) - (S.get('hero-' + a.id)?.t || 0))[0].id));
  const draw = () => { $('who').replaceChildren(...HEROES.map(h => { const d = X.heroDoc(h.id), b = el('button', { onclick: () => { wake(); play('tap'); chosen = chosen.includes(h.id) ? chosen.filter(c => c !== h.id) : [...chosen, h.id].slice(-2); draw(); } }, img(whole(d)), h.name, el('small', { textContent: d.lvl })); b.setAttribute('aria-pressed', chosen.includes(h.id)); return b; })); $('go').disabled = !chosen.length; $('go').textContent = chosen.length > 1 ? 'Play together' : 'Play'; }; draw();
}
$('go').onclick = () => { wake(); play('tada'); $('title').hidden = true; $('hud').hidden = false; X.load(X.startOf(chosen[0])); X.join(chosen); G.mode = 'play'; lastGoal = null; Story.curtain(); G.view.zoom = 1.1; G.ui.players(); $('mBuild').hidden = true; try { speechSynthesis.getVoices(); } catch {} };

// ---------------------------------------------------------------- controls: touch sticks, keyboard, gamepads
const cv = $('c'), sticks = new Map(), keys = new Map(), stick = { clear() { for (const s of sticks.values()) s.e.remove(); sticks.clear(); } };
cv.onpointerdown = e => { wake(); if (G.mode !== 'play') return; const i = two() && e.clientX > innerWidth / 2 ? 1 : 0; if ([...sticks.values()].some(s => s.i === i)) return; const n = el('div', { className: 'stick' }, el('i')); n.style.left = e.clientX + 'px'; n.style.top = e.clientY + 'px'; document.body.append(n); sticks.set(e.pointerId, { i, x: e.clientX, y: e.clientY, dx: 0, dy: 0, e: n }); try { cv.setPointerCapture(e.pointerId); } catch {} };
cv.onpointermove = e => { const s = sticks.get(e.pointerId); if (!s) return; let dx = e.clientX - s.x, dy = e.clientY - s.y; const l = Math.hypot(dx, dy), m = 48; if (l > m) { dx *= m / l; dy *= m / l; } s.dx = dx / m; s.dy = dy / m; s.e.firstChild.style.transform = `translate(${dx}px,${dy}px)`; };
const up = e => { const s = sticks.get(e.pointerId); if (s) { s.e.remove(); sticks.delete(e.pointerId); } }; cv.onpointerup = cv.onpointercancel = up;
const KEY = { Space: [0, 'hit'], KeyE: [0, 'hop'], ShiftLeft: [0, 'hop'], KeyQ: [0, 'ride'], Enter: [1, 'hit'], ShiftRight: [1, 'hop'], Slash: [1, 'ride'] };
// Keys go by the letter printed on them, then by position, so W A S D works on any keyboard layout. keys: physical key -> what it means, oldest first.
const keyOf = e => /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.code;
const lift = c => { const k = KEY[keys.get(c)]; keys.delete(c); if (k?.[1] === 'hop') { const h = G.heroes[two() ? k[0] : 0]; if (h) h.hold = false; } }, letGo = () => [...keys.keys()].forEach(lift);
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; const c = keyOf(e); if (G.mode === 'play') document.activeElement?.blur?.(); if (/TEXTAREA|INPUT/.test(e.target.tagName) && !e.target.readOnly) return; if (G.mode === 'talk') { if (['Space', 'Enter', 'KeyE'].includes(c)) { e.preventDefault(); if (!e.repeat) Story.tap(); } return; } if (e.code === 'Escape') { if (!panel.hidden) close(); else if (G.mode === 'play') pause(); return; } if (G.mode === 'play' && (KEY[c] || /^Arrow/.test(e.code))) e.preventDefault(); if (keys.has(e.code)) return; keys.set(e.code, c); const k = KEY[c]; if (e.repeat) return; if (k && G.mode === 'play') { if (k[1] === 'hit' && G.near && e.code === 'Enter' && !two()) return $('use').click(); X.press(G.heroes[two() ? k[0] : 0], k[1]); if (k[1] === 'hop') { const h = G.heroes[two() ? k[0] : 0]; if (h) h.hold = true; } } if (c === 'KeyF' && G.near && G.mode === 'play') $('use').click(); });
addEventListener('keyup', e => e.key === 'Meta' ? letGo() : lift(e.code)); addEventListener('blur', letGo); // a Mac never reports letters lifted while Command is down
const held = {};
function controls() {
  const way = (minus, plus) => { let v = 0; for (const k of keys.values()) if (k === plus) v = 1; else if (k === minus) v = -1; return v; }, K = (a, b, c, d) => ({ x: way(a, b), z: way(c, d) }), A = K('KeyA', 'KeyD', 'KeyW', 'KeyS'), B = K('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'); let pads = []; try { pads = [...(navigator.getGamepads?.() || [])].filter(Boolean); } catch {}
  if (G.mode === 'talk') { const on = pads.some(p => p.buttons[0]?.pressed || p.buttons[2]?.pressed); if (on && !held.talk) Story.tap(); held.talk = on; }
  if (G.mode === 'build' && !editor.on) builder.pan(A.x + B.x, A.z + B.z); if (G.mode !== 'play') return;
  G.heroes.forEach((h, i) => { let x = 0, z = 0; for (const s of sticks.values()) if (s.i === i) { x += s.dx; z += s.dy; } const k = two() ? [A, B][i] : { x: A.x + B.x, z: A.z + B.z }; x += k.x; z += k.z; const p = two() && pads.length === 1 ? (i ? pads[0] : null) : pads[i]; if (p) { const dz = v => Math.abs(v) > .2 ? v : 0; x += dz(p.axes[0] || 0) + (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0); z += dz(p.axes[1] || 0) + (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0); [['hop', 0], ['hit', 2], ['ride', 3], ['use', 1]].forEach(([w, n]) => { const q = i + w, on = p.buttons[n]?.pressed; if (on && !held[q]) w === 'use' ? G.near?.run() : X.press(h, w); if (w === 'hop' && on !== held[q]) h.hold = on; held[q] = on; }); } if (!h.auto) h.in = { x: Math.max(-1, Math.min(1, x)), z: Math.max(-1, Math.min(1, z)) }; });
}

// ---------------------------------------------------------------- run
for (const m of MADE) S.seed(m.id, m);
S.onChange(ids => { // progress arriving from another device
  if (G.mode === 'title') { title(); return; } if (ids.includes('world') && G.place.id === 'crash') { const b = JSON.stringify(S.world().built); if (b !== S.onChange.b) { S.onChange.b = b; if (!G.fly && G.mode === 'play') refresh(); } } for (const h of G.heroes) { const d = S.get('hero-' + h.d.id); if (d && d !== h.d) { h.d = d; X.redress(h); } } G.ui.players();
});
let last = performance.now(), tick = false, slow = 0, frames = 0;
export function step(dt, draw = true) {
  controls(); if (G.mode === 'maker') { maker.step(dt); if (draw) { R.setRenderTarget(null); R.render(maker.scene, maker.cam); } return; }
  X.update(G.mode === 'panel' ? 0 : dt); if (G.mode === 'build') (editor.on ? editor : builder).step(dt); X.camera(dt, CW, CH, dpr); if (talkT > 0 && G.mode !== 'panel') { talkT -= dt; if (talkT <= 0) $('say').hidden = true; } if (draw) { if (weak.on && (tick = !tick)) R.shadowMap.needsUpdate = true; R.render(X.scene, X.cam); }
}
function loop(now) { requestAnimationFrame(loop); if (self.game.hold) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw); step(dt); if (raw < .3 && raw > .026) slow++; if (++frames > 90) { if (slow > 55 && dpr > 1) { dpr = Math.max(1, dpr - .35); size(); } else if (slow > 55 && !X.G.lite) { X.lite(); try { localStorage.setItem('rusto-lite', '1'); } catch { /* it will notice again next time */ } } else if (slow > 55 && dpr > .7) { dpr = Math.max(.7, dpr - .15); size(); } frames = slow = 0; } }
$('talk').onpointerdown = e => { if (!e.target.closest('button')) { wake(); Story.tap(); } };
self.game = { R, G, X, S, Story, enter, editor, homeOf, swapPanel, look, step, maker, builder, hold: false, bag, pause, mapPanel, makeMenu };
if (weak.on) { X.lite(); dpr = Math.min(dpr, 1.25); size(); R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; }
title(); requestAnimationFrame(loop); S.connect();
document.fonts?.ready.then(() => { for (const s of G.pads) if (!s.done) X.resign(s); }); document.title = 'Rustosaurs';
