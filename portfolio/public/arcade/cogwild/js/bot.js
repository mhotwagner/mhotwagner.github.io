// Puts robot parts together and moves them. The hero, the villagers and the brothers' robots are all made here.
import { T, Kit, MAT, inked, kit } from './ink.js';
import { PARTS, PAINTS, GOLD } from './parts.js';
import { clamp, ease, lerp, rnd } from './util.js';

const cache = new Map();
const paintOf = v => v === 'gold' ? GOLD : v;
const colours = l => ({ a: paintOf(l.a), b: paintOf(l.b), m: '#ccd6ea', k: '#2f2957' });
function geoFor(key, draw, c) { const k = `${key}|${c.a}|${c.b}`; let g = cache.get(k); if (!g) { const q = new Kit(); draw(q, c); g = q.parts.length ? q.geo() : null; if (cache.size > 500) cache.clear(); cache.set(k, g); } return g; }
const piece = (key, draw, c, o) => { const g = geoFor(key, draw, c); return g ? inked(g, { mat: MAT.bot, receive: false, ...o }) : new T.Group(); };

const eyeGlow = '#9dfcff';
const EYE = {
  dots: k => { for (const s of [-1, 1]) k.ball(.062, eyeGlow, s * .12, 0, 0, { sz: .5, sy: 1.25, glow: 1 }); },
  visor: k => k.box(.44, .1, .05, '#ff6a6a', 0, 0, 0, { glow: 1 }),
  big: k => { k.ball(.15, '#ffffff', 0, 0, 0, { sz: .4, glow: 1 }); k.ball(.07, '#1b1538', .02, 0, .045, { sz: .4 }); },
  sleepy: k => { for (const s of [-1, 1]) k.box(.13, .045, .04, eyeGlow, s * .13, 0, 0, { rz: s * .15, glow: 1 }); },
  cross: k => { for (const s of [-1, 1]) k.box(.16, .07, .05, '#ffd23b', s * .13, 0, 0, { rz: s * .42, glow: 1 }); },
  hearts: k => { for (const s of [-1, 1]) { for (const t of [-1, 1]) k.ball(.05, '#ff7ab8', s * .13 + t * .035, .02, 0, { sz: .5, glow: 1 }); k.cone(.075, .11, '#ff7ab8', s * .13, -.045, 0, { rz: Math.PI, sz: .4, glow: 1 }); } },
};
export const startLook = () => ({ legs: 'stompers', body: 'can', head: 'bucket', arm: 'clamps', back: 'none', a: PAINTS[0], b: PAINTS[2], eyes: 'dots' });

