// Scrapbots, bosses, nuts, eggs and friends.
const foes = [];
const targets = (p, r) => { const o = []; for (const f of foes) if (f.hp > 0 && f.g.visible && f.pos.distanceTo(p) < r + f.r) o.push(f); if (Math.abs(p.z + 52) < r + 4) for (const w of wall) if (w.alive && w.pos.distanceTo(p) < r + w.r) o.push(w); return o; };
function flash(f) { f.flash = .12; }
function damage(f, n, dir, knock = 4) {
  if (f.kind === 'wall') { f.hp -= n; f.wob = .3; sfx.hit(); burst(f.pos, 4, [0xd9a06a, 0x8a5a52], 5, .3); if (f.hp <= 0 && f.alive) { breakWall(f, dir); if (wall.filter(w => !w.alive).length >= 3 && !P.goals.wall) { P.wall = 1; for (const w of wall) if (w.alive) breakWall(w, dir); win('wall'); } } return; }
  if (f.hp <= 0) return; if (f.kind === 'boss' && f.state === 'rest') n *= 1.5; f.hp -= n; flash(f); sfx.hit(); burst(f.pos.clone().add(V(0, f.r * .3, 0)), 3, [0xffffff, 0xffd12e], 5, .2); f.angry = 6;
  if (f.kind === 'bot') { const d = dir.clone().setY(0).normalize(), v = f.b.velocity; v.x = d.x * knock; v.z = d.z * knock; v.y = Math.max(v.y, knock * .55); f.stun = Math.max(f.stun, .35); f.aimT = 0; if (f.hp <= 0) killBot(f); }
  else { const all = f.shed, gone = Math.floor((1 - f.hp / f.max) * all.length * .62); for (let i = 0; i < gone; i++) if (all[i]?.visible) { all[i].visible = false; const p = all[i].getWorldPosition(V()); burst(p, 9, [COLORS[all[i].userData.it[7]], 0xffffff], 8, .4 * f.size); dropNuts(p, 1); sfx.clang(); } if (f.hp <= 0) killBoss(f); }
}
function breakWall(w, dir) { w.alive = false; w.m.visible = false; world.remove(w.b); burst(w.pos, 22, [0xd9a06a, 0xc98a56, 0x8a5a52, 0xfff0dd], 9, .8); sfx.crash(); shake = .6; }

/* ---------- Nuts ---------- */
const nuts = {mesh: swarm(120, G.nut, new T.MeshStandardMaterial({color: 0xffc21f, metalness: .75, roughness: .25, emissive: 0x7a4a00}), true), list: Array.from({length: 120}, () => ({on: false, p: V(), v: V(), t: 0})), i: 0};
function dropNuts(p, n) { for (let k = 0; k < n; k++) { const c = nuts.list[nuts.i = (nuts.i + 1) % 120]; if (c.on) { P.nuts++; } c.on = true; c.t = 0; c.p.copy(p); c.v.set((Math.random() - .5) * 7, 5 + Math.random() * 4, (Math.random() - .5) * 7); } }
function moveNuts(dt) {
  const pull = me.body ? me.pr + 3.2 + bod.children.filter(g => g.userData.t === 'Magnet' && !g.userData.lost).length * 14 : 0; let got = 0;
  nuts.list.forEach((c, i) => { if (c.on) { c.t += dt; const d = me.pos.clone().sub(c.p), n = d.length(); if (me.body && c.t > .45 && n < pull) { c.p.addScaledVector(d.normalize(), Math.min(n, (12 + c.t * 9) * dt)); if (n < me.pr * .6 + .6) { c.on = false; got++; } } else { c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); const y = c.gy ??= 0; if (c.p.y < y + .35 && c.v.y < 0) { c.p.y = y + .35; c.v.y *= -.45; c.v.x *= .6; c.v.z *= .6; } if (c.t < 1.2 && c.v.y < 0) c.gy = groundAt(c.p.x, c.p.z, c.p.y + .4); if (c.t > 14 && me.body) { c.on = false; got++; } } }
    DUMMY.position.copy(c.on ? c.p : V(0, -50, 0)); DUMMY.rotation.set(Math.PI / 2, 0, clock * 4 + i); DUMMY.scale.setScalar(c.on ? .36 : .001); DUMMY.updateMatrix(); nuts.mesh.setMatrixAt(i, DUMMY.matrix); if (!c.on) c.gy = undefined; }); nuts.mesh.instanceMatrix.needsUpdate = true;
  if (got) { sfx.nut(P.nuts); earn(got); }
}

