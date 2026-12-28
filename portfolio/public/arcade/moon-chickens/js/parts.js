// What the parts and the chickens look like. Every part hangs down from y = 0.
import * as T from 'three';
import { C, G, Kit, lathe, flat, drawn, toon, toonPlain, rng } from './look.js';
import { PARTS, COOP } from './data.js';
const cache = {}, once = (k, f) => cache[k] || (cache[k] = f()), TAU = Math.PI * 2, stripe = (n, a, b) => (x, y, z) => Math.floor((Math.atan2(z, x) / TAU + 1) * n) % 2 ? a : b;
const cob = (k, x, y, z, s = 1, len = 3.4) => { // a fat ear of corn, tip up
  k.add(lathe([[0, 0], [.52, .05], [.62, .6], [.6, len * .6], [.4, len * .88], [0, len]], 14), C.gold, [x, y, z], s);
  for (let r = 0; r < 9; r++) { const t = (r + .6) / 9.6, w = t < .6 ? .62 : .62 * Math.sqrt(Math.max(.05, 1 - ((t - .6) / .42) ** 2)); for (let i = 0; i < 9; i++) { const a = (i + (r % 2) / 2) / 9 * TAU; k.add(G.rock, C.corn, [x + Math.cos(a) * w * s, y + t * len * s, z + Math.sin(a) * w * s], [.2 * s, .19 * s, .2 * s]); } }
  for (const a of [.4, 1.9, 3.4, 5]) k.add(G.ball, C.leaf, [x + Math.cos(a) * .5 * s, y + .75 * s, z + Math.sin(a) * .5 * s], [.34 * s, 1.15 * s, .16 * s], [0, -a + Math.PI / 2, 0]);
};
const MAKE = {
  coop: k => {
    k.add(lathe([[0, 0], [.42, -.02], [1.72, -1.02], [1.66, -1.22], [1.4, -1.2]], 8), (x, y) => y > -.08 ? C.cream : C.teal).add(lathe([[1.38, -1.1], [1.44, -2], [1.5, -3], [0, -3]], 24), (x, y, z) => Math.floor((Math.atan2(z, x) / TAU + 1) * 18) % 2 ? C.red : '#e4513b');
    k.add(G.torus, C.cream, [0, -1.28, 0], [1.42, 1.42, .6], [Math.PI / 2, 0, 0]).add(G.torus, C.cream, [0, -2.9, 0], [1.5, 1.5, .8], [Math.PI / 2, 0, 0]);
    k.add(G.torus, C.cream, [0, -2.05, 1.38], [.8, .8, 1.3], [.05, 0, 0]).add(G.cyl, C.night, [0, -2.05, 1.32], [.76, .2, .76], [Math.PI / 2 + .05, 0, 0]);
  },
  can: k => k.add(lathe([[0, 0], [1.45, 0], [1.45, -.16], [1.36, -.2], [1.36, -.42], [1.36, -.62], [1.36, -1.98], [1.36, -2.18], [1.36, -2.4], [1.45, -2.44], [1.45, -2.6], [0, -2.6]]), (x, y) => y > -.42 || y < -2.18 ? C.tin : y > -.62 || y < -1.98 ? C.teal : C.cream).add(G.ball, C.corn, [0, -1.3, 1.36], [.3, .52, .12]).add(G.ball, C.leaf, [-.26, -1.48, 1.33], [.13, .42, .12], [0, 0, .4]).add(G.ball, C.leaf, [.26, -1.48, 1.33], [.13, .42, .12], [0, 0, -.4]),
  silo: k => { k.add(lathe([[0, 0], [1.3, 0], [1.6, -.35], [1.6, -1.4], [1.6, -4.2], [1.6, -4.6], [1.6, -5.3], [1.4, -5.6], [0, -5.6]]), (x, y) => y > -.35 ? C.red : y > -1.4 || y < -4.6 ? C.tin : y < -4.2 && y > -4.6 ? C.red : '#dfe6e4'); for (const y of [-1.35, -2.75, -4.15]) k.add(G.torus, C.steel, [0, y, 0], [1.6, 1.6, .5], [Math.PI / 2, 0, 0]); for (let i = 0; i < 6; i++) k.add(G.box, C.brown, [-.75, -.9 - i * .72, 1.52], [.62, .12, .16], [0, -.48, 0]); for (const x of [-1.03, -.45]) k.add(G.box, C.brown, [x, -2.7, 1.32 + (x + 1.03) * .42], [.1, 4.2, .14], [0, -.48, 0]); k.add(G.ball, C.corn, [.5, -2.6, 1.46], [.3, .62, .16], [0, .3, -.3]).add(G.ball, C.leaf, [.34, -2.95, 1.5], [.14, .4, .1], [0, .3, .3]); },
  pop: k => k.add(lathe([[0, 0], [1.3, 0], [1.3, -.3], [.62, -.5], [.72, -.8]], 24), (x, y) => y > -.34 ? C.steel : C.ink).add(lathe([[.6, -.62], [.85, -1], [1.18, -1.9], [1.02, -1.86], [.6, -.9]], 24), stripe(8, C.red, C.white)),
  bigpop: k => { k.add(lathe([[0, 0], [1.6, 0], [1.9, -.25], [1.9, -.55], [.95, -.8], [1, -1]], 28), (x, y) => y > -.6 ? C.steel : C.ink).add(lathe([[.9, -.85], [1.3, -1.4], [1.9, -2.7], [1.7, -2.66], [.9, -1.2]], 28), stripe(9, C.red, C.corn)).add(G.torus, C.cream, [0, -2.62, 0], [1.88, 1.88, .7], [Math.PI / 2, 0, 0]); },
  ring: k => { k.add(G.cyl, C.pink, [0, -.09, 0], [1.5, .18, 1.5]).add(G.cyl, C.pink, [0, -.71, 0], [1.5, .18, 1.5]); for (const y of [-.28, -.42, -.56]) k.add(G.torus, C.tin, [0, y, 0], [1.02, 1.02, .55], [Math.PI / 2 + .07, 0, 0]); },
  cow: k => {
    const patch = (x, y, z) => { const n = Math.sin(x * 2.1 + 1) + Math.sin(y * 2.6 + 2) + Math.sin(z * 2.3 + .5); return n > .85 ? C.ink : C.white; };
    k.add(new T.CylinderGeometry(1.42, 1.42, 2.5, 26, 10), (x, y, z) => patch(x, y, z), [0, -1.35, 0]).add(G.cyl, C.steel, [0, -.06, 0], [1.3, .12, 1.3]).add(G.cyl, C.steel, [0, -2.64, 0], [1.3, .12, 1.3]);
    k.add(G.ball, C.white, [0, -.95, 1.5], [.66, .62, .5]).add(G.ball, C.ink, [.42, -.72, 1.48], [.3, .34, .42]).add(G.ball, C.pink, [0, -1.28, 1.86], [.56, .36, .36]).add(G.ball, C.dark, [-.2, -1.24, 2.18], .08).add(G.ball, C.dark, [.2, -1.24, 2.18], .08);
    for (const s of [-1, 1]) k.add(G.ball, C.white, [s * .27, -.78, 1.92], [.17, .2, .1]).add(G.ball, C.ink, [s * .25, -.79, 2.01], .09).add(G.ball, s > 0 ? C.ink : C.white, [s * .86, -.72, 1.4], [.32, .16, .12], [0, 0, s * -.35]).add(G.cone8, C.cream, [s * .4, -.32, 1.44], [.11, .34, .11], [0, 0, s * -.3]).add(G.cyl8, C.white, [s * 1.62, -2.05, .3], [.24, .8, .24], [0, 0, s * 1.1]).add(G.cyl8, C.ink, [s * 1.98, -2.22, .3], [.26, .22, .26], [0, 0, s * 1.1]);
    k.add(G.ball, C.pink, [0, -2.3, 1.2], [.42, .3, .4]);
  },
  chute: k => { k.add(G.half, (x, y, z) => ['#ffc21f', C.teal, C.pink, C.cream][(Math.floor((Math.atan2(z, x) / TAU + 1) * 8) + (y > .5 ? 1 : 0)) % 4], [0, -.02, 0], [.92, 1.05, .92]).add(G.torus, C.red, [0, .06, 0], [.92, .92, .7], [Math.PI / 2, 0, 0]).add(G.ball, C.red, [0, 1.1, 0], .2); },
  hat: k => { k.add(G.cone, (x, y, z) => Math.floor(y * 5 + Math.atan2(z, x) / TAU * 1 + 9) % 2 ? C.pink : C.corn, [0, .95, 0], [.85, 1.9, .85]).add(G.rock, C.white, [0, 1.98, 0], .3); for (let i = 0; i < 10; i++) k.add(G.rock, C.white, [Math.cos(i / 10 * TAU) * .82, .06, Math.sin(i / 10 * TAU) * .82], .2); },
};
const SIDE = { // built on the right; the left is a mirror image
  fins: k => { const f = [[0, .1], [.9, -.4], [1.7, -1.5], [1.75, -2.4], [1.2, -2.2], [1.1, -2.6], [.6, -2.1], [.4, -2.3], [0, -1.7]]; k.add(flat(f, .16, .06), C.teal, [-.1, -.2, 0]).add(flat([[0, 0], [.7, -.4], [1.25, -1.4], [.6, -1.4], [0, -1.1]], .3, .05), C.mint, [-.08, -.36, 0]); },
  cobs: k => { cob(k, .72, -3.2, 0, 1.05); k.add(lathe([[.3, 0], [.62, -.55], [.5, -.5], [.2, 0]], 14), C.steel, [.72, -3.1, 0]).add(G.box, C.brown, [.12, -1.4, 0], [.5, .3, .3]); },
  legs: k => { k.add(G.ball, C.white, [.3, -.35, 0], [.5, .6, .5]); },
  balloons: k => { for (const [x, y, z, c, s] of [[1.5, 2.6, 0, C.red, 1], [2.7, 1.7, .5, C.corn, .9], [2.2, 3.9, -.4, C.teal, .95]]) { k.add(G.ball, c, [x, y, z], [.95 * s, 1.15 * s, .95 * s]).add(G.cone8, c, [x, y - 1.2 * s, z], [.2, .25, .2]).add(G.ball, C.white, [x - .3 * s, y + .45 * s, z + .72 * s], [.16, .22, .1]); const dx = x - .1, dy = y - 1.3 * s + .6; k.add(G.cyl8, C.ink, [.1 + dx / 2, -.6 + dy / 2, z / 2], [.035, Math.hypot(dx, dy), .035], [0, 0, -Math.atan2(dx, dy)]); } k.add(G.ball, C.brown, [.1, -.6, 0], .2); },
};
const geoOf = id => once(id, () => { const k = new Kit(); (MAKE[id] || SIDE[id])(k); return k.geo(); });
const mirror = id => once(id + '-l', () => { const k = new Kit(); SIDE[id](k); const g = k.geo(); g.scale(-1, 1, 1); for (const a of ['position', 'normal', 'color']) { const A = g.attributes[a].array; for (let i = 0; i < A.length; i += 9) for (let j = 0; j < 3; j++) { const t = A[i + 3 + j]; A[i + 3 + j] = A[i + 6 + j]; A[i + 6 + j] = t; } } return g; });
const legGeo = () => once('leg', () => { const k = new Kit(); k.add(G.cyl8, C.orange, [0, -1.3, 0], [.15, 2.6, .15]).add(G.ball, C.orange, [0, -1.25, 0], .22); for (const a of [-.7, 0, .7]) k.add(G.ball, C.orange, [Math.sin(a) * .5, -2.62, Math.cos(a) * .5], [.14, .12, .55], [0, a, 0]); k.add(G.ball, C.orange, [0, -2.62, -.3], [.13, .12, .35]); return k.geo(); });
export const partMesh = id => drawn(geoOf(id));
export function sideMesh(id) { // a pair, to be placed on a part of radius r
  const g = new T.Group(); for (const s of [1, -1]) { const h = new T.Group(); h.userData.s = s; h.add(drawn(s > 0 ? geoOf(id) : mirror(id))); if (id === 'legs') { const l = new T.Group(); l.position.set(s * .42, -.5, 0); l.add(drawn(legGeo())); l.userData.leg = s; h.add(l); } g.add(h); } g.userData.side = id; return g;
}
export const sideHalf = r => r - .08;

