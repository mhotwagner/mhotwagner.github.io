// The whole game as a pure function of three tapes. Same tapes in, same show out.
// No Math.random and no clock in here: that is what lets three turns on one iPad play back as one.
export const HAND_END = 900, TRUCK_END = 1320, PLANE_END = 1500, POKE = 1560, TOTAL = 1800; // ticks, 60 a second
export const PAD = { x: 0, z: 7 }, EDGE = 8.7, SKY = 6.5, MAX_GIFTS = 24, STACK = 5;
const CAKE_R = 3.3, TRUCK_V = 9 / 60, PLANE_V = 12 / 60, GOLD = 2.399963;

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const newTapes = () => ({ hand: null, truck: null, plane: null });

export function newState() {
  return { tick: 0, gifts: [], slaps: [], lit: 0, caught: 0, hatched: 0, lastDrop: 0, ev: [],
    truck: { x: -5, z: 4.5, a: 0.6, stack: [], next: 0 }, plane: { x: 6.5, z: -5, a: 2.4, bank: 0, y: SKY } };
}

// Any point a toddler can hit becomes a fair landing spot on the grass.
export function fairSpot(x, z) {
  let r = Math.hypot(x, z);
  if (!Number.isFinite(r) || r < 0.01) { x = 0; z = 1; r = 1; }
  const k = Math.min(EDGE, Math.max(CAKE_R + 0.6, r)) / r;
  return { x: x * k, z: z * k };
}

function drop(s, x, z, auto) {
  let p = fairSpot(x, z);
  for (let i = 1; i < 14 && s.gifts.some(g => (g.s === 'fall' || g.s === 'ground') && dist(g, p) < 1.15); i++)
    p = fairSpot(x + Math.cos(i * GOLD) * i * 0.55, z + Math.sin(i * GOLD) * i * 0.55);
  s.gifts.push({ id: s.gifts.length, s: 'fall', x: p.x, y: 13, z: p.z, t: s.tick, auto });
  s.lastDrop = s.tick;
}

function steerTo(o, to, v, turn) {
  const dx = to[0] - o.x, dz = to[1] - o.z, d = Math.hypot(dx, dz);
  if (d < 0.12) return 0;
  const m = Math.min(v, d * 0.16);
  o.x += dx / d * m; o.z += dz / d * m;
  let da = Math.atan2(dx, dz) - o.a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  o.a += da * turn;
  return da;
}