/* ---------- Bots ---------- */
const baked = {}; function botShape(k) { if (!baked[k]) { const g = new T.Group(), r = buildInto(g, BLUEPRINTS[k]); baked[k] = {geo: bake(g).geometry, rest: r}; } return baked[k]; }
for (const [k, x, z, y = 0] of SPAWNS) {
  const d = BOTS[k], s = botShape(k), g = group(scene), m = new T.Mesh(s.geo, paint.clone()), r = .85 * d.size, b = new C.Body({mass: 1.3, shape: new C.Sphere(r), fixedRotation: true, linearDamping: .35, collisionFilterGroup: 8, collisionFilterMask: 63}); m.castShadow = m.receiveShadow = true; m.scale.setScalar(d.size); m.position.y = s.rest * d.size - r; g.add(m);
  const warn = add(g, 'cone', glow(0xffd12e), 0, 2.7, 0, .25, .7, .25, Math.PI); warn.castShadow = false; warn.visible = false; b.position.set(x, y + r + (d.flies || 0), z); g.position.copy(vv(b.position)); b.allowSleep = true; world.addBody(b);
  foes.push({kind: 'bot', k, def: d, g, m, b, warn, r, pos: V(x, y + r, z), home: V(x, y, z), hp: d.hp, max: d.hp, stun: 0, cd: 1 + rnd() * 2, aimT: 0, dash: 0, dead: 0, face: rnd() * 6, zone: placeAt(x, z).id, wander: rnd() * 6, size: d.size});
}
function killBot(f) { burst(f.pos, 18, [0xb5562b, 0x66758a, 0xffd12e, 0xe5264f, 0xffffff], 8, .42); dropNuts(f.pos, f.def.nuts); sfx.crash(); slow = Math.max(slow, .06); shake = Math.max(shake, .3); f.g.visible = false; f.dead = 40; world.remove(f.b); P.bots = (P.bots || 0) + 1; find('bot'); if (P.bots >= 4 && !P.goals.bots) win('bots'); goalText(); }
function moveBot(f, dt) {
  const d = f.def; if (f.dead) { f.dead -= dt; if (f.dead <= 0 && f.home.distanceTo(me.pos) > 30) { f.dead = 0; f.hp = f.max; f.b.position.set(f.home.x, f.home.y + f.r + (d.flies || 0), f.home.z); f.b.velocity.setZero(); world.addBody(f.b); f.g.visible = true; } else f.dead = Math.max(.1, f.dead); return; }
  const to = me.pos.clone().sub(f.pos), dist = to.length(), v = f.b.velocity; if (dist > 75) { f.b.sleep(); f.g.visible = dist < 130; return; } f.g.visible = true; if (f.b.sleepState) f.b.wakeUp(); f.b.sleepState = 0;
  f.pos.copy(vv(f.b.position)); f.stun = Math.max(0, f.stun - dt); f.cd -= dt; f.flash = Math.max(0, (f.flash || 0) - dt); f.angry = Math.max(0, (f.angry || 0) - dt);
  const flat = to.clone().setY(0), n = flat.length(); flat.normalize(); const gap = nearestBit(f.pos) - f.r, keen = me.bonk < 2 && (dist < 15 + me.pr || f.angry) && Math.abs(to.y) < 13 && f.pos.distanceTo(f.home) < 30, scared = me.S > 1; let gx = 0, gz = 0, sp = d.speed;
  if (f.stun) { if (!d.flies) f.m.rotation.z = Math.sin(f.stun * 20) * .3; } else { f.m.rotation.z = 0;
    if (f.dash > 0) { f.dash -= dt; v.x = f.dx * 13; v.z = f.dz * 13; if (gap < .8 * me.S) { ouch(1, V(f.dx, 0, f.dz)); f.dash = 0; f.cd = 1.6; v.x *= -.4; v.z *= -.4; v.y = 4; } }
    else if (f.aimT > 0) { f.aimT -= dt; v.x *= .8; v.z *= .8; f.face = Math.atan2(flat.x, flat.z); if (f.aimT <= 0) { if (d.hits === 'spit') { const a = f.pos.clone().add(V(0, .5, 0)), q = me.pos.clone().sub(a), l = q.length(); q.normalize().multiplyScalar(13); q.y += l * .15; shoot(a.addScaledVector(flat, 1.2), q, false, 1, .36, 0xb57bff); sfx.spit(); f.cd = 2.4; } else { f.dash = .45; f.dx = flat.x; f.dz = flat.z; if (!d.flies) v.y = 3; } } }
    else if (keen && scared) { gx = -flat.x; gz = -flat.z; sp *= 1.5; }
    else if (keen) { const want = d.hits === 'spit' ? 9 : 0, s = n > want + 1 ? 1 : n < want - 2 ? -1 : 0; gx = flat.x * s; gz = flat.z * s; if (!s) f.face = Math.atan2(flat.x, flat.z); if (f.cd <= 0 && n < (want ? 14 : 4.5 + me.pr)) { f.aimT = .55; tone(620, .1, 'square', .05, 900); } }
    else { f.wander += dt * .5; const h = f.home.clone().add(V(Math.sin(f.wander) * 4, 0, Math.cos(f.wander * .8) * 4)).sub(f.pos).setY(0); if (h.length() > .8) { h.normalize(); gx = h.x * .4; gz = h.z * .4; } }
    if (gx || gz) { const e = Math.min(1, dt * 6); v.x += (gx * sp - v.x) * e; v.z += (gz * sp - v.z) * e; f.face = Math.atan2(gx, gz); } }
  if (d.flies) { const y = Math.max(f.home.y, groundAt(f.pos.x, f.pos.z, f.pos.y)) + d.flies + Math.sin(clock * 2 + f.wander) * .5 - (f.dash > 0 ? 2 : 0); v.y = f.stun ? Math.max(-3, v.y - 5 * dt) : (y - f.pos.y) * 3; }
  if (inLava(f.pos.x, f.pos.z) && f.pos.y < 1.3) { v.y = 9; v.x = Math.sign(f.home.x - f.pos.x) * 8; }
  f.g.position.copy(f.pos); let e = f.face - f.g.rotation.y; f.g.rotation.y += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 9); f.m.rotation.x = d.flies ? .12 : Math.sin(clock * 9 + f.wander) * .05 * Math.min(2, Math.hypot(v.x, v.z)); f.warn.visible = f.aimT > 0; const sq = f.aimT > 0 ? .82 + Math.sin(clock * 50) * .04 : 1; f.m.scale.set(f.size * (2 - sq), f.size * sq, f.size * (2 - sq)); f.m.material.emissive.set(f.flash ? 0xffffff : 0); f.m.material.emissiveIntensity = f.flash ? .7 : 0;
}

