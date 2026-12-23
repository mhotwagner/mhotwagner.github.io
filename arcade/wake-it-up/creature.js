// You: the thing you built, its physics, and what its parts do to other things.
let P = null; // the player's save: items, shelf, slot, found, nuts, goals, bots, eggs, wall
let bod = group(scene), rest = 1.5, spot = V(0, 0, 0), mode = 'title', clock = 0;
const me = {body: null, S: 1, com: V(), sup: [], fwd: V(0, 0, 1), power: false, was: false, pos: V(), pr: 2, kmh: 0, on: false, up: 1, moved: 0, air: 0, stuck: 0, right: 0, safe: 0, zip: 0, bonk: 0, bubble: 0};
const bubble = new T.Mesh(G.ball, new T.MeshStandardMaterial({color: 0x66e8ff, transparent: true, opacity: .28, roughness: .05, depthWrite: false})); bubble.visible = false; scene.add(bubble);
const has = t => P.items.some(i => i[0] === t);
function rebuild() { scene.remove(bod); bod = group(scene); rest = buildInto(bod, P.items); bod.position.set(spot.x, spot.y + rest, spot.z); }

function embody(S, at, q) { // give the creature a physical body at size S
  if (me.body) world.remove(me.body); let mass = 0; const com = me.com.set(0, 0, 0); for (const i of P.items) { const m = PARTS[i[0]].mass; mass += m; com.addScaledVector(V(i[1], i[2], i[3]), m); } com.divideScalar(mass);
  const b = me.body = new C.Body({mass, collisionFilterGroup: 16, collisionFilterMask: 15}), h = new C.Box(new C.Vec3(.5 * S, .5 * S, .5 * S)), ball = new C.Sphere(.34 * S); b.allowSleep = false; b.linearDamping = .04; b.angularDamping = .3; if (has('Leg') || has('Wheel')) b.material = slick;
  me.pr = .8; for (const i of P.items) { const o = V(i[1], i[2], i[3]).sub(com).multiplyScalar(S); me.pr = Math.max(me.pr, o.length() + .5 * S); if (i[0] === 'Brick') b.addShape(h, cv(o)); else if (!['Eye', 'Wing', 'Leg', 'Wheel'].includes(i[0])) b.addShape(ball, cv(o)); }
  b.position.copy(cv(at)); if (q) b.quaternion.copy(q); world.addBody(b); me.S = S;
}
function wake() {
  rebuild(); embody(1, V()); for (const g of bod.children) { g.position.sub(me.com); const u = g.userData; if (u.o) u.o.sub(me.com); u.lost = 0; } me.sup = bod.children.filter(g => g.userData.dir);
  me.body.position.set(spot.x + me.com.x, spot.y + rest + me.com.y + .05, spot.z + me.com.z); me.body.velocity.y = 4; me.pos.copy(vv(me.body.position));
  Object.assign(me, {power: false, was: false, moved: 0, air: 0, stuck: 0, right: 0, safe: 0, zip: 0, bonk: 2, bubble: 0}); me.fwd.set(0, 0, 1); mode = 'play'; seen.clear();
}
function sleepNow() { if (me.body) world.remove(me.body); me.body = null; me.S = 1; mode = 'build'; me.power = false; bubble.visible = false; rebuild(); }
function mega() { const b = me.body, S = me.S > 1 ? 1 : 3.2, p = vv(b.position), v = b.velocity.clone(), q = b.quaternion.clone(); p.y = groundAt(p.x, p.z, p.y + 1) + (rest + me.com.y) * S + .3; embody(S, p, q); me.body.velocity.copy(v); me.body.velocity.y = 5; me.bonk = 1.5; ring(V(p.x, p.y - rest * S, p.z), 16, 0xffd12e, 26); shake = .8; if (S > 1) { sfx.roar(); find('mega'); } else tone(700, .5, 'triangle', .15, 150); }

const spinIt = (a, k) => { const w = me.body.angularVelocity; w.x += a.x * k; w.y += a.y * k; w.z += a.z * k; };
function shove(f, r) { const b = me.body; b.force.x += f.x; b.force.y += f.y; b.force.z += f.z; if (!r) return; const t = r.clone().cross(f); b.torque.x += t.x; b.torque.y += t.y; b.torque.z += t.z; }
function reach(o, d, len) { let best = d.y < -.05 ? o.y / -d.y : 99; if (best < 0) best = 0; const h = cast(o, o.clone().addScaledVector(d, len + .3), 6); if (h) best = Math.min(best, o.distanceTo(h)); return best; }

