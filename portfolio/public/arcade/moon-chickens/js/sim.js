// The flying rules, with no drawing in them, so test/fly.mjs can run them on their own.
import { PARTS, COOP, HOME, BODIES, split, booster } from './data.js';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;

export function bodyAt(b, t) {
  if (b === HOME) return { x: 0, y: 0, vx: 0, vy: 0 };
  const a = b.phase + b.w * t, c = Math.cos(a), s = Math.sin(a); return { x: b.d * c, y: b.d * s, vx: -b.d * b.w * s, vy: b.d * b.w * c };
}
export function near(x, y, t) { for (const b of BODIES) if (b !== HOME) { const c = bodyAt(b, t); if (hyp(x - c.x, y - c.y) < b.soi) return b; } return HOME; }
// Pull at a point. Inside a moon's reach only the moon pulls, and we also move along with it.
function pull(x, y, t, b = near(x, y, t)) {
  const c = bodyAt(b, t), dx = x - c.x, dy = y - c.y, r = hyp(dx, dy), k = -b.gm / r ** 3; let ax = k * dx, ay = k * dy;
  if (b !== HOME) { const h = -HOME.gm / b.d ** 3; ax += h * c.x; ay += h * c.y; } return { ax, ay };
}

// ---- the path of a free fall round one body ----
export function orbit(b, x, y, vx, vy) {
  const r = hyp(x, y), v2 = vx * vx + vy * vy, vr = (x * vx + y * vy) / r, h = x * vy - y * vx, E = v2 / 2 - b.gm / r, e = Math.sqrt(Math.max(0, 1 + 2 * E * h * h / b.gm ** 2)), a = -b.gm / (2 * E), p = h * h / b.gm;
  const o = { r, vr, h, e, a, alt: r - b.r, speed: Math.sqrt(v2), peri: p / (1 + e) - b.r, apo: E < 0 ? a * (1 + e) - b.r : Infinity, tApo: Infinity, tPeri: Infinity };
  if (E < 0) { const n = Math.sqrt(b.gm / a ** 3); let c = clamp((1 - r / a) / Math.max(e, 1e-6), -1, 1), M = Math.acos(c); M -= e * Math.sin(M); if (vr < 0) M = 2 * Math.PI - M; o.tApo = ((Math.PI - M + 2 * Math.PI) % (2 * Math.PI)) / n; o.tPeri = (2 * Math.PI - M) / n; o.T = 2 * Math.PI / n; }
  else { const nx = 1 + r / Math.abs(a), F = Math.acosh(Math.max(1, nx / e)), M = e * Math.sinh(F) - F, n = Math.sqrt(b.gm / Math.abs(a) ** 3); o.tPeri = vr < 0 ? M / n : Infinity; }
  return o;
}
// Look ahead: where does this path go? Points are kept relative to the body they belong to.
export function predict(x, y, vx, vy, t, steps = 700) {
  const pts = [], visits = []; let b = near(x, y, t), turned = 0, last = null, visit = { b, t, min: Infinity }, hit = null; visits.push(visit);
  for (let i = 0; i < steps; i++) {
    const c = bodyAt(b, t), rx = x - c.x, ry = y - c.y, r = hyp(rx, ry), th = Math.atan2(ry, rx);
    if (r < visit.min) { visit.min = r; visit.tMin = t; } pts.push({ b, x: rx, y: ry, v: visits.length - 1, t });
    if (r < b.r) { hit = b; break; }
    if (last !== null) turned += wrap(th - last); last = th; if (Math.abs(turned) > 2 * Math.PI) break;
    let dt = .045 * Math.sqrt(r ** 3 / b.gm); if (b === HOME) { if (r > 60000) break; for (const m of BODIES) if (m !== HOME) { const q = bodyAt(m, t), far = hyp(x - q.x, y - q.y) - m.soi; dt = Math.min(dt, Math.max(.6, far / (hyp(vx - q.vx, vy - q.vy) + 1) * .5)); } }
    ({ x, y, vx, vy } = fall(x, y, vx, vy, t, dt, b)); t += dt;
    const n = near(x, y, t); if (n !== b) { b = n; last = null; turned = 0; visit = { b, t, min: Infinity }; visits.push(visit); if (visits.length > 3) break; }
  }
  return { pts, visits, hit, t };
}
function fall(x, y, vx, vy, t, dt, b) {
  const g = pull(x, y, t, b); vx += g.ax * dt / 2; vy += g.ay * dt / 2; x += vx * dt; y += vy * dt; const k = pull(x, y, t + dt, b); return { x, y, vx: vx + k.ax * dt / 2, vy: vy + k.ay * dt / 2 };
}

