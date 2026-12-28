// The player's robot: running, jumping, and what each arm and back part does.
import { T, Kit, MAT, inked, toon } from './ink.js'; import { G, tell } from './state.js'; import { D, touch } from './save.js'; import { PARTS } from './parts.js'; import { makeBot, moveBot, swing } from './bot.js';
import { floor, height, inHeart, roof, shove, slope, wet, HALF } from './land.js'; import { burst, puff, spark, word } from './fx.js'; import { hitSmash, breakNow, fell } from './world.js'; import { hitFoe, nearFoe } from './foes.js';
import { play } from './sound.js'; import { clamp, dist, ease, lerp, pick, rnd, turnTo, wrap, TAU } from './util.js';

const GRAV = 27;
export function newHero(x, z, y) {
  const h = G.hero = { x, z, y: y ?? floor(x, z, 300, 300).h, vx: 0, vz: 0, vy: 0, face: Math.PI, ground: true, hp: 5, max: 5, inv: 0, coy: 0, air: 0, fuel: 1, dashT: 0, dashCd: 0, tool: 0, combo: 0, apart: 0, safe: null, safeT: 0, stepT: 0, sinceMove: 0, toastT: 8, aura: 0 };
  h.ring = inked(new Kit().ring(.62, .2, '#ffd93b', 0, 0, 0, { rx: Math.PI / 2, n: 18 }).ball(.22, '#ffd93b', 0, .3, .62).cone(.09, .18, '#ff9a2e', 0, .28, .88, { rx: 1.57 }).ball(.035, '#1b1538', .1, .36, .8).ball(.035, '#1b1538', -.1, .36, .8).geo()); h.ring.visible = false; G.scene.add(h.ring);
  h.blob = new T.Mesh(new T.CircleGeometry(.5, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1b1538, transparent: true, opacity: .35, depthWrite: false })); G.scene.add(h.blob);
  h.lampL = new T.PointLight(0xfff0b0, 0, 26, 1.2); G.scene.add(h.lampL); dress(h); h.hp = h.max; return h;
}
export function dress(h = G.hero, pop) { h.bot?.g.removeFromParent(); h.bot = makeBot(D().look); G.scene.add(h.bot.g); h.max = h.bot.B.hearts; h.hp = Math.min(h.hp, h.max); h.lampL.intensity = h.bot.H.light ? 60 : 0; if (pop) { h.bot.sq = .45; puff(h.x, h.y + .6, h.z, 7, { s: .3 }); } G.ui.hearts?.(); G.ui.arm?.(); }
export function wear(id) { const d = D(), p = PARTS[id]; d.look[p.slot] = id; if (p.slot === 'arm') { d.arms = [id, ...d.arms.filter(a => a !== id)].slice(0, 6); } touch(); dress(G.hero, true); tell('wear', id); }
export function swapArm() { const d = D(), own = Object.values(PARTS).filter(p => p.slot === 'arm' && d.own[p.id]).map(p => p.id), n = own[(own.indexOf(d.look.arm) + 1) % own.length]; if (n === d.look.arm) return; d.look.arm = n; touch(); dress(G.hero, true); play('clank'); word(PARTS[n].name + '!', G.hero.x, G.hero.y + 2.6, G.hero.z, { col: '#ffd93b', size: 1.5, plain: true }); tell('wear', n); }

