import * as S from './sim.js';
const $ = i => document.getElementById(i), body = document.body;
const fail = m => { $('err').style.display = 'block'; $('err').textContent = m; };
const T = await import('./three.module.min.js').catch(e => { fail('The 3D library did not load. Reload the page to try again.'); throw e; });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let R;
try { R = new T.WebGLRenderer({ canvas: $('c'), alpha: true, antialias: true }); }
catch (e) { fail('This browser could not start 3D graphics.'); throw e; }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.5, 200);
scene.add(new T.HemisphereLight(0xffe6d8, 0x7a5aa8, 2.1));
const sun = new T.DirectionalLight(0xffdca8, 3.2); sun.position.set(-13, 18, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); scene.add(sun);

// ---------- toy box ----------
const mats = {}, M = (c, o) => mats[c + JSON.stringify(o || '')] ||= new T.MeshStandardMaterial({ color: c, roughness: .65, ...o });
const mesh = (geo, c, x = 0, y = 0, z = 0, o) => { const m = new T.Mesh(geo, typeof c === 'number' ? M(c, o) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (a, b, h, n = 28) => new T.CylinderGeometry(a, b, h, n), sph = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b), box = (x, y, z) => new T.BoxGeometry(x, y, z);
const group = (...k) => { const g = new T.Group(); g.add(...k); return g; };
const YEL = 0xffc62e, RED = 0xff5546, BLU = 0x2f62ff, SKIN = 0xf2b48c, CREAM = 0xfff1df, PINK = 0xff7fb0;

const sea = mesh(new T.CircleGeometry(60, 64), 0x16a6b4, 0, -1.25, 0, { roughness: .25 }); sea.rotation.x = -Math.PI / 2; sea.castShadow = false; scene.add(sea);
const foam = [0, 1, 2].map(i => { const f = new T.Mesh(new T.RingGeometry(12.2, 12.55, 72), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true })); f.rotation.x = -Math.PI / 2; f.position.y = -1.2 + i * .01; scene.add(f); return f; });
scene.add(mesh(cyl(11.6, 12.6, 1.2, 40), 0xffd793, 0, -.75, 0), mesh(cyl(10, 10.3, .3, 40), 0x7ed05a, 0, -.15, 0));
const road = mesh(new T.RingGeometry(5.1, 7, 56), 0xf5c98a, 0, .012, 0); road.rotation.x = -Math.PI / 2; road.castShadow = false; scene.add(road);

function palm(x, z, h, lean) {
  const g = new T.Group(); let px = 0, py = 0;
  for (let i = 0; i < 6; i++) { const s = mesh(cyl(.17 - i * .012, .21 - i * .012, h / 6 + .06, 9), i % 2 ? 0xb07a4a : 0xc38c58, px, py + h / 12, 0); s.rotation.z = -lean * i * .07; g.add(s); px += lean * i * .055; py += h / 6; }
  const top = new T.Group(); top.position.set(px, py, 0);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, l = mesh(sph(1, 10, 6), i % 2 ? 0x2c9d55 : 0x3dbb62, Math.cos(a) * .95, -.12, Math.sin(a) * .95); l.scale.set(1.15, .07, .3); l.rotation.set(0, -a, -.38, 'YXZ'); top.add(l); }
  top.add(mesh(sph(.16), 0x7a4a2a, .16, -.15, .1), mesh(sph(.16), 0x7a4a2a, -.12, -.15, .14));
  g.add(top); g.position.set(x, 0, z); g.rotation.y = x; g.top = top; scene.add(g); return g;
}
const palms = [palm(-9.6, -3.2, 4.4, 1), palm(-8.4, -5.6, 3.4, -1), palm(9.8, -2.2, 4.8, 1), palm(8.7, -5.2, 3.5, -1), palm(-10.2, 3.4, 3, 1), palm(1.5, -10.4, 3.8, 1)];