function physics(dt, want) {
  const b = me.body, S = me.S, q = new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), vel = vv(b.velocity), w = vv(b.angularVelocity), pos = me.pos.copy(vv(b.position)), m = b.mass, up = UP.clone().applyQuaternion(q), go = want.length(), power = me.power, edge = power && !me.was; me.was = power;
  let on = 0, legs = 0, wheels = 0; const n = Math.max(1, me.sup.filter(g => g.userData.dir.y < 0 && !g.userData.lost).length), base = (rest + me.com.y) * S, floorY = groundAt(pos.x, pos.z, pos.y + .2);
  for (const g of me.sup) {
    const u = g.userData; if (u.lost) { u.on = false; continue; } const r = u.o.clone().multiplyScalar(S).applyQuaternion(q), d = u.dir.clone().applyQuaternion(q), len = u.len * S, dist = reach(pos.clone().add(r), d, len); u.d = Math.min(dist, len) / S; u.on = dist < len;
    if (!u.on) continue; on++; if (u.t === 'Leg') legs++; if (u.t === 'Wheel') wheels++;
    const k = m * GRAV / n / (len * .1), c = 1.1 * Math.sqrt(k * m / n), v = vel.clone().add(w.clone().cross(r)).dot(d); shove(V(0, clamp(k * (len - dist) + c * v, 0, m * GRAV * 3 / n), 0), r);
  }
  const land = on > 0, hi = pos.y - floorY, zip = S > 1 ? 1.9 : 1, speed = (land ? (legs * 7 + wheels * 12 + (on - legs - wheels) * 5) / on : 9) * zip; if (go > .1) me.fwd.lerp(want.clone().normalize(), .14).normalize();
  const flying = !land && hi > base + 1, tipped = !me.sup.length || up.y < .4, lifter = P.items.some(i => i[0] === 'Rocket' && i[5] < 0), pusher = has('Rocket') || has('Prop'); me.zip = Math.max(0, me.zip - dt);
  if ((land || flying) && !me.zip) { const g = go < .1 && power && pusher ? .4 : land ? 7 : go < .1 ? 3 : 1.8, f = V(want.x * speed - vel.x, 0, want.z * speed - vel.z).multiplyScalar(m * g); if (go > .1 && power && pusher && vel.dot(want) > speed * go) f.multiplyScalar(.12); if (land || go > .1) shove(f.clampLength(0, m * 38 * zip)); }
  if (land || flying || !tipped) { spinIt(up.clone().cross(UP), (land ? 95 : 30) * dt); spinIt(V(w.x, 0, w.z), (land ? -11 : -4) * dt); const f = V(0, 0, 1).applyQuaternion(q).setY(0); if (go > .1 && f.length() > .2) { f.normalize(); const e = Math.atan2(f.z * me.fwd.x - f.x * me.fwd.z, f.dot(me.fwd)); spinIt(UP, (clamp(e * 7, -5, 5) - w.y) * (land ? 9 : 4) * dt); } else if (land) spinIt(UP, -w.y * 5 * dt); }
  else if (power && lifter) { me.right = up.y < .3 ? .15 : me.right; spinIt(up.y < -.95 ? V(0, 0, 1) : up.clone().cross(UP).normalize(), 40 * dt); spinIt(V(w.x, 0, w.z), -3 * dt); if (hi < base + 1 && up.y < .3) shove(V(0, m * GRAV * .9, 0)); }
  else if (go > .1) { spinIt(V(want.z, 0, -want.x), 34 * dt); if (vel.length() < 6 * zip) shove(want.clone().multiplyScalar(m * 14).setY(m * 3)); } // no legs? it rolls and flops along
  if (!land && hi < base + 1 && up.y < .35 && (me.sup.length || power) && vel.length() < 1.5) { me.stuck += dt; if (me.stuck > .8) { me.stuck = 0; me.right = .45; b.velocity.y = 8; const a = up.clone().cross(UP); if (a.length() < .1) a.set(0, 0, 1); a.normalize().multiplyScalar(7); b.angularVelocity.set(a.x, a.y, a.z); sfx.boing(); } }
  me.right = Math.max(0, me.right - dt); if (me.right) spinIt(up.clone().cross(UP), 160 * dt);

  let lift = 0; const springs = P.items.filter(i => i[0] === 'Spring').length;
  for (const g of bod.children) {
    const u = g.userData; if (u.lost) continue; const r = g.position.clone().multiplyScalar(S).applyQuaternion(q), nn = u.n.clone().applyQuaternion(q); u.wp = pos.clone().add(r); u.wn = nn.clone();
    if (u.t === 'Rocket' && power && !me.right) shove(nn.multiplyScalar(-78 * clamp(1 - (pos.y - 27) / 12, 0, 1)), r);
    if (u.t === 'Prop' && power && !me.right) { const k = clamp(1 - vel.dot(nn) / 13, 0, 1) * clamp(1 - (pos.y - 27) / 12, 0, 1); shove(nn.multiplyScalar(95 * k), r); }
    if (u.t === 'Prop' && !power && u.n.y > 0 && vel.y < -4) lift += m * GRAV * .8;
    if (u.t === 'Wing') { if (power) lift += 9.5 * clamp(1 - (pos.y - 25) / 12, 0, 1); if (vel.y < -2) lift += 1.2 * -vel.y; }
    if (u.t === 'Spring' && power && !u.cool && reach(u.wp, nn, 1.1 * S) < 1.35 * S) { u.cool = .55; const j = nn.multiplyScalar(-15 * (S > 1 ? 1.6 : 1) / (1 + m * .06) / Math.sqrt(springs)); b.velocity.x += j.x; b.velocity.y += j.y; b.velocity.z += j.z; sfx.boing(); find('hop'); }
  }
  if (lift) shove(V(0, lift, 0));
  if (edge && !me.zip && !['Rocket', 'Spring', 'Wing', 'Prop', 'Hammer', 'Cannon', 'Laser', 'Honker'].some(has)) { me.zip = .45; const f = me.fwd; b.velocity.x += f.x * 13 * zip; b.velocity.z += f.z * 13 * zip; b.velocity.y += 4; tone(140, .3, 'sawtooth', .1, 320); } // nothing fancy? it headbutts
  const far = Math.hypot(pos.x, pos.z); if (far > 178) shove(V(-pos.x, 0, -pos.z).multiplyScalar(m * (far - 178) * .4 / far * 10));
  if (b.angularVelocity.norm() > 11) b.angularVelocity.scale(.92, b.angularVelocity);

  // Hot!
  if (inLava(pos.x, pos.z) && hi < base + .25 && pos.y < base + 3) { const d = spot.clone().sub(pos).setY(0); b.velocity.set(d.x * .75, 13, d.z * .75); sfx.sizzle(); burst(V(pos.x, .4, pos.z), 16, [0xffc21f, 0xff5a12, 0x4a2a30], 6); find('hot'); me.bonk = 0; ouch(1, null); }
  else if ((land || (Math.abs(vel.y) < .6 && hi < base + .6)) && !inLava(pos.x, pos.z) && (me.safe += dt) > .5) { me.safe = 0; spot.set(pos.x, floorY, pos.z); }

  me.kmh = Math.hypot(vel.x, vel.z); me.on = land; me.up = up.y; me.vel = vel; me.moved += me.kmh * dt; me.air = land ? 0 : me.air + dt; me.hi = hi;
  if (land && me.moved > 5) { if (legs) find('walk'); if (wheels) find('roll'); }
  if (me.air > .8 && hi > base + 6) find('fly'); if (pos.y > 27) find('high'); if (me.air > .3 && up.y < -.6 && hi > 2) find('flip'); if (pos.distanceTo(V(HOOP.x, HOOP.y, HOOP.z)) < 3) find('hoop');
  for (const l of loose) if (!l.hit && !l.eaten && Math.abs(l.b.position.x - l.home.x) + Math.abs(l.b.position.y - l.home.y) + Math.abs(l.b.position.z - l.home.z) > 1) { l.hit = true; if (rnd() < .5) dropNuts(vv(l.b.position), 1); } if (loose.filter(l => l.hit).length >= 4) find('smash');
  world.step(dt);
}

