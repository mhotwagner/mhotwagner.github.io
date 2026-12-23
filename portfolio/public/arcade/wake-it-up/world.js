// The planet: floor, cliffs, gates, places and things to knock over. Groups: 1 floor, 2 solid, 4 loose bricks, 8 baddies, 16 you.
const GRAV = 17, world = new C.World(); world.gravity.set(0, -GRAV, 0); world.broadphase = new C.NaiveBroadphase(); world.solver.iterations = 10; world.allowSleep = true;
world.defaultContactMaterial.friction = .45; world.defaultContactMaterial.restitution = .12;
const slick = new C.Material('slick'), ground = new C.Material('ground'); world.addContactMaterial(new C.ContactMaterial(ground, slick, {friction: .02, restitution: .1}));
const floor = new C.Body({mass: 0, shape: new C.Plane(), collisionFilterGroup: 1, collisionFilterMask: 63, material: ground}); floor.quaternion.setFromAxisAngle(new C.Vec3(1, 0, 0), -Math.PI / 2); world.addBody(floor);

const heap = {}; // big scenery is drawn with instances: one draw for every brick in the world
function put(geo, color, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { (heap[geo] ??= []).push([M4(x, y, z, sx, sy, sz, rx, ry, rz), color]); }
function solid(x, y, z, w, h, d, tilt = null) { const b = new C.Body({mass: 0, shape: new C.Box(new C.Vec3(w / 2, h / 2, d / 2)), collisionFilterGroup: 2, collisionFilterMask: 63, material: ground}); b.position.set(x, y, z); if (tilt) b.quaternion.setFromEuler(tilt[0], tilt[1], tilt[2]); b.aabbNeedsUpdate = true; world.addBody(b); return b; }
const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
function cliff(x, z, s, h, c) { solid(x, h / 2, z, s, h, s); let y = 0; while (y < h - .5) { const t = Math.min(h - y, 2.5 + rnd() * 2.5), k = s * (1.04 - y / h * .16); put('brickS', shade(c, .75 + rnd() * .4), x + (rnd() - .5) * .8, y + t / 2, z + (rnd() - .5) * .8, k, t, k); y += t; } }
const inGap = (a, gaps) => gaps.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < w);
const wallRing = (zone, r, gaps, c, h) => { const n = Math.round(r * 6.283 / 5.6); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (!inGap(a, gaps)) cliff(zone.x + Math.cos(a) * r, zone.z + Math.sin(a) * r, 6.4, h + rnd() * 5, c); } };

/* ---------- Floor, coloured by whichever place is close ---------- */
const zoneList = Object.entries(ZONES).map(([id, z]) => ({id, ...z, cTop: new T.Color(z.top), cLow: new T.Color(z.low), cGround: new T.Color(z.ground)}));
function mixAt(x, z, pick, into) { let sum = 0; into.setRGB(0, 0, 0); for (const q of zoneList) { const d = Math.hypot(x - q.x, z - q.z) / q.r, w = 1 / (.02 + d ** 7); sum += w; const c = q[pick]; into.r += c.r * w; into.g += c.g * w; into.b += c.b * w; } into.r /= sum; into.g /= sum; into.b /= sum; return into; }
{ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#c9c9c9'; x.beginPath(); x.arc(67, 70, 37, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(63, 62, 35, 0, 7); x.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(560, 560); t.anisotropy = 8; const g = new T.PlaneGeometry(560, 560, 140, 140); g.rotateX(-Math.PI / 2); const p = g.attributes.position, k = new Float32Array(p.count * 3), q = new T.Color(); for (let i = 0; i < p.count; i++) { mixAt(p.getX(i), p.getZ(i), 'cGround', q); const j = .93 + rnd() * .12; k.set([q.r * j, q.g * j, q.b * j], i * 3); } g.setAttribute('color', new T.BufferAttribute(k, 3));
  const f = new T.Mesh(g, new T.MeshLambertMaterial({map: t, vertexColors: true})); f.receiveShadow = true; scene.add(f); }