/* ---------- Bosses ---------- */
const bosses = {};
for (const [id, d] of Object.entries(BOSSES)) {
  const g = group(scene, d.x, 0, d.z), inner = group(g), r = buildInto(inner, BLUEPRINTS[id]), y = d.y || 0; g.scale.setScalar(d.size); inner.position.y = r; const rad = (id === 'saucer' ? 2.6 : 2.3) * d.size, b = new C.Body({mass: 0, type: C.Body.KINEMATIC, shape: new C.Sphere(rad * .9), collisionFilterGroup: 8, collisionFilterMask: 63});
  g.position.y = y + (d.flies || 0) * d.size; const all = inner.children.filter(q => q.userData.t !== 'Leg' && (q.userData.it[1] || q.userData.it[2] || q.userData.it[3])).sort((p, q) => q.position.length() - p.position.length()); b.position.set(d.x, y + 3 * d.size, d.z); world.addBody(b);
  const f = {kind: 'boss', id, def: d, name: d.name, g, inner, rest: r, b, r: rad, size: d.size, pos: V(d.x, y + (3 + (d.flies || 0)) * d.size, d.z), home: V(d.x, y, d.z), at: V(d.x, y, d.z), hp: d.hp, max: d.hp, shed: all, state: 'wait', t: 0, move: 0, face: id === 'titan' ? Math.PI : 0, stun: 0, alt: d.flies || 0, spd: 0, met: false}; bosses[id] = f; foes.push(f);
}
let rival = null; // the boss you're fighting
function killBoss(f) {
  f.hp = 0; f.state = 'dying'; f.t = 0; f.again = !!P.goals[f.id]; slow = .5; sfx.big(); shake = 1; }