// ---- the open quilt ----
export function quilt() {
  const g = new T.Group(), k = new Kit(), cols = [C.corn, C.teal, C.pink, C.cream, C.red, C.mint]; k.add(new T.SphereGeometry(1, 16, 6, 0, TAU, 0, Math.PI * .42), (x, y, z) => cols[(Math.floor((Math.atan2(z, x) / TAU + 1) * 8) * 2 + Math.floor(Math.acos(Math.min(1, y)) / .44) * 3) % 6], [0, 0, 0], [6.4, 4.6, 6.4]); const m = drawn(k.geo(), new T.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradientMap, side: T.DoubleSide })); m.position.y = 5.6; g.add(m);
  const s = new Kit(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.cos(a) * 6.2, y = 6.75, z = Math.sin(a) * 6.2, l = Math.hypot(x, y, z), d = new T.Vector3(x / l, y / l, z / l), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); s.add(G.cyl8, C.ink, [x / 2, y / 2, z / 2], [.05, l, .05], [e.x, e.y, e.z]); } g.add(new T.Mesh(s.geo(), toon)); return g;
}

// ---- chickens ----
export const FLOCK = [
  { body: C.white, wing: '#f3dcb2', comb: C.red, scarf: C.orange, tail: C.white, size: 1 }, { body: '#c9702c', wing: '#a4521f', comb: C.red, scarf: C.teal, tail: '#2f7d5b', size: 1.04, rooster: true },
  { body: '#ffd53d', wing: '#f7b41c', comb: '#ffd53d', scarf: C.red, tail: '#ffd53d', size: .86, chick: true }, { body: '#4a4560', wing: '#35304a', comb: C.red, scarf: C.pink, tail: '#4a4560', size: 1, spots: true },
];
const headKit = (k, c, y = 0) => {
  k.add(G.ball, c.body, [0, y, 0], [.62, .66, .6]).add(G.cone8, C.orange, [0, y - .08, .74], [.2, .46, .16], [Math.PI / 2, 0, 0]);
  if (c.chick) { k.add(G.half, C.white, [0, y + .14, 0], [.7, .72, .68]); for (let i = 0; i < 9; i++) k.add(G.cone8, C.white, [Math.cos(i / 9 * TAU) * .62, y + .12, Math.sin(i / 9 * TAU) * .6], [.18, .26, .1], [Math.PI, -i / 9 * TAU, 0]); } else { for (const [z, h] of [[.3, .24], [0, .34], [-.28, .26]]) k.add(G.ball, c.comb, [0, y + .6 + h * .3, z], [.12, h * (c.rooster ? 1.35 : 1), .2]); k.add(G.ball, c.comb, [0, y - .38, .6], [.12, .22, .1]); }
  for (const s of [-1, 1]) k.add(G.ball, C.white, [s * .27, y + .12, .46], [.2, .24, .14]).add(G.ball, C.ink, [s * .24, y + .12, .57], [.1, .13, .06]).add(G.ball, C.white, [s * .21, y + .17, .625], .035);
};
export function chicken(i) {
  const c = FLOCK[i], g = new T.Group(), body = new Kit(); headKit(body, c, 1.78); body.add(G.ball, c.body, [0, .92, -.06], [.8, .78, .92]).add(G.torus, c.scarf, [0, 1.3, .04], [.56, .56, 1.1], [Math.PI / 2 - .1, 0, 0]).add(flat([[0, 0], [.3, -.1], [.36, -.7], [.08, -.62]], .12), c.scarf, [.22, 1.24, .62], 1, [-.2, 0, 0]);
  if (!c.chick) for (const a of [-.35, 0, .35]) body.add(G.ball, c.tail, [a * .7, 1.35 + (c.rooster ? .25 : 0), -1.05], [.14, c.rooster ? .72 : .46, .26], [-.5, 0, -a]); else body.add(G.cone8, c.tail, [0, 1.05, -.95], [.2, .4, .2], [-1.2, 0, 0]);
  if (c.spots) { const r = rng(4); for (let n = 0; n < 16; n++) { const a = r() * TAU, u = r() * 1.4 - .6; body.add(G.ball, C.white, [Math.cos(a) * .78 * Math.cos(u), .92 + Math.sin(u) * .76, -.06 + Math.sin(a) * .9 * Math.cos(u)], .075); } }
  const inner = new T.Group(); inner.add(drawn(body.geo())); g.add(inner); g.inner = inner; g.wings = []; g.legs = [];
  for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(s * .74, 1.12, -.05); w.add(drawn(new Kit().add(G.ball, c.wing, [s * .1, -.36, -.08], [.17, .5, .5]).geo())); inner.add(w); g.wings.push(w); const l = new T.Group(); l.position.set(s * .3, .34, 0); l.add(drawn(new Kit().add(G.cyl8, C.orange, [0, -.17, 0], [.07, .36, .07]).add(G.ball, C.orange, [0, -.31, .13], [.18, .05, .28]).geo())); g.add(l); g.legs.push(l); }
  g.bowl = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: '#bfeef5', transparent: true, opacity: .28, depthWrite: false })); g.bowl.position.y = 1.82; g.bowl.scale.setScalar(1.02); g.bowl.visible = false; inner.add(g.bowl); g.scale.setScalar(c.size); return g;
}
export function pilotHead(i) { const k = new Kit(); headKit(k, FLOCK[i]); const c = FLOCK[i]; k.add(G.torus, c.scarf, [0, -.55, 0], [.5, .5, 1.2], [Math.PI / 2, 0, 0]); const m = drawn(k.geo()); m.scale.setScalar(.92); m.position.set(0, -2.02, 1.28); return m; }
export function umbrella() { const k = new Kit(); k.add(G.half, stripe(8, C.red, C.cream), [0, 3.4, 0], [1.7, .9, 1.7]).add(G.cyl8, C.brown, [0, 2.7, 0], [.06, 1.9, .06]); return drawn(k.geo(), new T.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradientMap, side: T.DoubleSide })); }