// ---- the rocket ----
export const newRocket = plan => ({ top: plan.top, open: false, items: plan.items.map(i => ({ id: i.id, fuel: PARTS[i.id].fuel || 0, side: i.side ? { id: i.side, fuel: PARTS[i.side].fuel || 0 } : null })) });
export const partMass = i => PARTS[i.id].dry + i.fuel + (i.side ? PARTS[i.side.id].dry + i.side.fuel : 0);
export const segStart = k => { for (let i = k.items.length - 1; i >= 0; i--) if (split(k.items[i].id)) return i + 1; return 0; }; // the lowest stage starts here
export function measure(k) { // heights are measured down from the top of the coop
  let m = COOP.dry + (k.top ? PARTS[k.top].dry : 0), mz = m * COOP.h / 2, y = COOP.h, r = COOP.r;
  for (const i of k.items) { const h = PARTS[i.id].h, w = partMass(i); m += w; mz += w * (y + h / 2); y += h; r = PARTS[i.id].r; }
  const from = segStart(k); let thrust = 0, fuel = 0, cap = 0, burn = 0, lift = 0, legs = false, fins = 0, fan = 0, sun = 0; const cobs = [], fizz = [], sacks = [];
  k.items.forEach((i, n) => {
    const p = PARTS[i.id], s = i.side && PARTS[i.side.id]; if (i.side?.id === 'fins') fins++; if (s?.lift) lift += s.lift; if (s?.sun) sun += s.sun; if (n < from) return;
    for (const q of [p, s]) if (q?.thrust && !q.fuel) { thrust += q.thrust; burn += q.thrust / q.ve; } if (p.fan) fan += p.fan;
    if (s?.fuel) { if (!s.thrust) { fuel += i.side.fuel; cap += s.fuel; sacks.push(i); } else if (i.side.fuel > 0) (s.tap ? fizz : cobs).push(i); } if (p.fuel) { fuel += i.fuel; cap += p.fuel; } if (i.side?.id === 'legs') legs = true;
  });
  const eng = thrust > 0; if (fuel <= 0) thrust = 0;
  return { m, cm: mz / m, len: y, r, thrust, burn, fuel, cap, from, legs, fins, lift, cobs, fizz, sacks, fan, sun, eng, cobThrust: cobs.reduce((a, c) => a + PARTS[c.side.id].thrust, 0), bottom: y + (legs ? 1.1 : 0) };
}