function revive(f) { f.hp = f.max; f.state = 'wait'; f.g.visible = true; f.at.copy(f.home); f.met = false; for (const p of f.inner.children) p.visible = true; world.addBody(f.b); }
function moveBoss(f, dt) {
  if (!f.hp && f.state !== 'dying') return; const d = f.def, S = f.size, to = me.pos.clone().sub(f.at).setY(0), n = to.length(), far = me.pos.distanceTo(f.home); f.g.visible = far < 170; f.t += dt; f.flash = Math.max(0, (f.flash || 0) - dt); const dirTo = to.clone().normalize(); let alt = d.flies || 0, turn = 0, pw = false; f.spd = 0;
  const awake = far < (d.last ? 40 : f.state === 'wait' && f.hp === f.max ? d.near || 30 : 30) && (d.flies ? me.pos.y > f.home.y - 3 : me.pos.y < 24) && !(d.last && Object.keys(BOSSES).some(b => BOSSES[b].gem && !P.goals[b]));
  if (f.state === 'dying') { if (Math.random() < dt * 16) { const p = f.pos.clone().add(V((Math.random() - .5) * 4 * S, (Math.random() - .3) * 4 * S, (Math.random() - .5) * 4 * S)); burst(p, 16, COLORS.slice(0, 6), 11, .5 * S); sfx.crash(); shake = .7; } f.g.rotation.z = Math.sin(clock * 40) * .06; f.g.position.y = f.at.y + alt * S * .3 - f.t * .3; if (f.t > 2) { f.state = 'gone'; f.g.visible = false; f.g.rotation.z = 0; world.remove(f.b); burst(f.pos, 60, COLORS.slice(0, 6), 15, .7 * S); ring(f.pos, 30, 0xffd12e, 30); dropNuts(f.pos, 25); sfx.big(); rival = null; bossDown(f); } return; }
  if (!awake) { if (rival === f) rival = null; f.state = 'wait'; const h = f.home.clone().sub(f.at); f.at.addScaledVector(h, Math.min(1, dt)); if (far > 60 && f.hp < f.max) f.hp = Math.min(f.max, f.hp + dt * 2); }
  else {
    rival = f; if (!f.met) { f.met = true; f.state = 'walk'; f.t = 0; toast(f.name + '!'); sfx.roar(); shake = .6; }
    if (f.state === 'wait') { f.state = 'walk'; f.t = 0; }
    if (f.state === 'walk') { turn = 5; const keep = d.flies ? 7 : 3 * S; if (n > keep) { f.spd = d.speed; f.at.addScaledVector(dirTo, d.speed * dt); } if (f.t > 1.9) { f.state = d.moves[f.move++ % d.moves.length]; f.t = 0; f.did = 0; f.dir = dirTo.clone(); if (f.state !== 'rest') tone(260, .3, 'square', .08, 420); } }
    if (f.state === 'stomp') { turn = 2; const h = f.t < .75 ? Math.sin(f.t / .75 * 1.57) * 3.2 * S : Math.max(0, 1 - (f.t - .75) / .16) * 3.2 * S; alt += h / S; if (f.t > .91 && !f.did) { f.did = 1; shake = 1; sfx.big(); ring(V(f.at.x, f.at.y, f.at.z), 13 * Math.sqrt(S) * 1.15, 0xff5a3c, 13 * Math.sqrt(S), 1); burst(f.at.clone().add(V(0, .4, 0)), 20, [0xffffff, 0xb98650], 8, .4); if (nearestBit(f.at) < 2.4 * S) ouch(2, dirTo); } if (f.t > 1.5) { f.state = 'tired'; f.t = 0; } }
    if (f.state === 'charge') { pw = f.t > .85; if (f.t < .85) { turn = 7; f.dir = dirTo.clone(); alt += d.flies ? f.t * 1.2 : 0; f.g.position.x += Math.sin(clock * 60) * .1; } else { const k = d.flies ? Math.min(1, (f.t - .85) * 4) : 0; alt -= k * ((d.flies || .4) - .4); f.spd = 19; const a = f.at.clone().addScaledVector(f.dir, 19 * dt); if (a.distanceTo(f.home) < (d.flies ? 13 : 27)) f.at.copy(a); if (Math.random() < dt * 30) burst(f.at.clone().add(V(0, .3, 0)), 1, [0xffffff], 3); } if (f.t > 1.75) { f.state = 'tired'; f.t = 0; } }
    if (f.state === 'shoot') { turn = 6; pw = true; if (f.t > .6 + f.did * .4 && f.did < 4) { f.did++; const a = f.pos.clone().addScaledVector(dirTo, 2.4 * S), q = me.pos.clone().sub(a), l = q.length(); q.normalize().multiplyScalar(17); q.y += l * .115; shoot(a, q, false, 1, .42 * Math.sqrt(S), 0xff4f7a); sfx.spit(); } if (f.t > 2.7) { f.state = d.flies ? 'walk' : 'tired'; f.t = 0; } }
    if (f.state === 'rest') { alt *= Math.max(0, 1 - f.t * 1.6); if (!f.did) { f.did = 1; toastSmall('Now! Get it!'); } if (f.t > 5) { f.state = 'walk'; f.t = 0; } }
    if (f.state === 'tired' && f.t > 1.1) { f.state = 'walk'; f.t = 0; }
    if (nearestBit(f.pos) < f.r + .6 * me.S && (f.state === 'charge' && f.t > .85)) ouch(2, f.dir);
    const lim = d.flies ? 13 : 27, off = f.at.clone().sub(f.home); if (off.length() > lim) f.at.copy(f.home).add(off.setLength(lim));
  }
  if (turn) f.face += Math.atan2(Math.sin(Math.atan2(to.x, to.z) - f.face), Math.cos(Math.atan2(to.x, to.z) - f.face)) * Math.min(1, dt * turn);
  f.alt += (alt - f.alt) * Math.min(1, dt * (f.state === 'stomp' ? 30 : 6)); f.g.position.set(f.at.x, f.at.y + f.alt * S, f.at.z); f.g.rotation.y = f.face; f.g.rotation.x = f.state === 'charge' ? (f.t < .85 ? -.22 : .28) : f.state === 'tired' || f.state === 'rest' ? .14 + Math.sin(clock * 5) * .05 : 0; f.pos.set(f.at.x, f.at.y + (f.alt + f.rest + .8) * S, f.at.z); f.b.position.copy(cv(f.pos));
  const st = {speed: f.spd, power: pw, clock, dt, awake: true}; for (const g of f.inner.children) { if (g.userData.arm && f.state === 'stomp' && !g.userData.cool) g.userData.cool = .7; liven(g, st); } f.inner.scale.setScalar(1 + f.flash * .5);
}
function moveRings(dt) { for (const r of rings) { r.r += r.speed * dt; r.m.scale.set(r.r, r.r, r.bite ? 3.4 : 1.6); r.m.material.opacity = .85 * (1 - r.r / r.max); if (r.bite && me.body) { const d = Math.hypot(me.pos.x - r.m.position.x, me.pos.z - r.m.position.z); if (Math.abs(d - r.r) < 1 + me.S * .5 && me.hi < (rest + me.com.y) * me.S + .9 && Math.abs(me.pos.y - r.y) < 8 * me.S) { ouch(1, me.pos.clone().sub(r.m.position)); r.bite = 0; } } if (r.r > r.max) scene.remove(r.m); } for (let i = rings.length; i--;) if (rings[i].r > rings[i].max) rings.splice(i, 1); }