/* ---------- Shots ---------- */
const shots = [];
function shoot(p, v, mine, dmg = 1.5, r = .34, color = 0xffd12e) { const m = add(scene, 'ball', mine ? mat(color) : glow(color), p.x, p.y, p.z, r); shots.push({m, p: p.clone(), v, mine, dmg, r, t: 2.6}); }
function moveShots(dt) {
  for (const s of shots) {
    const a = s.p.clone(); s.t -= dt; s.v.y -= (s.mine ? 5 : 4) * dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); let boom = s.p.y < .15 || !!cast(a, s.p, 2);
    if (s.mine) { for (const f of targets(s.p, 9)) if (s.p.distanceTo(f.pos) < f.r + s.r + .2) { damage(f, s.dmg, s.v, 5); boom = true; break; } for (const l of loose) if (!l.eaten && vv(l.b.position).distanceTo(s.p) < .8 + s.r) { l.b.wakeUp(); l.b.velocity.set(s.v.x * .5, 5, s.v.z * .5); boom = true; } }
    else if (me.body && nearestBit(s.p) < s.r + .65 * me.S) { ouch(s.dmg, s.v); boom = true; }
    if (boom) { s.t = 0; burst(s.p, 7, s.mine ? [0xffd12e, 0xff8a1f, 0xffffff] : [0xb57bff, 0x7dff6a], 4, .22); }
    if (s.t <= 0) scene.remove(s.m);
  }
  for (let i = shots.length; i--;) if (shots[i].t <= 0) shots.splice(i, 1);
}
const nearestBit = p => { let d = 99; for (const g of bod.children) { const u = g.userData; if (u.wp && !u.lost) d = Math.min(d, u.wp.distanceTo(p)); } return d; };