export function step(s, tapes) {
  const t = s.tick; s.ev = [];
  // The hand: every slap does something. Some make presents, extra ones make confetti.
  if (tapes.hand && t < HAND_END) {
    for (const k of tapes.hand) if (k.t === t) {
      const p = fairSpot(k.x, k.z), room = s.gifts.length < MAX_GIFTS && t - s.lastDrop >= 8;
      s.slaps.push({ t, x: p.x, z: p.z });
      if (room || !s.gifts.length) drop(s, k.x, k.z, false);
      s.ev.push({ k: 'slap', ...p, gift: room });
    }
    // Wandered off? The island quietly drops a present so the others always have a game.
    if (t - s.lastDrop > 80 && s.gifts.length < MAX_GIFTS) { const a = t * 0.37; drop(s, Math.cos(a) * 6.4, Math.sin(a) * 6.4, true); }
  }
  // The truck: drives, scoops, dumps on the trampoline.
  const tr = s.truck, mt = tapes.truck && tapes.truck[Math.min(t, TRUCK_END)];
  if (mt) {
    steerTo(tr, mt, TRUCK_V, 0.16);
    const r = Math.hypot(tr.x, tr.z), lim = Math.min(9.4, Math.max(CAKE_R + 0.5, r)) / (r || 1);
    tr.x *= lim; tr.z *= lim;
    for (const g of s.gifts) if (g.s === 'ground' && tr.stack.length < STACK && dist(g, tr) < 1.55) {
      g.s = 'truck'; tr.stack.push(g.id); s.ev.push({ k: 'scoop', x: g.x, z: g.z, n: tr.stack.length });
    }
    if (tr.stack.length && dist(tr, PAD) < 2 && t >= tr.next) {
      const g = s.gifts[tr.stack.pop()], a = g.id * GOLD + 0.7, r2 = 4.2 + (g.id * 1.7) % 4;
      Object.assign(g, { s: 'fly', t, fx: PAD.x, fz: PAD.z, tx: Math.cos(a) * r2, tz: Math.sin(a) * r2 });
      tr.next = t + 15; s.ev.push({ k: 'launch', x: PAD.x, z: PAD.z });
    }
  }
  // The plane: flies, catches what the truck threw.
  const pl = s.plane, ct = tapes.plane && tapes.plane[Math.min(t, PLANE_END)];
  if (ct) { const da = steerTo(pl, ct, PLANE_V, 0.13); pl.bank += (Math.max(-1, Math.min(1, -da)) - pl.bank) * 0.12; }

  for (const g of s.gifts) {
    const n = t - g.t;
    if (g.s === 'fall') {
      g.y = Math.max(0.45, 13 - 0.0095 * n * n);
      if (g.y === 0.45) { g.s = 'ground'; s.ev.push({ k: 'land', x: g.x, z: g.z }); }
    } else if (g.s === 'fly') {
      const u = n / 50; g.x = g.fx + (g.tx - g.fx) * u; g.z = g.fz + (g.tz - g.fz) * u;
      g.y = 0.6 + (SKY + 1.2) * Math.sin(Math.min(1, u) * Math.PI * 0.5);
      if (n >= 50) { g.s = 'float'; g.t = t; }
    } else if (g.s === 'float') {
      g.y = SKY + 1.8 - n * 0.026; g.x += Math.sin((t + g.id * 40) * 0.03) * 0.008;
      if (g.y <= 0.4) { g.s = 'hatch'; g.y = 0; g.t = t; s.hatched++; s.ev.push({ k: 'hatch', x: g.x, z: g.z }); }
    }
    if ((g.s === 'float' || g.s === 'fly' && n > 25) && ct && dist(g, pl) < 1.9) {
      Object.assign(g, { s: 'home', t, fx: g.x, fy: g.y, fz: g.z }); s.caught++; s.ev.push({ k: 'catch', x: g.x, y: g.y, z: g.z, n: s.caught });
    } else if (g.s === 'home') {
      const u = Math.min(1, n / 36); g.x = g.fx * (1 - u); g.z = g.fz * (1 - u); g.y = g.fy + (5 - g.fy) * u + Math.sin(u * Math.PI) * 2;
      if (u === 1) { g.s = 'done'; s.lit = Math.min(6, s.lit + 1); s.ev.push({ k: 'candle', n: s.lit }); }
    }
  }
  // The hand always gets the last touch: whatever is still dark, it lights.
  if (t === POKE) { s.slaps.push({ t, x: 0, z: 0, cake: true }); }
  if (t === POKE + 9) { s.lit = 6; s.ev.push({ k: 'finale' }); }
  s.tick++;
  return s;
}

// Stand-in players, for the title screen, for trying the show alone, and for testing.
export function botHand(seed = 7) {
  const out = []; let r = seed * 9301 + 49297;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let t = 30; t < HAND_END - 20; t += 12 + Math.floor(rnd() * 90)) { const a = rnd() * 6.283, d = 3 + rnd() * 6; out.push({ t, x: Math.cos(a) * d, z: Math.sin(a) * d }); }
  return out;
}
export function botTruck(s) {
  const tr = s.truck, near = s.gifts.filter(g => g.s === 'ground').sort((a, b) => dist(a, tr) - dist(b, tr))[0];
  const goal = tr.stack.length >= 4 || (tr.stack.length && (!near || s.tick > TRUCK_END - 200 || dist(tr, PAD) < 2)) ? PAD : near || { x: tr.x, z: tr.z };
  // steer round the cake
  const mx = (tr.x + goal.x) / 2, mz = (tr.z + goal.z) / 2, m = Math.hypot(mx, mz);
  if (m < 3.6 && dist(tr, goal) > 5) { const k = 6 / (m || 1); return m < 0.2 ? [6, 0] : [mx * k, mz * k]; }
  return [goal.x, goal.z];
}
export function botPlane(s) {
  const f = s.gifts.filter(g => g.s === 'float' || g.s === 'fly').sort((a, b) => (dist(a, s.plane) + a.y * .3) - (dist(b, s.plane) + b.y * .3))[0];
  if (f) return [f.s === 'fly' ? f.tx : f.x, f.s === 'fly' ? f.tz : f.z];
  const a = s.tick * 0.012; return [Math.cos(a) * 7, Math.sin(a) * 7];
}
export function autoTape(who, tapes) {
  if (who === 'hand') return botHand(tapes.seed || 7);
  const t = { ...tapes, [who]: [] }, s = newState(), end = who === 'truck' ? TRUCK_END : PLANE_END, bot = who === 'truck' ? botTruck : botPlane;
  if (who === 'truck') t.plane = null;
  while (s.tick <= end) { t[who].push(bot(s)); step(s, t); }
  return t[who];
}