export class Flight {
  constructor(plan, opts = {}) {
    this.k = newRocket(plan); this.t = opts.t || 0; this.endless = !!opts.endless; this.events = []; this.landed = HOME; this.angle = 0; this.want = 0; this.spin = 0; this.go = false; this.lit = false; this.dead = false; this.flown = 0; this.top = 0; this.fast = 0;
    this.refit(); this.spot = opts.spot ?? Math.PI / 2; if (opts.body) this.landed = opts.body; if (opts.dock) { this.landed = null; this.docked = opts.dock; this.hold(); } else this.stand();
  }
  say(type, data = {}) { this.events.push({ type, ...data }); }
  refit() { const old = this.s; this.s = measure(this.k); if (old && !this.landed && !this.docked) { const d = old.cm - this.s.cm; this.x += Math.sin(this.angle) * d; this.y += Math.cos(this.angle) * d; } if (this.landed && this.x !== undefined) this.stand(); }
  stand() { // sit on the ground at this.spot
    const b = this.landed, c = bodyAt(b, this.t), r = b.r + this.s.bottom - this.s.cm; this.x = c.x + Math.cos(this.spot) * r; this.y = c.y + Math.sin(this.spot) * r; this.vx = c.vx; this.vy = c.vy; this.want = Math.PI / 2 - this.spot;
  }
  // ---- parked at a space station: { b, r, a0, gap } goes round b once every so often, with no pushing ----
  round(d) { const w = -Math.sqrt(d.b.gm / d.r ** 3), a = d.a0 + w * this.t; return { a: a + d.gap / d.r, w }; }
  hold() { const d = this.docked, c = bodyAt(d.b, this.t), { a, w } = this.round(d), x = Math.cos(a), y = Math.sin(a); this.x = c.x + x * d.r; this.y = c.y + y * d.r; this.vx = c.vx - y * w * d.r; this.vy = c.vy + x * w * d.r; this.angle = this.want = wrap(Math.PI / 2 - a); this.spin = 0; }
  letGo() { this.hold(); this.docked = null; this.vx += Math.sin(this.angle) * 2.5; this.vy += Math.cos(this.angle) * 2.5; this.say('undock'); }
  // The geese pull us to a station, or the tractor pulls us along the ground. to: a dock, or a spot (an angle).
  tow(to, time) { const r = this.rel(); this.go = false; this.pull = { to, time, at: 0, ground: !!this.landed, from: this.landed ? this.spot : Math.atan2(r.y, r.x), R: hyp(r.x, r.y), angle: this.angle }; if (this.landed) this.pull.by = wrap(to - this.spot); else this.pull.by = wrap(this.round(to).a - this.pull.from); }
  towing(dt) {
    const p = this.pull; p.at += dt; this.t += dt; const u = clamp(p.at / p.time), k = u * u * (3 - 2 * u); if (p.ground) { this.spot = p.from + p.by * k; this.stand(); if (u >= 1) { this.pull = null; this.say('towed'); } return; }
    const d = p.to, end = this.round(d), c = bodyAt(d.b, this.t), a = p.from + wrap(p.by) * k + end.w * p.at * k, R = p.R + (d.r - p.R) * k, side = p.by <= 0 ? 1 : -1, was = this.angle; this.x = c.x + Math.cos(a) * R; this.y = c.y + Math.sin(a) * R; this.vx = c.vx; this.vy = c.vy; const along = Math.PI / 2 - a + side * 1.25 * Math.sin(Math.PI * Math.min(1, u * 1.15)); this.angle = this.want = wrap(was + wrap(along - was) * Math.min(1, dt * 6)); p.side = side;
    if (u >= 1) { this.pull = null; this.docked = d; this.hold(); this.say('towed'); }
  }
  get rooms() { return this.k.items.filter(i => PARTS[i.id].build); }
  unload(max = 99) { const out = this.rooms.slice(0, max), gone = new Set(out); const list = out.map(i => ({ id: i.id, side: i.side ? i.side.id : null, row: this.k.items.indexOf(i) })); this.k.items = this.k.items.filter(i => !gone.has(i)); this.s = measure(this.k); this.docked ? this.hold() : this.stand(); return list; }
  get steady() { const b = this.body; if (this.landed || this.docked) return true; return b === HOME ? this.alt > b.air && this.orbit(b).peri > b.air : this.alt > 15 && this.alt < b.r * 5; } // may the geese come?
  get body() { if (this.docked || this.pull && !this.pull.ground) return (this.docked || this.pull.to).b; return this.landed || near(this.x, this.y, this.t); }
  rel(b = this.body) { const c = bodyAt(b, this.t); return { x: this.x - c.x, y: this.y - c.y, vx: this.vx - c.vx, vy: this.vy - c.vy }; }
  get alt() { const r = this.rel(); return hyp(r.x, r.y) - this.body.r - (this.s.bottom - this.s.cm); }
  get speed() { const r = this.rel(); return hyp(r.vx, r.vy); }
  get push() { return (this.s.thrust + (this.lit || this.landed ? this.s.cobThrust : 0) + this.fanPush) / this.s.m; } // what GO would give now
  air(alt) { const b = this.body; return b.air && alt < b.air ? Math.exp(-Math.max(0, alt) / 85) * (1 - Math.max(0, alt) / b.air) : 0; }
  get fanPush() { return this.s.fan && this.body.air ? this.s.fan * clamp(1 - Math.max(0, this.alt) / this.body.air) : 0; }
  get none() { return this.s.thrust <= 0 && !this.s.cobs.length && this.fanPush < this.s.fan * .12 + .01; } // GO would do nothing
  canPop() { return !this.docked && !this.pull && this.s.from > 0; }