export function hurt(n = 1, fx, fz) {
  const h = G.hero; if (h.inv > 0 || h.apart > 0 || h.fly || G.mode !== 'play' || G.cut) return; if (h.ride) { G.shake = .3; return; } h.hp -= n; h.inv = 1.6; play('hurt'); G.shake = .35; burst(h.x, h.y + 1, h.z, 6, ['#ffd93b', '#ccd6ea', D().look.a]); const a = Math.atan2(h.x - fx, h.z - fz); h.vx = Math.sin(a) * 9; h.vz = Math.cos(a) * 9; h.vy = 5; h.ground = false; G.ui.hearts?.(); if (h.hp <= 0) { if (h.carry) letGo(h); fallApart(h); }
}
// Nobody loses here: the robot falls to bits, then puts itself back together.
function fallApart(h) {
  h.apart = 2.4; play('apart'); word('CLATTER!', h.x, h.y + 2.4, h.z, { col: '#ff9a2e', size: 2.2 }); h.bits = []; const b = h.bot; for (const p of [b.head, b.body, b.armL, b.armR, ...b.feet, b.roll, b.skirt].filter(Boolean)) { const w = p.getWorldPosition(new T.Vector3()); h.bits.push({ p, from: p.position.clone(), rot: p.rotation.clone(), par: p.parent, x: w.x, y: w.y, z: w.z, vx: rnd(-4, 4), vy: rnd(4, 9), vz: rnd(-4, 4), r: rnd(-8, 8) }); G.scene.attach(p); }
}
function stepApart(h, dt) {
  h.apart -= dt; for (const b of h.bits) { if (h.apart > .55) { b.vy -= 24 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const f = floor(b.x, b.z, b.y + .5).h + .2; if (b.y < f) { b.y = f; b.vy *= -.4; b.vx *= .6; b.vz *= .6; b.r *= .5; } b.p.rotation.x += b.r * dt; } else { const k = ease(12, dt); b.x = lerp(b.x, h.x, k); b.y = lerp(b.y, h.y + 1, k); b.z = lerp(b.z, h.z, k); } b.p.position.set(b.x, b.y, b.z); }
  if (h.apart <= 0) { h.apart = 0; h.bits.forEach(b => b.p.removeFromParent()); h.bits = null; if (h.safe && !inHeart(h.x)) { h.x = h.safe.x; h.z = h.safe.z; h.y = h.safe.y; } h.hp = h.max; h.inv = 3; h.vx = h.vz = h.vy = 0; dress(h, true); play('fixed'); word('GOOD AS NEW!', h.x, h.y + 2.6, h.z, { col: '#7ed957', size: 2.4 }); }
}
export function backToSafe(h) { play('blorp'); puff(h.x, h.y + .5, h.z, 8, { s: .4 }); const s = h.safe || { x: h.x, y: h.y, z: h.z }; h.x = s.x; h.z = s.z; h.y = s.y + 3; h.vx = h.vz = h.vy = 0; h.inv = 1; word('BLORP!', h.x, h.y + 1, h.z, { col: '#b45cf0' }); }

// ------------------------------------------------------------------ carrying things
export function pickUp(o) { const h = G.hero; if (h.carry) return; h.carry = o; o.held = true; if (o.col) o.col.on = false; play('good'); h.bot.sq = .2; }
export function letGo(h = G.hero, home) { const o = h.carry; if (!o) return; h.carry = null; o.held = false; if (home && o.home) Object.assign(o, o.home); else { o.x = h.x + Math.sin(h.face) * 1.2; o.z = h.z + Math.cos(h.face) * 1.2; o.y = Math.max(floor(o.x, o.z, h.y + 1).h, height(o.x, o.z)); if (o.home && o.y < wet(o.x, o.z) + .1) Object.assign(o, o.home); } o.lost = G.t; play('flop'); }

