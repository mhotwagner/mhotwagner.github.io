// Drawing, sound and saving. Nothing here knows about the game.
const $ = id => document.getElementById(id), T = THREE, C = CANNON;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), clamp = T.MathUtils.clamp;
const vv = v => V(v.x, v.y, v.z), cv = v => new C.Vec3(v.x, v.y, v.z);
const store = {get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }};
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---------- Sound ---------- */
let ac, out, quiet = store.get('wake2-quiet', false);
function wakeAudio() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); } ac.resume(); } catch (e) {} }
function tone(f, d, type = 'triangle', v = .12, to = f, delay = 0) {
  if (!ac || quiet) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d);
}
let hiss; function noise(d, f, v = .2) {
  if (!ac || quiet) return; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = hiss; s.loop = true; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + d);
}
const sfx = {
  snap() { noise(.05, 3500, .35); tone(700 + Math.random() * 200, .07, 'square', .05); }, no() { tone(170, .12, 'sine', .15, 120); }, off() { tone(420, .1, 'triangle', .15, 220); },
  hit() { noise(.12, 1400, .4); tone(190, .12, 'square', .09, 90); }, crash() { noise(.45, 700, .7); tone(110, .4, 'sawtooth', .13, 38); }, big() { noise(.9, 420, .9); tone(80, .8, 'sawtooth', .16, 28); },
  ouch() { tone(330, .28, 'square', .08, 130); noise(.1, 2500, .2); }, nut(n) { tone(880 + (n % 8) * 90, .07, 'square', .035, 1300 + (n % 8) * 90); }, shoot() { noise(.16, 900, .4); tone(260, .16, 'square', .07, 80); },
  spit() { tone(420, .2, 'sine', .1, 160); }, honk() { for (const f of [196, 247, 294]) tone(f, .7, 'sawtooth', .07, f * .96); noise(.3, 600, .25); }, boing() { tone(160, .35, 'triangle', .2, 620); }, zap() { tone(1500, .06, 'sawtooth', .03, 700); },
  roar() { tone(120, .9, 'sawtooth', .16, 55); tone(83, .9, 'square', .1, 40); noise(.8, 500, .4); }, sizzle() { noise(.6, 5000, .3); tone(500, .35, 'square', .06, 1100); }, clang() { tone(1250, .3, 'triangle', .1, 1180); tone(1720, .22, 'sine', .07); },
  yay(up = 1) { [523, 659, 784, 1047].forEach((f, i) => tone(f * up, .2, 'square', .05, f * up, i * .09)); }, fanfare() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => { tone(f, .3, 'square', .06, f, i * .13); tone(f / 2, .3, 'triangle', .1, f / 2, i * .13); }); }, alive() { [220, 330, 440, 660, 880].forEach((f, i) => tone(f, .16, 'square', .05, f * 1.2, i * .07)); }
};
const music = {t: 0, i: 0, tick(dt, zone, hot) { // a tiny band: bass, plucks and, in a fight, drums
  if (!ac || quiet) return; this.t -= dt; if (this.t > 0) return; const b = hot ? .15 : .24; this.t = Math.max(0, this.t + b); const i = this.i++, n = zone.tune, r = zone.root;
  if (i % 4 === 0) tone(r / 2 * (i % 32 < 16 ? 1 : 1.335), b * 3.4, 'triangle', .1); if (i % 2 === 0 || hot) tone(r * 2 * 2 ** (n[(i >> 1) % n.length] / 12), b * 1.7, 'triangle', .035);
  if (hot) { if (i % 4 === 0) { tone(120, .12, 'sine', .18, 42); } if (i % 4 === 2) noise(.07, 6000, .07); }
}};

