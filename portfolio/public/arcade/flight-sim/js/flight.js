// How planes fly. Pure maths: no drawing, no input devices, so it can be tested on its own.
// Facing -z at yaw 0. Positive stick x turns right, positive stick y climbs.
import * as T from 'three';
import { V, clamp, lerp, damp, ease, wrap, TAU } from './util.js';
import { RUNWAY } from './land.js';

export const TRICKS = { roll: .72, loop: 1.35, uturn: 1.0 };
export function newPlane() {
  return { pos: V(0, RUNWAY.y + 1.9, 125), vel: V(), yaw: 0, pitch: 0, bank: 0, speed: 0, sx: 0, sy: 0, mode: 'runway', t: 0,
    trick: null, addPitch: 0, addRoll: 0, unroll: 0, boost: 1, boosting: false, dry: false, kick: V(), hp: 5, safe: 0, air: 0, skim: 0, quat: new T.Quaternion(), fwd: V(0, 0, -1) };
}
const e1 = new T.Euler(0, 0, 0, 'YXZ'), n = V();
export const dirOf = (yaw, pitch, out = V()) => out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));

export function startTrick(p, inp, ev) {
  if (p.mode !== 'fly' || p.trick) return false;
  const type = inp.y > .45 ? 'loop' : inp.y < -.45 ? 'uturn' : 'roll';
  p.trick = { type, t: 0, dir: inp.x < -.1 ? -1 : 1 };
  ev('trick', type); return true;
}
export function launch(p) { Object.assign(p, newPlane(), { hp: p.hp }); }

// env: ground(x,z), normal(x,z,out), solid(pos) -> normal or null, ceiling, ev(name, data)
export function step(p, inp, st, dt, env) {
  p.t += dt; p.safe = Math.max(0, p.safe - dt);
  p.sx = damp(p.sx, inp.x, 6, dt); p.sy = damp(p.sy, inp.y, 6, dt);
  if (p.mode === 'runway') {
    if (inp.go) p.speed = Math.min(60, p.speed + 30 * dt);
    p.pos.z -= p.speed * dt; p.pos.y = RUNWAY.y + 1.9; p.pitch = damp(p.pitch, 0, 6, dt); p.bank = damp(p.bank, 0, 6, dt); p.yaw = 0;
    if (p.speed > 42) { p.mode = 'fly'; p.air = 0; env.ev('takeoff'); }
  } else if (p.mode === 'fly') fly(p, inp, st, dt, env);
  else if (p.mode === 'landing') {
    p.speed = Math.max(0, p.speed - 34 * dt); p.pitch = damp(p.pitch, 0, 8, dt); p.bank = damp(p.bank, 0, 8, dt);
    p.yaw = damp(p.yaw, Math.abs(p.yaw) > Math.PI / 2 ? Math.sign(p.yaw) * Math.PI : 0, 3, dt);
    dirOf(p.yaw, 0, p.fwd); p.pos.addScaledVector(p.fwd, p.speed * dt); p.pos.x = damp(p.pos.x, 0, 1.5, dt); p.pos.y = damp(p.pos.y, RUNWAY.y + 1.9, 12, dt);
    if (p.speed === 0) { p.mode = 'parked'; env.ev('parked'); }
  } else if (p.mode === 'auto') autoland(p, dt, env);
  p.quat.setFromEuler(e1.set(p.pitch + p.addPitch, p.yaw, p.bank + p.addRoll));
  dirOf(p.yaw, p.pitch + p.addPitch, p.fwd);
}