/* ---------- What the parts do ---------- */
const beams = [0, 1, 2].map(() => { const m = new T.Mesh(G.cyl, new T.MeshBasicMaterial({color: 0xff2b4e, transparent: true, opacity: .85})); m.visible = false; scene.add(m); return m; });
function fight(dt) {
  const S = me.S, near = targets(me.pos, me.pr + 12), power = me.power; let beam = 0; me.bonk = Math.max(0, me.bonk - dt); me.bubble = Math.max(0, me.bubble - dt);
  for (const f of near) f.d = nearestBit(f.pos) - f.r;
  const aim = (from, dir, range, cone) => { let best = null, s = cone; for (const f of targets(from, range)) { if (f.kind === 'wall' && best) continue; const d = f.pos.clone().sub(from), k = d.normalize().dot(dir); if (k > s) { s = k; best = f; } } return best; };
  for (const g of bod.children) {
    const u = g.userData; if (u.lost || !u.wp) continue; u.busy = false; const p = u.wp;
    if (u.t === 'Jaws') { for (const f of near) if (!u.cool && p.distanceTo(f.pos) < f.r + 1.8 * S) { u.cool = .42; u.chomp = 1; damage(f, 1.4 * (S > 1 ? 3 : 1), u.wn, 4); tone(240, .12, 'square', .08, 90); }
      for (const l of loose) if (!l.eaten && !u.cool && vv(l.b.position).distanceTo(p) < 1.5 * S) { l.eaten = .001; l.by = g; l.b.collisionFilterMask = 0; u.chomp = 1; u.cool = .2; tone(240, .12, 'square', .08, 90); tone(120, .3, 'sawtooth', .06, 60, .28); find('yum'); dropNuts(p, 1); break; } }
    if (u.t === 'Drill') for (const f of near) if (p.distanceTo(f.pos) < f.r + 1.3 * S) { u.busy = true; if (!u.cool) { u.cool = .16; damage(f, .7, u.wn, 1); burst(p.clone().addScaledVector(u.wn, .8), 3, [0xffd12e, 0xffffff], 4, .14); tone(90 + Math.random() * 40, .1, 'sawtooth', .06); } }
    if (u.t === 'Hammer' && power && !u.cool) { u.cool = .7; tone(300, .12, 'sine', .08, 700); const hit = near.filter(f => p.distanceTo(f.pos) < f.r + 2.5 * S); for (const f of hit) damage(f, 3 * (S > 1 ? 2 : 1), f.pos.clone().sub(me.pos), 11); if (hit.length) { sfx.clang(); shake = Math.max(shake, .35); } for (const l of loose) if (!l.eaten && vv(l.b.position).distanceTo(p) < 2.4 * S) { l.b.wakeUp(); const d = vv(l.b.position).sub(me.pos).normalize(); l.b.velocity.set(d.x * 11, 7, d.z * 11); } }
    if (u.t === 'Cannon' && power && !u.cool) { u.cool = .55; const f = aim(p, u.wn, 32, .55), d = f ? f.pos.clone().sub(p).normalize() : u.wn.clone(); d.y += f ? p.distanceTo(f.pos) * .0025 : .05; shoot(p.clone().addScaledVector(u.wn, .9 * S), d.multiplyScalar(34).addScaledVector(me.vel, .3), true, 1.6 * (S > 1 ? 3 : 1), .34 * (S > 1 ? 2.6 : 1), COLORS[(shots.length + 1) % 6]); const v = me.body.velocity, k = 1.6 / Math.max(1, me.body.mass * .25); v.x -= u.wn.x * k; v.y -= u.wn.y * k; v.z -= u.wn.z * k; sfx.shoot(); }
    if (u.t === 'Honker' && power && !u.cool) { u.cool = 1.2; sfx.honk(); find('honk'); ring(p, 9 * S, 0xffd12e, 24); for (const f of near) if (f.kind !== 'wall' && p.distanceTo(f.pos) < 9 * S + f.r) { damage(f, 1, f.pos.clone().sub(p), 12); f.stun = 1.6; } for (const l of loose) { const d = vv(l.b.position).sub(p); if (!l.eaten && d.length() < 7 * S) { l.b.wakeUp(); d.normalize(); l.b.velocity.set(d.x * 9, 6, d.z * 9); } } }
    if (u.t === 'Laser' && power && beam < 3) { const f = aim(p, u.wn, 19 * S, .2); if (f) { const m = beams[beam++], d = f.pos.clone().sub(p), n = d.length(); m.visible = true; m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize()); m.scale.set(.09 * S, n, .09 * S); if (!u.cool) { u.cool = .2; damage(f, .75 * (S > 1 ? 3 : 1), d, 1); sfx.zap(); burst(f.pos, 2, [0xff2b4e, 0xffffff], 3, .14); } } }
  }
  for (let i = beam; i < 3; i++) beams[i].visible = false;
  for (const f of near) { // ramming, headbutting and landing on heads
    f.ram = Math.max(0, (f.ram || 0) - dt); if (f.ram || f.d > .75 * S) continue; const to = f.pos.clone().sub(me.pos).normalize(), hit = me.last.dot(to), sq = me.last.y < -5 && me.pos.y > f.pos.y + f.r * .6;
    if (S > 1 && f.kind !== 'boss') { f.ram = .4; damage(f, 20, to, 14); find('squish'); } else if (sq && f.kind !== 'wall') { f.ram = .5; damage(f, 3, to, 3); me.body.velocity.y = 9; find('squish'); } else if (hit > (f.kind === 'wall' ? 9 : 6) || me.zip > 0) { f.ram = .5; damage(f, me.zip > 0 ? 2 : Math.min(5, hit * .24), to, 10); shake = Math.max(shake, .3); if (f.kind !== 'boss' && me.zip <= 0) me.body.velocity.scale(.7, me.body.velocity); }
  }
  me.last = vv(me.body.velocity);
}
me.last = V(); me.vel = V();

