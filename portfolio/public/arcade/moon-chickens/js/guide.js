// The worm: works out where to point, and when to hold GO, to reach a place.
// Returns { dir (nose angle), burn, wait (nothing to do for a while), max (how fast time may run), word, ease (go gently) }
import { HOME, BODIES } from './data.js';
import { bodyAt, clamp, predict, hyp } from './sim.js';
const TAU = Math.PI * 2, nose = (x, y) => Math.atan2(x, y);

export class Worm {
  constructor() { this.mode = ''; this.at = 0; }
  reset() { this.came = false; this.mode = ''; this.fix = null; }
  see(f, every = .25) { if (!this.path || this.path.f !== f || f.t - this.path.at > every || f.t < this.path.at) { this.path = f.look(); this.path.at = f.t; this.path.f = f; } return this.path; }
  guide(f, go) {
    if (f.dead || f.pull) return { dir: f.angle, word: '' }; if (f.docked) { this.mode = ''; return { dir: f.angle, word: '' }; } const b = f.body, r = f.rel(b), up = nose(r.x, r.y);
    if (go === 'none') return f.landed || b !== HOME ? { dir: up, word: '' } : f.k.open ? { dir: up, word: 'float' } : f.k.top === 'chute' && f.alt < b.air && r.x * r.vx + r.y * r.vy < 0 && !f.go ? { dir: up, word: 'chute' } : { dir: up, word: '' };
    if (go === 'boom') return f.landed || (r.x * r.vx + r.y * r.vy > 0 && f.alt < 500) ? { dir: up, burn: true, word: 'up' } : { dir: !f.landed && f.orbit(b).peri > 0 ? nose(-r.vx, -r.vy) : up + Math.PI, burn: true, word: 'down' };
    if (go === 'up' || go === 'safe') { if (!f.landed && (f.k.open || f.alt > HOME.air * 1.1 || f.orbit(b).apo > HOME.air * 1.25 || f.none)) return this.land(f, b); return { dir: up, burn: true, word: 'up' }; }
    const to = BODIES.find(x => x.id === (go === 'orbit' ? 'home' : go));
    if (go === 'orbit') return f.landed || b === HOME ? this.climb(f, b) || { dir: nose(r.vx, r.vy), wait: true, max: 12, word: 'round' } : this.leave(f, b);
    if (to === HOME) return b === HOME ? this.down(f) : this.leave(f, b);
    if (b === to) return f.landed ? { dir: up, word: 'here' } : this.land(f, b);
    if (b !== HOME) { this.came = true; return this.leave(f, b, to); }
    return this.came ? this.slip(f) || this.cross(f, to) : this.cross(f, to);
  }
  // From the ground (or nearly) into a round path at b.park. Null once there.
  climb(f, b) {
    const r = f.rel(b), R = hyp(r.x, r.y), ux = r.x / R, uy = r.y / R, up = nose(r.x, r.y), o = f.landed ? { apo: 0, peri: -b.r, vr: 0, alt: 0 } : f.orbit(b), H = b.park, acc = Math.max(f.push, 4);
    if (!f.landed && o.peri > (b.air ? b.air * 1.04 : H * .45) && o.apo < b.soi) return null;
    if (this.mode !== 'round' && (f.landed || o.apo < H)) { const k = clamp((f.alt - (b.air ? 45 : 12)) / (H * .8)); return { dir: up + 1.45 * k ** .62, burn: true, word: 'up' }; }
    this.mode = 'round'; if (o.vr < -30 && f.alt < H * .6) { this.mode = ''; return { dir: up + .9, burn: true, word: 'up' }; }
    const ra = b.r + o.apo, need = Math.sqrt(b.gm / ra) - Math.abs(o.h) / ra, time = need / acc;
    if (o.vr > 0 && o.tApo > time * .5 + .6 && !(this.push && o.tApo < time + 6)) { this.push = false; return { dir: up + 1.5, wait: f.alt > b.air, max: 6, word: 'wait' }; } this.push = true;
    return { dir: up + Math.PI / 2 - clamp(-o.vr / 25, -.2, .8), burn: true, word: 'side' };
  }
  // From one moon to another: fall past Home, slow down there into a round path, then go on as usual.
  slip(f) {
    const o = f.landed ? null : f.orbit(HOME), r = f.rel(HOME), back = nose(-r.vx, -r.vy); if (!o || o.apo < HOME.park * 3) { this.came = false; this.mode = ''; return null; }
    const time = (o.speed - Math.sqrt(HOME.gm / o.r)) / Math.max(f.push, 4); if (this.mode !== 'catch' && o.tPeri > Math.max(1, time * .5)) return { dir: back, wait: true, max: clamp((o.tPeri - time) / 3, 1, 40), word: 'coast' }; this.mode = 'catch'; return { dir: back, burn: true, word: 'slow' };
  }
  cross(f, to) {
    const see = this.see(f, .25), hit = see.visits.some(v => v.b === to); if (hit && !f.landed) { if (this.mode === 'cross') this.mode = 'coast'; const r = f.rel(HOME); return { dir: nose(r.vx, r.vy), wait: true, max: 60, word: 'coast' }; }
    const o = f.landed ? null : f.orbit(HOME), away = o && (this.mode === 'cross' || this.mode === 'coast' || o.apo > to.d * .55);
    if (!away) { const c = this.climb(f, HOME); if (c) return c; }
    const r = f.rel(HOME), dir = nose(r.vx, r.vy);
    if (this.mode === 'cross' || this.mode === 'coast' || away) { if (o.apo + HOME.r < to.d * 1.03 && this.mode === 'cross') return { dir, burn: true, word: 'fast', ease: o.apo + HOME.r > to.d * .55 }; this.mode = 'coast'; return this.nudge(f, to); }
    // low orbit: wait until the moon will be there when we arrive
    const a = (o.r + to.d) / 2, trip = Math.PI * Math.sqrt(a ** 3 / HOME.gm), rate = o.speed / o.r + to.w, off = th => ((th % TAU) + TAU) % TAU, ahead = off(Math.atan2(r.y, r.x) - Math.PI - (to.phase + to.w * (f.t + trip))), lead = 38 / Math.max(f.push, 4) / 2 * rate;
    if (ahead < lead + .02 || ahead > TAU - .09) { this.mode = 'cross'; return { dir, burn: true, word: 'fast' }; }
    return { dir, wait: true, max: clamp((ahead - lead) / rate / 2, 1, 14), word: 'wait' };
  }
  // Small push in whichever direction gets us closest.
  nudge(f, to) {
    if (!this.fix || f.t - this.fix.at > 1.5) {
      const score = (dvx, dvy) => closest(f, dvx, dvy, to);
      let win = { s: score(0, 0), a: null }; for (const k of [3, 9, 22]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = score(Math.sin(a) * k, Math.cos(a) * k) + k * 25; if (s < win.s) win = { s, a, k }; if (s < 0 && win.s >= 0) break; }
      this.fix = { ...win, at: f.t };
    }
    if (this.fix.a === null) { const r = f.rel(); return { dir: nose(r.vx, r.vy), wait: true, max: 30, word: 'coast' }; }
    return { dir: this.fix.a, burn: true, ease: true, word: 'nudge' };
  }
  leave(f, b, to = HOME) {
    const low = to === HOME ? 0 : HOME.r + HOME.air * 1.15, high = to === HOME ? HOME.r + HOME.air * .8 : HOME.r + HOME.park * 2; // how near Home we want to pass
    if (f.landed) this.mode = ''; const r = f.rel(b), dir = nose(r.vx, r.vy), see = !f.landed && this.see(f, .2), back = see && see.visits.find((v, i) => i && v.b === HOME);
    if (back && back.min < high && back.min > low) { this.mode = 'gone'; return { dir, wait: true, max: 25, word: 'coast' }; }
    if (this.mode !== 'gone' && this.mode !== 'eject') { const c = this.climb(f, b); if (c) return c; }
    if (this.mode === 'eject' || this.mode === 'gone') { const o = f.orbit(b); if (this.mode === 'eject' && o.speed < this.stop) return { dir, burn: true, word: 'fast', ease: o.speed > this.stop - 12 }; this.mode = 'gone'; return { dir, wait: true, max: 25, word: 'coast' }; }
    const o = f.orbit(b), rp = to === HOME ? HOME.r + HOME.air * .4 : HOME.r + HOME.park * 1.4, slow = Math.sqrt(2 * HOME.gm * rp / (b.d * (b.d + rp))), vinf = Math.abs(b.w * b.d) - slow, v = Math.sqrt(vinf ** 2 + 2 * b.gm / o.r - 2 * b.gm / b.soi), dv = v - o.speed;
    const lead = dv / Math.max(f.push, 4) / 2; if (!this.test || f.t - this.test.at > .35 || f.t < this.test.at) { const s = o.speed || 1, p = predict(f.x, f.y, f.vx + r.vx / s * dv, f.vy + r.vy / s * dv, f.t, 420), h = p.visits.find((v, i) => i && v.b === HOME), ok = h && h.min < high && h.min > low; this.test = { at: f.t, ok }; }
    if (this.test.ok) { this.mode = 'eject'; this.stop = v + .5; this.test = null; return { dir, burn: true, word: 'fast' }; }
    return { dir, wait: true, max: 8, word: 'wait' };
  }
  // Home again: drop into the air, then the quilt.
  down(f) {
    const b = HOME, r = f.rel(b), up = nose(r.x, r.y); if (f.landed) return { dir: up, word: 'here' }; const o = f.orbit(b);
    if (f.alt < b.air) return this.land(f, b); if (o.peri > b.air * .6) return { dir: nose(-r.vx, -r.vy), burn: true, word: 'slow', ease: o.peri < b.air * 3 }; return { dir: nose(-r.vx, -r.vy), wait: true, max: 40, word: 'coast' };
  }
  land(f, b) {
    const r = f.rel(b), R = hyp(r.x, r.y), up = nose(r.x, r.y), o = f.orbit(b), v = o.speed, g = b.gm / R ** 2, back = nose(-r.vx, -r.vy), acc = Math.max(f.push, .1);
    if (b.air && f.k.top === 'chute') { if (f.k.open) return { dir: up, word: 'float' }; if (o.vr < 0 && f.alt < b.air) return { dir: up, word: 'chute' }; return { dir: up, wait: f.alt > b.air, max: 6, word: 'coast' }; }
    if (o.peri > 4 && this.mode !== 'brake') { const time = v / acc; if (o.tPeri < time * .6 || o.tPeri === Infinity && f.alt < b.soi * .5) this.mode = 'brake'; else return { dir: back, wait: true, max: clamp((o.tPeri - time) / 3, 1, 30), word: 'coast' }; }
    if (this.mode === 'brake') { const side = Math.abs(o.h) / R; if (side > 9) return { dir: back, burn: true, word: 'slow' }; this.mode = 'fall'; }
    const spare = Math.max(1, acc * .62 - g), max = Math.sqrt(2 * spare * Math.max(0, f.alt - 5)) * .8 + 4; let dir = back; if (v < 14 || o.vr > -1) { const side = (r.vx * r.y - r.vy * r.x) / R; dir = up + clamp(-side * .06, -.5, .5); }
    if (o.vr < 0 && v > max * (this.braking ? .82 : 1)) { this.braking = true; return { dir, burn: true, word: 'slow' }; } this.braking = false; return { dir, wait: f.alt > 260 && v < max * .7, max: clamp(f.alt / 80, 1, 14), word: 'fall' };
  }
}
// How near a path comes to a moon, allowing for the moon moving. Below zero means we get there.
function closest(f, dvx, dvy, to) {
  let best = Infinity; const p = predict(f.x, f.y, f.vx + dvx, f.vy + dvy, f.t, 260); if (p.visits.some(v => v.b === to)) return -1000;
  for (const q of p.pts) if (q.b === HOME) { const c = bodyAt(to, q.t); best = Math.min(best, hyp(q.x - c.x, q.y - c.y)); } return best;
}