// cake with one candle for each year
const cake = new T.Group(); let cy = 0;
[[2.7, 1.25, PINK, 0xfff6ee], [1.95, 1.05, 0xfff1df, 0xff5f9e], [1.2, .85, 0x9d6cff, 0xffe27a]].forEach(([r, h, c, ic]) => {
  cake.add(mesh(cyl(r, r, h, 40), c, 0, cy + h / 2, 0)); cake.add(mesh(cyl(r + .06, r + .06, .16, 40), ic, 0, cy + h, 0));
  const n = Math.round(r * 9); for (let i = 0; i < n; i++) { const a = i / n * 6.283, d = mesh(sph(.17, 10, 8), ic, Math.cos(a) * r, cy + h - .08, Math.sin(a) * r); d.scale.y = 1 + (i * 7 % 3) * .55; cake.add(d); }
  cy += h;
});
cake.add(mesh(cyl(3.05, 3.05, .14, 40), 0xffffff, 0, .05, 0));
const flames = [];
for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5, x = Math.cos(a) * .78, z = Math.sin(a) * .78;
  cake.add(mesh(cyl(.09, .09, .8, 10), [0xffffff, YEL, 0x37c9d8][i % 3], x, cy + .42, z));
  const f = new T.Mesh(sph(.17, 10, 8), new T.MeshBasicMaterial({ color: 0xfff0a0 })), h = new T.Mesh(sph(.36, 12, 8), new T.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .4, depthWrite: false })); f.scale.y = 1.7; h.scale.y = 1.5;
  const g = group(f, h); g.position.set(x, cy + 1.08, z); g.scale.setScalar(0); cake.add(g); flames.push(g); }
const glow = new T.PointLight(0xffa040, 0, 14, 1.4); glow.position.y = cy + 1.4; cake.add(glow); scene.add(cake);

// trampoline
const pad = group(mesh(new T.TorusGeometry(1.25, .2, 12, 36), YEL), mesh(new T.CircleGeometry(1.2, 32), 0x7a2f86)); pad.rotation.x = -Math.PI / 2; pad.position.set(S.PAD.x, .32, S.PAD.z); scene.add(pad);
const arrow = group(mesh(new T.ConeGeometry(.5, .8, 20), 0xffffff, 0, 0, 0), mesh(cyl(.2, .2, .7), 0xffffff, 0, .7, 0)); arrow.children[0].rotation.x = Math.PI; arrow.position.set(S.PAD.x, 3, S.PAD.z); scene.add(arrow);

const kid = (hat) => { const g = group(mesh(sph(.34), SKIN, 0, .3, 0), mesh(sph(.37, 20, 8, 0), hat, 0, .42, -.03), mesh(cyl(.4, .4, .06), hat, 0, .4, .1), mesh(sph(.045), 0x2a1020, .12, .3, .32), mesh(sph(.045), 0x2a1020, -.12, .3, .32)); g.children[1].scale.y = .75; return g; };
// The truck faces +z
const wheels = [];
const truck = group(mesh(box(1.5, .35, 2.6), 0x44285a, 0, .55, 0), mesh(box(1.5, .8, .95), RED, 0, 1.05, .82), mesh(box(1.3, .3, .1), 0xfff2b0, 0, .92, 1.3),
  mesh(box(1.7, .16, 1.65), YEL, 0, .85, -.5), mesh(box(.14, .6, 1.65), YEL, .8, 1.15, -.5), mesh(box(.14, .6, 1.65), YEL, -.8, 1.15, -.5), mesh(box(1.7, .6, .14), YEL, 0, 1.15, .3));
for (const [x, z] of [[.8, .85], [-.8, .85], [.8, -.8], [-.8, -.8]]) { const w = group(mesh(cyl(.42, .42, .32, 18), 0x2a1530), mesh(cyl(.2, .2, .34, 6), 0xffffff)); w.rotation.z = Math.PI / 2; const h = group(w); h.position.set(x, .42, z); truck.add(h); wheels.push(h); }
const truckKid = kid(RED); truckKid.position.set(0, 1.4, .8); truck.add(truckKid); scene.add(truck);
// The plane faces +z
const prop = group(mesh(box(1.7, .12, .06), 0xffffff), mesh(box(.12, 1.7, .06), 0xffffff)); prop.position.z = 1.42;
const nose = mesh(sph(.52), BLU, 0, 0, .85), fus = mesh(cyl(.5, .24, 2.4, 18), BLU, 0, 0, -.2); fus.rotation.x = Math.PI / 2;
const planeBody = group(fus, nose, mesh(sph(.2), YEL, 0, 0, 1.36), mesh(box(4, .12, .85), 0xffffff, 0, -.2, .3), mesh(box(4, .12, .85), BLU, 0, .95, .3), mesh(cyl(.05, .05, 1.1, 6), 0xffffff, 1.5, .4, .3), mesh(cyl(.05, .05, 1.1, 6), 0xffffff, -1.5, .4, .3), mesh(box(1.4, .1, .5), 0xffffff, 0, .05, -1.3), mesh(box(.1, .7, .5), YEL, 0, .35, -1.3), prop);
const planeKid = kid(BLU); planeKid.position.set(0, .3, -.35); planeBody.add(planeKid);
const plane = group(planeBody); scene.add(plane);
const spot = new T.Mesh(new T.RingGeometry(1.1, 1.4, 32), new T.MeshBasicMaterial({ color: BLU, transparent: true, opacity: .55 })); spot.rotation.x = -Math.PI / 2; spot.position.y = .05; scene.add(spot);

