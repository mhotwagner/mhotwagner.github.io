// Popcorn, puffs, feathers, confetti and falling-off parts. Everything here lives in world places, kept as plain numbers.
import * as T from 'three';
import { C, G, Kit, toon, rand } from './look.js';
import { bodyAt, hyp } from './sim.js';
const o = new T.Object3D(), col = new T.Color();
class Swarm {
  constructor(root, geo, n, mat) { this.m = new T.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.count = 0; this.n = n; this.list = []; this.m.setColorAt(0, col.set('#fff')); root.add(this.m); }
  add(p) { if (this.list.length >= this.n) this.list.shift(); p.life = p.max; p.r = rand(0, 6); p.w = rand(-6, 6); this.list.push(p); }
  tick(dt, t, body, focus) {
    const c = bodyAt(body, t); let i = 0; this.list = this.list.filter(p => (p.life -= dt) > 0);
    for (const p of this.list) { // speeds are measured from the body we are near, so popcorn keeps up with a moon
      const R = hyp(p.x, p.y), g = p.g === undefined ? body.gm / R ** 2 : p.g; p.vx -= p.x / R * g * dt; p.vy -= p.y / R * g * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const n = hyp(p.x, p.y);
      if (n < body.r + .3 && Math.abs(p.z) < 200) { const ux = p.x / n, uy = p.y / n, v = p.vx * ux + p.vy * uy; p.x = ux * (body.r + .3); p.y = uy * (body.r + .3); if (v < 0) { p.vx -= ux * v * 1.45; p.vy -= uy * v * 1.45; p.vx *= .72; p.vy *= .72; p.vz *= .72; p.w *= .6; } }
      const a = 1 - p.life / p.max, s = p.size * (p.grow ? 1 + p.grow * a : Math.min(1, .35 + a * 7)) * Math.min(1, p.life / (p.fade || .4)); o.position.set(p.x + c.x - focus.x, p.y + c.y - focus.y, p.z); o.rotation.set(p.r, p.r * .7, p.r * .4); o.scale.set(s, s, s * (p.flat || 1)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.setColorAt(i, col.set(p.kernel && a < .06 ? C.corn : p.c)); i++;
    } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}
export class Fx {
  constructor(scene) {
    const white = new T.MeshToonMaterial({ gradientMap: toon.gradientMap }), k = new Kit(); for (const p of [[0, 0, 0, .62], [.5, .2, .1, .5], [-.4, .35, .2, .52], [.1, -.35, .4, .5], [-.1, .2, -.5, .5]]) k.add(G.rock, '#ffffff', p.slice(0, 3), p[3]); const g = k.geo(); g.deleteAttribute('color');
    this.corn = new Swarm(scene, g, 420, white); this.puff = new Swarm(scene, G.rock, 90, white); this.bits = new Swarm(scene, new T.OctahedronGeometry(1), 160, white); this.junk = []; this.scene = scene; this.owed = 0;
  }
  reset() { for (const s of [this.corn, this.puff, this.bits]) s.list = []; for (const j of this.junk) this.scene.remove(j.g); this.junk = []; }
  at(f, h, x = 0) { const r = f.rel(), s = Math.sin(f.angle), c = Math.cos(f.angle), d = f.s.cm - h; return { x: r.x + s * d + c * x, y: r.y + c * d - s * x, vx: r.vx, vy: r.vy }; } // a spot h down from the coop's top
  jet(f, h, x, power, dt, low) { this.owed += dt * power * (low ? 34 : 70); while (this.owed > 1) { this.owed--; const p = this.at(f, h, x + rand(-.5, .5)), v = rand(26, 44), a = f.angle + rand(-.16, .16); this.corn.add({ x: p.x, y: p.y, z: rand(-.5, .5), vx: p.vx - Math.sin(a) * v, vy: p.vy - Math.cos(a) * v, vz: rand(-5, 5), size: rand(.5, .95), max: rand(1.1, 2.6), c: Math.random() < .8 ? C.white : '#ffe9ad', kernel: true, drag: .5 }); } }
  wind(f, h, r) { const p = this.at(f, h, rand(-r, r)), s = Math.sin(f.angle), c = Math.cos(f.angle); this.puff.add({ x: p.x, y: p.y, z: rand(-r, r) * .5, vx: p.vx - s * 24, vy: p.vy - c * 24, vz: rand(-3, 3), g: 0, size: rand(.18, .34), grow: 2, max: rand(.3, .6), c: '#dff3f5', drag: .8, fade: .4 }); }
  foam(f, h, x) { const p = this.at(f, h, x), a = f.angle + rand(-.2, .2), v = rand(20, 34); this.puff.add({ x: p.x, y: p.y, z: rand(-.3, .3), vx: p.vx - Math.sin(a) * v, vy: p.vy - Math.cos(a) * v, vz: rand(-4, 4), size: rand(.35, .7), grow: 1.4, max: rand(.5, 1.1), c: Math.random() < .3 ? '#d8a878' : C.white, drag: 1.2, fade: .5 }); }
  smoke(x, y, n = 8, s = 2, c = C.white, spread = 9) { for (let i = 0; i < n; i++) this.puff.add({ x, y, z: rand(-2, 2), vx: rand(-spread, spread), vy: rand(-spread, spread) * .6, vz: rand(-spread, spread) * .6, g: 0, size: rand(.6, 1) * s, grow: 1.2, max: rand(.6, 1.3), c, drag: 2.5, fade: .5 }); }
  feathers(x, y, n, cols, v = 14) { for (let i = 0; i < n; i++) this.bits.add({ x, y, z: rand(-1, 1), vx: rand(-v, v), vy: rand(-v, v), vz: rand(-v, v) * .5, g: 2.4, size: rand(.25, .5), flat: .3, max: rand(1.6, 3.4), c: cols[i % cols.length], drag: 1.1 }); }
  pop(x, y, n = 30, v = 22) { for (let i = 0; i < n; i++) this.corn.add({ x, y, z: rand(-1, 1), vx: rand(-v, v), vy: rand(-v * .4, v * 1.2), vz: rand(-v, v) * .5, size: rand(.5, 1.2), max: rand(1.5, 4), c: C.white, kernel: true, drag: .3 }); }
  drop(g, x, y, vx, vy, body, z = 0) { g.position.set(0, 0, 0); const w = new T.Group(); w.add(g); this.scene.add(w); this.junk.push({ g: w, x, y, z, vx, vy, vz: z ? Math.sign(z) * 4 : rand(-1.5, 1.5), a: 0, w: rand(-1.6, 1.6), life: 9, body }); return this.junk[this.junk.length - 1]; }
  tick(dt, t, body, focus) {
    for (const s of [this.corn, this.puff, this.bits]) s.tick(dt, t, body, focus);
    this.junk = this.junk.filter(j => { if (j.body !== body) j.life = 0; const c = bodyAt(j.body, t), R = hyp(j.x, j.y), g = j.body.gm / R ** 2; j.vx -= j.x / R * g * dt; j.vy -= j.y / R * g * dt; j.x += j.vx * dt; j.y += j.vy * dt; j.z += j.vz * dt; j.a += j.w * dt; j.life -= dt; if (hyp(j.x, j.y) < j.body.r + 1) { if (j.life > 0) { this.smoke(j.x, j.y, 5, 1.6); this.pop(j.x, j.y, 8, 12); } j.life = 0; } j.g.position.set(j.x + c.x - focus.x, j.y + c.y - focus.y, j.z); j.g.rotation.z = j.a0 - j.a; if (j.life <= 0) this.scene.remove(j.g); return j.life > 0; });
  }
}