// Getting hit knocks parts off. They always come back.
function ouch(n, dir) {
  if (me.bonk > 0 || !me.body) return; const sh = bod.children.filter(g => g.userData.t === 'Shield' && !g.userData.lost);
  if (sh.length && me.bubble <= 0) { me.bubble = 5 / sh.length; me.bonk = .6; tone(900, .3, 'sine', .15, 1500); ring(me.pos, me.pr + 2, 0x66e8ff, 20); return; }
  me.bonk = 1.1; sfx.ouch(); shake = Math.max(shake, .45); if (dir) { const d = dir.clone().setY(0).normalize(), v = me.body.velocity, k = me.S > 1 ? 2 : 6; v.x += d.x * k; v.z += d.z * k; v.y += me.S > 1 ? 1 : 4; }
  const all = bod.children.filter(g => { const i = g.userData.it; return i[1] || i[2] || i[3]; }), left = all.filter(g => !g.userData.lost); for (let i = 0; i < Math.ceil(n) && left.length; i++) { const g = left.splice(Math.floor(Math.random() * left.length), 1)[0], u = g.userData; u.lost = 5 + Math.random() * 1.5; g.visible = false; if (u.wp) burst(u.wp, 5, [COLORS[u.it[7] ?? 0], 0xffffff], 5, .3 * me.S); }
  if (all.length > 2 && left.length < all.length * .3) { for (const g of all) { const u = g.userData; if (u.wp && !u.lost) burst(u.wp, 3, [COLORS[u.it[7] ?? 0]], 7, .4); u.lost = 1 + Math.random() * .9; g.visible = false; } me.bonk = 4; find('oops'); sfx.crash(); slow = .25; }
}
function mend(dt) { for (const g of bod.children) { const u = g.userData; if (!u.lost) continue; u.lost -= dt; if (u.lost <= 0) { u.lost = 0; g.visible = true; u.pop = 1; tone(700 + Math.random() * 300, .06, 'square', .05); } } }
