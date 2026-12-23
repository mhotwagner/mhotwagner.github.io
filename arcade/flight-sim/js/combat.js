// Zappers, Grumblebots, blimps and the big boss. Every target is { pos, vel, r, hp, hurt(damage, point), dead }.
import * as T from 'three';
import { V, G, Kit, loft, slab, toy, metal, clamp, lerp, damp, wrap, rand, pick, TAU } from './util.js';
import { sfx } from './sound.js';
import { height, normal } from './land.js';

const POW = ['POW!', 'BONK!', 'KLONK!', 'SPLAT!', 'BOOF!', 'ZONK!', 'KABOING!'], PAINT = ['#35d0ff', '#ff5fa2', '#a8ff3c', '#ffd23c', '#ff7a2e', '#a45bff'];
const ballG = new T.IcosahedronGeometry(1, 2), dogG = new Kit().add(loft([[-1, .28, .26], [-.9, .42, .36], [.9, .42, .36], [1, .28, .26]], 10), '#e9b064').add(loft([[-1.35, .1, .1], [-1.2, .22, .22], [1.1, .22, .22], [1.25, .1, .1]], 8), '#d6452c', { p: [0, .24, 0] }).geo();
const paintM = PAINT.map(c => new T.MeshStandardMaterial({ color: c, roughness: .25, emissive: c, emissiveIntensity: .35 })), bubM = new T.MeshStandardMaterial({ color: '#c9f6ff', transparent: true, opacity: .42, roughness: .02, metalness: .1, envMapIntensity: 2.5 }), pieM = new T.MeshStandardMaterial({ color: '#6a4326', roughness: .5, emissive: '#ff5a1f', emissiveIntensity: .35 });
export const ZAPS = { splat: { every: .13, dmg: 1, v: 270, r: .8 }, triple: { every: .16, dmg: .8, v: 270, r: .8 }, hotdog: { every: .34, dmg: 3, v: 190, r: 1.6, home: 5 }, bubble: { every: .5, dmg: 4, v: 130, r: 4.2, home: 1.2 } };