// ------------------------------------------------------------------ the arm button
const fists = [], bubbles = []; let fistGeo, bubGeo, bubMat;
const front = (h, r, wide, x, z, rr = 0) => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); return d - rr < r && (d < rr + .6 || Math.abs(wrap(Math.atan2(dx, dz) - h.face)) < wide); };
function reachHit(h, r, wide, dmg, breaks, { knock = 1, up = 2.6 } = {}) {
  let any = false; for (const f of G.foes) if (f.on && !f.awake && Math.abs(f.y - h.y) < up + (f.big || 0) && front(h, r, wide, f.x, f.z, f.r)) { hitFoe(f, dmg, h.x, h.z, knock); any = true; }
  for (const s of G.smash) if (s.on && Math.abs(s.x - h.x) < 7 && Math.abs(s.z - h.z) < 7 && Math.abs(s.y - h.y) < (s.h > 2 ? 4 : 2) && front(h, r, wide, s.x, s.z, s.r)) { hitSmash(s, dmg, breaks); any = true; }
  for (const t of G.targets || []) if (t.on && Math.hypot(t.x - h.x, t.z - h.z) < r + t.r && Math.abs(t.y - h.y) < 3) { t.hit(dmg); any = true; } for (const p of G.folk) if (!p.hide && front(h, r, wide, p.x, p.z, .4) && Math.abs(p.y - h.y) < 2) { p.boop = .5; play('clank', 0, .1); any = true; } return any;
}
export function act(h, down) { // called when the button goes down, and every frame it is held
  const A = h.bot.A, first = down === 'first'; if (h.apart || h.carry && !first) return; if (h.carry && first) { letGo(h); return; } const now = G.t;
  if (A.use === 'punch' || A.use === 'slam') {
    if (now < (h.next || 0)) { if (first) h.queue = now + .25; return; } if (!first && !(h.queue > now)) return; h.queue = 0; const slam = A.use === 'slam', third = !slam && now - (h.lastHit || 0) < .8 && (h.combo = (h.combo + 1) % 3) === 2; if (now - (h.lastHit || 0) >= .8) h.combo = 0; h.lastHit = now; h.next = now + (slam ? .75 : .27); swing(h.bot, slam ? 'slam' : 'punch', slam ? .7 : .28); play('swing'); aim(h, 4); const k = slam ? 1 : 3.5; h.vx += Math.sin(h.face) * k; h.vz += Math.cos(h.face) * k;
    G.after(slam ? .4 : .08, () => { if (slam) { const x = h.x + Math.sin(h.face) * 1.6, z = h.z + Math.cos(h.face) * 1.6; ring(x, h.y, z, 5); reachHit(h, 5, 3.2, 3, 2, { knock: 1.8 }); play('stomp'); G.shake = .45; word('WHAM!', x, h.y + 2, z, { col: '#ff4b3e', size: 2.4 }); } else if (reachHit(h, 2.1, 1.2, third ? 2 : 1, 1, { knock: third ? 1.8 : 1 })) { G.stop = third ? .08 : .045; play('bonk', 0, .03); if (third || Math.random() < .3) word(pick(['BONK!', 'CLONK!', 'POW!', 'DING!']), h.x + Math.sin(h.face) * 1.6, h.y + 2, h.z + Math.cos(h.face) * 1.6, { col: pick(['#ff4b3e', '#ff9a2e', '#38a7ff']), size: third ? 1.9 : 1.2 }); } });
  } else if (A.use === 'fist') { if (!first || h.fistOut) return; aim(h, 20); swing(h.bot, 'fist', .5); play('fist'); fistGeo ||= new Kit().ball(.3, '#ff4b3e', 0, 0, 0).ball(.13, '#ff4b3e', .2, .05, .05).cyl(.17, .2, .2, '#ccd6ea', 0, 0, -.3, { rx: 1.57 }).geo(); const m = inked(fistGeo, { mat: MAT.bot }); G.scene.add(m); h.fistOut = true; h.bot.armR.tool.visible = false; fists.push({ m, x: h.x, y: h.y + 1.1, z: h.z, a: h.face, t: 0, vy: h.aimY || 0, hits: new Set() }); }
  else if (A.use === 'bubble') { if (now < (h.next || 0)) return; h.next = now + .38; aim(h, 16); swing(h.bot, 'bubble', .3); play('bubble'); bubGeo ||= new Kit().ball(1, '#c9f8ff', 0, 0, 0, { n: 16, m: 12 }).geo(); bubMat ||= toon({ shine: 1, rim: 1, transparent: true, opacity: .45, depthWrite: false }); const m = inked(bubGeo, { mat: bubMat, line: MAT.thin, cast: false }); m.scale.setScalar(.2); G.scene.add(m); bubbles.push({ m, x: h.x + Math.sin(h.face), y: h.y + 1, z: h.z + Math.cos(h.face), vx: Math.sin(h.face) * 11 + h.vx * .5, vz: Math.cos(h.face) * 11 + h.vz * .5, t: 0, s: .2 }); if (bubbles.length > 9) pop(bubbles.shift()); }
  else if (A.use === 'drill') { h.hold = .1; if (now > (h.next || 0)) { h.next = now + .16; play('drill'); aim(h, 3); if (reachHit(h, 2, .9, 1, 2, { knock: .3 })) { spark(h.x + Math.sin(h.face) * 1.6, h.y + 1, h.z + Math.cos(h.face) * 1.6, 5, ['#ffd93b', '#fff', '#ff9a2e'], { up: 4, g: 9 }); G.shake = Math.max(G.shake, .1); } } if (h.ground) { h.vx = lerp(h.vx, Math.sin(h.face) * 11, .12); h.vz = lerp(h.vz, Math.cos(h.face) * 11, .12); } }
  else if (A.use === 'magnet') { h.hold = .1; play('magnet', 0, .15); h.pulling ||= []; const tx = h.x + Math.sin(h.face) * 2, tz = h.z + Math.cos(h.face) * 2; for (const f of G.foes) if (f.on && !f.awake && !f.boss && f.r < 1.2 && Math.abs(f.y - h.y) < 5 && front(h, 12, .75, f.x, f.z, f.r)) { f.grab = .2; f.x = lerp(f.x, tx, .09); f.z = lerp(f.z, tz, .09); f.y = lerp(f.y, h.y + .8, .09); if (!h.pulling.includes(f)) h.pulling.push(f); } if (Math.random() < .5) { const r = rnd(2, 9); spark(h.x + Math.sin(h.face + rnd(-.3, .3)) * r, h.y + 1 + rnd(-.5, .5), h.z + Math.cos(h.face) * r, 1, ['#ff4b3e', '#8dffef'], { sp: .5, up: 0, life: .3 }); } }
}
export function actUp(h) { if (h.pulling?.length) { for (const f of h.pulling) if (f.on && !f.awake && Math.hypot(f.x - h.x, f.z - h.z) < 5) { f.grab = 0; f.flung = .8; hitFoe(f, 2, h.x, h.z, 3); } play('dash'); word('FLING!', h.x, h.y + 2.2, h.z, { col: '#38a7ff' }); } h.pulling = null; }
function aim(h, r) { const f = nearFoe(h.x, h.z, r, h.face, h.y); let t = f; if (!t) for (const q of G.targets || []) if (q.on && Math.hypot(q.x - h.x, q.z - h.z) < r && Math.abs(wrap(Math.atan2(q.x - h.x, q.z - h.z) - h.face)) < .7) t = q; h.aimY = 0; if (t) { h.face = Math.atan2(t.x - h.x, t.z - h.z); const d = Math.hypot(t.x - h.x, t.z - h.z); h.aimY = clamp((t.y + (t.tall || .8) * .6 - h.y - 1.1) / Math.max(1, d), -1.2, 1.2); } }
export function ring(x, y, z, r) { const m = new T.Mesh(new T.RingGeometry(.82, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: T.DoubleSide, depthWrite: false })); m.position.set(x, y + .15, z); G.scene.add(m); let t = 0; G.tick.push(dt => { t += dt; m.scale.setScalar(.5 + r * Math.min(1, t * 3.4)); m.material.opacity = 1 - t * 3; if (t > .33) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); return true; } }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; puff(x + Math.cos(a) * r * .5, y + .2, z + Math.sin(a) * r * .5, 1, { s: .35 }); } }
function pop(b) { b.m.removeFromParent(); play('pop'); spark(b.x, b.y, b.z, 8, ['#ffffff', '#8ff2ff'], { sp: 3 }); if (b.foe) { b.foe.grab = 0; hitFoe(b.foe, 2, b.x, b.z, .4); } }
function stepShots(h, dt) {
  for (let i = fists.length - 1; i >= 0; i--) { const f = fists[i]; f.t += dt; const out = f.t < .5 && !f.back; if (out) { f.x += Math.sin(f.a) * 34 * dt; f.z += Math.cos(f.a) * 34 * dt; f.y += f.vy * 34 * dt; } else { const dx = h.x - f.x, dy = h.y + 1 - f.y, dz = h.z - f.z, d = Math.hypot(dx, dy, dz), k = Math.min(1, 42 * dt / d); f.x += dx * k; f.y += dy * k; f.z += dz * k; if (d < 1 || f.t > 3) { f.m.removeFromParent(); fists.splice(i, 1); h.fistOut = false; if (h.bot.armR.tool) h.bot.armR.tool.visible = true; h.bot.sq = .12; continue; } }
    if (out) { if (Math.random() < .6) puff(f.x, f.y, f.z, 1, { s: .14, up: .2, sp: .3 }); const bump = o => { f.back = true; play('bonk'); word('POW!', o.x, f.y + 1, o.z, { size: 1.7 }); G.stop = .05; }; for (const q of G.foes) if (q.on && !q.awake && !f.hits.has(q) && Math.hypot(q.x - f.x, q.z - f.z) < q.r + .5 && f.y > q.y - .6 && f.y < q.y + (q.tall || 1.4) + .5) { f.hits.add(q); hitFoe(q, 2, h.x, h.z, 1.5); bump(q); break; } for (const s of G.smash) if (s.on && Math.hypot(s.x - f.x, s.z - f.z) < s.r + .4 && f.y > s.y - .3 && f.y < s.y + s.h + .4) { hitSmash(s, 2, 1); bump(s); break; } for (const t of G.targets || []) if (t.on && Math.hypot(t.x - f.x, t.y + (t.tall || 0) * .5 - f.y, t.z - f.z) < t.r + .6) { t.hit(2); bump(t); break; } if (height(f.x, f.z) > f.y) f.back = true; }
    f.m.position.set(f.x, f.y, f.z); f.m.rotation.set(0, f.a, f.t * 14);
  }
  for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t += dt; const k = Math.exp(-2.4 * dt); b.vx *= k; b.vz *= k; b.x += b.vx * dt; b.z += b.vz * dt; b.s = lerp(b.s, b.foe ? b.foe.r + .75 : .85, ease(5, dt)); b.y += (b.foe ? 1.1 : Math.sin(G.t * 2 + i) * .15) * dt; if (b.foe) { b.foe.grab = .2; b.foe.x = b.x; b.foe.z = b.z; b.foe.y = b.y - .5; }
    else for (const q of G.foes) if (q.on && !q.awake && !q.grab && !q.boss && q.r < 1.2 && b.t > .05 && Math.hypot(q.x - b.x, q.y + .6 - b.y, q.z - b.z) < q.r + .8) { b.foe = q; b.t = 0; b.vx = b.vz = 0; b.y = q.y + .7; play('pop'); word('GOTCHA!', b.x, b.y + 1.6, b.z, { col: '#22b8a7' }); break; }
    if (h.vy < 0 && !h.ride && Math.hypot(h.x - b.x, h.z - b.z) < b.s + .4 && h.y > b.y - .3 && h.y < b.y + b.s + .5 && b.t > .25) { h.vy = 14.5; h.ground = false; h.used = 0; play('boing'); h.bot.sq = -.25; pop(b); bubbles.splice(i, 1); continue; }
    if (b.t > (b.foe ? 2.2 : 6)) { pop(b); bubbles.splice(i, 1); continue; } b.m.position.set(b.x, b.y, b.z); const w = Math.sin(G.t * 7 + i) * .05; b.m.scale.set(b.s * (1 + w), b.s * (1 - w), b.s * (1 + w)); }
}