  step(dt, steer = 0, throttle = 1) {
    if (this.dead) return; if (this.pull) return this.towing(dt); if (this.docked) { if (this.go && !this.none) this.letGo(); else { if (this.go) this.say('strain', {}); this.t += dt; this.grow(dt); this.hold(); return; } }
    const b = this.body, s = this.s, fan = this.go ? this.fanPush : 0, burning = this.go && (s.thrust > 0 || s.cobs.length > 0 || fan > 0); this.burning = burning && s.thrust > 0;
    // turning
    const quick = 1 + Math.min(3, s.fins) * .5; if (steer) this.want += steer * dt * 1.5; if (!this.landed) { this.want = this.angle + clamp(wrap(this.want - this.angle), -1.2, 1.2); const pullTo = wrap(this.want - this.angle); this.spin += (pullTo * 14 * quick - this.spin * 6.5) * dt; } else { const up = Math.PI / 2 - this.spot; this.want = up; this.spin += (wrap(up - this.angle) * 60 - this.spin * 5) * dt; }
    this.angle = wrap(this.angle + this.spin * dt);
    // pushing
    let ax = 0, ay = 0, F = fan * throttle; if (burning && !this.lit && s.cobs.length) { this.lit = true; this.say('cobs'); }
    if (this.burning) { F += s.thrust * throttle; if (!this.endless) { let use = s.burn * throttle * dt, main = s.fuel; for (const i of s.sacks) { const q = Math.min(use / s.sacks.length, i.side.fuel); main -= i.side.fuel; i.side.fuel -= q; if (i.side.fuel < 1e-3) i.side.fuel = 0; } if (s.sacks.length) use = 0; if (main > 0) for (let n = s.from; n < this.k.items.length; n++) { const i = this.k.items[n]; if (PARTS[i.id].fuel) i.fuel = Math.max(0, i.fuel - use * i.fuel / main); } } }
    if (this.lit && s.cobs.length) { F += s.cobThrust; for (const c of s.cobs) { const p = PARTS[c.side.id]; c.side.fuel = Math.max(0, c.side.fuel - p.thrust / p.ve * dt); } }
    for (const c of s.fizz) if (c.side.lit) { const p = PARTS[c.side.id]; F += p.thrust; c.side.fuel = Math.max(0, c.side.fuel - p.thrust / p.ve * dt); }
    const hadFuel = s.fuel > 1e-4; if (F) this.s = measure(this.k); const gone = this.k.items.filter((i, n) => n >= s.from && i.side && PARTS[i.side.id].fuel && i.side.fuel <= 0);
    if (gone.length) { for (const i of gone) { this.say('drop', { side: this.k.items.indexOf(i) }); i.side = null; } this.s = measure(this.k); if (!this.s.cobs.length) this.lit = false; } if (F) this.shift(s);
    if (hadFuel && this.s.fuel <= 1e-4) { for (let n = this.s.from; n < this.k.items.length; n++) this.k.items[n].fuel = 0; this.s = measure(this.k); this.say('empty'); }
    if (!this.go) this.grow(dt); if ((gone.length || hadFuel || s.fan && burning) && !this.landed && this.none && this.s.from && PARTS[this.k.items[this.s.from - 1].id].auto && !this.s.fizz.length) { this.say('crow'); this.pop(); }
    const m = this.s.m; ax += Math.sin(this.angle) * F / m; ay += Math.cos(this.angle) * F / m; this.pushing = F / m;
    const r = this.rel(b), R = hyp(r.x, r.y), ux = r.x / R, uy = r.y / R, alt = this.alt, rho = this.air(alt), g = b.gm / R ** 2;
    const lift = this.s.lift * rho; ax += ux * lift / m; ay += uy * lift / m;
    if (this.landed) { // still on the ground until the push beats the weight
      if (Math.max(0, (F * Math.cos(wrap(this.angle - (Math.PI / 2 - this.spot))) + lift) / m) > g * 1.02) { const from = this.landed; this.landed = null; this.want = this.angle; this.leftAt = this.t; this.say('liftoff', { body: from }); }
      else { this.t += dt; this.stand(); if (burning) this.say('strain', { heavy: F > 0 && F / m <= g }); return; }
    }
    // air
    if (rho > 0) {
      const v = hyp(r.vx, r.vy), nose = (Math.sin(this.angle) * r.vx + Math.cos(this.angle) * r.vy) / (v || 1), k = (this.k.open ? .24 : .0021 + .011 * (1 - clamp(nose + .3)) ) * rho * 1.6 / Math.sqrt(m), f = k * v / (1 + k * v * dt); ax -= f * r.vx; ay -= f * r.vy; this.heat = rho * (v / 100) ** 3;
      if (this.k.open) this.want += wrap(Math.PI / 2 - Math.atan2(r.y, r.x) - this.want) * Math.min(1, dt * 3); if (this.k.open && !this.auto) this.auto = 'chute';
    } else this.heat = 0;
    const p = pull(this.x, this.y, this.t, b); this.vx += (ax + p.ax / 2) * dt; this.vy += (ay + p.ay / 2) * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.t += dt; const q = pull(this.x, this.y, this.t, b); this.vx += q.ax / 2 * dt; this.vy += q.ay / 2 * dt;
    const n = near(this.x, this.y, this.t); if (n !== b) this.say('soi', { body: n, from: b }); this.flown += dt; this.touch();
  }
  // Free fall, many times faster than real time.
  skip(dt) {
    if (this.pull) return this.towing(dt); if (this.docked) { this.t += dt; this.grow(dt); return this.hold(); } let left = dt; while (left > 1e-6 && !this.dead && !this.landed) {
      const b = this.body, r = this.rel(b), R = hyp(r.x, r.y), h = Math.min(left, clamp(.012 * Math.sqrt(R ** 3 / b.gm), .02, .25)); if (b.air && this.alt < b.air) { this.go = false; this.step(Math.min(h, 1 / 60)); left -= Math.min(h, 1 / 60); continue; }
      const f = fall(this.x, this.y, this.vx, this.vy, this.t, h, b); Object.assign(this, f); this.t += h; this.flown += h; left -= h; this.grow(h); const n = near(this.x, this.y, this.t); if (n !== b) { this.say('soi', { body: n, from: b }); return; } this.touch();
    } if (this.landed) { this.t += left; this.grow(left); this.stand(); }
  }
  grow(dt) { // sunflowers fill the tanks of the lowest stage
    if (!this.s.sun || this.s.fuel >= this.s.cap - 1e-6) return; const old = this.s; let got = this.s.sun * dt; for (let n = this.s.from; n < this.k.items.length && got > 0; n++) { const i = this.k.items[n], room = (PARTS[i.id].fuel || 0) - i.fuel, q = Math.min(got, room); if (q > 0) { i.fuel += q; got -= q; } } this.s = measure(this.k); this.docked ? this.hold() : this.landed ? this.stand() : this.shift(old);
  }
  whoosh() { const c = [...this.s.fizz].reverse().find(c => !c.side.lit); if (!c) return false; c.side.lit = true; this.say('fizz', { side: this.k.items.indexOf(c) }); return true; } // one pair of sodas a tap, lowest first
  shift(old) { const d = old.cm - this.s.cm; this.x += Math.sin(this.angle) * d; this.y += Math.cos(this.angle) * d; }
  touch() {
    const b = this.body, r = this.rel(b), R = hyp(r.x, r.y), tilt = wrap(this.angle - Math.atan2(r.x, r.y)), foot = Math.max((this.s.bottom - this.s.cm) * Math.cos(tilt), -this.s.cm * Math.cos(tilt)) + this.s.r * Math.abs(Math.sin(tilt));
    if (R - b.r > foot) return; const vr = (r.x * r.vx + r.y * r.vy) / R; if (vr > 0) return;
    const speed = hyp(r.vx, r.vy), safe = (this.s.legs ? 17 : 10) * (Math.abs(tilt) > 1.1 ? .5 : 1), lost = Math.ceil((speed - safe) / 9) + (Math.abs(tilt) > 1.3 ? 1 : 0), spot = Math.atan2(r.y, r.x), info = { body: b, speed, spot, tilt, flown: this.flown };
    if (speed > safe && lost > this.k.items.length) { this.dead = true; this.say('boom', info); return; }
    this.landed = b; this.spot = spot; this.go = false; this.k.open = false; this.auto = null; if (speed > safe) { this.say('crunch', { ...info, from: this.k.items.length - lost }); this.k.items.length -= lost; } this.lit = false; this.s = measure(this.k); this.stand(); this.spin += clamp(tilt, -1, 1); this.say('land', { ...info, soft: speed <= safe }); this.flown = 0;
  }
  pop() { const at = this.s.from - 1; if (at < 0) return false; const kick = PARTS[this.k.items[at].id].kick; this.say('drop', { from: at }); const old = this.s; this.k.items.length = at; this.lit = false; this.s = measure(this.k); if (!this.landed) { this.shift(old); this.vx += Math.sin(this.angle) * kick; this.vy += Math.cos(this.angle) * kick; } else if (kick > 10) { const from = this.landed, up = old.len - this.s.len; this.stand(); this.landed = null; this.want = this.angle; const c = Math.cos(this.spot), s = Math.sin(this.spot); this.x += c * up; this.y += s * up; this.vx += c * kick; this.vy += s * kick; this.say('liftoff', { body: from }); } else this.stand(); return true; }
  chute() { if (this.docked || this.pull || this.k.top !== 'chute' || this.k.open || this.landed || !this.air(this.alt)) return false; this.k.open = true; this.say('chute'); return true; }
  fill(part) { for (const i of this.k.items) { const f = PARTS[i.id].fuel, s = i.side && PARTS[i.side.id]; if (f) i.fuel = Math.min(f, i.fuel + f * part); if (s?.fuel && !s.thrust) i.side.fuel = Math.min(s.fuel, i.side.fuel + s.fuel * part); } this.refit(); }
  orbit(b = this.body) { const r = this.rel(b); return orbit(b, r.x, r.y, r.vx, r.vy); }
  look(dv = 0) { const s = this.speed || 1, r = this.rel(), k = dv / s; return predict(this.x, this.y, this.vx + r.vx * k, this.vy + r.vy * k, this.t); }
}