/* ---------- Home ---------- */
const N = -Math.PI / 2, S_ = Math.PI / 2, W = Math.PI, E = 0;
wallRing(ZONES.home, 46, [[N, .27], [S_, .33], [W, .27], [E, .24]], 0xc9533f, 4.5);
{ const a = .33; solid(16, Math.sin(a) * 4 - .15, -8, 5, .5, 8, [a, 0, 0]); add(scene, 'box', 0x2b9bf0, 16, Math.sin(a) * 4 - .15, -8, 5, .5, 8, a); for (let i = -3; i < 4; i += 2) add(scene, 'box', 0xffffff, 16, Math.sin(a) * 4 - .15 - Math.sin(a) * i + .22, -8 + Math.cos(a) * i, 4.7, .12, .35, a);
  const l = .36; solid(-42.6, Math.sin(l) * 4.5 - .15, 0, 9, .5, 9, [0, 0, -l]); add(scene, 'box', 0xffd12e, -42.6, Math.sin(l) * 4.5 - .15, 0, 9, .5, 9, 0, 0, -l); for (let i = -3; i < 4; i += 2) add(scene, 'box', 0xe5264f, -42.6 + Math.cos(l) * i, Math.sin(l) * 4.5 - .15 - Math.sin(l) * i + .22, 0, .4, .12, 8.6, 0, 0, -l); }
const hoop = add(scene, 'torus', 0xffd12e, HOOP.x, HOOP.y, HOOP.z, 3, 3, 2); for (const s of [-1, 1]) add(scene, 'cyl', 0xffffff, s * 3.3, 4.5, HOOP.z, .22, 9, .22);
put('cyl', 0xfff8ec, 0, .04, 0, 7, .1, 7); put('cyl', 0x2b9bf0, 0, .07, 0, 6.2, .1, 6.2);
// Three pillars that hold the boss gems
const gems = Object.entries(BOSSES).filter(b => b[1].gem).map(([id, b], i) => { const x = -5 + i * 5, z = 22; put('brickS', 0xfff8ec, x, 1, z, 2, 2, 2); solid(x, 1, z, 2, 2, 2); const m = new T.Mesh(new T.OctahedronGeometry(.95), new T.MeshStandardMaterial({color: b.gem, emissive: b.gem, emissiveIntensity: .7, roughness: .1})); m.position.set(x, 3.6, z); m.scale.y = 1.4; m.visible = false; scene.add(m); return {id, m}; });

/* ---------- The Scrapyard ---------- */
wallRing(ZONES.scrap, 42, [[S_, .34]], 0x6b5a66, 6);
for (const s of [-1, 1]) for (const z of [-50, -56]) cliff(s * 14, z, 6.4, 11, 0x8a5a52);
for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 27 + rnd() * 11, x = Math.cos(a) * r, z = -98 + Math.sin(a) * r, k = 1 + rnd() * 2.4; if (z > -66 && Math.abs(x) < 14) continue; const c = [0x66758a, 0xb5562b, 0x8a94a6, 0xe5264f, 0xffb400][i % 5]; i % 3 ? put('brickS', c, x, k * .4, z, k, k, k, rnd() * .6, rnd() * 3, rnd() * .6) : put('torus', c, x, k * .5, z, k, k, k * 1.6, 1.2 + rnd() * .6, rnd() * 3); }
const smoke = []; for (const [x, z] of [[-34, -120], [30, -128], [36, -84]]) { put('cyl', 0x8a4a3a, x, 9, z, 2.4, 18, 2.4); put('cyl', 0xfff0dd, x, 15, z, 2.55, 1.6, 2.55); solid(x, 9, z, 4.4, 18, 4.4); for (let i = 0; i < 5; i++) { const m = new T.Mesh(G.ball, new T.MeshLambertMaterial({color: 0xb9a3a8, transparent: true, opacity: .7})); scene.add(m); smoke.push({m, x, z, i}); } }