export class Combat {
  constructor(g) { this.g = g; this.shots = []; this.foes = []; this.targets = []; this.pies = []; this.cool = 0; this.lock = null; this.n = 0; }
  // the best thing to aim at: in front, close to the nose
  aim() {
    const p = this.g.p, f = this.g.aimDir; let best = null, bs = 1e9; const d = V();
    for (const t of this.targets) { if (t.dead || t.hidden) continue; d.copy(t.pos).sub(p.pos); const L = d.length(); if (L > (t.far || 380)) continue; const a = f.angleTo(d) - Math.min(.3, t.r / L); if (a > .34) continue; const s = Math.max(0, a) * 420 + L * .35 + (t.low ? 150 : 0); if (s < bs) { bs = s; best = t; } }
    this.lock = best; return best;
  }
  fire(dt, on, type) {
    this.cool -= dt; const p = this.g.p, z = ZAPS[type]; const t = this.aim(); if (!on || this.cool > 0 || p.mode !== 'fly') return; this.cool = z.every; this.n++;
    const from = p.pos.clone().addScaledVector(this.g.aimDir, 5).add(V(0, -.8, 0)); let dir = this.g.aimDir.clone();
    if (t) { const L = from.distanceTo(t.pos); dir = t.pos.clone().addScaledVector(t.vel || V(), L / (z.v + p.speed)).sub(from).normalize(); }
    const angles = type === 'triple' ? [-.07, 0, .07] : [0]; angles.forEach((a, i) => { const v = dir.clone().applyAxisAngle(V(0, 1, 0), a).multiplyScalar(z.v + p.speed), ci = (this.n + i * 2) % 6; const m = new T.Mesh(type === 'hotdog' ? dogG : ballG, type === 'hotdog' ? toy : type === 'bubble' ? bubM : paintM[ci]); m.scale.setScalar(type === 'hotdog' ? 1.5 : z.r); m.position.copy(from); if (type === 'hotdog') m.lookAt(from.clone().sub(v)); this.g.scene.add(m); this.shots.push({ m, p: m.position, v, t: 0, z, type, to: i === (angles.length >> 1) ? t : null, c: PAINT[ci] }); });
    sfx[type === 'triple' ? 'splat' : type]();
  }
  pie(from, speed = 74, spread = 0) { const p = this.g.p, L = from.distanceTo(p.pos), to = p.pos.clone().addScaledVector(p.vel, L / (speed + p.speed) * .85).add(V(rand(-spread, spread), rand(-spread, spread), rand(-spread, spread))); const m = new T.Mesh(ballG, pieM); m.scale.setScalar(2); m.position.copy(from); this.g.scene.add(m); this.pies.push({ m, v: to.sub(from).setLength(speed), t: 0 }); }
  update(dt) {
    const g = this.g, p = g.p;
    this.shots = this.shots.filter(s => {
      s.t += dt; if (s.to && !s.to.dead && s.t > .04) { const want = s.to.pos.clone().addScaledVector(s.to.vel || V(), .1).sub(s.p).normalize().multiplyScalar(s.v.length()); s.v.lerp(want, 1 - Math.exp(-(s.z.home || 2.4) * dt * 3)); }
      const len = s.v.length() * dt, n = Math.max(1, Math.ceil(len / 5)); let gone = s.t > (s.type === 'bubble' ? 3 : 1.7);
      for (let i = 0; i < n && !gone; i++) {
        s.p.addScaledVector(s.v, dt / n);
        for (const t of this.targets) if (!t.dead && !t.hidden && t.pos.distanceTo(s.p) < t.r + s.z.r + .6) { t.hurt(s.z.dmg, s.p.clone(), s.c); g.fx.confettiSmall(s.p, s.c); gone = true; break; }
        if (gone) break; const hit = g.world.hit(s.p); if (hit) { gone = true; if (hit.s.tag !== 'moon') g.splatOn(hit, s); break; }
        const h = height(s.p.x, s.p.z); if (s.p.y < Math.max(h, 0)) { gone = true; if (h > 0) { g.fx.splat(V(s.p.x, h + .1, s.p.z), normal(s.p.x, s.p.z, V()), s.type === 'hotdog' ? '#ffd23c' : s.c, s.z.r * 3); if (Math.random() < .3) sfx.squelch(); } else g.fx.spray(V(s.p.x, .4, s.p.z)); }
      }
      if (s.type === 'hotdog') s.m.lookAt(s.p.clone().sub(s.v)); if (gone) { g.scene.remove(s.m); if (s.type === 'bubble') g.fx.shock(s.p, 6, '#c9f6ff'); } return !gone;
    });
    this.pies = this.pies.filter(s => { s.t += dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += dt * 9; if (Math.random() < dt * 22) g.fx.puffs.add({ p: s.m.position, c: '#8a6a55', s: .9, life: .6, fade: true }); const d = s.m.position.distanceTo(p.pos); let gone = s.t > 5 || s.m.position.y < Math.max(0, height(s.m.position.x, s.m.position.z)); if (d < 4.2 && p.mode === 'fly') { gone = true; if (p.trick) { g.fx.word(s.m.position, 'NOPE!', '#37a5ff', 9); sfx.hit(); g.bolts(3, s.m.position); } else g.hurt('pie'); } if (gone) g.scene.remove(s.m); return !gone; });
    for (const f of this.foes) f.update(dt); this.foes = this.foes.filter(f => !f.dead); this.targets = this.targets.filter(t => !t.dead);
  }
  add(t) { this.targets.push(t); if (t.update) this.foes.push(t); return t; }
  clear() { for (const f of this.foes) { f.dead = true; f.remove(); } this.foes = []; this.targets = this.targets.filter(t => t.keep); for (const s of this.pies) this.g.scene.remove(s.m); this.pies = []; }
}

