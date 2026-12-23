// The jobs. Each one: where it starts, what the radio says, what it gives you, and a run(g) that returns
// { update(dt), goal(), done, total } plus optional mark (label), bar and end(). To add a job, add an entry.
import * as T from 'three';
import { V, G, Kit, toy, clamp, rand, pick, TAU, lerp } from './util.js';
import { ISLES, CRATER, LAKE, canyonX, height } from './land.js';
import { MOON, FLOATS, CORK } from './world.js';
import { Bot, Balloon, Blimp, Boss } from './combat.js';
import { flapper } from './beasts.js';
import { sfx, audio } from './sound.js';
const H = ISLES.home, C = ISLES.canyon, D = ISLES.dino, J = ISLES.junk;

const ringG = new T.TorusGeometry(13, 1.25, 10, 40), ringM = [new T.MeshStandardMaterial({ color: '#ffc21a', roughness: .2, metalness: .4, emissive: '#ff9a00', emissiveIntensity: .55 }), new T.MeshStandardMaterial({ color: '#38d6ff', roughness: .2, metalness: .4, emissive: '#1090ff', emissiveIntensity: .55 })];
function rings(g, pts, o = {}) {
  let n = 0; const rs = pts.map((p, i) => { const m = new T.Mesh(ringG, ringM[o.fast ? 1 : 0]), q = pts[i + 1] || p, b = i ? pts[i - 1] : V(0, 40, 60); m.position.copy(p); m.lookAt(i + 1 < pts.length ? q.clone().sub(b).add(p) : p.clone().sub(b).add(p)); m.castShadow = true; g.scene.add(m); return m; });
  return { total: pts.length, get done() { return n; }, goal: () => { let b = null, bd = 1e9; rs.forEach((m, i) => { if (m.userData.got) return; const d = o.order ? i : m.position.distanceTo(g.p.pos); if (d < bd) { bd = d; b = m; } }); return b?.position; },
    update(dt) { rs.forEach((m, i) => { if (m.userData.got) { if (m.visible) { m.scale.multiplyScalar(1 + dt * 5); m.rotation.z += dt * 9; if (m.scale.x > 3) m.visible = false; } return; } const s = 1 + Math.sin(g.t * 4 + i) * .04; m.scale.set(s, s, s); if (m.position.distanceTo(g.p.pos) < (o.fast ? 20 : 16)) { m.userData.got = 1; n++; if (o.order) for (let q = 0; q < i; q++) if (!rs[q].userData.got) { rs[q].userData.got = 1; n++; } // missed one? keep going
      sfx.ring(n); g.fx.shock(m.position, 24, '#ffe27a'); g.fx.confetti(m.position, ['#ffd23c', '#fff', '#ff8a2e'], 14, 22); g.bolts(3, m.position); g.p.boost = Math.min(1, g.p.boost + .4); if (o.fast) { g.p.speed += 34; sfx.launch(); } } }); }, end() { rs.forEach(m => g.scene.remove(m)); } };
}
const count = (g, list, total) => ({ total, get done() { return total - list.filter(x => !x.dead).length; }, goal: () => near(g, list.filter(x => !x.dead)), update() {}, end() { list.forEach(x => { if (!x.dead) { x.dead = true; x.remove(); } }); } });
const near = (g, a) => { let b = null, bd = 1e9; for (const x of a) { const p = x.pos || x.position || x, d = p.distanceTo(g.p.pos); if (d < bd) { bd = d; b = p; } } return b; };