// The enormous hand
const hands = Array.from({ length: 5 }, () => {
  const palmM = mesh(sph(1.05), SKIN); palmM.scale.set(1, .45, 1.05); const g = group(palmM);
  for (let i = 0; i < 4; i++) { const f = mesh(new T.CapsuleGeometry(.23, 1.05, 6, 12), SKIN, -.78 + i * .52, -.05, -1.45 - (i % 3 ? .25 : 0)); f.rotation.x = Math.PI / 2 - .15; g.add(f); }
  const th = mesh(new T.CapsuleGeometry(.25, .8, 6, 12), SKIN, 1.25, -.05, .05); th.rotation.set(Math.PI / 2, 0, -.95); g.add(th);
  const arm = new T.Group(); for (let i = 0; i < 16; i++) arm.add(mesh(cyl(.86 + i * .06, .82 + i * .06, .72, 24), i % 2 ? 0xffffff : YEL, 0, i * .7, 0)); arm.position.set(0, .25, .7); arm.rotation.x = .42; g.add(arm);
  g.visible = false; scene.add(g); return g;
});

const GC = [0xff5546, 0x2fc6d6, 0xffc62e, 0x9d6cff, 0xff7fb0];
const gifts = Array.from({ length: S.MAX_GIFTS }, (_, i) => {
  const c = GC[i % 5], r = GC[(i + 2) % 5], b1 = mesh(new T.TorusGeometry(.17, .06, 8, 14), r, .15, .58, 0), b2 = mesh(new T.TorusGeometry(.17, .06, 8, 14), r, -.15, .58, 0);
  const bx = group(mesh(box(.9, .9, .9), c), mesh(box(.94, .92, .2), r), mesh(box(.2, .92, .94), r), b1, b2);
  const ch = mesh(new T.SphereGeometry(1, 18, 8, 0, 6.283, 0, 1.35), i % 2 ? 0xffffff : r, 0, 1.15, 0, { side: T.DoubleSide }); ch.scale.y = .75;
  const g = group(bx, ch); g.bx = bx; g.ch = ch; g.visible = false; scene.add(g); return g;
});
// a present nobody catches hatches: missing one is never a loss
const DC = [0x35b56a, 0x2fa9c9, 0xff8a3c, 0x9d6cff];
const dinos = Array.from({ length: S.MAX_GIFTS }, (_, i) => {
  const c = DC[i % 4], b = mesh(sph(.6), c, 0, .85, 0), n = mesh(new T.CapsuleGeometry(.19, .95, 6, 12), c, 0, 1.55, .62), h = mesh(sph(.31), c, 0, 2.15, .92), t = mesh(new T.ConeGeometry(.34, 1.3, 14), c, 0, .8, -.95);
  b.scale.set(.85, .85, 1.15); n.rotation.x = .4; h.scale.z = 1.25; t.rotation.x = -1.75;
  const g = group(b, n, h, t, mesh(sph(.05, 8, 6), 0x2a1020, .2, 2.24, 1.14), mesh(sph(.05, 8, 6), 0x2a1020, -.2, 2.24, 1.14));
  for (const [x, z] of [[.3, .4], [-.3, .4], [.3, -.4], [-.3, -.4]]) g.add(mesh(cyl(.15, .17, .6, 10), c, x, .3, z));
  for (let k = 0; k < 4; k++) { const f = mesh(new T.ConeGeometry(.14, .3, 6), YEL, 0, [1.95, 1.5, 1.42, 1.1][k], [.55, .2, -.2, -.65][k]); f.rotation.x = -.5; g.add(f); }
  g.visible = false; scene.add(g); return g;
});