// ---- a whole rocket: a group whose origin is the top of the coop ----
export class RocketView extends T.Group {
  constructor(pilot = 0) { super(); this.rows = []; this.coop = partMesh('coop'); this.add(this.coop); this.setPilot(pilot); this.topId = null; }
  setPilot(i) { if (this.head) this.coop.remove(this.head); this.head = pilotHead(i); this.coop.add(this.head); }
  // Match a parts list. Rows are matched by identity, so a part keeps its mesh when others move.
  set(k, snap = false) {
    if (k.top !== this.topId) { if (this.topMesh) this.remove(this.topMesh); this.topId = k.top; this.topMesh = k.top ? partMesh(k.top) : null; if (this.topMesh) { this.topMesh.position.y = k.top === 'hat' ? -.12 : -.06; this.topMesh.userData.part = 'top'; this.add(this.topMesh); } }
    const old = this.rows; this.rows = k.items.map(it => { let r = old.find(o => o.it === it); if (!r) { r = { it, g: new T.Group(), y: null }; r.mesh = partMesh(it.id); r.g.add(r.mesh); this.add(r.g); } const s = it.side ? it.side.id || it.side : null; if (r.side !== s) { if (r.sideMesh) r.g.remove(r.sideMesh); r.side = s; r.sideMesh = null; if (s) { r.sideMesh = sideMesh(s); r.g.add(r.sideMesh); } for (const h of r.sideMesh?.children || []) h.position.set(h.userData.s * sideHalf(PARTS[it.id].r), -Math.min(.3, PARTS[it.id].h * .1), 0); } return r; });
    for (const o of old) if (!this.rows.includes(o)) this.remove(o.g); let y = COOP.h; for (const r of this.rows) { r.to = -y; if (r.y === null || snap) r.y = r.to; r.g.position.y = r.y; y += PARTS[r.it.id].h; } this.len = y;
  }
  tick(dt, gap = -1, gapH = 0, legsOut = 1) { this.rows.forEach((r, i) => { const to = r.to - (gap >= 0 && i >= gap ? gapH : 0); r.v = (r.v || 0) + ((to - r.y) * 260 - (r.v || 0) * 20) * dt; r.y += r.v * dt; r.g.position.y = r.y; if (r.side === 'legs') for (const h of r.sideMesh.children) for (const l of h.children) if (l.userData.leg) { l.userData.out = (l.userData.out ?? 1) + (legsOut - (l.userData.out ?? 1)) * Math.min(1, dt * 7); const o = l.userData.out; l.rotation.z = l.userData.leg * (2.75 - 2.4 * o); const bottom = -this.len - 1.1, need = -(r.y - .5 - .3 - bottom) / 2.62; l.scale.y = 1 + (Math.max(.9, -need / Math.cos(.35)) - 1) * o; } }); }
}