// ------------------------------------------------------------------ jumping
export function jump(h) {
  if (h.apart || h.fly) return; const L = h.bot.L; if (h.ground || h.coy > 0 || h.swim) { h.vy = h.carry ? Math.min(L.jump, 11) : L.jump; h.ground = false; h.coy = 0; h.swim = false; h.cut = L.jump > 12; h.used = 0; play(L.jump > 12 ? 'boing' : 'jump'); h.bot.sq = -.22; puff(h.x, h.y + .1, h.z, 4); return; }
  if (h.wall) { h.vy = 9; return; } if (h.bot.K.air === 'dash' && !h.used && !h.carry) { h.used = 1; h.dashT = .34; h.vy = 3.5; play('dash'); word('ZOOM!', h.x, h.y + 2, h.z, { col: '#38a7ff', size: 1.3 }); h.bot.sq = .2; }
}
// i: {x, z: where to go, jump: held}
export function stepHero(h, dt, i) {
  stepShots(h, dt); h.inv = Math.max(0, h.inv - dt); h.hold = Math.max(0, (h.hold || 0) - dt); if (h.apart > 0) return stepApart(h, dt);
  if (h.fly) return stepFly(h, dt); if (h.ride) { place(h, dt, 0); return; }
  const b = h.bot, L = b.L, water = wet(h.x, h.z), mag = Math.min(1, Math.hypot(i.x, i.z)), top = L.speed * (h.carry ? .72 : 1) * (h.slowT > 0 ? .5 : 1) * (h.swim && !L.float ? .55 : 1); h.slowT = Math.max(0, (h.slowT || 0) - dt);
  // speed
  const g = slope(h.x, h.z), on = floor(h.x, h.z, h.y, .5), solidOn = on.on, k = ease(h.ground ? (mag > .1 ? L.accel : L.accel * 1.15) : L.accel * .62, dt); h.vx = lerp(h.vx, i.x * top, k); h.vz = lerp(h.vz, i.z * top, k);
  const onLand = h.ground && !solidOn && !inHeart(h.x), steep = g.g > .95; h.climb = L.climb && steep && onLand;
  if (h.dashT > 0) { h.dashT -= dt; const d = 29; h.vx = Math.sin(h.face) * d; h.vz = Math.cos(h.face) * d; h.vy = Math.max(h.vy, .5); puff(h.x, h.y + .8, h.z, 1, { s: .25 }); reachRam(h); }
  // slopes: too steep means you slide, unless you have spider legs
  if (onLand && steep && !L.climb) { const nx = -g.dx / g.g, nz = -g.dz / g.g, up = h.vx * -nx + h.vz * -nz; if (up > 0) { h.vx += nx * up; h.vz += nz * up; } const s = Math.min(9, g.g * 5); h.vx += nx * s * dt * 9; h.vz += nz * s * dt * 9; if (Math.random() < dt * 14) puff(h.x, h.y, h.z, 1); }
  let mx = h.vx, mz = h.vz; if (h.climb) { const f = 1 / Math.sqrt(1 + g.g * g.g * .6); mx *= f; mz *= f; }
  const px = h.x, pz = h.z, was = h.y; h.x += mx * dt; h.z += mz * dt; h.wx = h.wz = 0; const hit = shove(h, .42, b.high * .9, .5); h.x = clamp(h.x, -HALF + 6, inHeart(h.x) ? 480 : HALF - 6); h.z = clamp(h.z, -HALF + 6, HALF - 6); if (!inHeart(h.x)) h.x = Math.min(h.x, HALF - 6);
  // a cliff in the way of someone who can't climb
  const hh = height(h.x, h.z); if (!L.climb && hh > h.y + .55 && !h.fly && slope(h.x, h.z).g > .95 && !(h.ground && steep)) { if (hh > h.y + 1.1 * Math.hypot(mx, mz) * dt + .3) { h.x = px; h.z = pz; h.vx *= .2; h.vz *= .2; } }
  // pushing at a steep river bank: haul yourself out
  const got = mag > .3 ? ((h.x - px) * i.x + (h.z - pz) * i.z) / mag / dt : 9; h.bankT = got < 2 && !L.climb && !inHeart(h.x) && h.y < water + 2 && !h.carry ? (h.bankT || 0) + dt : Math.max(0, (h.bankT || 0) - dt * 2);
  if (h.bankT > .3) { const nx = i.x / mag, nz = i.z / mag; for (let d = 1.5; d < 13; d += .5) { const x = h.x + nx * d, z = h.z + nz * d, y = height(x, z); if (y > water + .4 && y < h.y + 13 && slope(x, z).g < .85 && !roof(x, z, h.y, 14)) { h.bankT = 0; h.fly = { s: { x: h.x, y: h.y, z: h.z }, to: { x, z, y: y + .1 }, t: 0, len: .45 + d * .035, top: 1.6, soft: true }; h.vx = h.vz = h.vy = 0; h.ground = h.swim = false; play('jump'); word('HUP!', h.x, h.y + 2, h.z, { col: '#38a7ff', size: 1.4 }); return; } } h.bankT = 0; }
  // moving floors carry you along
  if (h.on?.moves && h.ground) { h.x += h.on.dx || 0; h.z += h.on.dz || 0; h.y += h.on.dy || 0; }
  h.wall = L.climb && hit && mag > .2 && (i.x * -h.wx + i.z * -h.wz) > .3; if (h.wall) { h.vy = 6; h.ground = false; }
  const fl = floor(h.x, h.z, Math.max(h.y, was), h.ground ? .55 : .25); let f = fl.h; const goo = inHeart(h.x);
  if (f < water - .35 && L.float && !goo) { f = water + .05; } else if (f < water - .35 && L.float && goo) f = water + .15;
  h.swim = false; if (!L.float && f < water - .55 && h.y <= water - .3 && h.vy <= 0) { if (goo) return backToSafe(h); if (!h.wasSwim) { play('splash'); puff(h.x, water, h.z, 9, { s: .35 }); } h.swim = true; f = water - .45; } h.wasSwim = h.swim;
  // in the air
  h.glide = h.jetting = false; if (!h.ground) {
    h.vy -= GRAV * dt * (h.vy > 0 && h.cut && !i.jump ? 1.9 : 1); const K = b.K; if (i.jump && h.air > .22 && !h.carry) { if (K.air === 'glide' && h.vy < 1) { h.glide = true; h.vy = Math.max(h.vy, -2.2); const s = 13; h.vx = lerp(h.vx, Math.sin(h.face) * s * Math.max(.6, mag), ease(1.6, dt)); h.vz = lerp(h.vz, Math.cos(h.face) * s * Math.max(.6, mag), ease(1.6, dt)); play('wind', 0, .4); } if (K.air === 'jet' && h.fuel > 0 && h.vy < 7) { h.jetting = true; h.fuel -= dt * .55; h.vy = Math.min(8, h.vy + 52 * dt); play('jet', 0, .09); puff(h.x - Math.sin(h.face) * .4, h.y + .6, h.z - Math.cos(h.face) * .4, 1, { s: .22, up: -2, sp: .5 }); spark(h.x, h.y + .5, h.z, 1, ['#ffd93b', '#ff9a2e'], { up: -4, sp: 1 }); } }
    if (L.float) h.vy = Math.max(h.vy, -9);
  }
  h.wind = null; for (const d of G.drafts) if (d.on && h.y >= d.y0 - 1 && h.y < d.y1 && Math.hypot(h.x - d.x, h.z - d.z) < d.r) { h.wind = d; const v = h.glide ? d.v * 1.25 : d.v; h.vy = lerp(h.vy, v * clamp((d.y1 - h.y) / 3 + .1, -.2, 1), ease(5, dt)); h.ground = false; h.used = 0; play('wind', 0, .4); }
  h.y += (h.ground ? 0 : h.vy) * dt; const rf = roof(h.x, h.z, was, b.high); if (rf && h.vy > 0 && h.y + b.high > rf) { h.y = Math.max(was, rf - b.high); h.vy = 0; }
  if (!h.ground && h.vy <= 0 && h.y <= f + .02 && !h.wall) { const v = h.vy; h.y = f; h.ground = true; h.vy = 0; h.on = fl.on; land(h, v); } else if (h.ground) { if (f < h.y - .55 && !(onLand && g.g < 2)) { h.ground = false; h.vy = Math.min(0, -1); h.coy = .14; } else h.y = lerp(h.y, f, ease(26, dt)); h.on = fl.on; } else if (!h.ground && h.y < f - .02 && h.vy <= 0) { h.y = f; h.ground = true; h.on = fl.on; }
  for (const p of G.pads) if (Math.hypot(h.x - p.x, h.z - p.z) < 1.35 && h.y <= p.y + 1.25 && h.y > p.y - .2 && h.vy <= .5) { h.vy = p.v; h.ground = false; h.used = 0; h.y = p.y + 1.1; h.cut = false; play('boing'); h.bot.sq = -.4; word('BOING!', p.x, p.y + 2.4, p.z, { col: '#ff7ac0', size: 1.4 }); p.sq = .5; }
  if (h.ground) { h.air = 0; h.fuel = Math.min(1, h.fuel + dt * 2); h.used = 0; } else { h.air += dt; h.coy -= dt; }
  // a safe spot to come back to
  h.safeT -= dt; if (h.ground && !h.swim && h.safeT < 0 && !h.on?.moves && !(h.climb) && f > water + .05) { h.safe = { x: h.x, y: h.y, z: h.z }; h.safeT = .5; }
  // facing, footsteps
  const v = Math.hypot(h.vx, h.vz), old = h.face; if (mag > .12 && !(h.dashT > 0) && !(h.hold > 0 && b.A.use !== 'drill')) h.face = turnTo(h.face, Math.atan2(i.x, i.z), ease(h.ground ? 13 : 7, dt)); h.turn = lerp(h.turn || 0, wrap(h.face - old) / dt * .3, ease(8, dt)); h.sinceMove = mag > .12 || !h.ground || h.hold ? 0 : h.sinceMove + dt;
  if (h.ground && v > 1.5) { h.stepT -= dt * v; if (h.stepT < 0) { h.stepT = L.gait === 'wheel' ? 5 : 3; if (L.gait === 'wheel' || h.swim) puff(h.x - Math.sin(h.face) * .4, h.y + .1, h.z - Math.cos(h.face) * .4, 1, { s: .2 }); else if (L.gait !== 'hover') { play('step', L.gait === 'spider' ? 2 : 1); if (v > 6) puff(h.x, h.y + .05, h.z, 1, { s: .13 }); } } }
  if ((b.H.ram || L.gait === 'wheel') && v > (b.H.ram ? 6 : 13)) reachRam(h, b.H.ram ? 2 : 1);
  if (b.H.toast && h.hp < h.max) { h.toastT -= dt; if (h.toastT < 0) { h.toastT = 8; h.hp++; play('heart'); word('TOAST!', h.x, h.y + 2.8, h.z, { col: '#e8a857' }); burst(h.x, h.y + b.high, h.z, 2, ['#e8a857'], { up: 9, sp: 1, s: .4 }); G.ui.hearts?.(); } }
  place(h, dt, v, mag);
}
function reachRam(h, dmg = 1) { for (const f of G.foes) if (f.on && !f.awake && !f.rammed && Math.hypot(f.x - h.x, f.z - h.z) < f.r + .9 && Math.abs(f.y - h.y) < 2) { f.rammed = .5; hitFoe(f, dmg, h.x, h.z, 2); word('BAM!', f.x, f.y + 1.8, f.z); h.inv = Math.max(h.inv, .3); } for (const s of G.smash) if (s.on && !s.tough && Math.hypot(s.x - h.x, s.z - h.z) < s.r + .9 && Math.abs(s.y - h.y) < 1.5) hitSmash(s, 3, 1); }
function land(h, v) { const hard = clamp(-v / 22); h.bot.sq = .12 + hard * .35; if (v < -5) { play('land', 0, .1); puff(h.x, h.y + .1, h.z, 3 + Math.round(hard * 7), { sp: 3 }); } if (v < -19) { G.shake = Math.max(G.shake, .2); reachHit(h, 2.6, 3.2, 1, 1, { knock: 1 }); }
  for (const f of G.foes) if (f.on && !f.awake && Math.hypot(f.x - h.x, f.z - h.z) < f.r + .45 && Math.abs(f.y - h.y) < 1.6 && v < -3) { hitFoe(f, 1, h.x, h.z, .5); h.vy = 9; h.ground = false; word('BOP!', f.x, f.y + 1.6, f.z); } }