// look: {legs, body, head, arm, back, a, b, eyes}
export function makeBot(look, { extra } = {}) {
  const c = colours(look), L = PARTS[look.legs] || PARTS.stompers, B = PARTS[look.body] || PARTS.can, H = PARTS[look.head] || PARTS.bucket, A = PARTS[look.arm] || PARTS.clamps, K = PARTS[look.back] || PARTS.none;
  const g = new T.Group(), tilt = new T.Group(), hip = new T.Group(); g.add(tilt); tilt.add(hip); hip.position.y = L.h;
  const bot = { g, tilt, hip, L, B, H, A, K, look: { ...look }, t: rnd(9), blink: rnd(3), swing: 9, swingLen: .3, spin: 0, wingT: 0 };
  bot.body = piece(B.id, B.draw, c); hip.add(bot.body);
  bot.head = new T.Group(); bot.head.position.y = B.h; bot.head.add(piece(H.id, H.draw, c)); hip.add(bot.head);
  bot.eyes = piece('eye' + (look.eyes || 'dots'), EYE[look.eyes] || EYE.dots, c, { line: null }); bot.eyes.position.set(...H.eye); bot.head.add(bot.eyes);
  const arm = (s, tool) => { const a = new T.Group(); a.position.set(s * (B.w / 2 + .07), B.h * .74, 0); a.add(piece('upper', (k, c) => { k.ball(.12, c.b, 0, 0, 0); k.cyl(.055, .055, .32, c.m, 0, -.2, 0); }, c)); const t = piece(tool.id, tool.draw, c); a.add(t); a.tool = t; hip.add(a); return a; };
  bot.armL = arm(1, PARTS.clamps); bot.armR = arm(-1, A);
  bot.back = piece(K.id, K.draw, c); bot.back.position.set(0, B.h * .5, -B.d / 2); hip.add(bot.back);
  if (K.wing) { bot.wing = piece(K.id + 'w', K.wing, c); bot.wing.scale.setScalar(.01); bot.wing.visible = false; bot.back.add(bot.wing); }
  bot.feet = [];
  if (L.one) { const w = piece(L.id, L.one, c); if (L.gait === 'wheel') { const ax = new T.Group(); ax.position.y = -.29; w.position.y = .29; ax.add(w); hip.add(ax); bot.roll = ax; hip.add(piece('fork', L.fork, c)); } else { hip.add(w); bot.skirt = w; } }
  else if (L.legs) for (let i = 0; i < L.legs; i++) { const f = piece(L.id, L.leg, c), s = i % 2 ? 1 : -1, r = Math.floor(i / 2) - 1; f.position.set(s * .2, .04, r * .16); f.base = s * (Math.PI / 2 - r * .6); f.rotation.y = f.base; f.i = i; hip.add(f); bot.feet.push(f); }
  else for (const s of [-1, 1]) { const f = piece(L.id, L.leg, c); f.position.set(s * .19, 0, 0); f.s = s; hip.add(f); bot.feet.push(f); }
  if (extra) { const e = kit(k => extra(k, c)).geo(); const m = inked(e, { mat: MAT.bot, receive: false }); bot.head.add(m); }
  bot.high = L.h + B.h + H.h; return bot;
}