export const JOBS = [
  { id: 'rings', name: 'Ring Run', icon: 'ring', at: V(-120, 75, -240), say: 'Fly through the golden rings! Any order you like.', win: 'Nice flying! I built you some new wings.', gives: ['wings', 'double'], mark: 'Rings',
    run: g => rings(g, [V(-190, 78, -260), V(-300, 60, -120), V(-310, 45, 60), V(-210, 85, 220), V(-20, 110, 300), V(190, 80, 240), V(260, 60, 60), V(150, 95, -160)]) },
  { id: 'pop', name: 'Balloon Bash', icon: 'balloon', at: V(150, 150, -400), say: 'Balloon crates, full of bolts! Pop every one.', win: 'Pop pop pop! Take this triple splatter.', gives: ['zap', 'triple'], mark: 'Balloons',
    run: g => { const a = Array.from({ length: 12 }, (_, i) => { const q = i / 12 * TAU, f = V(-10 + Math.cos(q) * (170 + (i % 3) * 36), 165 + (i % 4) * 34, -600 + Math.sin(q) * 150); return g.combat.add(new Balloon(g, f)); }); return count(g, a, 12); } },
  { id: 'bots', name: 'Bot Trouble', icon: 'bot', at: V(60, 90, 330), say: 'Grumblebots! They wreck everything. Splat them!', win: 'Bots busted! You earned shark teeth.', gives: ['nose', 'shark'], mark: 'Bots', fight: true, run: g => waves(g, [3, 4], V(0, 85, 260)) },
  { id: 'eggs', name: 'Egg Express', icon: 'egg', at: V(720, 80, -430), say: 'Somebody lost three eggs. Fly low and scoop them up.', win: 'They hatched! Now they want to fly with you. Wear these!', gives: ['wings', 'flap'], mark: 'Eggs', run: eggs },
  { id: 'canyon', name: 'Zigzag Dash', icon: 'zigzag', at: V(C.x + canyonX(395), 45, C.z + 470), say: 'Into the canyon! Blue rings make you go fast.', win: 'Speedy! Those darts are yours.', gives: ['wings', 'dart'], mark: 'Blue rings',
    run: g => rings(g, Array.from({ length: 12 }, (_, i) => { const z = 335 - i * 61; return V(C.x + canyonX(z), 27 + Math.sin(i * 1.3) * 5, C.z + z); }), { order: true, fast: true }) },
  { id: 'cork', name: 'Pop the Cork', icon: 'volcano', at: V(-120, 210, -960), say: 'The bots put a cork in the volcano. Blast it out!', win: 'What a burp! Try these jets.', gives: ['engine', 'jets'], mark: '', run: cork },
  { id: 'giant', name: 'Wake the Giant', icon: 'battery', at: V(700, 95, 700), say: 'That giant robot is out of batteries. The blimps stole them!', win: 'It is awake! And it brought snacks.', gives: ['zap', 'hotdog'], mark: 'Batteries', fight: true, run: giant },
  { id: 'boss', name: 'Big Grumble', icon: 'boss', at: V(-420, 190, 300), need: 4, say: 'Big Grumble is here! Break its four engines!', win: 'You beat Big Grumble! Now you can reach the moon.', gives: ['engine', 'rocket'], mark: '', fight: true, run: g => { g.world.setTime('sunset'); let won = 0; const b = g.combat.add(new Boss(g, V(-250, 215, 200), () => won = 1)); return { total: 1, get done() { return won; }, goal: () => b.goal(), get bar() { return b.bar; }, get barName() { return b.name; }, update() {}, end() { g.world.setTime('day'); if (!won) { b.dead = true; b.remove(); } } }; } },
  { id: 'moon', name: 'To the Moon', icon: 'moon', at: V(120, 130, -90), need: 'boss', say: 'Point up, hold boost, and do not stop. Touch the moon!', win: 'First pilot on the moon! The saucer folks gave you a ship.', gives: ['body', 'saucer'], mark: '',
    run: g => { let n = 0; const c = V(MOON.x, MOON.y, MOON.z); return { total: 1, get done() { return n; }, goal: () => c, update() { if (g.moonTouch) { n = 1; g.moonTouch = false; } }, end() {} }; } },
  { id: 'brawl', name: 'Bot Brawl', icon: 'brawl', at: V(-60, 110, 420), need: 'bots', again: true, say: 'Endless bots! How many waves can you bonk?', win: '', mark: 'Bots', fight: true, run: brawl },
];
function waves(g, sizes, at) {
  let w = -1, list = [], total = sizes.reduce((a, b) => a + b, 0), out = 0; const next = () => { w++; for (let i = 0; i < sizes[w]; i++) list.push(g.combat.add(new Bot(g, at.clone().add(V(rand(-90, 90), rand(0, 40), rand(-90, 90))), { wake: 1200, calm: 1.4, done: () => out++ }))); if (w) g.radio('Here come some more!'); }; next();
  return { total, get done() { return out; }, goal: () => near(g, list.filter(x => !x.dead)), update() { if (list.every(x => x.dead) && w < sizes.length - 1) next(); }, end() { list.forEach(x => { if (!x.dead) { x.dead = true; x.remove(); } }); } };
}
function brawl(g) {
  let w = 0, list = [], rest = 1; const J = { total: 0, done: 0, mark: 'Wave', get label() { return `Wave ${w}`; }, goal: () => near(g, list.filter(x => !x.dead)), end() { list.forEach(x => { if (!x.dead) { x.dead = true; x.remove(); } }); }, update(dt) { if (list.every(x => x.dead)) { rest -= dt; if (rest < 0) { if (w) { g.save.best = Math.max(g.save.best || 0, w); g.bolts(8 + w * 2, g.p.pos.clone().addScaledVector(g.aimDir, 60)); g.p.hp = g.st.tough; } w++; rest = 2.2; g.banner(`Wave ${w}`); list = []; const n = Math.min(3 + w, 9), f = g.p.pos.clone().addScaledVector(g.aimDir, 230); f.y = clamp(f.y, 70, 320); for (let i = 0; i < n; i++) list.push(g.combat.add(new Bot(g, f.clone().add(V(rand(-80, 80), rand(-20, 40), rand(-80, 80))), { hp: 3 + Math.floor(w / 3), wake: 2000, calm: Math.max(.8, 1.5 - w * .07) }))); if (w % 3 === 0) list.push(g.combat.add(new Blimp(g, f.clone().add(V(0, 40, 0)), { hp: 16 + w * 2 }))); } } } }; return J;
}
function eggs(g) {
  const cs = ['#ffd23c', '#ff8ad0', '#6fd6ff'], egg = i => new Kit().add(G.ball, (x, y, z) => Math.sin(x * 2.4 + i) * Math.sin(y * 2.1) * Math.sin(z * 2.4 + 1) > .16 ? cs[i] : '#fffdf2', { s: [3, 4, 3] }).mesh();
  const spots = [V(D.x + LAKE.x, 3.5, D.z + LAKE.z), V(690, 3.5, -390), V(D.x + 60, 3.5, D.z + 545)].map(p => { p.y = Math.max(0, height(p.x, p.z)) + 4.5; return p; }), nest = V(D.x + 185, 0, D.z - 185); nest.y = height(nest.x, nest.z);
  const nm = new T.Group(); { const k = new Kit(); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 14 + (i % 5) * 1.3; k.add(G.cyl6, ['#a5733f', '#8a5a34', '#c08a50'][i % 3], { s: [.8, 15, .8], p: [Math.cos(a) * r, 2 + (i % 4) * 1.3, Math.sin(a) * r], r: [Math.PI / 2, 0, a + 1.4 + (i % 3) * .2] }); } nm.add(k.mesh()); } nm.position.copy(nest); g.scene.add(nm);
  const beam = p => { const m = new T.Mesh(new T.CylinderGeometry(6, 6, 170, 18, 1, true).translate(0, 85, 0), new T.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: .22, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(p); g.scene.add(m); return m; };
  const es = spots.map((p, i) => { const m = egg(i); m.position.copy(p); g.scene.add(m); return { m, p, b: beam(p), s: 0 }; }), nb = beam(nest); nb.visible = false; let n = 0, fin = 0, told = false;
  return { total: 3, get done() { return fin; }, get label() { return n < 3 && !es.some(e => e.s === 1) ? 'Find the eggs' : 'Eggs home'; }, goal: () => { const left = es.filter(e => e.s === 0); return left.length ? near(g, left.map(e => e.p)) : nest.clone().add(V(0, 30, 0)); }, update(dt) {
    const p = g.p; let carried = 0; for (const e of es) {
      if (e.s === 0) { e.m.rotation.y += dt; e.m.position.y = e.p.y + Math.sin(g.t * 2) * .6; if (Math.hypot(p.pos.x - e.p.x, p.pos.z - e.p.z) < 20 && p.pos.y < e.p.y + 30) { e.s = 1; g.scene.remove(e.b); g.fx.shock(e.m.position, 16, '#fff2a0'); g.fx.word(e.m.position.clone().add(V(0, 8, 0)), 'GOTCHA!', '#4bd964', 11); sfx.ring(n); n++; g.bolts(5, e.m.position); } }
      if (e.s === 1) { const w = p.pos.clone().addScaledVector(g.aimDir, -4 - carried * 5).add(V(Math.sin(g.t * 3 + carried) * 1.2, -7 - carried * 1.5, 0)); e.m.position.lerp(w, 1 - Math.exp(-9 * dt)); e.m.rotation.z = Math.sin(g.t * 5 + carried) * .3; carried++; }
      if (e.s === 2) { e.v -= 24 * dt; e.m.position.y += e.v * dt; e.m.position.x = lerp(e.m.position.x, nest.x + e.o, dt * 4); e.m.position.z = lerp(e.m.position.z, nest.z, dt * 4); if (e.m.position.y < nest.y + 6) { e.s = 3; g.scene.remove(e.m); g.fx.confetti(e.m.position, ['#fffdf2', cs[es.indexOf(e)]], 24, 22); sfx.squeak(); g.addBaby(e.m.position); fin++; } } }
    nb.visible = n === 3 && fin < 3; if (n === 3 && !told) { told = true; g.radio('Got them all! Drop them in the nest on the hill.'); } if (n === 3 && Math.hypot(p.pos.x - nest.x, p.pos.z - nest.z) < 48 && p.pos.y < nest.y + 130) es.forEach((e, i) => { if (e.s === 1) { e.s = 2; e.v = 0; e.o = (i - 1) * 6; } }); },
    end() { es.forEach(e => { g.scene.remove(e.m, e.b); }); g.scene.remove(nm, nb); } };
}
function cork(g) {
  const c = g.world.cork; let hp = 34, st = 0, t = 0, fl = 0; const tg = { pos: V(CRATER.x, 240, CRATER.z), vel: V(), r: 50, hp, far: 560, low: true, hurt(n, at, col) { if (st) return; hp -= n; fl = 1; sfx.squelch(); if (at) g.fx.puffs.add({ p: at, c: '#fff', s: 3, life: .5, fade: true }); if (hp <= 0) { st = 1; tg.dead = true; sfx.warn(); g.radio('It is going to blow! Hold on!'); } } }; g.combat.targets.push(tg);
  const bs = [0, 1, 2].map(i => g.combat.add(new Bot(g, V(CRATER.x + Math.cos(i * 2.1) * 130, 270, CRATER.z + Math.sin(i * 2.1) * 130), { calm: 1.8, wake: 300 })));
  return { total: 1, get done() { return st === 2 && t > 3.2 ? 1 : 0; }, goal: () => tg.pos, get bar() { return clamp(hp / 34); }, barName: 'Giant Cork', update(dt) { t += dt; fl = Math.max(0, fl - dt * 4); if (!st) { c.position.set(CRATER.x + fl * Math.sin(t * 60) * 1.5, CORK + (1 - hp / 34) * 12, CRATER.z); if (Math.random() < dt * (1 + (1 - hp / 34) * 14)) g.fx.smoke(V(CRATER.x + rand(-60, 60), 222, CRATER.z + rand(-60, 60)), 2, 7); }
    if (st === 1) { c.position.x = CRATER.x + Math.sin(t * 70) * 3; g.shake(.12); if (tg.at === undefined) tg.at = t; if (t - tg.at > 1.3) { st = 2; t = 0; sfx.kaboom(); g.shake(1.5); g.world.popped = true; const q = V(CRATER.x, 250, CRATER.z); g.fx.boom(q, 5); g.fx.word(q.clone().add(V(0, 60, 0)), 'BUUUURP!', '#ff7a2e', 70); g.fx.confetti(q, ['#ff7a1a', '#ffd23c', '#ff4a1a', '#fff'], 120, 95); } }
    if (st === 2) { c.position.y += dt * (170 - t * 18); c.position.x += dt * 46; c.rotation.x += dt * 2.4; c.rotation.z += dt * 1.5; } }, end() { tg.dead = true; if (st !== 2) { c.position.set(CRATER.x, CORK, CRATER.z); c.rotation.set(0, 0, 0); } else c.visible = false; bs.forEach(b => { if (!b.dead) { b.dead = true; b.remove(); } }); } };
}
function giant(g) {
  const G0 = g.giant; let have = 0, home = 0, t = 0; const cells = []; const cellG = new Kit().add(G.cyl, '#2b3448', { s: [2.2, 6, 2.2] }).add(G.cyl, '#7dffb0', { s: [2.3, 3.4, 2.3], p: [0, -.6, 0] }).add(G.cyl, '#dfe5ee', { s: [1, 1.2, 1], p: [0, 3.4, 0] }).geo();
  const bl = [0, 1, 2, 3].map(i => g.combat.add(new Blimp(g, V(J.x, 125 + (i % 2) * 34, J.z), { a: i * 1.57, orbit: 185, hp: 11, done: at => { const m = new T.Mesh(cellG, toy); m.position.copy(at); g.scene.add(m); cells.push({ m, s: 0 }); } })));
  return { total: 4, get done() { return home; }, goal: () => { const loose = cells.filter(c => c.s === 0); if (loose.length) return near(g, loose.map(c => c.m.position)); const b = bl.filter(x => !x.dead); return b.length ? near(g, b) : V(J.x, 90, J.z); }, update(dt) { t += dt; cells.forEach((c, i) => { c.m.rotation.y += dt * 3; if (c.s === 0) { c.m.position.y = Math.max(c.m.position.y - dt * 12, height(c.m.position.x, c.m.position.z) + 26); const d = c.m.position.distanceTo(g.p.pos); if (d < 60) c.m.position.lerp(g.p.pos, dt * 3); if (d < 14) { c.s = 1; c.t = 0; c.a = c.m.position.clone(); sfx.ring(i); g.fx.word(c.a, 'ZAPPY!', '#4bd964', 10); } } if (c.s === 1) { c.t = Math.min(1, c.t + dt / 1.3); const q = G0.g.position.clone().add(V(0, 26, 0)); c.m.position.lerpVectors(c.a, q, c.t * c.t).y += Math.sin(c.t * Math.PI) * 40; if (c.t >= 1) { c.s = 2; home++; G0.power(home); g.scene.remove(c.m); g.fx.shock(q, 30, '#7dffb0'); sfx.snap(); if (home === 4) { G0.wake(); sfx.launch(); g.shake(.8); } else g.radio([`One battery in!`, 'Halfway there!', 'One more!'][home - 1]); } } }); }, end() { cells.forEach(c => g.scene.remove(c.m)); bl.forEach(b => { if (!b.dead) { b.dead = true; b.remove(); } }); } };
}