/* ---------- Renderer, light, materials ---------- */
const renderer = new T.WebGLRenderer({canvas: $('c'), antialias: true, powerPreference: 'high-performance'});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.fog = new T.Fog(0xffb68e, 55, 170);
const cam = new T.PerspectiveCamera(44, 1, .2, 600);
const hemi = new T.HemisphereLight(0xe3e6ff, 0xe08a5a, 1.25), sun = new T.DirectionalLight(0xfff1d6, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 150}); scene.add(hemi, sun, sun.target);
{ // a pretend photo studio, so the plastic has something to reflect
  const s = new T.Scene(), m = (c, i) => new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide}); s.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), m(0x9fb4ff, .55)));
  const p = (c, i, x, y, z, w, h) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), m(c, i)); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }; p(0xffffff, 6, 5, 13, 6, 9, 9); p(0xffe0c0, 2.4, -14, 4, 4, 8, 16); p(0xffa070, .9, 0, -15, 0, 34, 34);
  const g = new T.PMREMGenerator(renderer); scene.environment = g.fromScene(s, .03).texture; g.dispose();
}
const mats = {}, mat = c => mats[c] ??= new T.MeshStandardMaterial({color: c, roughness: .34, envMapIntensity: .75}), glow = c => mats['g' + c] ??= new T.MeshBasicMaterial({color: c});
const paint = new T.MeshStandardMaterial({vertexColors: true, roughness: .36, envMapIntensity: .75});
function rounded(r = .09, n = 3) { // a cube with soft edges
  const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, m = g.attributes.normal, v = V(), q = V(), h = .49 - r, e = .5 - 1 / n;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = a => Math.abs(a) > .49 ? Math.sign(a) * .5 : Math.abs(a) > e - .01 ? Math.sign(a) * h : a; v.set(s(v.x), s(v.y), s(v.z)); q.set(clamp(v.x, -h, h), clamp(v.y, -h, h), clamp(v.z, -h, h)); v.sub(q); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(m, i); v.normalize(); m.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r); }
  return g;
}
// Melt many shapes into one, so a whole creature costs one draw
function fuse(list) {
  const P = [], N = [], K = [], v = V(), c = new T.Color(), nm = new T.Matrix3(); let col = false;
  for (const [geo, color, mtx] of list) { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color; nm.getNormalMatrix(mtx); if (color) { c.copy(color); col = true; }
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mtx); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); if (color) k ? K.push(k.getX(i), k.getY(i), k.getZ(i)) : K.push(c.r, c.g, c.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (col) g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g;
}
const M4 = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz));
const G = {brick: rounded(), ball: new T.SphereGeometry(1, 18, 13), cyl: new T.CylinderGeometry(1, 1, 1, 18), cone: new T.ConeGeometry(1, 1, 16), box: rounded(.12), torus: new T.TorusGeometry(1, .2, 8, 24), disc: new T.CircleGeometry(1, 40), half: new T.SphereGeometry(1, 18, 9, 0, 7, 0, Math.PI / 2), nut: new T.CylinderGeometry(1, 1, .5, 6), tiny: new T.BoxGeometry(1, 1, 1)};
{ const stud = new T.CylinderGeometry(.15, .15, .14, 9), l = [[G.brick, null, M4()]]; for (const a of [-.24, .24]) for (const b of [-.24, .24]) l.push([stud, null, M4(a, .56, b)]); G.brickS = fuse(l); }
function add(parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(G[geo], typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
function bake(g) { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), l = []; g.traverseVisible(o => { if (o.isMesh) l.push([o.geometry, o.material.color, inv.clone().multiply(o.matrixWorld)]); }); const m = new T.Mesh(fuse(l), paint); m.castShadow = m.receiveShadow = true; return m; }

/* ---------- Things that fly about: bits, nuts, shots, rings, beams ---------- */
const DUMMY = new T.Object3D(), INK = new T.Color();
function swarm(n, geo, m, shadow) { const i = new T.InstancedMesh(geo, m, n); i.frustumCulled = false; i.castShadow = shadow; i.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let k = 0; k < n; k++) { i.setMatrixAt(k, M4(0, -50, 0, .001)); i.setColorAt(k, INK.set(0xffffff)); } scene.add(i); return i; }
const bits = {mesh: swarm(260, G.tiny, new T.MeshLambertMaterial(), true), list: Array.from({length: 260}, () => ({t: 0, p: V(), v: V(), s: 1, floor: 0})), i: 0};
function burst(p, n, colors, power = 6, size = .28) { for (let k = 0; k < n; k++) { const i = bits.i = (bits.i + 1) % 260, b = bits.list[i]; b.t = .7 + Math.random() * .8; b.p.copy(p); b.v.set((Math.random() - .5) * power * 2, Math.random() * power + 2, (Math.random() - .5) * power * 2); b.s = size * (.5 + Math.random()); b.floor = p.y > 14 ? 17 : 0; bits.mesh.setColorAt(i, INK.set(colors[k % colors.length])); } bits.mesh.instanceColor.needsUpdate = true; }
function moveBits(dt) { bits.list.forEach((b, i) => { if (b.t <= 0) return; b.t -= dt; b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.floor + .1 && b.v.y < 0) { b.p.y = b.floor + .1; b.v.multiplyScalar(.55); b.v.y *= -.8; } DUMMY.position.copy(b.p); DUMMY.rotation.set(b.t * 9, b.t * 7, 0); DUMMY.scale.setScalar(b.t <= 0 ? .001 : b.s * Math.min(1, b.t * 3)); DUMMY.updateMatrix(); bits.mesh.setMatrixAt(i, DUMMY.matrix); }); bits.mesh.instanceMatrix.needsUpdate = true; }
const rings = []; function ring(p, max, color, speed = 16, bite = 0) { const m = new T.Mesh(G.torus, new T.MeshBasicMaterial({color, transparent: true, opacity: .85, depthWrite: false})); m.rotation.x = Math.PI / 2; m.position.copy(p); m.position.y += .3; scene.add(m); const r = {m, r: .5, max, speed, bite, y: p.y}; rings.push(r); return r; }
let shake = 0, slow = 0;

/* ---------- Sky ---------- */
const skyU = {top: {value: new T.Color()}, low: {value: new T.Color()}, sun: {value: V(.45, .55, -.7).normalize()}};
const dome = new T.Mesh(new T.SphereGeometry(400, 24, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,low,sun;varying vec3 d;void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 c=mix(low,top,pow(h,.55));float s=max(dot(n,sun),0.);c+=vec3(1.,.8,.5)*(smoothstep(.9965,.998,s)*.9+pow(s,24.)*.28);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'})); dome.frustumCulled = false; dome.renderOrder = -1; scene.add(dome);
