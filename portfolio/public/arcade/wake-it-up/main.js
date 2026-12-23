// Screens, building, camera and the loop.
/* ---------- Saves: one for each player on this device ---------- */
let who = 0, twins = true, tool = 'Brick', color = 0, taking = false, undo = [], card = null; const cards = [], seen = new Set();
const blank = () => ({items: STARTERS[0], shelf: STARTERS.map(i => ({i})), slot: 0, found: [], nuts: 0, got: [], goals: {}, bots: 0, eggs: [], wall: 0});
function load(i) { const p = store.get('wake2-p' + i, null); if (p) return {...blank(), ...p}; const b = blank(); if (i === 0) { const old = store.get('wake-now', null); if (old) { b.items = old; b.shelf = store.get('wake-shelf', b.shelf).map(s => ({i: s.i})); b.slot = store.get('wake-slot', 0); b.found = store.get('wake-found', []); } } return b; }
function save() { if (P.shelf[P.slot]) P.shelf[P.slot] = {i: P.items}; else P.shelf.push({i: P.items}); store.set('wake2-p' + who, P); }
const thumbs = new Map(), thumb = items => { const k = JSON.stringify(items); if (!thumbs.has(k)) thumbs.set(k, picture(items, 240, 0xffa98e)); return thumbs.get(k); };