/* ---------- Eggs, baby dinos and the other player's creature ---------- */
const eggs = EGGS.map((e, i) => { const g = group(scene, e.x, 0, e.z); add(g, 'ball', [0x9d6bff, 0x35c9a5, 0xff6fae][i], 0, .95, 0, .72, .95, .72); for (let j = 0; j < 6; j++) add(g, 'ball', 0xfff8ec, Math.sin(j * 1.05) * .62, .7 + (j % 3) * .35, Math.cos(j * 1.05) * .62, .16); return {g, i, home: V(e.x, 0, e.z), held: false, done: false}; });
function moveEggs(dt) { let k = 0; for (const e of eggs) { if (e.done) continue; if (e.held) { k++; const a = clock * 1.6 + e.i * 2.1, t = me.pos.clone().add(V(Math.cos(a) * (me.pr + 1), me.pr * .6 + .5, Math.sin(a) * (me.pr + 1))); e.g.position.lerp(t, Math.min(1, dt * 6)); if (Math.hypot(me.pos.x - NEST.x, me.pos.z - NEST.z) < 5 + me.pr) { e.held = false; e.done = true; e.g.visible = false; P.eggs = [...new Set([...P.eggs, e.i])]; burst(V(NEST.x, 1.5, NEST.z), 20, [0xfff8ec, 0xff6fae, 0x35c9a5], 7); dropNuts(V(NEST.x, 1.5, NEST.z), 6); hatch(e.i, V(NEST.x, 0, NEST.z)).friend = true; sfx.yay(1.2); toast('It hatched!'); goalText(); if (P.eggs.length === 3) win('eggs'); save(); } }
    else { e.g.rotation.z = Math.sin(clock * 6 + e.i) * .08; if (me.body && me.pos.distanceTo(e.g.position) < 1.8 + me.pr) { e.held = true; sfx.yay(1.5); toastSmall('Got an egg! Take it to the nest.'); } } } }