// Things to discover. Found by playing, never listed as chores: the book shows only a hint.
export const STICKERS = {
  roll: ['Barrel Roll', 'Spin like a pencil'], loop: ['Loop the Loop', 'Climb and trick'], uturn: ['Quick Flip', 'Dive and trick'], combo: ['Show-off', 'Three tricks in a row'],
  skim: ['Wet Toes', 'Fly super low over the sea'], stone: ['Skipping Stone', 'Bounce on the water'], butter: ['Butter Landing', 'Land it yourself, softly'], bridge: ['Under the Bridge', 'There is a bridge. Go under it'],
  light: ['Hello Lighthouse', 'Say hi to the lighthouse'], tower: ['Tower Buzz', 'Tickle the control tower'], dolphin: ['Splash Pals', 'Race some dolphins'], serpent: ['Old Wiggly', 'Something swims out west'],
  bertha: ['Belly Up', 'Fly under someone enormous'], rex: ['Snack Time', 'Get close to big teeth'], paint: ['Pinkosaurus', 'Paint a T-rex'], flock: ['One of the Gang', 'Fly with the flappers'],
  arch: ['Stone Doughnuts', 'Go through every canyon arch'], lava: ['Hot Air', 'Ride up out of the volcano'], yeti: ['Snow Problem', 'Find the one who waves'], giant: ['Big High Five', 'Visit someone tall and awake'],
  fall: ['Free Shower', 'Fly through the waterfall'], cloud: ['Cloud Muncher', 'Fly through five clouds'], night: ['Night Owl', 'Fly at night'], space: ['Astronaut', 'Go up. No, further up'],
  dinoset: ['Total Dinosaur', 'Dress all dinosaur'], pop: ['Humpty Dumpty', 'Fall apart. It is fine'], gold: ['Bling', 'Paint it gold'], brawl: ['Bot Boss', 'Beat five brawl waves'],
};