/* ---------- Dino Jungle ---------- */
wallRing(ZONES.jungle, 42, [[E, .3]], 0x3f8f4a, 6);
for (const s of [-1, 1]) for (const x of [-50, -56, -61.5]) cliff(x, s * 14.4, 6.4, 10, 0x7a4a3a);
for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, r = 13 + rnd() * 25, x = -104 + Math.cos(a) * r, z = Math.sin(a) * r, h = 4 + rnd() * 6; if (Math.hypot(x + 116, z + 2) < 14 || Math.hypot(x - NEST.x, z - NEST.z) < 6 || (x > -76 && Math.abs(z) < 10) || EGGS.some(e => Math.hypot(e.x - x, e.z - z) < 4)) continue; solid(x, h / 2, z, 1, h, 1); for (let y = 0; y < h; y += 1) put('brickS', y % 2 ? 0x9a6238 : 0x84512c, x, y + .5, z, 1.05 - y * .03, 1, 1.05 - y * .03); const c = [0x35b04d, 0x5cc93f, 0x219a55][i % 3]; for (let j = 0; j < 7; j++) put('box', shade(c, .85 + rnd() * .3), x + Math.cos(j * .9) * 1.9, h + .5 - (j % 2) * .25, z + Math.sin(j * .9) * 1.9, 3.3, .28, 1.2, 0, -j * .9, -.28); put('brickS', c, x, h + .7, z, 1.5, 1, 1.5); }
for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 10 + rnd() * 28, x = -104 + Math.cos(a) * r, z = Math.sin(a) * r, k = .5 + rnd() * .9; put('cyl', 0xfff0dd, x, k * .6, z, k * .28, k * 1.2, k * .28); put('half', [0xe5264f, 0xff6fae, 0xffd12e][i % 3], x, k * 1.1, z, k, k * .75, k); }
{ put('cone', 0x7a4a3a, -140, 10, -34, 20, 24, 20); put('cone', 0x7a4a3a, -150, 13, -20, 17, 30, 17); const m = add(scene, 'cyl', glow(0xff7a1f), -150, 24.5, -20, 3.2, 1.2, 3.2); m.castShadow = false; }
put('torus', 0xb98650, NEST.x, .4, NEST.z, 2.6, 2.6, 3.4, Math.PI / 2); put('torus', 0x9a6238, NEST.x, .9, NEST.z, 2.9, 2.9, 2.4, Math.PI / 2 + .06);
const lavaTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ff5a12'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 26; i++) { x.fillStyle = ['#ffc21f', '#ff8a1a', '#e23a0c'][i % 3]; const a = rnd() * 128, b = rnd() * 128, r = 5 + rnd() * 13; for (const q of [-128, 0, 128]) for (const w of [-128, 0, 128]) { x.beginPath(); x.ellipse(a + q, b + w, r, r * .6, 0, 0, 7); x.fill(); } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
for (const l of LAVA) { const w = l.x1 - l.x0, d = l.z1 - l.z0, t = lavaTex; t.repeat.set(w / 8, d / 8); const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({map: t})); m.rotation.x = -Math.PI / 2; m.position.set((l.x0 + l.x1) / 2, .06, (l.z0 + l.z1) / 2); scene.add(m); for (const x of [l.x0, l.x1]) for (let z = l.z0; z < l.z1; z += 2) put('brick', 0x4a2a30, x, .16, z + 1, 1.2, .5, 2); }

/* ---------- Sky Islands ---------- */
SKY.forEach(([x, y, z, w, d], i) => { solid(x, y - .75, z, w, 1.5, d); put('brickS', i % 2 ? 0xffffff : 0xff9fd6, x, y - .75, z, w, 1.5, d); put('box', 0x8b5cf6, x, y - 2.4, z, w * .8, 2, d * .8); put('cone', 0x6b45d8, x, y - 3.3 - w * .22, z, w * .42, w * .5, d * .42, Math.PI); });
for (const x of [87, 115]) for (const z of [-13, 13]) { put('brickS', 0xffd12e, x, 18.2, z, 2, 2.4, 2); put('ball', 0x66e8ff, x, 20.4, z, .9); }
wallRing(ZONES.sky, 50, [[W, .28]], 0x6d7be0, 5);
for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, r = 16 + rnd() * 30, x = 92 + Math.cos(a) * r, z = Math.sin(a) * r, k = .7 + rnd() * 1.8; put('cone', [0x66e8ff, 0xff9fd6, 0xffffff][i % 3], x, k, z, k * .5, k * 3, k * .5, rnd() * .4, 0, rnd() * .4); }
for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 24 + rnd() * 60, x = 92 + Math.cos(a) * r, y = 9 + rnd() * 22, z = Math.sin(a) * r, k = 2 + rnd() * 3; if (r < 34 && Math.abs(z) < 20) continue; for (let j = 0; j < 3; j++) put('ball', 0xffffff, x + (j - 1) * k, y + (j % 2) * k * .3, z, k * (j === 1 ? 1 : .7), k * .6, k * .7); }

/* ---------- Titan Flats ---------- */
wallRing(ZONES.titan, 48, [[N, .36]], 0x7a2434, 12);
for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 80 + i * 7; put('torus', 0xfff0dd, s * 33, 0, z, 6.5, 8, 5, 0, s * .25); }
for (let i = 0; i < 40; i++) { const a = rnd() * 6.283, r = 20 + rnd() * 24, k = .6 + rnd() * 1.4; put('cone', 0xff8a4a, Math.cos(a) * r, k, 108 + Math.sin(a) * r, k * .6, k * 2.4, k * .6); }
// Far hills
for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = 205 + rnd() * 45, h = 28 + rnd() * 42, x = Math.cos(a) * r, z = Math.sin(a) * r, c = mixAt(x * .5, z * .5, 'cGround', new T.Color()).multiplyScalar(.8).getHex(); put('cone', c, x, h / 2 - 1, z, 18 + rnd() * 16, h, 18 + rnd() * 16); }

