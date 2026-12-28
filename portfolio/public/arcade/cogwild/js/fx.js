// Dust puffs, flying bits, comic words, and scrap to pick up.
import { T, Kit, MAT, INK, toon } from './ink.js'; import { G, tell } from './state.js'; import { D, touch } from './save.js';
import { floor, wet } from './land.js'; import { rnd, pick, TAU, clamp } from './util.js'; import { play } from './sound.js';

const O = new T.Object3D(), HIDE = new T.Matrix4().makeScale(0, 0, 0), C = new T.Color();
class Swarm {
  constructor(geo, n, { mat, line = MAT.line, tint } = {}) {
    this.n = n; this.i = 0; this.list = Array.from({ length: n }, () => ({ life: 0 })); this.mesh = new T.InstancedMesh(geo, mat, n); this.ink = line && new T.InstancedMesh(geo, line, 1); if (this.ink) this.ink.instanceMatrix = this.mesh.instanceMatrix;
    for (const m of [this.mesh, this.ink]) if (m) { m.frustumCulled = false; m.count = n; G.scene.add(m); } for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, HIDE); if (tint) this.mesh.setColorAt(i, C.set('#fff')); }
  }
  put(o, col) { const i = this.i; Object.assign(this.list[i], { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .2, life: 1, g: 0, grow: 0, drag: 0, r: rnd(6), vr: 0 }, o); this.list[i].max = this.list[i].life; if (col) { this.mesh.setColorAt(i, C.set(col)); this.mesh.instanceColor.needsUpdate = true; } this.i = (i + 1) % this.n; }
  step(dt) { let any = false; for (let i = 0; i < this.n; i++) { const p = this.list[i]; if (p.life <= 0) continue; any = true; p.life -= dt; if (p.life <= 0) { this.mesh.setMatrixAt(i, HIDE); continue; } p.vy -= p.g * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= p.g ? 1 : d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; const u = p.life / p.max; O.position.set(p.x, p.y, p.z); O.rotation.set(p.r, p.r * .7, 0); O.scale.setScalar(p.s * (1 + p.grow * (1 - u)) * Math.min(1, u * 2.5)); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); } if (any) this.mesh.instanceMatrix.needsUpdate = true; }
}
let puffs, bits, stars;
export function initFx() {
  puffs = new Swarm(new Kit().blob(1, '#ffffff', 0, 0, 0, { d: 1 }).geo(), 130, { mat: toon({ fog: false }) }); bits = new Swarm(new Kit().box(1, .5, .8, '#ffffff', 0, 0, 0, { r: 0 }).geo(), 240, { mat: toon(), tint: true });
  stars = new Swarm(new Kit().ball(1, '#ffffff', 0, 0, 0, { n: 6, m: 4 }).geo(), 160, { mat: new T.MeshBasicMaterial(), line: null, tint: true });
}
export function puff(x, y, z, n = 4, { s = .22, sp = 2, up = 1, life = .5, grow = 1.2 } = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.4, 1) * sp; puffs.put({ x: x + Math.cos(a) * .2, y: y + rnd(.2), z: z + Math.sin(a) * .2, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(up), s: s * rnd(.6, 1.3), life: life * rnd(.7, 1.3), drag: 3, grow }); } }
export function burst(x, y, z, n, cols, { sp = 5, up = 6, s = .16, life = 1, spread = .3 } = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; bits.put({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), z: z + rnd(-spread, spread), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.3, 1) * up, g: 17, s: s * rnd(.5, 1.5), life: life * rnd(.7, 1.2), vr: rnd(-10, 10) }, pick(cols)); } }
export function spark(x, y, z, n, cols, { sp = 4, up = 2, s = .07, life = .6, g = 0, drag = 2 } = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; stars.put({ x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(-.3, 1) * up, s: s * rnd(.6, 1.5), life: life * rnd(.6, 1.3), g, drag }, pick(cols)); } }