// confetti and fireworks: one pool
const N = 420, bits = new T.InstancedMesh(new T.PlaneGeometry(.24, .24), new T.MeshBasicMaterial({ side: T.DoubleSide }), N), P = Array.from({ length: N }, () => ({ l: 0, x: 0, y: -50, z: 0 })); let pi = 0;
bits.frustumCulled = false; P.forEach((_, i) => bits.setColorAt(i, new T.Color(GC[i % 5]))); scene.add(bits);
function burst(x, y, z, n, v, up = 1, col) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const k = pi++ % N, p = P[k], a = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u) * v * (.6 + Math.random() * .5); Object.assign(p, { l: 1, d: .008 + Math.random() * .008, x, y, z, vx: Math.cos(a) * s, vy: u * v * .7 + up * v, vz: Math.sin(a) * s, r: Math.random() * 6 }); bits.setColorAt(k, new T.Color(col ?? GC[k % 5])); } bits.instanceColor.needsUpdate = true; }

// ---------- sound: six candles, and "Happy birthday to you" has six notes ----------
let ac; const NOTES = [392, 392, 440, 392, 523.25, 493.88, 392, 392, 440, 392, 587.33, 523.25];
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { } };
function tone(f, d = .25, type = 'triangle', v = .16, to, at = 0) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
const say = s => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.rate = .95; u.pitch = 1.2; speechSynthesis.speak(u); } catch (e) { } };

// ---------- state ----------
let mode = 'title', who = null, tapes = S.newTapes(), s = S.newState(), target = null, queue = [], shake = 0, padPop = 0, demoTapes, keys = {}, squash = {}, after = 0;
const demo = () => { if (!demoTapes) { demoTapes = { seed: 5, ...S.newTapes(), seed: 5 }; for (const w of ['hand', 'truck', 'plane']) demoTapes[w] = S.autoTape(w, demoTapes); } return demoTapes; };
const setMode = (m, w) => { mode = m; body.dataset.m = m; if (w) body.dataset.w = w; else delete body.dataset.w; };
const reset = () => { s = S.newState(); squash = {}; hands.forEach(h => h.visible = false); };
const HOW = {
  hand: [KIDS[2], 'Slap the screen. Anywhere. Every slap counts.', '#ffc62e', '#3b1238', `${KIDS[2]}'s turn! Slap the screen!`],
  truck: [KIDS[1], 'Put your finger down and drive. Scoop up the presents, then drive onto the trampoline.', '#ff5546', '#fff', `${KIDS[1]}'s turn! Drive the truck!`],
  plane: [KIDS[0], `Fly with your finger. Catch what ${KIDS[1]} launches before it lands.`, '#2f62ff', '#fff', `${KIDS[0]}'s turn! Fly the plane!`] };
const PIC = {
  hand: '<svg viewBox="0 0 120 120"><g fill="#fff" stroke="#3b1238" stroke-width="5" stroke-linejoin="round"><path d="M34 62V30a9 9 0 0 1 18 0V20a9 9 0 0 1 18 0v10a9 9 0 0 1 18 0v34l4-8a9 9 0 0 1 16 8L92 96c-6 12-16 16-28 16-20 0-30-14-30-32Z"/></g></svg>',
  truck: '<svg viewBox="0 0 140 110"><g stroke="#3b1238" stroke-width="5" stroke-linejoin="round"><path d="M12 30h74v44H12Z" fill="#ffc62e"/><path d="M90 40h22l18 20v18H90Z" fill="#fff"/><path d="M30 8h34v22H30Z" fill="#37c9d8"/><circle cx="36" cy="84" r="15" fill="#3b1238"/><circle cx="104" cy="84" r="15" fill="#3b1238"/></g></svg>',
  plane: '<svg viewBox="0 0 140 110"><g stroke="#3b1238" stroke-width="5" stroke-linejoin="round" fill="#fff"><path d="M20 56 8 28h16l18 20h54c20 0 32 8 32 16s-10 14-30 14H46c-14 0-22-8-26-22Z"/><path d="M58 62h30l-26 34H46Z" fill="#ffc62e"/><path d="M64 48 52 14h14l22 34Z" fill="#ffc62e"/></g></svg>' };