// ---- Grumblebots ----
const KINDS = { red: ['#e4473a', '#fff3dc'], blue: ['#3f7fe0', '#ffd23c'], green: ['#4aa84e', '#fff3dc'], purple: ['#8a4fd8', '#8df0d0'] }, cache = {};
function botMesh(kind) {
  const k = cache[kind] ||= (() => { const [a, b] = KINDS[kind], dk = '#2b3044', q = new Kit(); q.add(G.ball, a, { s: [3, 2.8, 2.9] }).add(new T.TorusGeometry(3, .32, 8, 26), b, { r: [1.57, 0, 0], p: [0, -.2, 0] }).add(G.ball, dk, { s: [2.3, 1.55, 1], p: [0, .55, -2.25] });
    for (const s of [-1, 1]) { q.add(G.ball, '#fff', { s: [.72, .72, .4], p: [s * .95, .6, -3] }).add(G.ball, '#e01f2f', { s: [.34, .34, .3], p: [s * .8, .5, -3.32] }).add(G.box, '#141826', { s: [1.7, .42, .5], p: [s * .98, 1.35, -3.1], r: [0, 0, s * .42] }).add(G.cyl, dk, { s: [.24, 1.8, .24], p: [s * 3.2, -.6, 0], r: [0, 0, s * .9] }).add(G.ball, b, { s: .8, p: [s * 4, -1.2, -.4] }).add(G.cone6, '#fff', { s: [.3, .8, .3], p: [s * .6, -1.15, -2.85], r: [2.9, 0, 0] }); } q.add(G.box, '#141826', { s: [2.2, .3, .4], p: [0, -.8, -2.85] }).add(G.cyl, dk, { s: [.25, 1.6, .25], p: [0, 3.2, 0] }); return q.geo(); })();
  const r = cache.rot ||= new Kit().add(G.box, '#fff3dc', { s: [7.4, .16, .7] }).add(G.box, '#fff3dc', { s: [.7, .16, 7.4] }).add(G.ball, '#ffd23c', { s: .5 }).geo(), g = new T.Group(), m = new T.Mesh(k, toy), h = new T.Mesh(r, toy); m.castShadow = true; h.position.y = 4; g.add(m, h); g.userData.rot = h; return g;
}
export class Bot {
  constructor(g, at, o = {}) { this.g = g; this.kind = o.kind || pick(Object.keys(KINDS)); this.m = botMesh(this.kind); this.pos = this.m.position; this.pos.copy(at); this.vel = V(); this.r = 4.6; this.hp = this.max = o.hp || 3; this.home = o.home || at.clone(); this.t = rand(9); this.cool = rand(2, 5); this.flash = 0; this.a = rand(TAU); this.o = o; this.wake = o.wake || 330; g.scene.add(this.m); this.m.scale.setScalar(.01); }
  update(dt) {
    const g = this.g, p = g.p, m = this.m; this.t += dt; this.m.scale.setScalar(Math.min(1.25, m.scale.x + dt * 2.5)); this.m.userData.rot.rotation.y += dt * 26; const d = this.pos.distanceTo(p.pos), to = V();
    if (d < this.wake && p.mode === 'fly') { // hang around in front of the player, weaving, so they are always there to chase
      const f = V(-Math.sin(p.yaw), 0, -Math.cos(p.yaw)), s = V(-f.z, 0, f.x); to.copy(p.pos).addScaledVector(f, 85 + 24 * Math.sin(this.t * .6 + this.a)).addScaledVector(s, 46 * Math.sin(this.t * .8 + this.a * 2)); to.y = lerp(to.y, clamp(to.y, 45, Math.max(this.home.y, 60) + 40), .75) + 4 + 13 * Math.sin(this.t * .55 + this.a * 3); // drift back to a sensible height, never lead the chase into the clouds
      this.cool -= dt; if (this.cool < .5 && !this.warn) { this.warn = true; sfx.warn(); } if (this.cool <= 0) { this.cool = rand(4, 7) * (this.o.calm || 1); this.warn = false; if (d > 30) g.combat.pie(this.pos.clone()); }
    } else to.set(this.home.x + Math.cos(this.t * .5 + this.a) * 40, this.home.y + Math.sin(this.t * .9) * 8, this.home.z + Math.sin(this.t * .5 + this.a) * 40);
    to.y = Math.max(to.y, height(to.x, to.z) + 16, 14); const v = to.sub(this.pos), L = v.length(); v.setLength(Math.min(L * 1.4, L > 70 ? 135 : g.st.cruise * 1.05)); this.vel.lerp(v, 1 - Math.exp(-2.1 * dt)); this.pos.addScaledVector(this.vel, dt);
    for (const f of g.combat.foes) if (f !== this && f.r < 9) { const q = this.pos.distanceTo(f.pos); if (q < 13 && q > .1) this.pos.addScaledVector(this.pos.clone().sub(f.pos), dt * 1.6 / q * 4); }
    const face = Math.atan2(-(p.pos.x - this.pos.x), -(p.pos.z - this.pos.z)); m.rotation.y += wrap(face - m.rotation.y) * Math.min(1, dt * 5); m.rotation.z = Math.sin(this.t * 3) * .12 + this.flash * Math.sin(this.t * 60) * .6; m.rotation.x = this.warn ? -.35 : 0; this.flash = Math.max(0, this.flash - dt * 3);
    if (d < this.r + 4.5 && p.mode === 'fly') { if (g.st.ram || p.trick || p.boosting) { this.hurt(9, this.pos.clone()); g.ramKick(); } else { g.hurt('bump'); this.vel.copy(this.pos).sub(p.pos).setLength(70); this.hurt(1.5, this.pos.clone()); } }
  }
  hurt(n, at) { if (this.dead) return; this.hp -= n; this.flash = 1; if (this.hp > 0) { sfx.hit(); return; } this.dead = true; this.remove(); const g = this.g; g.fx.boom(this.pos, 1, [...KINDS[this.kind], '#8b93a5', '#ffd23c']); g.fx.word(this.pos.clone().add(V(0, 6, 0)), pick(POW), pick(['#ffd23c', '#ff5a4a', '#37a5ff', '#ff5fa2'])); sfx.boom(); g.bolts(this.o.bolts || 6, this.pos); g.shake(.35); g.did('bot'); this.o.done?.(); }
  remove() { this.g.scene.remove(this.m); }
}
// ---- balloons to pop ----
const balG = new Kit().add(G.ball, '#fff', { s: [1, 1.18, 1] }).add(G.cone, '#fff', { s: [.2, .3, .2], p: [0, -1.25, 0] }).geo(), boxG = new Kit().add(G.box, '#c98b4a', {}).add(G.box, '#8a5a2b', { s: [1.06, .16, 1.06], p: [0, .3, 0] }).add(G.box, '#8a5a2b', { s: [1.06, .16, 1.06], p: [0, -.3, 0] }).add(G.cyl, '#fff', { s: [.03, 2.2, .03], p: [0, 1.5, 0] }).geo();
export class Balloon {
  constructor(g, at, o = {}) { const c = o.color || pick(['#ff4b4b', '#ffd23c', '#37a5ff', '#4bd964', '#ff8ad0', '#a45bff', '#ff8a2e']); this.g = g; this.c = c; this.o = o; this.r = o.r || 6.5; this.hp = 1; this.vel = V(); this.base = at.clone(); this.m = new T.Group(); const b = new T.Mesh(balG, new T.MeshStandardMaterial({ color: c, roughness: .15, envMapIntensity: 1.3 })); b.scale.setScalar(this.r * .9); b.castShadow = true; const x = new T.Mesh(boxG, toy); x.scale.setScalar(3.4); x.position.y = -this.r * 2; this.m.add(b, x); this.pos = this.m.position; this.pos.copy(at); g.scene.add(this.m); this.t = rand(9); this.keep = o.keep; }
  update(dt) { this.t += dt; this.pos.y = this.base.y + Math.sin(this.t * 1.2) * 3; this.m.rotation.y += dt * .4; this.m.rotation.z = Math.sin(this.t) * .08; if (this.pos.distanceTo(this.g.p.pos) < this.r + 5 && this.g.p.mode === 'fly') this.hurt(1); }
  hurt() { if (this.dead) return; this.dead = true; this.remove(); this.g.fx.confetti(this.pos, [this.c, '#fff', '#ffd23c'], 26, 26); this.g.fx.shock(this.pos, 14, this.c); this.g.fx.word(this.pos.clone().add(V(0, 5, 0)), 'POP!', this.c, 10); sfx.pop(); this.g.bolts(this.o.bolts || 4, this.pos); this.o.done?.(this); }
  remove() { this.g.scene.remove(this.m); }
}
// ---- a fat blimp carrying something ----
export class Blimp {
  constructor(g, at, o = {}) { this.g = g; this.o = o; this.r = 13; this.hp = this.max = o.hp || 14; this.vel = V(); this.base = at.clone(); this.t = rand(9); this.flash = 0; const k = new Kit().add(loft([[-19, 2, 2], [-15, 7.5, 7.5], [-6, 11, 11], [5, 10.5, 10.5], [15, 5, 5], [20, 1.5, 1.5]], 20), (x, y, z) => Math.floor((Math.atan2(y, x) / TAU + 1) * 12) % 2 ? '#7a5ad0' : '#f0e6ff').add(G.box, '#3a3250', { s: [5, 4.5, 12], p: [0, -12.5, 0] }).add(slab([[0, -4], [7, 2], [7, 6], [0, 4]], .8), '#ff5a4a', { p: [0, 0, 15] }).add(slab([[0, -4], [7, 2], [7, 6], [0, 4]], .8), '#ff5a4a', { p: [0, 0, 15], s: [-1, 1, 1] }).add(slab([[0, -4], [7, 2], [7, 6], [0, 4]], .8), '#ff5a4a', { p: [0, 0, 15], r: [0, 0, 1.57] }); for (const s of [-1, 1]) k.add(G.ball, '#fff', { s: [2.4, 2.6, 1.2], p: [s * 3.4, 2, -15.6] }).add(G.ball, '#e01f2f', { s: [1, 1.1, .6], p: [s * 3, 1.7, -16.7] }).add(G.box, '#1b1730', { s: [5, 1, 1.4], p: [s * 3.4, 4.6, -15.6], r: [0, 0, s * .4] }); k.add(G.box, '#1b1730', { s: [6, .9, 1], p: [0, -2.6, -16.6] }); this.m = k.mesh(); this.pos = this.m.position; this.pos.copy(at); g.scene.add(this.m); this.cool = 3; this.c0 = at.clone(); }
  update(dt) { this.t += dt; const a = this.t * .11 + (this.o.a || 0), R = this.o.orbit || 60, q = V(this.c0.x + Math.cos(a) * R, this.c0.y + Math.sin(this.t * .5) * 6, this.c0.z + Math.sin(a) * R); this.vel.copy(q).sub(this.pos).divideScalar(Math.max(dt, .001)).clampLength(0, 20); this.pos.lerp(q, Math.min(1, dt * 3)); this.m.rotation.y = -a + Math.PI; this.m.rotation.z = this.flash * Math.sin(this.t * 50) * .12; this.flash = Math.max(0, this.flash - dt * 4); const d = this.pos.distanceTo(this.g.p.pos); this.cool -= dt; if (d < 260 && this.cool < 0 && this.g.p.mode === 'fly') { this.cool = rand(4, 6); this.g.combat.pie(this.pos.clone(), 66); } if (d < this.r + 4 && this.g.p.mode === 'fly') { this.hurt(this.g.st.ram ? 8 : 3, this.g.p.pos.clone()); this.g.bounceOff(this.pos); } }
  hurt(n, at, c) { if (this.dead) return; this.hp -= n; this.flash = 1; sfx.squelch(); if (this.hp > 0) return; this.dead = true; this.remove(); this.g.fx.boom(this.pos, 1.8, ['#7a5ad0', '#f0e6ff', '#ff5a4a', '#ffd23c']); this.g.fx.word(this.pos.clone().add(V(0, 10, 0)), 'PFFFFT!', '#a45bff', 18); sfx.boom(1.4); this.g.bolts(14, this.pos); this.g.shake(.6); this.g.did('blimp'); this.o.done?.(this.pos.clone()); }
  remove() { this.g.scene.remove(this.m); }
}
// ---- Big Grumble: knock off four engines, then the face opens ----
export class Boss {
  constructor(g, at, done) {
    this.g = g; this.done = done; this.pos = V().copy(at); this.c0 = at.clone(); this.vel = V(); this.r = 1; this.hidden = true; this.t = 0; this.phase = 1; this.cool = 4; this.spawn = 6; this.name = 'Big Grumble'; const m = this.m = new T.Group(), c = '#d8402f', d = '#8f2438', o = '#ffb52e', k = new Kit();
    k.add(loft([[-58, 9, 9], [-50, 20, 19], [-30, 28, 26], [0, 31, 29], [32, 25, 24], [54, 12, 12], [62, 3, 3]], 26), (x, y, z) => Math.abs(((z + 90) % 26) - 13) < 1.6 ? '#ffcf5a' : y < -9 ? d : c).add(G.box, '#3a2b3f', { s: [18, 13, 52], p: [0, -33, 4] }).add(slab([[0, -14], [24, 6], [24, 20], [0, 14]], 2.4), o, { p: [0, 0, 46] }).add(slab([[0, -14], [24, 6], [24, 20], [0, 14]], 2.4), o, { p: [0, 0, 46], s: [-1, 1, 1] }).add(slab([[0, -14], [24, 6], [24, 20], [0, 14]], 2.4), o, { p: [0, 0, 46], r: [0, 0, 1.57] });
    for (const s of [-1, 1]) k.add(G.ball, '#fff7dd', { s: [7, 7.6, 4], p: [s * 9.5, 8, -55] }).add(G.box, '#2a1626', { s: [17, 3.6, 5], p: [s * 10, 16.5, -54], r: [0, 0, s * .42] }).add(G.cone, '#fff7dd', { s: [2, 6, 2], p: [s * 9, -13, -55], r: [Math.PI, 0, 0] }).add(G.cyl, '#5b4660', { s: [2, 26, 2], p: [s * 33, -4, -16], r: [0, 0, 1.57] }).add(G.cyl, '#5b4660', { s: [2, 26, 2], p: [s * 33, -4, 22], r: [0, 0, 1.57] }); for (let i = 0; i < 3; i++) k.add(G.cone, o, { s: [3, 9, 3], p: [0, 30, -22 + i * 18] }); m.add(k.mesh()); this.pup = [-1, 1].map(s => { const q = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: '#ff2b2b' })); q.scale.set(3, 3.4, 1.6); q.position.set(s * 8.4, 7, -58.4); m.add(q); return q; });
    const j = this.jaw = new Kit().add(loft([[-60, 7, 2.4], [-48, 15, 5], [-34, 17, 6]], 18), d).add(G.box, '#2a1626', { s: [20, 1.6, 9], p: [0, 4.6, -52] }).mesh(); j.position.y = -17; m.add(j); g.scene.add(m);
    this.eng = [[-46, -16], [46, -16], [-46, 22], [46, 22]].map(([x, z]) => { const e = new T.Group(); e.position.set(x, -4, z); e.add(new Kit().add(loft([[-9, 4, 4], [-6, 6.6, 6.6], [6, 5.6, 5.6], [10, 2, 2]], 16), '#ffcf5a').add(new T.TorusGeometry(6.7, .7, 6, 20), '#ff4b3a', { p: [0, 0, -5] }).mesh()); const r = new T.Mesh(cache.rot ||= new Kit().add(G.box, '#fff3dc', { s: [7.4, .16, .7] }).geo(), toy); r.rotation.x = 1.57; r.scale.setScalar(2.4); r.position.z = -10; e.add(r); m.add(e); const t = { pos: V(), vel: this.vel, r: 8.5, hp: 15, max: 15, far: 520, part: e, hurt: (n, at) => { if (t.dead) return; t.hp -= n; t.flash = 1; sfx.hit(); if (t.hp <= 0) { t.dead = true; e.visible = false; g.fx.boom(t.pos, 1.8); g.fx.word(t.pos.clone(), pick(['KRUNCH!', 'BLAMMO!', 'KA-POW!']), '#ff5a4a', 20); sfx.boom(1.5); g.bolts(12, t.pos); g.shake(.7); this.left--; if (!this.left) this.open(); else g.radio(['Engine down! Three to go!', 'Two engines left!', 'One more engine!'][3 - this.left]); } } }; g.combat.targets.push(t); return t; }); this.left = 4;
    this.face = { pos: V(), vel: this.vel, r: 15, hp: 42, max: 42, far: 560, hidden: true, hurt: n => { if (this.face.dead) return; this.face.hp -= n; this.flash = 1; sfx.squelch(); if (this.face.hp <= 0) this.finish(); } }; g.combat.targets.push(this.face);
  }
  open() { this.phase = 2; this.face.hidden = false; this.g.radio('Its mouth is open! Feed it some paint!'); this.g.fx.word(this.pos.clone().add(V(0, 45, 0)), 'GRRRR!', '#ff5a4a', 34); sfx.roar(); this.cool = 2; }
  get bar() { return this.phase === 1 ? this.eng.reduce((a, e) => a + Math.max(0, e.hp), 0) / 60 * .55 + .45 : Math.max(0, this.face.hp / 42) * .45; }
  goal() { if (this.phase === 2) return this.face.pos; let b = null, bd = 1e9; for (const e of this.eng) if (!e.dead) { const d = e.pos.distanceTo(this.g.p.pos); if (d < bd) { bd = d; b = e; } } return b?.pos || this.pos; }
  finish() { const g = this.g; this.face.dead = true; this.phase = 3; this.end = 0; g.radio('You did it! Stand back!'); g.combat.foes.forEach(f => f instanceof Bot && f.hurt(99)); }
  update(dt) {
    const g = this.g, p = g.p; this.t += dt; const old = this.pos.clone(), m = this.m; this.flash = Math.max(0, (this.flash || 0) - dt * 4);
    if (this.phase < 3) { const a = this.t * .055, R = 330; this.pos.set(this.c0.x + Math.cos(a) * R, this.c0.y + Math.sin(this.t * .35) * 14, this.c0.z + Math.sin(a) * R); const head = this.phase === 2 ? Math.atan2(-(p.pos.x - this.pos.x), -(p.pos.z - this.pos.z)) : -a + Math.PI; m.rotation.y += wrap(head - m.rotation.y) * Math.min(1, dt * (this.t < .1 ? 60 : .9)); this.vel.copy(this.pos).sub(old).divideScalar(Math.max(dt, .001)).clampLength(0, 40); }
    else { this.end += dt; this.pos.y -= dt * (6 + this.end * 9); m.rotation.z += dt * .12; m.rotation.x -= dt * .06; if (Math.random() < dt * 7) { const q = this.pos.clone().add(V(rand(-30, 30), rand(-20, 25), rand(-50, 50))); g.fx.boom(q, .9); sfx.boom(.8); g.shake(.3); } if (this.end > 3.6) { g.fx.boom(this.pos, 4); g.fx.confetti(this.pos, ['#ff4b4b', '#ffd23c', '#37a5ff', '#4bd964', '#ff8ad0'], 150, 90); g.fx.word(this.pos.clone(), 'KABLOOEY!', '#ff5a4a', 60); sfx.kaboom(); g.shake(1.4); g.bolts(60, this.pos); this.dead = true; this.remove(); this.done(this.pos.clone()); return; } }
    m.position.copy(this.pos); m.updateMatrixWorld(true); for (const e of this.eng) { e.part.getWorldPosition(e.pos); e.flash = Math.max(0, (e.flash || 0) - dt * 5); e.part.scale.setScalar(1 + e.flash * .16); e.part.children[1].rotation.y += dt * 20; } this.face.pos.set(0, -9, -52).applyMatrix4(m.matrixWorld); this.jaw.rotation.x = damp(this.jaw.rotation.x, this.phase === 2 ? -.2 - .08 * Math.sin(this.t * 6) : .0, 4, dt); this.jaw.position.y = -17 - (this.phase === 2 ? 5 : 0); this.pup.forEach(q => q.scale.y = 3.4 * (1 - this.flash * .8));
    if (this.phase === 3 || p.mode !== 'fly') return; const d = this.pos.distanceTo(p.pos); this.cool -= dt; if (d < 430 && this.cool < 0) { this.cool = this.phase === 2 ? 1.6 : 2.6; g.combat.pie(this.phase === 2 ? this.face.pos.clone() : this.pos.clone().add(V(0, -40, 0)), 84, 10); } this.spawn -= dt; if (d < 600 && this.spawn < 0) { this.spawn = 13; if (g.combat.foes.length < 4) g.combat.add(new Bot(g, this.pos.clone().add(V(0, -50, 0)), { calm: 1.6, wake: 600 })); }
    const loc = p.pos.clone().applyMatrix4(m.matrixWorld.clone().invert()); if ((loc.x / 33) ** 2 + (loc.y / 31) ** 2 + (loc.z / 64) ** 2 < 1) g.bounceOff(this.pos);
  }
  hurt() {} remove() { this.g.scene.remove(this.m); for (const e of this.eng) e.dead = true; this.face.dead = true; }
}