for (const [geo, l] of Object.entries(heap)) { const m = new T.InstancedMesh(G[geo], new T.MeshStandardMaterial({roughness: .5, envMapIntensity: .5}), l.length); l.forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, INK.set(c)); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }

/* ---------- Gates ---------- */
const crackTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#3a2230'; x.lineWidth = 6; x.beginPath(); for (const p of [[10, 20, 50, 50, 40, 90, 70, 124], [50, 50, 90, 40, 124, 60], [40, 90, 8, 104], [90, 40, 100, 6]]) { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); } x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
const wall = []; for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) { const x = -9.2 + i * 3.68, h = 3.2, m = new T.Mesh(G.brick, new T.MeshStandardMaterial({color: i + y & 1 ? 0xd9a06a : 0xc98a56, map: crackTex, roughness: .8})); m.position.set(x, h / 2 + y * h, -52); m.scale.set(3.64, h, 3); m.castShadow = m.receiveShadow = true; scene.add(m); wall.push({m, b: solid(x, h / 2 + y * h, -52, 3.68, h, 3), hp: 3, pos: m.position.clone(), r: 1.9, kind: 'wall', alive: true}); }
const field = new T.Mesh(new T.PlaneGeometry(30, 12), new T.MeshBasicMaterial({color: 0xff4f7a, transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false})); field.position.set(0, 6, 48); scene.add(field); const fieldBody = solid(0, 6, 48, 30, 12, 1);

/* ---------- Loose bricks to knock over ---------- */
const half = new C.Box(new C.Vec3(.5, .5, .5)), loose = [];
for (const [x, z, w, h] of [[-9, -12, 2, 5], [-16, 5, 1, 6], [10, 12, 3, 3], [24, 2, 2, 4], [-12, -88, 2, 4], [13, -90, 2, 4]]) for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
  const m = add(scene, 'brickS', COLORS[(y * 2 + i + w) % 6]), b = new C.Body({mass: .35, shape: half, collisionFilterGroup: 4, collisionFilterMask: 63}); b.allowSleep = true; b.sleepSpeedLimit = .3; b.sleepTimeLimit = .4; b.linearDamping = .08; b.angularDamping = .15; world.addBody(b); loose.push({g: m, b, home: V(x + i * 1.01, y + .5, z), eaten: 0, hit: false}); }
function restack() { for (const l of loose) { l.b.position.copy(cv(l.home)); l.b.quaternion.set(0, 0, 0, 1); l.b.velocity.setZero(); l.b.angularVelocity.setZero(); l.b.collisionFilterMask = 63; l.b.aabbNeedsUpdate = true; l.b.sleep(); l.eaten = 0; l.hit = false; l.g.scale.setScalar(1); l.g.visible = true; l.g.position.copy(l.home); l.g.quaternion.set(0, 0, 0, 1); } } restack();

const hitRay = new C.RaycastResult();
function cast(a, b, mask) { hitRay.reset(); return world.raycastClosest(cv(a), cv(b), {collisionFilterMask: mask, collisionFilterGroup: 4, skipBackfaces: true}, hitRay) && hitRay.hasHit ? vv(hitRay.hitPointWorld) : null; }
function groundAt(x, z, from = 60) { const p = cast(V(x, from, z), V(x, -1, z), 2); return p ? Math.max(0, p.y) : 0; }
const inLava = (x, z) => LAVA.some(l => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1);
const placeAt = (x, z) => { let b = zoneList[0], d = 1e9; for (const q of zoneList) { const e = Math.hypot(x - q.x, z - q.z) / q.r; if (e < d) { d = e; b = q; } } return b; };
function moveWorld(dt, k, at) {
  hoop.rotation.z += dt * .4; lavaTex.offset.set(Math.sin(k * .3) * .12, k * .05); field.material.opacity = .36 + Math.sin(k * 5) * .1; gems.forEach((g, i) => { g.m.rotation.y = k * 1.5 + i; g.m.position.y = 3.6 + Math.sin(k * 2 + i) * .2; });
  for (const s of smoke) { const t = (k * .16 + s.i / 5) % 1; s.m.position.set(s.x + t * 6, 18.5 + t * 17, s.z); s.m.scale.setScalar(1.4 + t * 4); s.m.material.opacity = .65 * (1 - t); }
  const e = 1 - Math.exp(-dt * 1.6); skyU.top.value.lerp(mixAt(at.x, at.z, 'cTop', new T.Color()), e); skyU.low.value.lerp(mixAt(at.x, at.z, 'cLow', new T.Color()), e); scene.fog.color.copy(skyU.low.value); hemi.groundColor.lerp(mixAt(at.x, at.z, 'cGround', new T.Color()), e); dome.position.copy(cam.position);
}
