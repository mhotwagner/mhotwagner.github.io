// Smoke, confetti, comic words, paint splats and wing trails.
import * as T from 'three';
import { V, G, rand, pick, clamp, lerp, TAU, canvasTex, damp } from './util.js';
const M = new T.Matrix4(), Q = new T.Quaternion(), S = V(), Z = new T.Matrix4().makeScale(0, 0, 0), C = new T.Color(), E = new T.Euler(), UP = V(0, 1, 0);
class Pool {
  constructor(scene, geo, mat, n) { this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ life: 0 })); this.i = 0; for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, Z); this.m.setColorAt(i, C.set('#fff')); } scene.add(this.m); }
  add(o) { const i = this.i = (this.i + 1) % this.a.length; Object.assign(this.a[i], { v: V(), g: 0, drag: 0, grow: 0, spin: 0, rx: rand(6), ry: rand(6), t: 0 }, o); this.a[i].p = o.p.clone(); this.m.setColorAt(i, C.set(o.c)); this.m.instanceColor.needsUpdate = true; }
  update(dt, eye) { let any = false; this.a.forEach((o, i) => { if (o.life <= 0) return; any = true; o.t += dt; if (o.t >= o.life) { o.life = 0; this.m.setMatrixAt(i, Z); return; } o.v.y -= o.g * dt; o.v.multiplyScalar(Math.exp(-o.drag * dt)); o.p.addScaledVector(o.v, dt); if (o.g && o.p.y < .4 && o.v.y < 0) o.v.y *= -.4; const u = o.t / o.life; let s = o.s * (1 + o.grow * u) * (o.fade ? Math.sin(Math.min(1, u * 5) * 1.57) * Math.sqrt(1 - u) : u > .7 ? (1 - u) / .3 : 1); o.rx += o.spin * dt; if (eye) s *= clamp((o.p.distanceTo(eye) - 5) / 16); // no big blobs right in front of the camera
      Q.setFromEuler(E.set(o.rx, o.ry + o.rx * .7, 0)); this.m.setMatrixAt(i, M.compose(o.p, Q, o.flat ? S.set(s, s * .3, s * .7) : S.set(s, s, s))); }); this.m.visible = any; if (any) this.m.instanceMatrix.needsUpdate = true; }
}
export class Fx {
  constructor(scene) {
    this.scene = scene; this.chunks = new Pool(scene, G.box, new T.MeshStandardMaterial({ roughness: .5 }), 420); this.puffs = new Pool(scene, new T.IcosahedronGeometry(1, 2), new T.MeshStandardMaterial({ roughness: 1, emissive: '#667', emissiveIntensity: .5, envMapIntensity: .3 }), 300); this.fires = new Pool(scene, new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, fog: false }), 220);
    this.words = []; this.tex = {}; this.rings = [];
    this.sp = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshStandardMaterial({ roughness: .25, envMapIntensity: 1.2 }), 180); this.sp.frustumCulled = false; for (let i = 0; i < 180; i++) { this.sp.setMatrixAt(i, Z); this.sp.setColorAt(i, C.set('#fff')); } this.sp.receiveShadow = true; this.spi = 0; scene.add(this.sp);
  }
  confetti(p, cs, n = 24, pow = 30) { for (let i = 0; i < n; i++) this.chunks.add({ p, v: V(rand(-1, 1), rand(-.4, 1.3), rand(-1, 1)).multiplyScalar(pow * rand(.4, 1)), c: pick(cs), s: rand(.4, 1.3), life: rand(1.2, 2.6), g: 26, drag: .7, spin: rand(-12, 12), flat: Math.random() < .6 }); }
  smoke(p, n = 10, s = 3, c = ['#fff', '#e8ecf4', '#cfd6e2'], pow = 12) { for (let i = 0; i < n; i++) this.puffs.add({ p: p.clone().add(V(rand(-s, s), rand(-s, s), rand(-s, s)).multiplyScalar(.5)), v: V(rand(-1, 1), rand(-.3, 1), rand(-1, 1)).multiplyScalar(pow), c: pick(c), s: rand(.5, 1) * s, grow: 1, life: rand(.6, 1.4), drag: 2.4, fade: true }); }
  fire(p, n = 8, s = 3, pow = 14) { for (let i = 0; i < n; i++) this.fires.add({ p, v: V(rand(-1, 1), rand(-.6, 1.2), rand(-1, 1)).multiplyScalar(pow), c: pick(['#ff7a1a', '#ffc23c', '#ff4a1a']), s: rand(.5, 1) * s, grow: .6, life: rand(.25, .6), drag: 2, fade: true }); }
  boom(p, k = 1, cs = ['#ffd23c', '#ff5a4a', '#37a5ff', '#7ce08a', '#fff']) { this.fire(p, 12 * k, 4 * k, 22 * k); this.smoke(p, 7 + 3 * k, Math.min(4 * k, 9), undefined, 16 * k); this.confetti(p, cs, 26 * k, 34 * Math.sqrt(k)); this.shock(p, 16 * k); }
  shock(p, r, c = '#fff') { const m = new T.Mesh(shockG, new T.MeshBasicMaterial({ color: c, transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); m.position.copy(p); m.userData = { t: 0, r }; this.scene.add(m); this.rings.push(m); }
  spray(p, w = 1) { for (let i = 0; i < 3; i++) this.puffs.add({ p: p.clone().add(V(rand(-2, 2), 0, rand(-2, 2))), v: V(rand(-6, 6), rand(5, 13) * w, rand(-6, 6)), c: '#f2fcff', s: rand(.4, 1.1), life: rand(.35, .7), g: 24, fade: true }); }
  word(p, text, c = '#ffd23c', size = 13) {
    const key = text + c, t = this.tex[key] ||= canvasTex(512, 256, (x, w, h) => { x.translate(w / 2, h / 2); x.fillStyle = c; x.strokeStyle = '#1b2140'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? .72 : 1; x.lineTo(Math.cos(a) * 238 * r, Math.sin(a) * 114 * r); } x.closePath(); x.stroke(); x.fill(); x.font = `${Math.min(110, 760 / text.length)}px "Lilita One",Impact,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.rotate(-.07); x.lineWidth = 18; x.strokeText(text, 0, 4); x.fillStyle = '#fff'; x.fillText(text, 0, 4); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, fog: false, transparent: true })); s.position.copy(p); s.userData = { t: 0, size, r: rand(-.2, .2) }; s.renderOrder = 20; this.scene.add(s); this.words.push(s); if (this.words.length > 5) this.scene.remove(this.words.shift());
  }
  splat(p, n, c, s = 2.4) { const i = this.spi = (this.spi + 1) % 180; Q.setFromUnitVectors(UP, n); this.sp.setMatrixAt(i, M.compose(p, Q, S.set(s * rand(.7, 1.2), s * .16, s * rand(.7, 1.2)))); this.sp.setColorAt(i, C.set(c)); this.sp.instanceMatrix.needsUpdate = this.sp.instanceColor.needsUpdate = true; this.confettiSmall(p, c); }
  confettiSmall(p, c) { for (let i = 0; i < 4; i++) this.chunks.add({ p, v: V(rand(-9, 9), rand(3, 14), rand(-9, 9)), c, s: rand(.3, .6), life: .6, g: 30 }); }
  update(dt, cam) {
    this.chunks.update(dt); this.puffs.update(dt, cam.position); this.fires.update(dt, cam.position);
    this.words = this.words.filter(s => { const u = s.userData; u.t += dt; const k = u.t < .12 ? u.t / .12 * 1.25 : u.t < .2 ? lerp(1.25, 1, (u.t - .12) / .08) : 1, d = s.position.distanceTo(cam.position), z = Math.max(u.size, d * .13) * k; s.scale.set(z * 2, z, 1); s.material.rotation = u.r; s.position.y += dt * 5; s.material.opacity = clamp((1.1 - u.t) * 5); if (u.t > 1.1) { this.scene.remove(s); s.material.dispose(); return false; } return true; });
    this.rings = this.rings.filter(m => { const u = m.userData; u.t += dt * 2.4; m.scale.setScalar(u.r * (1 - (1 - u.t) ** 3)); m.material.opacity = (1 - u.t) * .8; m.quaternion.copy(cam.quaternion); if (u.t >= 1) { this.scene.remove(m); m.material.dispose(); return false; } return true; });
  }
}
const shockG = new T.RingGeometry(.86, 1, 40);
// Ribbon left by a wing tip. Several colours fly side by side, like a real rainbow.
const LANES = 6;
export class Ribbon {
  constructor(scene, w = .5) {
    this.n = 40; this.w = w; this.pts = []; const g = this.g = new T.BufferGeometry(), v = this.n * LANES * 2; g.setAttribute('position', new T.BufferAttribute(new Float32Array(v * 3), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(v * 4), 4));
    const ix = []; for (let l = 0; l < LANES; l++) for (let i = 0; i < this.n - 1; i++) { const a = (l * this.n + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false })); this.m.frustumCulled = false; scene.add(this.m); this.t = 0; this.a = 0;
  }
  clear() { this.pts = []; }
  update(dt, tip, side, colors, strength) {
    this.a = damp(this.a, strength, 5, dt); this.t += dt; if (!this.pts.length || this.t > .024) { this.t = 0; this.pts.unshift({ p: tip.clone(), s: side.clone(), a: this.a }); if (this.pts.length > this.n) this.pts.pop(); } else this.pts[0].p.copy(tip);
    const P = this.g.attributes.position, K = this.g.attributes.color, L = colors.length; this.g.setDrawRange(0, L * (this.n - 1) * 6);
    for (let l = 0; l < L; l++) { C.set(colors[l]); for (let i = 0; i < this.n; i++) { const o = this.pts[Math.min(i, this.pts.length - 1)], u = i / this.n, w = this.w * (1 + u * .8), j = (l * this.n + i) * 2, a = o.a * (1 - u) * Math.min(1, i / 2); for (const e of [0, 1]) { const k = ((l + e) / L * 2 - 1) * w; P.setXYZ(j + e, o.p.x + o.s.x * k, o.p.y + o.s.y * k, o.p.z + o.s.z * k); K.setXYZW(j + e, C.r, C.g, C.b, a); } } }
    P.needsUpdate = K.needsUpdate = true;
  }
}