function pass(w) { who = w; const [n, h, c, on, v] = HOW[w]; setMode('pass'); $('pass').style.setProperty('--c', c); $('pass').style.setProperty('--on', on); $('who').textContent = 'Pass it to ' + n; $('how').textContent = h; $('pic').innerHTML = PIC[w]; reset(); say(v);
  // little hands are still slapping when a turn ends, so the buttons sleep for a moment
  for (const b of [$('ready'), $('auto')]) b.disabled = true; setTimeout(() => { for (const b of [$('ready'), $('auto')]) b.disabled = false; }, 1500); }
function record() { reset(); tapes[who] = []; target = null; queue = []; keys = {}; $('hint').textContent = { hand: 'Slap!', truck: 'Drive! Scoop! Trampoline!', plane: 'Catch the presents!' }[who]; setMode('play', who); }
function next() { const w = ['hand', 'truck', 'plane'].find(k => !tapes[k]); w ? pass(w) : show(); }
function show() { who = null; reset(); setMode('play'); }
function finish() { setMode('end'); const c = s.caught; $('score').textContent = s.hatched >= 6 ? 'Dinosaur party!' : c >= 12 ? c + ' presents caught!' : c >= 6 ? 'All six candles!' : 'Happy birthday!';
  $('line').textContent = `${KIDS[2]} dropped ${s.gifts.length}. ${KIDS[1]} and ${KIDS[0]} caught ${c}.` + (s.hatched ? ` ${s.hatched} hatched into ${s.hatched > 1 ? 'dinosaurs' : 'a dinosaur'}!` : ''); }

// ---------- input ----------
const ray = new T.Raycaster(), v2 = new T.Vector2(), hit = new T.Vector3(), plan = new T.Plane(new T.Vector3(0, 1, 0), 0);
function world(e, y) { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(v2, cam); plan.constant = -y; return ray.ray.intersectPlane(plan, hit) && Math.hypot(hit.x, hit.z) < 60 ? [hit.x, hit.z] : [v2.x * 9, -8]; }
const slap = (x, z) => { queue.push([x, z]); };
addEventListener('pointerdown', e => { wake(); if (mode !== 'play' || !who) return; e.preventDefault(); if (who === 'hand') slap(...world(e, 0)); else target = world(e, who === 'truck' ? 0 : S.SKY); }, { passive: false });
addEventListener('pointermove', e => { if (mode === 'play' && who && who !== 'hand' && (e.buttons || e.pointerType === 'mouse')) target = world(e, who === 'truck' ? 0 : S.SKY); });
for (const t of ['touchstart', 'touchmove', 'gesturestart']) document.addEventListener(t, e => { if (mode === 'play') e.preventDefault(); }, { passive: false });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (mode !== 'play' || !who || e.metaKey || e.ctrlKey) return; if (who === 'hand') { if (!e.repeat) { const k = (e.keyCode * 47) % 360 / 57.3; slap(Math.cos(k) * (4 + e.keyCode % 5), Math.sin(k) * (4 + e.keyCode % 5)); e.preventDefault(); } } else if (e.key.startsWith('Arrow')) { keys[e.key] = 1; e.preventDefault(); } });
addEventListener('keyup', e => { delete keys[e.key]; });
$('go').onclick = () => { wake(); tapes = S.newTapes(); next(); };
$('demo').onclick = () => { wake(); tapes = { ...demo() }; show(); };
$('ready').onclick = () => { wake(); try { speechSynthesis.cancel(); } catch (e) { } record(); };
$('auto').onclick = () => { tapes.seed = 1 + Math.floor(Math.random() * 900); tapes[who] = S.autoTape(who, tapes); next(); };
$('again').onclick = () => { wake(); show(); };
document.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { wake(); if (b.dataset.r === 'all') { tapes = S.newTapes(); next(); } else { tapes[b.dataset.r] = null; next(); } });