/* ---------- Words on the screen ---------- */
let toastT = 0, smallT = 0;
function toast(t) { $('toast').textContent = t; toastT = 1.7; } function toastSmall(t) { $('small').textContent = t; smallT = 3.2; }
function find(k) { if (seen.has(k)) return; seen.add(k); toast(FIND[k]); if (P.found.includes(k)) { [659, 784].forEach((f, i) => tone(f, .2, 'square', .04, f, i * .09)); return; } P.found.push(k); sfx.yay(); if (me.body) dropNuts(me.pos, 3); save(); }
const owned = p => !PARTS[p].need || P.got.includes(p), nextPart = () => Object.keys(PARTS).find(p => !owned(p));
function earn(n) { P.nuts += n; let p; while ((p = nextPart()) && P.nuts >= PARTS[p].need) { P.got.push(p); const q = p; cards.push({pic: [[q, 0, 0, 0, ...PARTS[q].icon, 0]], title: `New part: ${label(q)}!`, text: PARTS[q].says, yes: 'Build it on!', go() { tool = q; taking = false; stopPlay(); }, no: 'Later'}); } nutText(); saveSoon = 1; }
let saveSoon = 0; const label = p => p === 'Prop' ? 'Propeller' : p;
function nutText() { const n = nextPart(), last = Object.keys(PARTS).filter(p => PARTS[p].need && owned(p)).reduce((m, p) => Math.max(m, PARTS[p].need), 0); $('nutn').textContent = n ? `${PARTS[n].need - P.nuts} to next part` : `${P.nuts}`; $('nutbar').style.width = (n ? clamp((P.nuts - last) / (PARTS[n].need - last), 0, 1) * 100 : 100) + '%'; }
const gemCount = () => Object.keys(BOSSES).filter(b => BOSSES[b].gem && P.goals[b]).length, openGoals = () => GOALS.filter(g => !P.goals[g.id] && (!g.after || P.goals[g.after]) && (!g.gems || gemCount() >= g.gems));
let goalId = null; const goal = () => { const o = openGoals(); return o.find(g => g.id === goalId) || o[0]; };
function goalText() { const g = goal(); if (!g) { $('goal').textContent = 'You did it all! Touch a gem for a rematch.'; return; } const n = g.id === 'bots' ? P.bots : g.id === 'eggs' ? P.eggs.length : 0; $('goal').textContent = g.text + (g.of ? ` (${Math.min(n, g.of)})` : ''); }
function goalAt() { const g = goal(); if (!g) return null; if (g.id === 'bots') { let b = null, m = 1e9; for (const f of foes) if (f.kind === 'bot' && f.hp > 0 && f.zone === 'home' && f.pos.distanceTo(me.pos) < m) { m = f.pos.distanceTo(me.pos); b = f; } return b && b.pos; } if (g.id === 'eggs') { if (eggs.some(e => e.held)) return V(NEST.x, 0, NEST.z); const e = eggs.filter(e => !e.done).sort((a, b) => a.home.distanceTo(me.pos) - b.home.distanceTo(me.pos))[0]; return e && e.home; } if (g.id === 'sky' && Math.abs(me.pos.x - 70) < 45) { const s = SKY.find(s => s[1] > me.pos.y - me.pr) || SKY[4]; return V(s[0], s[1], s[2]); } return V(g.at[0], 0, g.at[1]); }
function win(id) { if (P.goals[id]) return; P.goals[id] = 1; toast({bots: 'Bots bashed!', wall: 'The wall is DOWN!', lava: 'Over the lava!', eggs: 'All the eggs are home!', sky: 'Top of the islands!'}[id] || 'You did it!'); sfx.fanfare(); dropNuts(me.pos.clone().add(V(0, 2, 0)), 10); goalId = null; goalText(); openWorld(); save(); }
function bossDown(f) { const again = f.again; win(f.id); if (!again) { P.shelf.push({i: BLUEPRINTS[f.id]}); const n = P.shelf.length - 1; cards.push({pic: BLUEPRINTS[f.id], title: `You beat ${f.name}!`, text: f.def.last ? 'You are the champion of the whole planet. Now you can BE the titan!' : gemCount() === 3 ? 'That is all three gems! The MEGA button is yours. And this one is on your shelf now.' : 'It is on your shelf now. You can drive it!', yes: 'Drive it!', go() { P.slot = n; P.items = P.shelf[n].i; undo = []; stopPlay(); save(); }, no: 'Later'}); save(); } openWorld(); }
function openWorld() { // make the planet match the save
  for (const g of gems) g.m.visible = !!P.goals[g.id]; const all = gemCount() === 3; field.visible = !all; fieldBody.collisionResponse = !all; fieldBody.collisionFilterMask = all ? 0 : 63; fieldBody.collisionFilterGroup = all ? 0 : 2; $('mega').hidden = !(all && mode === 'play');
}
function startAs(i) {
  who = i; P = load(i); for (const f of foes) { if (f.kind === 'boss') { if (P.goals[f.id]) { if (f.hp > 0) world.remove(f.b); f.hp = 0; f.state = 'gone'; f.g.visible = false; } else if (f.hp <= 0) revive(f); else f.hp = f.max; } }
  for (const w of wall) { const up = !P.wall; if (up && !w.alive) world.addBody(w.b); if (!up && w.alive) world.remove(w.b); w.alive = up; w.m.visible = up; w.hp = 3; }
  for (const d of dinos.splice(3)) scene.remove(d.g); for (const d of dinos) { d.friend = false; d.g.position.copy(d.home); } for (const e of eggs) { e.done = P.eggs.includes(e.i); e.held = false; e.g.visible = !e.done; e.g.position.copy(e.home); if (e.done) hatch(e.i, V(4 + e.i * 2, 0, 5)); }
  const o = i === 0 ? 1 : 0, bro = store.get('wake2-p' + o, null); makePal(bro ? bro.items : null, PLAYERS[o].name); cards.length = 0; undo = []; spot.set(0, 0, 0); goalId = null; restack(); openWorld(); nutText(); sleepNow(); drawTray(); ui(); $('title').hidden = true; save(); sfx.snap();
}