const dinos = [];
function hatch(i, at) { const c = [0x9d6bff, 0x35c9a5, 0xff6fae][i % 3], g = group(scene, at.x, 0, at.z), b = new T.Group();
  add(b, 'ball', c, 0, .62, 0, .42, .4, .55); add(b, 'ball', 0xfff8ec, 0, .56, .12, .33, .33, .48); add(b, 'ball', c, 0, 1.15, .42, .4, .36, .42); add(b, 'cone', c, 0, .6, -.75, .26, .85, .22, -1.75); for (const s of [-1, 1]) { add(b, 'ball', 0xffffff, s * .22, 1.32, .68, .13); add(b, 'ball', 0x2a1238, s * .22, 1.33, .79, .065); add(b, 'ball', c, s * .24, .16, .06, .16, .18, .22); } for (let j = 0; j < 4; j++) add(b, 'cone', 0xffd12e, 0, 1.45 - j * .22, .25 - j * .3, .1, .26, .13, -.5);
  const d = {g, b: g.add(bake(b)).children[0], home: V(at.x, 0, at.z), friend: false, ph: rnd() * 6, i: dinos.length}; dinos.push(d); return d; }
[[6, 6], [-7, 8], [5, -10]].forEach(([x, z], i) => hatch(i, V(x, 0, z)));
let pal = null;
function makePal(items, name) { if (pal) scene.remove(pal.g); pal = null; if (!items) return; const g = group(scene, -9, 0, -3), inner = group(g); const r = buildInto(inner, items); inner.position.y = r; pal = {g, inner, name, friend: false, home: V(-9, 0, -3), ph: 0, cd: 0, i: -1, spd: 0, size: 1}; }
function follow(f, dt, gap, side, speed) {
  const p = f.g.position; let to = f.home.clone().add(V(Math.sin(clock * .5 + f.i * 2) * 1.8, 0, Math.cos(clock * .4 + f.i) * 1.8)), sp = 1.4; const near = me.body && Math.hypot(me.pos.x - p.x, me.pos.z - p.z);
  if (me.body && !f.friend && near < 5 + me.pr) { f.friend = true; tone(900 + f.i * 120, .12, 'sine', .12, 1500); if (f === pal) { find('team'); toastSmall(`${f.name}’s creature is on your team!`); } else if (dinos.filter(e => e.friend).length === 3) find('pals'); }
  if (me.body && f.friend) { to = me.pos.clone().addScaledVector(me.fwd, -(gap + me.pr)).add(V(me.fwd.z, 0, -me.fwd.x).multiplyScalar(side)); sp = speed; if (near > 38 + me.pr && me.on) { p.set(to.x, 0, to.z); burst(V(p.x, 1, p.z), 6, [0xffffff], 4); } }
  if (f === pal && f.friend) { let b = null, m = 11; for (const t of foes) if (t.hp > 0 && t.kind === 'bot' && t.g.visible && t.pos.distanceTo(p) < m && t.pos.distanceTo(me.pos) < 20) { m = t.pos.distanceTo(p); b = t; } if (b) { to = b.pos.clone(); f.cd -= dt; if (m < b.r + 2.6 && f.cd <= 0) { f.cd = .9; damage(b, 1, b.pos.clone().sub(p), 7); f.hop = 1; } } }
  const v = to.sub(p).setY(0), dist = v.length(), s = dist < .3 ? 0 : Math.min(sp, dist * 2.4); if (s) { v.normalize(); p.x += v.x * s * dt; p.z += v.z * s * dt; const e = Math.atan2(v.x, v.z) - f.g.rotation.y; f.g.rotation.y += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 8); } f.spd = s;
  const y = groundAt(p.x, p.z, Math.max(p.y + 2.5, 2)) + (inLava(p.x, p.z) ? 2.5 : 0); p.y += (y - p.y) * Math.min(1, dt * 7); f.ph += dt * (3 + s * 2.2); f.hop = Math.max(0, (f.hop || 0) - dt * 3);
}
function moveFriends(dt) { dinos.forEach((d, i) => { follow(d, dt, 1.5 + (i >> 1) * 1.3, (i % 2 ? 1 : -1) * (1 + (i >> 1) * .3), 12); d.b.position.y = Math.abs(Math.sin(d.ph)) * (.05 + Math.min(.5, d.spd * .06)); d.b.rotation.z = Math.sin(d.ph) * .08; });
  if (pal) { follow(pal, dt, 1.5, 4.5, 11); pal.inner.position.y = buildRest(pal) + Math.sin(pal.hop * 3.14) * 1.4; const st = {speed: pal.spd, power: pal.hop > 0, clock: clock + 3, dt, awake: true}; for (const g of pal.inner.children) liven(g, st); } }
const buildRest = f => f.rest ??= f.inner.position.y;