function fly(p, inp, st, dt, env) {
  p.air += dt;
  // boost
  p.boosting = inp.boost && !p.dry && p.boost > 0;
  if (p.boosting) { p.boost -= dt / 4.5; if (p.boost <= 0) { p.boost = 0; p.dry = true; } } else p.boost = Math.min(1, p.boost + dt / 10);
  if (p.dry && p.boost > .2) p.dry = false;
  // tricks
  p.addPitch = 0; p.addRoll = p.unroll; p.unroll = damp(p.unroll, 0, 6, dt);
  let side = 0;
  if (p.trick) {
    const k = p.trick, T0 = TRICKS[k.type]; k.t += dt; const u = Math.min(1, k.t / T0);
    if (k.type === 'roll') { p.addRoll = -k.dir * TAU * ease(u); side = k.dir * 26 * Math.sin(u * Math.PI); }
    if (k.type === 'loop') p.addPitch = TAU * u;
    if (k.type === 'uturn') p.addPitch = Math.PI * u;
    if (u >= 1) {
      if (k.type === 'uturn') { p.yaw = wrap(p.yaw + Math.PI); p.pitch = -p.pitch; p.unroll = Math.PI; p.addRoll = Math.PI; }
      p.addPitch = 0; if (k.type !== 'uturn') p.addRoll = 0;
      p.trick = null; p.boost = Math.min(1, p.boost + .22); env.ev('trickDone', k.type);
    }
  }
  const steady = !p.trick || p.trick.type === 'roll';
  // steering
  if (steady) p.yaw = wrap(p.yaw - p.sx * st.turn * (p.boosting ? .8 : 1) * dt);
  let want = p.sy * 1.12;
  if (p.air < 1.6) want = Math.max(want, .3);
  // a gentle hand on the stick when a hill is coming
  const look = p.speed * .9, gx = p.pos.x + p.fwd.x * look, gz = p.pos.z + p.fwd.z * look, need = env.ground(gx, gz) + 7 - (p.pos.y + p.fwd.y * look);
  if (need > 0 && steady && inp.y > -.6) want = Math.max(want, clamp(need / look, 0, .95));
  if (p.pos.y > env.ceiling) { want = Math.min(want, -.25); env.ev('ceiling'); }
  const far = Math.hypot(p.pos.x, p.pos.z);
  if (far > 2150 && p.pos.y < 900 || far > 2600) { const to = Math.atan2(p.pos.x, p.pos.z); p.yaw = wrap(p.yaw + clamp(wrap(to - p.yaw), -1, 1) * 1.6 * dt); env.ev('edge'); }
  if (steady) p.pitch = damp(p.pitch, want, 3.2, dt);
  p.bank = damp(p.bank, -p.sx * 1.05, 5, dt);
  // speed: diving is fast, climbing is slow
  let goal = p.boosting ? st.boost : st.cruise; goal -= Math.sin(p.pitch) * (p.boosting ? 8 : 20); if (p.trick) goal = Math.max(goal, 74);
  p.speed = damp(p.speed, goal, p.speed < goal ? 1.9 : .9, dt);
  dirOf(p.yaw, p.pitch + p.addPitch, p.fwd);
  p.vel.copy(p.fwd).multiplyScalar(p.speed).add(p.kick);
  if (side) { p.vel.x += Math.cos(p.yaw) * side; p.vel.z -= Math.sin(p.yaw) * side; }
  const lift = env.lift ? env.lift(p.pos) : 0; p.vel.y += lift;
  p.kick.multiplyScalar(Math.exp(-2.2 * dt));
  p.pos.addScaledVector(p.vel, dt);

  // things to touch
  const g = env.ground(p.pos.x, p.pos.z), floor = Math.max(g, 0), over = p.pos.y - floor;
  p.skim = over < 9 ? p.skim + dt : 0; if (p.skim > .2) p.boost = Math.min(1, p.boost + dt / 5);
  p.overWater = g < 0; p.over = over;
  if (Math.abs(p.pos.x) < RUNWAY.w && Math.abs(p.pos.z) < RUNWAY.half && p.pos.y < RUNWAY.y + 2.2 && p.vel.y < 1 && p.air > 3 && !p.trick) {
    const along = Math.abs(Math.cos(p.yaw)); 
    if (along > .8) { p.mode = 'landing'; env.ev('touchdown', { sink: -p.vel.y }); return; }
  }
  if (over < 1.8) {
    p.pos.y = floor + 1.9;
    const wet = g < 0; if (wet) n.set(0, 1, 0); else env.normal(p.pos.x, p.pos.z, n);
    bounce(p, n, wet ? 16 : 24); env.ev(wet ? 'skip' : 'bounce');
  }
  const s = env.solid && env.solid(p.pos, p);
  if (s) { bounce(p, s, 30); env.ev('bonk'); }
}
export function bounce(p, nrm, power) {
  p.trick = null; p.addPitch = 0;
  p.kick.copy(nrm).multiplyScalar(power); p.kick.y = Math.max(p.kick.y, power * .4);
  const flat = Math.hypot(nrm.x, nrm.z);
  if (flat > .45) { // a wall: swing the nose round so the plane is never stuck facing it
    const f = dirOf(p.yaw, 0), d = f.x * nrm.x + f.z * nrm.z;
    if (d < 0) { f.x -= 1.9 * d * nrm.x / flat; f.z -= 1.9 * d * nrm.z / flat; p.yaw = Math.atan2(-f.x, -f.z); }
  }
  p.pitch = Math.max(p.pitch, .28); p.unroll = p.unroll || (Math.random() < .5 ? .8 : -.8);
}

// A smooth curve from wherever you are down to the runway.
export function beginAuto(p) {
  if (p.mode !== 'fly') return;
  const end = V(0, RUNWAY.y + 2, 120), L = p.pos.distanceTo(end);
  p.auto = { a: p.pos.clone(), b: end, va: p.fwd.clone().multiplyScalar(L * .9), vb: V(0, -L * .18, -L * 1.3), t: 0, T: clamp(L / 85, 2.6, 8) };
  p.trick = null; p.addPitch = 0; p.addRoll = 0; p.unroll = 0; p.kick.set(0, 0, 0); p.mode = 'auto';
}
function autoland(p, dt, env) {
  const a = p.auto, at = (u, o) => {
    const u2 = u * u, u3 = u2 * u; o.set(0, 0, 0).addScaledVector(a.a, 2 * u3 - 3 * u2 + 1).addScaledVector(a.va, u3 - 2 * u2 + u).addScaledVector(a.b, -2 * u3 + 3 * u2).addScaledVector(a.vb, u3 - u2);
    if (u < .96) o.y = Math.max(o.y, env.ground(o.x, o.z) + 10 * (1 - u), 4); return o;
  };
  a.t += dt; const u = Math.min(1, a.t / a.T), k = ease(u) * .35 + u * .65, q = at(k, V()), d = q.clone().sub(p.pos), L = d.length();
  if (L > 1e-3) {
    const yaw = Math.atan2(-d.x, -d.z), dy = wrap(yaw - p.yaw);
    p.bank = damp(p.bank, clamp(dy * 6, -1, 1), 4, dt); p.yaw = wrap(p.yaw + dy * Math.min(1, dt * 8)); p.pitch = damp(p.pitch, Math.asin(clamp(d.y / L, -1, 1)), 6, dt); p.speed = damp(p.speed, L / dt, 5, dt);
  }
  p.pos.copy(q);
  if (u >= 1) { p.mode = 'landing'; p.speed = clamp(p.speed, 30, 62); env.ev('touchdown', { sink: 1, auto: true }); }
}