/* ---------- Building ---------- */
const cells = () => new Map(P.items.map(i => [key(i[1], i[2], i[3]), i])), fits = (x, y, z) => Math.abs(x) <= 4 && Math.abs(z) <= 5 && y >= -3 && y <= 6 && !cells().has(key(x, y, z));
const keepUndo = () => { undo.push(P.items); if (undo.length > 40) undo.shift(); };
function place(cell, n) {
  let ok = false, next = P.items; const spots = [[cell.x, cell.y, cell.z, n.x, n.y, n.z]]; if (twins && cell.x) spots.push([-cell.x, cell.y, cell.z, -n.x, n.y, n.z]);
  for (const s of spots) { const back = cells().get(key(s[0] - s[3], s[1] - s[4], s[2] - s[5])); if (next.length < 80 && fits(...s) && back && back[0] === 'Brick') { next = [...next, [tool, ...s.map(v => v + 0), color]]; ok = true; } }
  if (!ok) return sfx.no(); keepUndo(); P.items = next; sfx.snap(); rebuild(); save(); pop = 1; ui(); if (P.items.filter(i => i[0] === 'Brick').length >= 20) find('big');
}
function remove(it) {
  if (!(it[1] || it[2] || it[3])) return sfx.no(); const m = cells(); m.delete(key(it[1], it[2], it[3])); if (twins) m.delete(key(-it[1], it[2], it[3])); const keep = new Set(['0,0,0']), todo = [[0, 0, 0]]; // keep only what still joins up with the first brick
  while (todo.length) { const [x, y, z] = todo.pop(); for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = key(x + a, y + b, z + c), q = m.get(k); if (!q || keep.has(k)) continue; if (q[0] === 'Brick') { keep.add(k); todo.push([x + a, y + b, z + c]); } else if (q[4] === a && q[5] === b && q[6] === c) keep.add(k); } }
  keepUndo(); P.items = P.items.filter(i => keep.has(key(i[1], i[2], i[3]))); sfx.off(); rebuild(); save(); ui();
}
function drawTray() { $('parts').innerHTML = Object.keys(PARTS).map(p => { const o = owned(p); return `<button id="p${p}" class="${o ? '' : 'locked'}" aria-label="${o ? label(p) : 'Locked part'}"><img alt="" src="${partPics[p]}">${o ? label(p) : `${PARTS[p].need} nuts`}</button>`; }).join('');
  for (const p of Object.keys(PARTS)) { const b = $('p' + p); b.onclick = () => choose(p); b.addEventListener('pointerdown', e => { wakeAudio(); if (!owned(p)) return; choose(p); b.setPointerCapture(e.pointerId); drag = {id: e.pointerId, part: true, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch'}; }); } }
const choose = p => { if (!owned(p)) { sfx.no(); toastSmall(`Pick up ${PARTS[p].need - P.nuts} more nuts to get this part`); return; } tool = p; taking = false; ui(); };

const ghost = new T.Mesh(G.brick, new T.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: .55, depthWrite: false})); ghost.visible = false; scene.add(ghost); const caster = new T.Raycaster();
function pick(x, y) {
  caster.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); bod.updateMatrixWorld(true); const h = caster.intersectObjects(bod.children, true)[0]; if (!h) return null; let g = h.object; while (g.parent !== bod) g = g.parent; const u = g.userData, r = {it: u.it}; if (u.t !== 'Brick') return r;
  const l = h.point.clone().sub(bod.position).sub(g.position), a = [Math.abs(l.x), Math.abs(l.y), Math.abs(l.z)], i = a.indexOf(Math.max(...a)); r.n = V(i === 0 ? Math.sign(l.x) : 0, i === 1 ? Math.sign(l.y) : 0, i === 2 ? Math.sign(l.z) : 0); r.cell = g.position.clone().add(r.n).round(); return r;
}
function near(x, y) { for (const [a, b] of [[0, 0], [0, -26], [22, 0], [-22, 0], [0, 26], [40, -30], [-40, -30]]) { const p = pick(x + a, y + b); if (p && (taking || p.cell)) return p; } return null; }

/* ---------- Fingers and keys ---------- */
let drag = null, stick = null, look = null, pop = 0; const keys = new Set(), orbit = {yaw: .65, pitch: .32}, eye = {yaw: 0, pitch: .3};
$('c').addEventListener('pointerdown', e => { wakeAudio(); if (mode === 'build') { if (!drag) drag = {id: e.pointerId, x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch}; } else if (mode === 'play') { if (!stick) { stick = {id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dz: 0}; Object.assign($('stick').style, {left: e.clientX + 'px', top: e.clientY + 'px'}); $('stick').hidden = false; knob(); } else if (!look) look = {id: e.pointerId, x: e.clientX, y: e.clientY}; } });
const knob = () => $('stick').firstElementChild.style.transform = `translate(${stick.dx * 40}px,${stick.dz * 40}px)`;
addEventListener('pointermove', e => {
  if (stick?.id === e.pointerId) { const x = e.clientX - stick.x, y = e.clientY - stick.y, d = Math.max(46, Math.hypot(x, y)); stick.dx = x / d; stick.dz = y / d; knob(); } if (look?.id === e.pointerId) { eye.yaw -= (e.clientX - look.x) * .008; eye.pitch = clamp(eye.pitch + (e.clientY - look.y) * .005, .12, 1.2); look.x = e.clientX; look.y = e.clientY; }
  if (drag?.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 9) drag.moved = true; if (!drag.moved) return;
  if (drag.part) { const p = near(e.clientX, e.clientY - (drag.touch ? 46 : 0)); drag.at = p?.cell && fits(p.cell.x, p.cell.y, p.cell.z) ? p : null; ghost.visible = !!drag.at; if (drag.at) ghost.position.copy(drag.at.cell).add(bod.position); } else { orbit.yaw = drag.yaw - dx * .009; orbit.pitch = clamp(drag.pitch + dy * .007, -.12, 1.35); }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (stick?.id === e.pointerId) { stick = null; $('stick').hidden = true; } if (look?.id === e.pointerId) look = null; if (drag?.id !== e.pointerId) return; const d = drag; drag = null; ghost.visible = false; if (n === 'pointercancel') return; if (d.part) { if (d.at) place(d.at.cell, d.at.n); } else if (!d.moved) { const p = near(e.clientX, e.clientY); if (p) taking ? remove(p.it) : p.cell && place(p.cell, p.n); } });
const setPower = v => { if (mode !== 'play' || me.power === v) return; me.power = v; $('power').classList.toggle('on', v); if (v && has('Rocket')) noise(1.1, 420, .45); if (v && has('Prop')) tone(90, .8, 'sawtooth', .05, 180); };
$('power').addEventListener('pointerdown', e => { wakeAudio(); $('power').setPointerCapture(e.pointerId); setPower(true); }); for (const n of ['pointerup', 'pointercancel']) $('power').addEventListener(n, () => setPower(false));
const KEY = {ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1]}, kn = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener('keydown', e => { if (mode !== 'play' || card) return; const k = kn(e); if (KEY[k]) { keys.add(k); e.preventDefault(); } if (k === ' ') { setPower(true); e.preventDefault(); } if (k === 'b' && !e.repeat) stopPlay(); if (k === 'm' && !e.repeat && !$('mega').hidden) mega(); });
addEventListener('keyup', e => { keys.delete(kn(e)); if (e.key === ' ' && mode === 'play') { setPower(false); e.preventDefault(); } }); addEventListener('blur', () => { keys.clear(); setPower(false); }); document.addEventListener('touchmove', e => { if (!e.target.closest('.scroll')) e.preventDefault(); }, {passive: false}); document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Buttons ---------- */
function ui() {
  const b = mode === 'build', p = mode === 'play'; document.body.classList.toggle('playing', p); for (const i of ['dock', 'shelfBtn', 'fresh', 'twins', 'off', 'undo', 'swap']) $(i).hidden = !b; for (const i of ['build', 'power', 'goal']) $(i).hidden = !p; $('nuts').hidden = mode === 'title'; $('mega').hidden = !(p && P && gemCount() === 3); $('mega').setAttribute('aria-pressed', me.S > 1); $('power').classList.remove('on'); $('stick').hidden = true; stick = look = null; $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; if (!P) return;
  for (const q of Object.keys(PARTS)) $('p' + q)?.setAttribute('aria-pressed', !taking && q === tool); COLOR_NAMES.forEach((c, i) => $('c' + i).setAttribute('aria-pressed', i === color)); $('twins').setAttribute('aria-pressed', twins); $('off').setAttribute('aria-pressed', taking); $('undo').disabled = !undo.length; $('swap').textContent = PLAYERS[who].name;
  $('hint').textContent = b ? taking ? 'Tap a piece to take it off' : 'Drag a piece on. Spin it around.' : p ? 'Drag to drive. Hold POWER!' : ''; $('hint').style.bottom = b ? $('dock').offsetHeight + 14 + 'px' : $('power').offsetHeight + 46 + 'px'; hintT = p ? 5 : 0; if (p) goalText();
}
let hintT = 0;
function goPlay() { wakeAudio(); save(); eye.yaw = orbit.yaw; wake(); ui(); toast('I’m alive!'); sfx.alive(); } function stopPlay() { sleepNow(); orbit.yaw = eye.yaw; drawTray(); ui(); tone(500, .5, 'triangle', .12, 130); }
$('wake').onclick = goPlay; $('build').onclick = stopPlay; $('twins').onclick = () => { twins = !twins; ui(); }; $('off').onclick = () => { taking = !taking; ui(); }; $('undo').onclick = () => { if (undo.length) { P.items = undo.pop(); rebuild(); save(); sfx.off(); ui(); } };
$('mega').onclick = () => { mega(); $('mega').setAttribute('aria-pressed', me.S > 1); }; $('goal').onclick = () => { const o = openGoals(), i = o.indexOf(goal()); if (o.length) goalId = o[(i + 1) % o.length].id; goalText(); tone(600, .08, 'triangle', .1, 800); }; $('sound').onclick = () => { wakeAudio(); quiet = !quiet; store.set('wake2-quiet', quiet); $('sound').textContent = quiet ? 'Sound off' : 'Sound on'; };
$('fresh').onclick = () => { save(); P.slot = P.shelf.length; P.items = [['Brick', 0, 0, 0, 0, 1, 0, color]]; undo = []; rebuild(); sfx.snap(); save(); ui(); };
$('shelfBtn').onclick = () => { save(); $('cards').innerHTML = P.shelf.map((s, i) => `<button id="s${i}" aria-label="Creation ${i + 1}" aria-pressed="${i === P.slot}"><img alt="" src="${thumb(s.i)}"></button>`).join(''); P.shelf.forEach((s, i) => $('s' + i).onclick = () => { P.slot = i; P.items = s.i; undo = []; rebuild(); save(); $('shelf').hidden = true; sfx.snap(); ui(); }); $('shelf').hidden = false; }; $('shut').onclick = () => $('shelf').hidden = true;
function titleScreen() { mode = 'title'; ui(); $('players').innerHTML = PLAYERS.map((p, i) => { const s = load(i), n = Object.keys(s.goals).length; return `<button id="w${i}"><img alt="" src="${thumb(s.items)}">${p.name}<span>${n ? `${n} of ${GOALS.length} adventures` : 'New game'}</span></button>`; }).join(''); PLAYERS.forEach((p, i) => $('w' + i).onclick = () => { wakeAudio(); startAs(i); }); $('title').hidden = false; }
$('swap').onclick = () => { save(); titleScreen(); };
function showCard() { if (card || !cards.length || rival || mode !== 'play') return; card = cards.shift(); $('toast').textContent = ''; setPower(false); keys.clear(); stick = null; $('stick').hidden = true; $('cardpic').src = card.pic.length > 1 ? thumb(card.pic) : picture(card.pic, 300, 0xffa98e); $('cardtitle').textContent = card.title; $('cardtext').textContent = card.text; $('yes').textContent = card.yes; $('no').textContent = card.no; $('card').hidden = false; for (const b of ['yes', 'no']) { $(b).disabled = true; setTimeout(() => $(b).disabled = false, 450); } sfx.fanfare(); }
const closeCard = f => { $('card').hidden = true; card = null; f && f(); }; $('yes').onclick = () => closeCard(card.go); $('no').onclick = () => closeCard();

/* ---------- Camera ---------- */
const camAt = V(0, 2, 0), dirNow = V(.6, .3, .75).normalize(); let zoom = 9; const arrow = new T.Group(); { const m = glow(0xffd12e); add(arrow, 'cone', m, 0, 0, .75, .5, .9, .3, Math.PI / 2).castShadow = false; add(arrow, 'box', m, 0, 0, 0, .36, .22, .9).castShadow = false; for (const a of arrow.children) a.position.y = a.position.z * .62; arrow.children[0].rotation.x = Math.PI / 2 - .55; arrow.children[1].rotation.x = -.55; scene.add(arrow); }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lift = 0; // tips the camera up when a boss stands between it and you
function view(dt, now) {
  const tall = innerHeight > innerWidth, k = now ? 1 : 1 - Math.exp(-dt * 4); let at, want; const p = V();
  if (mode === 'play') { const big = me.pr; at = me.pos.clone().add(V(0, .7 * me.S, 0)); want = (tall ? 14 : 10) + big * (tall ? 2.5 : 1.9) + (rival ? 3 * rival.size : 0); let hid = 0; if (rival) { const l = new T.Line3(me.pos, cam.position), c = l.closestPointToPoint(rival.pos, true, V()); hid = c.distanceTo(rival.pos) < rival.r * 1.3 && c.distanceTo(me.pos) > .5 ? 1 : 0; } lift += (hid * .75 - lift) * (1 - Math.exp(-dt * (hid ? 3 : .8))); const pt = Math.min(1.3, eye.pitch + (me.S > 1 ? -.1 : 0) + lift); p.set(Math.sin(eye.yaw) * Math.cos(pt), Math.sin(pt), Math.cos(eye.yaw) * Math.cos(pt)); if (rival) { const mid = rival.pos.clone().sub(at); at.addScaledVector(mid, Math.min(.35, 9 / Math.max(9, mid.length()))); } }
  else if (mode === 'build') { const size = Math.max(3.2, ...P.items.map(i => Math.hypot(i[1], i[2] * .9, i[3]) + 1.6)), dock = $('dock').offsetHeight / innerHeight; want = size * (tall ? 4.6 : 3.2) / (1 - dock * .75); at = bod.position.clone().add(V(0, .5 - want * dock * .36, 0)); p.set(Math.sin(orbit.yaw) * Math.cos(orbit.pitch), Math.sin(orbit.pitch), Math.cos(orbit.yaw) * Math.cos(orbit.pitch)); }
  else { want = tall ? 26 : 19; at = V(0, tall ? -1 : 1.2, 0); p.set(Math.sin(clock * .12 + .6) * .95, .3, Math.cos(clock * .12 + .6) * .95).normalize(); }
  zoom += (want - zoom) * k; camAt.lerp(at, mode === 'play' && !now ? 1 - Math.exp(-dt * 8) : k); dirNow.lerp(p, now ? 1 : mode === 'play' ? 1 - Math.exp(-dt * 9) : Math.min(1, dt * 18)).normalize();
  let z = zoom; if (mode === 'play') { const h = cast(camAt, camAt.clone().addScaledVector(dirNow, zoom + 1), 2); if (h) z = Math.max(4 * me.S, Math.min(zoom, camAt.distanceTo(h) - 1)); }
  cam.position.copy(camAt).addScaledVector(dirNow, z); if (shake > 0 && !calm) cam.position.add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(shake)); cam.position.y = Math.max(.6, cam.position.y); cam.lookAt(camAt);
  const f = mode === 'play' ? me.pos : bod.position; sun.target.position.copy(f); sun.position.copy(f).add(V(22, 40, 21)); const w = 26 + (me.S > 1 ? 26 : 0); if (sun.shadow.camera.right !== w) { Object.assign(sun.shadow.camera, {left: -w, right: w, top: w, bottom: -w}); sun.shadow.camera.updateProjectionMatrix(); }
}