function place(h, dt, v = 0, mag = 0) {
  const b = h.bot, g = b.g; if (h.ride) { moveBot(b, dt, { speed: 0, wave: h.sinceMove > 6 }); return; } g.position.set(h.x, h.y, h.z); g.rotation.y = h.face; g.visible = h.inv <= 0 || h.inv > 2.5 || Math.sin(h.inv * 34) > -.3 || !!h.fly;
  if (h.climb) { const s = slope(h.x, h.z), n = new T.Vector3(-s.dx, 1, -s.dz).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n); g.quaternion.premultiply(q); }
  const bored = h.sinceMove > 9; moveBot(b, dt, { speed: Math.max(v / b.L.speed, 0) * (mag > .1 || v > 2 ? 1 : .0), air: !h.ground && !h.swim && !h.wall, turn: h.turn, glide: h.glide, carry: !!h.carry, hold: h.hold > 0 && !h.carry, dance: bored && !h.carry, lean: h.glide ? 1.1 : h.dashT > 0 ? .8 : h.fly ? 1.4 : undefined });
  h.ring.visible = h.swim; if (h.swim) { const bob = Math.sin(G.t * 3) * .06; g.position.y += bob; h.ring.position.set(h.x, h.y + .45 + bob, h.z); h.ring.rotation.y = h.face; }
  const f = floor(h.x, h.z, h.y + .2, .3).h; h.blob.position.set(h.x, Math.max(f, wet(h.x, h.z) - .1) + .06, h.z); h.blob.scale.setScalar(clamp(1.3 - (h.y - f) * .05, .5, 1.3)); h.blob.visible = h.y - f > .15 || G.lite; h.lampL.position.set(h.x + Math.sin(h.face) * 2, h.y + 2.4, h.z + Math.cos(h.face) * 2);
  if (h.carry) { const o = h.carry; o.x = h.x; o.z = h.z; o.y = h.y + b.high + .1 + (o.lift || 0); }
}
// ------------------------------------------------------------------ shot out of a cannon
export function launch(h, to, done) { const s = { x: h.x, y: h.y + 2.6, z: h.z }, d = Math.hypot(to.x - s.x, to.z - s.z); h.fly = { s, to, t: 0, len: clamp(d / 62, 1.6, 4.2), top: 22 + d * .16, done }; h.face = Math.atan2(to.x - s.x, to.z - s.z); play('cannon'); G.shake = .5; word('KA-BOOM!', h.x, h.y + 4, h.z, { size: 3 }); puff(h.x, h.y + 3, h.z, 14, { s: .7, sp: 6 }); h.vx = h.vz = h.vy = 0; h.ground = false; }
function stepFly(h, dt) { const f = h.fly; f.t += dt; const u = Math.min(1, f.t / f.len); h.x = lerp(f.s.x, f.to.x, u); h.z = lerp(f.s.z, f.to.z, u); h.y = lerp(f.s.y, f.to.y, u) + Math.sin(u * Math.PI) * f.top; if (Math.random() < .7) puff(h.x, h.y + .8, h.z, 1, { s: .35, sp: .5 }); place(h, dt, 0); h.bot.g.rotation.x = -Math.cos(u * Math.PI) * .9; if (u >= 1) { h.bot.g.rotation.x = 0; h.fly = null; if (f.soft) { h.vy = 0; h.air = 0; f.done?.(); return; } h.vy = 6; h.ground = false; h.air = 0; h.inv = 1; G.shake = .4; play('boing'); puff(h.x, h.y, h.z, 12, { s: .5, sp: 5 }); f.done?.(); } }