// ---------- one tick ----------
function tick() {
  if (mode === 'pass') return;
  let use = tapes;
  if (mode === 'title') use = demo();
  if (mode === 'end') { after++; animate(); if (after % 70 === 1) { const a = after; burst(Math.sin(a) * 8, 9 + Math.sin(a * 2) * 2, Math.cos(a) * 5 - 2, 40, .16, .1); } return; }
  if (mode === 'play' && who) {
    if (who === 'hand') { for (const [x, z] of queue) tapes.hand.push({ t: s.tick, x: +x.toFixed(2), z: +z.toFixed(2) }); queue = []; }
    else {
      const o = who === 'truck' ? s.truck : s.plane, kx = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0), kz = (keys.ArrowDown || 0) - (keys.ArrowUp || 0);
      if (kx || kz) target = [o.x + kx * 3, o.z + kz * 3];
      tapes[who].push(target ? [+target[0].toFixed(2), +target[1].toFixed(2)] : [o.x, o.z]);
    }
  }
  S.step(s, who === 'truck' ? { ...use, plane: null } : who === 'hand' ? { hand: use.hand } : use);
  react(mode === 'title');
  animate();
  if (who && mode === 'play') { if (s.tick >= { hand: S.HAND_END, truck: S.TRUCK_END, plane: S.PLANE_END }[who]) { tone(660, .15); tone(880, .3, 'triangle', .16, 0, .12); who = null; next(); } }
  else if (s.tick >= S.TOTAL) { if (mode === 'title') reset(); else { after = 0; finish(); } }
}
function react(quiet) {
  const t = quiet ? () => { } : tone;
  for (const e of s.ev) {
    if (e.k === 'slap') { t(170, .22, 'sine', .4, 60); burst(e.x, .5, e.z, 9, .1, .8); if (!calm) shake = .22; }
    if (e.k === 'land') { t(300 + Math.random() * 80, .12, 'square', .05, 160); burst(e.x, .2, e.z, 4, .05, .6, 0xffffff); }
    if (e.k === 'scoop') t(330 * 1.12 ** e.n, .14, 'square', .07);
    if (e.k === 'launch') { padPop = 1; t(190, .4, 'sine', .3, 760); }
    if (e.k === 'catch') { t(1180, .1, 'triangle', .1); burst(e.x, e.y, e.z, 16, .1, .3); }
    if (e.k === 'candle') { t(NOTES[(e.n - 1) % 12], .55, 'triangle', .26); burst(0, 5, 0, 8, .08, .8, 0xffe27a); }
    if (e.k === 'hatch') { t(150, .3, 'sawtooth', .07, 260); t(260, .25, 'sawtooth', .06, 130, .28); burst(e.x, 1, e.z, 12, .08, .6, 0x9df0b8); }
    if (e.k === 'finale') { NOTES.slice(6).forEach((n, i) => t(n, .5, 'triangle', .22, 0, [0, .2, .4, .75, 1.1, 1.45][i])); if (!calm) shake = .5; for (let i = 0; i < 6; i++) burst(Math.cos(i) * 7, 8, Math.sin(i) * 6 - 2, 55, .17, .1); }
  }
}
let clock = 0;
function animate() {
  clock++;
  for (const p of P) if (p.l > 0) { p.l -= p.d; p.vy -= .0038; p.vx *= .985; p.vy *= .985; p.vz *= .985; p.x += p.vx; p.y += p.vy; p.z += p.vz; p.r += .12; }
  shake *= .86; padPop *= .88;
}