/* ---------- Loop ---------- */
let last = 0, acc = 0, running = true, bestZone = 'home', tipT = 0;
function input() { let x = stick?.dx || 0, z = stick?.dz || 0; for (const k of keys) { x += KEY[k][0]; z += KEY[k][1]; } const m = Math.max(1, Math.hypot(x, z)); return [x / m, z / m]; }
function playTick(dt) {
  const [x, z] = input(); if (!look) eye.yaw -= x * dt * 1.15 * (z > .5 ? .4 : 1); const c = Math.cos(eye.yaw), s = Math.sin(eye.yaw), want = V(x * c + z * s, 0, -x * s + z * c); acc = Math.min(acc + dt, .05); while (acc >= 1 / 60) { acc -= 1 / 60; physics(1 / 60, want); if (mode !== 'play') return; fight(1 / 60); }
  mend(dt); moveShots(dt); for (const f of foes) f.kind === 'bot' ? moveBot(f, dt) : moveBoss(f, dt); moveRings(dt); moveEggs(dt); for (const w of wall) if (w.wob > 0) { w.wob -= dt; w.m.position.x = w.pos.x + (w.wob > 0 ? Math.sin(clock * 90) * .09 : 0); }
  if (!P.goals.lava && me.on && me.pos.x < LAVA[0].x0 - 1 && Math.abs(me.pos.z) < 40) win('lava'); if (!P.goals.sky && me.pos.y > 17.5 && me.hi < 4 * me.S && Math.hypot(me.pos.x - 101, me.pos.z) < 17) win('sky');
  const last = bosses.titan; if (last.state === 'gone' && P.goals.titan && me.pos.distanceTo(last.home) > 70) revive(last);
  for (const g of gems) if (g.m.visible && me.pos.distanceTo(g.m.position) < 2.4 + me.pr && !bosses[g.id].hp && bosses[g.id].state === 'gone') { revive(bosses[g.id]); toast(bosses[g.id].name + ' is back!'); sfx.roar(); }
  const q = placeAt(me.pos.x, me.pos.z); if (q.id !== bestZone) { bestZone = q.id; toast(q.name); }
  const t = goalAt(), g = goal(); arrow.visible = !!t && !rival; if (t) { const d = t.clone().sub(me.pos), n = d.setY(0).length(); arrow.position.copy(me.pos).add(V(0, me.pr + 1.3 + Math.sin(clock * 5) * .15, 0)); arrow.rotation.y = Math.atan2(d.x, d.z); arrow.scale.setScalar(me.S); if (n < 5) arrow.visible = false; if (g.tip && n < 14 && (tipT -= dt) < 0) { tipT = 14; toastSmall(g.tip); } }
  bod.position.copy(vv(me.body.position)); bod.quaternion.set(me.body.quaternion.x, me.body.quaternion.y, me.body.quaternion.z, me.body.quaternion.w); bod.scale.setScalar(me.S);
  const st = {speed: me.kmh / me.S, power: me.power, clock, dt, awake: true}; for (const g of bod.children) { liven(g, st); const u = g.userData; if (u.pop) { u.pop = Math.max(0, u.pop - dt * 4); g.scale.setScalar(1 + Math.sin(u.pop * 3.14) * .35); } }
  bubble.visible = has('Shield') && me.bubble <= 0 && bod.children.some(g => g.userData.t === 'Shield' && !g.userData.lost); if (bubble.visible) { bubble.position.copy(me.pos); bubble.scale.setScalar(me.pr + .7); }
  if (hintT > 0 && (hintT -= dt) <= 0) $('hint').textContent = ''; $('boss').hidden = !rival; if (rival) { $('bossname').textContent = rival.name; $('bosshp').style.width = Math.max(0, rival.hp / rival.max) * 100 + '%'; } if (saveSoon > 0 && (saveSoon -= dt) <= 0) save(); showCard();
}
function tick(real) {
  let dt = real; if (slow > 0) { slow -= real; dt *= .22; } if (card) dt = 0; clock += dt; shake = Math.max(0, shake - real * 1.7);
  if (mode === 'play' && dt) playTick(dt); else if (mode !== 'play') { pop = Math.max(0, pop - dt * 5); bod.scale.setScalar(1 + pop * .05); for (const g of bod.children) liven(g, {speed: 0, power: false, clock, dt, awake: false}); arrow.visible = false; $('boss').hidden = true; for (const b of beams) b.visible = false; for (const f of foes) if (f.hp > 0) f.g.visible = f.pos.distanceTo(bod.position) < 120 && cam.position.distanceTo(f.pos) > zoom * .9; }
  for (const l of loose) { l.g.position.copy(vv(l.b.position)); l.g.quaternion.set(l.b.quaternion.x, l.b.quaternion.y, l.b.quaternion.z, l.b.quaternion.w); if (mode !== 'play') l.g.visible = !l.eaten && cam.position.distanceTo(l.g.position) > zoom * .95 + 1.5; else if (l.eaten) { l.eaten += dt; l.g.position.lerp(l.by.getWorldPosition(V()), Math.min(1, l.eaten * 5)); l.g.scale.setScalar(Math.max(.001, 1 - l.eaten * 3)); l.g.visible = l.eaten < .33; if (l.eaten > 9) { l.eaten = 0; l.hit = false; l.g.scale.setScalar(1); l.b.position.set(l.home.x, 9, l.home.z); l.b.velocity.setZero(); l.b.collisionFilterMask = 63; l.b.wakeUp(); } } else l.g.visible = true; }
  if (dt) { moveBits(dt); moveNuts(dt); moveFriends(dt); moveWorld(dt, clock, mode === 'play' ? me.pos : bod.position); music.tick(dt, placeAt(bod.position.x, bod.position.z), !!rival); }
  if (toastT > 0) toastT -= real; $('toast').style.opacity = clamp(toastT * 2, 0, 1); $('toast').style.transform = `scale(${toastT > 1.5 ? 1.6 - (1.7 - toastT) * 3 : 1})`; if (smallT > 0) smallT -= real; $('small').style.opacity = clamp(smallT * 2, 0, 1); view(real);
}
function frame(t) { if (running && $('shelf').hidden) { tick(Math.min(.05, (t - last) / 1000 || 0)); renderer.render(scene, cam); } last = t; requestAnimationFrame(frame); }
addEventListener('resize', () => { fit(); ui(); });
fit(); const partPics = Object.fromEntries(Object.entries(PARTS).map(([p, d]) => [p, picture([[p, 0, 0, 0, ...d.icon, p === 'Wing' ? 4 : 0]], 160)]));
$('colors').innerHTML = COLOR_NAMES.map((n, i) => `<button id="c${i}" aria-label="${n}" style="background-color:#${COLORS[i].toString(16).padStart(6, '0')}"></button>`).join(''); COLOR_NAMES.forEach((n, i) => $('c' + i).onclick = () => { color = i; ui(); });
{ const z = zoneList[0]; skyU.top.value.copy(z.cTop); skyU.low.value.copy(z.cLow); hemi.groundColor.copy(z.cGround); }
P = load(0); rebuild(); titleScreen(); view(0, true); requestAnimationFrame(frame);