// s: {speed 0..1+, vy, air, turn, act: name, aim}
export function moveBot(b, dt, s = {}) {
  const v = clamp(s.speed || 0, 0, 1.4), L = b.L; b.t += dt; b.ph = (b.ph || 0) + dt * (4 + v * 9) * (v > .05 ? 1 : 0); const sw = Math.sin(b.ph), moving = v > .05, air = !!s.air; b.mv = lerp(b.mv || 0, moving ? v : 0, ease(10, dt));
  const breathe = Math.sin(b.t * 2.6) * .012; let bob = breathe, lean = b.mv * .14, roll = 0;
  if (L.gait === 'walk') { for (const f of b.feet) { const k = Math.sin(b.ph + (f.s > 0 ? 0 : Math.PI)); f.rotation.x = air ? (f.s > 0 ? -.7 : .5) : -k * .85 * b.mv; f.position.y = air ? .08 : Math.max(0, Math.cos(b.ph + (f.s > 0 ? 0 : Math.PI))) * .13 * b.mv; } bob += Math.abs(sw) * .07 * b.mv; roll = sw * .05 * b.mv; }
  if (L.gait === 'hop') { const c = air ? 1.35 : 1 - Math.abs(sw) * .25 * b.mv + breathe * 2 - (s.charge || 0) * .5; b.legS = lerp(b.legS || 1, c, ease(18, dt)); for (const f of b.feet) { f.scale.y = b.legS; f.rotation.x = air ? .2 : Math.sin(b.ph + (f.s > 0 ? 0 : 2.4)) * -.4 * b.mv; } bob += (Math.min(1, b.legS) - 1) * .5; }
  if (L.gait === 'wheel') { b.roll.rotation.x += dt * v * 26; lean = b.mv * .3 - clamp((s.slow || 0) * .5, 0, .5); roll = -clamp(s.turn || 0, -1, 1) * .35 * b.mv; bob += Math.sin(b.t * 26) * .008 * b.mv; }
  if (L.gait === 'hover') { bob += .1 + Math.sin(b.t * 3.3) * .05; b.skirt.rotation.y += dt * 3; roll = -clamp(s.turn || 0, -1, 1) * .2 * b.mv; lean = b.mv * .24; }
  if (L.gait === 'spider') { for (const f of b.feet) { const k = Math.sin(b.ph * 1.4 + (f.i % 2 ? Math.PI : 0) + f.i * .5 * Math.PI); f.rotation.y = f.base + k * .28 * b.mv; f.rotation.x = air ? -.5 : -Math.max(0, Math.cos(b.ph * 1.4 + (f.i % 2 ? Math.PI : 0) + f.i * .5 * Math.PI)) * .3 * b.mv; } bob += Math.sin(b.ph * 2.8) * .02 * b.mv; lean = 0; }
  // squash and stretch when landing or jumping
  b.sq = lerp(b.sq || 0, 0, ease(12, dt)); const q = 1 - b.sq; b.tilt.scale.set(1 + b.sq * .5, q, 1 + b.sq * .5);
  b.hip.position.y = L.h + bob; b.tilt.rotation.x = lerp(b.tilt.rotation.x, s.lean ?? lean, ease(9, dt)); b.tilt.rotation.z = lerp(b.tilt.rotation.z, roll, ease(9, dt));
  b.head.rotation.x = lerp(b.head.rotation.x, -b.tilt.rotation.x * .7 + (s.nod || 0), ease(8, dt)); b.head.rotation.y = lerp(b.head.rotation.y, s.look || 0, ease(6, dt)); b.head.position.y = b.B.h + Math.sin(b.t * 2.6 - .8) * .012 + (s.air ? .04 : 0);
  // arms
  let ax = -sw * .8 * b.mv, lx = sw * .8 * b.mv, rz = -.12, lz = .12; if (L.gait !== 'walk') { ax = lx = b.mv * .7; } if (air) { ax = lx = -.6; rz = -.9; lz = .9; }
  if (s.dance) { const d = b.t * 8; ax = -2 + Math.sin(d) * .7; lx = -2 - Math.sin(d) * .7; b.hip.position.y += Math.abs(Math.sin(d)) * .12; b.tilt.rotation.z = Math.sin(d) * .16; b.head.rotation.z = -Math.sin(d) * .2; } else b.head.rotation.z = lerp(b.head.rotation.z, 0, ease(8, dt));
  if (s.wave) { lx = -2.7; lz = .3 + Math.sin(b.t * 11) * .35; } if (s.carry) { ax = lx = -1.75; rz = lz = 0; }
  b.swing += dt; const u = b.swing / b.swingLen;
  if (u < 1) { if (b.act === 'slam') { ax = u < .45 ? lerp(-.2, -3.1, u / .45) : lerp(-3.1, -.5, clamp((u - .45) / .18)); } else if (b.act === 'fist' || b.act === 'bubble') ax = -1.57 + (u < .3 ? (u / .3) * .3 : .3 * (1 - u)); else { ax = u < .25 ? lerp(-.4, .7, u / .25) : lerp(.7, -1.9, clamp((u - .25) / .25)); rz = .1; b.tilt.rotation.x += Math.sin(u * Math.PI) * .12; } }
  if (s.hold) { ax = -1.5; rz = 0; b.armR.position.x += 0; }
  const e = ease(u < 1 ? 40 : 14, dt); b.armR.rotation.x = lerp(b.armR.rotation.x, ax, e); b.armL.rotation.x = lerp(b.armL.rotation.x, lx, ease(14, dt)); b.armR.rotation.z = lerp(b.armR.rotation.z, rz, e); b.armL.rotation.z = lerp(b.armL.rotation.z, lz, ease(14, dt));
  if (b.A.spins) { b.spin = lerp(b.spin, s.hold ? 30 : 0, ease(6, dt)); b.armR.tool.rotation.y += b.spin * dt; }
  b.blink -= dt; if (b.blink < 0) b.blink = rnd(1.5, 5); b.eyes.scale.y = b.blink < .12 && b.look.eyes !== 'visor' ? .1 : 1;
  if (b.wing) { b.wingT = lerp(b.wingT, s.glide ? 1 : 0, ease(14, dt)); b.wing.visible = b.wingT > .03; b.wing.scale.setScalar(Math.max(.01, b.wingT)); }
}
export const swing = (b, act, len) => { b.act = act; b.swing = 0; b.swingLen = len; };