// ---------- draw ----------
const o3 = new T.Object3D(), cp = new T.Vector3(0, 17, 24), ct = new T.Vector3(), wp = new T.Vector3(), wt = new T.Vector3(); let cut = true, lastShow = false;
function camera() {
  const asp = innerWidth / innerHeight, far = Math.max(1, 1.17 / asp), showing = mode === 'play' && !who, k = s.tick;
  wp.set(0, 18.5, 22).multiplyScalar(far); wt.set(0, 1, .7);
  if (mode === 'title') { const a = calm ? .3 : clock * .0016; wp.set(Math.sin(a) * 25, 12.5, Math.cos(a) * 25).multiplyScalar(Math.max(1, 1.12 / asp)); wt.set(0, 3.2, 0); }
  else if (mode === 'end') { const a = calm ? 0 : after * .003; wp.set(Math.sin(a) * 19, 12.5, Math.cos(a) * 19).multiplyScalar(far); wt.set(0, 3.6, 0); }
  else if (showing && !calm) {
    const a = -.5 + k * .0011; wp.set(Math.sin(a) * 23, 13.5, Math.cos(a) * 23).multiplyScalar(far); wt.set(0, 2, 0);
    if (k > 1100 && k < 1400) { wt.set(s.plane.x * .55, 4, s.plane.z * .55); wp.multiplyScalar(.86); }
    if (k >= 1500) { wp.set(Math.sin(a) * 17, 8, Math.cos(a) * 17).multiplyScalar(far); wt.set(0, 4, 0); }
  }
  const j = cut || mode === 'play' && who ? 1 : .035; cp.lerp(wp, j); ct.lerp(wt, j); cut = false;
  cam.position.copy(cp); if (shake > .01) cam.position.add(o3.position.set(Math.sin(clock * 2.1) * shake, Math.cos(clock * 2.7) * shake, 0)); cam.lookAt(ct);
}
function tag(el, x, y, z, on) { hit.set(x, y, z).project(cam); if (!on || mode === 'title' && hit.y > .38) { el.style.display = 'none'; return; } el.style.display = 'block'; const px = Math.max(50, Math.min(innerWidth - 50, (hit.x + 1) * innerWidth / 2)), py = Math.max(24, (1 - hit.y) * innerHeight / 2); el.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; }
function draw() {
  const w = innerWidth, h = innerHeight, q = R.getSize(v2); if (q.x !== w || q.y !== h) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  camera();
  const t = s.tick, showing = mode === 'play' && !who, all = showing || mode === 'title' || mode === 'end';
  foam.forEach((f, i) => { const u = (clock * .004 + i / 3) % 1; f.scale.setScalar(1.02 + u * .22); f.material.opacity = .55 * (1 - u); });
  palms.forEach((p, i) => p.top.rotation.z = Math.sin(clock * .02 + i) * .06);
  // hand
  hands.forEach(m => m.visible = false); let hx = null;
  s.slaps.slice(-5).forEach((k, i) => { const n = mode === 'end' ? 99 : t - k.t; if (n < 0 || n > 34) return; const m = hands[i], base = k.cake ? 6 : .55, y = base + (n < 7 ? (1 - n / 7) ** 2 * 9 : n < 13 ? 0 : ((n - 13) / 21) ** 2 * 13); m.visible = true; m.position.set(k.x, y, k.z - .3); m.scale.setScalar(k.cake ? 1.5 : 1.15); m.rotation.set(0, Math.PI + Math.sin(k.t) * .35, 0); hx = [k.x, y + 2, k.z]; });
  // truck and plane
  const tr = s.truck, pl = s.plane, py = S.SKY + Math.sin(clock * .05) * .18;
  truck.position.set(tr.x, 0, tr.z); truck.rotation.y = tr.a; truck.position.y = Math.abs(Math.sin(clock * .35)) * .05 * (who === 'truck' || all ? 1 : 0); wheels.forEach(x => x.rotation.x = clock * .2);
  plane.position.set(pl.x, py, pl.z); plane.rotation.y = pl.a; planeBody.rotation.z = pl.bank * .9; planeBody.rotation.x = .04; prop.rotation.z = clock * .7; spot.position.set(pl.x, .06, pl.z);
  plane.visible = who === 'plane' || all; spot.visible = who === 'plane';
  arrow.visible = who === 'truck' && tr.stack.length > 0; arrow.position.y = 2.6 + Math.sin(clock * .14) * .4;
  pad.scale.set(1 + padPop * .15, 1 + padPop * .15, 1 + padPop * 2);
  gifts.forEach(g => g.visible = false); dinos.forEach(b => b.visible = false);
  for (const g of s.gifts) {
    const m = gifts[g.id]; if (g.s === 'done') continue;
    if (g.s === 'hatch') { const b = dinos[g.id], n = Math.min(1, (t - g.t) / 18); b.visible = true; b.scale.setScalar(n * (.95 + Math.sin(n * 3.14) * .5)); b.position.set(g.x, Math.abs(Math.sin(clock * .13 + g.id)) * .28, g.z); b.rotation.y = g.id * 2.1 + Math.sin(clock * .03 + g.id) * .5; continue; }
    m.visible = true; m.ch.visible = g.s === 'float'; m.bx.scale.setScalar(1); m.rotation.set(0, g.id, 0); let x = g.x, y = g.y, z = g.z;
    if (g.s === 'fall') m.rotation.x = (t - g.t) * .1; if (g.s === 'fly') m.rotation.set((t - g.t) * .22, g.id, 0); if (g.s === 'home') { m.rotation.y = t * .4; m.bx.scale.setScalar(1 - Math.min(1, (t - g.t) / 36) * .6); }
    if (g.s === 'ground') { squash[g.id] ??= t; const n = t - squash[g.id]; m.bx.scale.set(1 + .35 * Math.exp(-n * .12) * Math.cos(n * .4), 1 - .4 * Math.exp(-n * .12) * Math.cos(n * .4), 1 + .35 * Math.exp(-n * .12) * Math.cos(n * .4)); }
    if (g.s === 'truck') { const i = tr.stack.indexOf(g.id), c = Math.cos(tr.a), n = Math.sin(tr.a), lx = 0, lz = -.5; x = tr.x + lz * n + lx * c; z = tr.z + lz * c - lx * n; y = 1.4 + i * .86 + Math.sin(clock * .3 + i) * .04; m.rotation.y = tr.a + i * .3; }
    m.position.set(x, y, z);
  }
  flames.forEach((f, i) => { const on = i < s.lit ? 1 : 0, c = f.scale.x; f.scale.setScalar(c + (on * (1 + Math.sin(clock * .3 + i * 2) * .12) - c) * .3); }); glow.intensity = s.lit * 9;
  P.forEach((p, i) => { o3.position.set(p.x, p.y, p.z); o3.rotation.set(p.r, p.r * .7, 0); o3.scale.setScalar(p.l > 0 ? Math.min(1, p.l * 2.5) : 0); o3.updateMatrix(); bits.setMatrixAt(i, o3.matrix); }); bits.instanceMatrix.needsUpdate = true;
  R.render(scene, cam);
  tag($('tl'), ...(hx || [0, 0, 0]), hx && (showing || mode === 'title')); tag($('tm'), tr.x, 3 + tr.stack.length * .8, tr.z, showing || mode === 'title' || who === 'plane'); tag($('tc'), pl.x, py + 2, pl.z, showing || mode === 'title');
  if (mode === 'play') lanes();
}
function lanes() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  for (const [id, k, c, end] of [['ll', 'hand', '#ffc62e', S.HAND_END], ['lm', 'truck', '#ff5546', S.TRUCK_END], ['lc', 'plane', '#5f88ff', S.PLANE_END]]) {
    const cv = $(id), w = cv.clientWidth * dpr | 0, h = 16 * dpr; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext('2d'), X = t => t / S.PLANE_END * w; g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff26'; g.fillRect(0, h * .3, X(end), h * .4); const tp = tapes[k]; g.fillStyle = c;
    if (tp && k === 'hand') tp.forEach(p => g.fillRect(X(p.t) - dpr, 0, 4 * dpr, h)); else if (tp) { for (let t = 0; t < tp.length; t += 8) { const y = Math.max(0, Math.min(1, (tp[t][0] + 9) / 18)); g.fillRect(X(t), h * (.1 + y * .55), X(8) + 1, h * .28); } }
    g.fillStyle = '#fff'; g.fillRect(X(Math.min(s.tick, S.PLANE_END)), 0, 2 * dpr, h);
  }
}

// ---------- loop ----------
let last = 0, acc = 0, hold = false;
function frame(now) { requestAnimationFrame(frame); if (hold) return; acc += Math.min(100, now - last); last = now; while (acc >= 16.6) { tick(); acc -= 16.667; } draw(); }
const boot = d => { if (d?.tapes?.hand) tapes = d.tapes; setMode('title'); requestAnimationFrame(t => { last = t; frame(t); }); };
window.sketch = { hold: v => hold = v, run: n => { while (n--) { tick(); camera(); } }, draw, cut: () => cut = true, get s() { return s; }, get mode() { return mode; }, get who() { return who; }, get tapes() { return tapes; }, setTarget: p => target = p, bots: S };
window.claude?.hot?.snapshot?.(() => ({ tapes }));
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