// ------------------------------------------------------------------ comic words in a spiky bubble
const words = [], tex = {};
function wordTex(txt, col, plain) {
  const k = txt + col + plain; if (tex[k]) return tex[k]; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 512; c.height = 320; q.translate(256, 160); q.font = '120px Bangers, sans-serif'; const w = Math.min(430, q.measureText(txt).width); q.lineJoin = 'round';
  if (!plain) { const n = 22; q.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, r = i % 2 ? 1 : .74 + (i % 4 ? .04 : 0); q.lineTo(Math.cos(a) * r * Math.min(248, w * .62 + 40), Math.sin(a) * r * 150); } q.closePath(); q.fillStyle = col; q.strokeStyle = INK; q.lineWidth = 12; q.fill(); q.stroke(); }
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.rotate(-.06); q.lineWidth = plain ? 24 : 18; q.strokeStyle = INK; q.strokeText(txt, 0, 6, 430); q.fillStyle = plain ? col : '#fff'; q.fillText(txt, 0, 6, 430); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return tex[k] = t;
}
export function word(txt, x, y, z, { col = '#ff4b3e', size = 1.6, life = .75, plain = false } = {}) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: wordTex(txt, col, plain), depthTest: false, transparent: true, fog: false })); s.renderOrder = 9; s.position.set(x, y, z); G.scene.add(s); words.push({ s, t: 0, life, size, r: rnd(-.2, .2) }); if (words.length > 14) { const o = words.shift(); o.s.removeFromParent(); o.s.material.dispose(); }
}
// ------------------------------------------------------------------ scrap and hearts
const loot = []; let lootMesh = {};
export function initLoot() {
  const nut = G.nutGeo = new Kit().gear(.22, .12, 6, '#ffd23b', 0, 0, 0, { hole: .4 }).geo(), batt = new Kit().cyl(.15, .15, .34, '#ff5a7a', 0, 0, 0).cyl(.07, .07, .08, '#f3f6ff', 0, .2, 0).cyl(.155, .155, .08, '#ffffff', 0, 0, 0).geo();
  for (const [k, g] of [['scrap', nut], ['heart', batt]]) { const m = new T.InstancedMesh(g, MAT.bot, 160), l = new T.InstancedMesh(g, MAT.line, 1); l.instanceMatrix = m.instanceMatrix; m.count = l.count = 0; m.frustumCulled = l.frustumCulled = false; G.scene.add(m, l); lootMesh[k] = [m, l]; }
}
export function drop(kind, x, y, z, n = 1) { for (let i = 0; i < n && loot.length < 150; i++) { const a = rnd(TAU), v = rnd(1.5, 4.5); loot.push({ kind, x, y: y + .4, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(5, 9), t: rnd(.5), age: 0 }); } }
export function gainScrap(n) { D().scrap += n; touch(); G.ui.scrap?.(); }
let chain = 0, chainT = 0;
function stepLoot(dt) {
  const h = G.hero, reach = h ? (h.ride ? 5 : h.bot.B.magnet || 2.6) : 0; chainT -= dt; if (chainT < 0) chain = 0; const n = { scrap: 0, heart: 0 };
  for (let i = loot.length - 1; i >= 0; i--) { const p = loot[i]; p.age += dt; p.t += dt;
    const f = Math.max(floor(p.x, p.z, p.y + .3, .4).h, wet(p.x, p.z) - .1) + .3; if (!p.pull) { p.vy -= 22 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < f) { p.y = f; p.vy = Math.abs(p.vy) > 2.5 ? -p.vy * .45 : 0; p.vx *= .6; p.vz *= .6; } }
    if (h && p.age > .45) { const dx = h.x - p.x, dy = h.y + .8 - p.y, dz = h.z - p.z, d = Math.hypot(dx, dy, dz); if (d < reach || p.pull) { p.pull = (p.pull || 6) + dt * 40; const k = Math.min(1, p.pull * dt / (d || 1)); p.x += dx * k; p.y += dy * k; p.z += dz * k; if (d < .7) { if (p.kind === 'scrap') { gainScrap(1); chain = Math.min(chain + 1, 14); chainT = .8; play('scrap', chain); } else { h.hp = Math.min(h.max, h.hp + 1); play('heart'); G.ui.hearts?.(); } loot.splice(i, 1); continue; } } }
    if (p.age > 40) { loot.splice(i, 1); continue; }
    O.position.set(p.x, p.y + Math.sin(p.t * 3) * .05, p.z); O.rotation.set(0, p.t * 3, 0); O.scale.setScalar(clamp((40 - p.age) * 2)); O.updateMatrix(); const [m] = lootMesh[p.kind]; if (n[p.kind] < 160) m.setMatrixAt(n[p.kind]++, O.matrix);
  }
  for (const k in lootMesh) { const [m, l] = lootMesh[k]; m.count = l.count = n[k]; m.instanceMatrix.needsUpdate = true; }
}
export function stepFx(dt) {
  puffs.step(dt); bits.step(dt); stars.step(dt); stepLoot(dt);
  for (let i = words.length - 1; i >= 0; i--) { const w = words[i]; w.t += dt; const u = w.t / w.life; if (u > 1) { w.s.removeFromParent(); w.s.material.dispose(); words.splice(i, 1); continue; } const k = w.size * (u < .15 ? u / .15 * 1.25 : u < .25 ? 1.25 - (u - .15) * 2.5 : 1) * clamp((1 - u) * 5); w.s.scale.set(k * 1.6, k, 1); w.s.material.rotation = w.r; w.s.position.y += dt * .9; }
}
