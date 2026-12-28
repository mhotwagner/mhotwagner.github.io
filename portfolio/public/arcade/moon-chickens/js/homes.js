// Space stations and bases: where each room goes, what they look like, and the geese and the tractor that pull rockets to them.
import * as T from 'three';
import { PARTS, BODIES, ROOM } from './data.js';
import { C, G, Kit, drawn, lathe, flat } from './look.js';
import { partMesh, sideMesh, sideHalf } from './parts.js';
const TAU = Math.PI * 2, COLS = [0, 1, -1, 2, -2, 3, -3, 4], TOWN = 8;
// The place of room n. x: along the ground or the station, y: up. A room hangs down from its own top. turn: upside down.
export function slot(kind, list, n) {
  const h = PARTS[list[n][0]].h; if (kind === 'base') return { x: (n % TOWN) * ROOM, y: (n >= TOWN ? PARTS[list[n - TOWN][0]].h : 0) + h, turn: 0 };
  const x = COLS[n >> 1] * ROOM; return n % 2 ? { x, y: -.6 - h, turn: Math.PI } : { x, y: .6 + h, turn: 0 };
}
const ends = n => { const c = COLS.slice(0, Math.max(1, Math.ceil(n / 2))); return [Math.min(...c) * ROOM, Math.max(...c) * ROOM]; };
export const dockOf = (b, s) => ({ b, r: s.r, a0: s.a, gap: 8 - ends(s.parts.length)[0] }); // where a rocket parks
export const parkOf = (b, s) => s.a + 8 / b.r;
export const wide = (kind, n) => { if (kind === 'base') return Math.min(n, TOWN) * ROOM + 8; const [a, z] = ends(n); return z - a + 16; };
const roomMesh = ([id, side]) => { const g = new T.Group(), m = partMesh(id); g.add(m); if (m.userData.spin) g.userData.spin = m.userData.spin; if (side) { const s = sideMesh(side); for (const h of s.children) h.position.set(h.userData.s * sideHalf(PARTS[id].r), -.3, 0); g.add(s); } return g; };
function spine(n) { // the long tube, a ladder to the rocket on the left, sun catchers on the right
  const [a, z] = ends(n), k = new Kit(), A = a - 5.6, Z = z + 2.6; k.add(G.cyl, C.tin, [(a - 2.2 + Z) / 2, 0, 0], [.6, Z - a + 2.2, .6], [0, 0, Math.PI / 2]); for (let x = a - 1.8; x <= Z; x += ROOM / 2) k.add(G.torus, C.teal, [x, 0, 0], [.62, .62, .9], [0, Math.PI / 2, 0]);
  for (const y of [-.3, .3]) k.add(G.box, C.brown, [(A + a - 2) / 2, y, 0], [3.8, .14, .2]); for (let i = 0; i < 6; i++) k.add(G.box, C.brown, [A + .4 + i * .62, 0, 0], [.12, .6, .16]); k.add(G.cyl8, C.steel, [Z + .9, 0, 0], [.16, 2, .16], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) { k.add(G.box, C.cream, [Z + 2.6, s * 2.7, 0], [2.5, 4.5, .16]); for (let i = 0; i < 8; i++) k.add(G.box, i % 3 ? '#2f64b5' : '#3f7fd6', [Z + 2.05 + (i % 2) * 1.1, s * (1.1 + (i >> 1) * 1.05), .06], [.96, .92, .16]); } return drawn(k.geo());
}
const walkway = () => { const k = new Kit(); k.add(G.cyl, C.tin, [-ROOM / 2, 1, 0], [.72, ROOM - 2.4, .72], [0, 0, Math.PI / 2]).add(G.torus, C.teal, [-ROOM / 2, 1, 0], [.74, .74, .9], [0, Math.PI / 2, 0]); return drawn(k.geo()); };
export function photoOf(kind, s) { const g = new T.Group(); s.parts.forEach((p, n) => { const m = roomMesh(p), q = slot(kind, s.parts, n); m.position.set(q.x, q.y, 0); m.rotation.z = q.turn; g.add(m); }); if (kind === 'station') g.add(spine(s.parts.length)); return g; }

export class Homes {
  constructor(world) { this.world = world; this.all = []; this.data = {}; }
  load(data) { for (const h of this.all) h.g.removeFromParent(); this.all = []; this.data = data; for (const b of BODIES) for (const kind of ['station', 'base']) if (data[b.id]?.[kind]) this.make(b, kind); }
  get(b, kind) { return this.all.find(h => h.b === b && h.kind === kind); }
  make(b, kind) { const s = this.data[b.id][kind], h = { b, kind, s, g: new T.Group(), rooms: [] }; this.world.group[b.id].add(h.g); this.all.push(h); s.parts.forEach((p, n) => this.room(h, n)); this.link(h); return h; }
  room(h, n) { const m = roomMesh(h.s.parts[n]), q = slot(h.kind, h.s.parts, n), r = { m, n, ...q }; if (h.kind === 'base') { const a = h.s.a - q.x / h.b.r; r.x = Math.cos(a) * (h.b.r + q.y); r.y = Math.sin(a) * (h.b.r + q.y); r.turn = a - Math.PI / 2; r.z = -1.4; if (n % TOWN && n < TOWN) { const w = walkway(); w.position.set(0, -PARTS[h.s.parts[n][0]].h, 0); m.add(w); r.walk = w; } } h.g.add(m); m.position.set(r.x, r.y, r.z || 0); m.rotation.z = r.turn; h.rooms.push(r); return r; }
  link(h) { if (h.kind !== 'station') return; if (h.spine) h.g.remove(h.spine); h.g.add(h.spine = spine(h.s.parts.length)); }
  // A room leaves the rocket and flies to its place. from: { x, y, a } measured from the planet.
  add(h, part, from, wait, t) { h.s.parts.push(part); const r = this.room(h, h.s.parts.length - 1); this.place(h, t); let { x, y, a } = from; if (h.kind === 'station') { const g = h.g, dx = x - g.position.x, dy = y - g.position.y, c = Math.cos(-g.rotation.z), s = Math.sin(-g.rotation.z); x = dx * c - dy * s; y = dx * s + dy * c; a -= g.rotation.z; } r.from = { x, y, a }; r.at = -wait; if (r.walk) r.walk.visible = false; this.link(h); return r; }
  angle(h, t) { return h.kind === 'base' ? h.s.a : h.s.a - Math.sqrt(h.b.gm / h.s.r ** 3) * t; }
  place(h, t) { if (h.kind === 'station') { const a = this.angle(h, t); h.g.position.set(Math.cos(a) * h.s.r, Math.sin(a) * h.s.r, 0); h.g.rotation.z = a - Math.PI / 2; } }
  tick(t, dt, real, done) {
    for (const h of this.all) { this.place(h, t); for (const r of h.rooms) { if (r.m.userData.spin) r.m.userData.spin.rotation.y = real * 1.6; if (!r.from) continue; r.at += dt; const u = Math.max(0, Math.min(1, r.at / .8)), k = u * u * (3 - 2 * u), l = (a, b) => a + (b - a) * k, z = r.z || 0; r.m.position.set(l(r.from.x, r.x), l(r.from.y, r.y), l(0, z) + Math.sin(u * Math.PI) * 5); r.m.rotation.z = r.from.a + Math.atan2(Math.sin(r.turn - r.from.a), Math.cos(r.turn - r.from.a)) * k; if (u >= 1) { r.from = null; r.m.position.z = z; if (r.walk) r.walk.visible = true; done(h, r); } } }
  }
}

// ---- the pullers ----
export function geese() {
  const g = new T.Group(); g.wings = []; for (const [x, y] of [[-3.4, 7], [3.4, 7], [0, 9.6]]) {
    const o = new T.Group(), k = new Kit(); o.position.set(x, y, 0); k.add(G.ball, C.white, [0, 0, 0], [.7, 1.15, .66]).add(G.cyl8, C.white, [0, 1.6, 0], [.22, 1.5, .22]).add(G.ball, C.white, [0, 2.4, .05], [.36, .42, .38]).add(G.cone8, C.orange, [0, 2.95, .06], [.2, .6, .16]).add(G.ball, C.ink, [.16, 2.5, .36], .07).add(G.ball, C.ink, [-.16, 2.5, .36], .07).add(G.torus, C.red, [0, .8, 0], [.4, .4, .9], [Math.PI / 2, 0, 0]).add(G.cone8, C.steel, [0, -1.25, 0], [.4, .5, .3], [Math.PI, 0, 0]); o.add(drawn(k.geo()));
    for (const s of [-1, 1]) { const w = new T.Group(); w.position.set(s * .5, .1, 0); w.add(drawn(new Kit().add(flat([[0, .5], [1.6, .9], [2.6, .2], [1.5, -.3], [0, -.6]].map(([a, b]) => [a * s, b]), .14, .04), '#e8e2d4').geo())); w.userData.s = s; o.add(w); g.wings.push(w); }
    const dx = -x, dy = -.6 - y, l = Math.hypot(dx, dy), rope = new T.Mesh(G.cyl8, new T.MeshBasicMaterial({ color: C.ink })); rope.scale.set(.06, l, .06); rope.position.set(dx / 2, dy / 2, 0); rope.rotation.z = -Math.atan2(dx, dy); o.add(rope); g.add(o);
  } return g;
}
export function tractor() { // faces right
  const g = new T.Group(), k = new Kit(); g.wheels = []; k.add(G.box, C.leaf, [1.3, 2, 0], [3.4, 1.3, 1.5]).add(G.box, C.leaf, [-.9, 1.7, 0], [1.8, .8, 1.9]).add(G.box, C.steel, [3.05, 2, 0], [.14, 1, 1.2]).add(G.cyl8, C.ink, [1.9, 3.3, .3], [.14, 1.5, .14]).add(G.box, C.red, [-.7, 4.5, 0], [2.5, .2, 2.2]); for (const x of [-1.7, .3]) for (const z of [-.9, .9]) k.add(G.cyl8, C.ink, [x, 3.2, z], [.07, 2.5, .07]); k.add(G.ball, FLUFF, [-.7, 2.7, 0], [.55, .6, .5]).add(G.ball, FLUFF, [-.6, 3.35, 0], [.38, .4, .36]).add(G.cone8, C.orange, [-.15, 3.3, 0], [.12, .34, .12], [0, 0, -Math.PI / 2]).add(G.ball, C.red, [-.6, 3.75, 0], [.2, .16, .08]).add(G.ball, C.ink, [-.38, 3.44, .28], .06); k.add(G.cyl8, C.ink, [-4.4, 1.2, 0], [.07, 5, .07], [0, 0, Math.PI / 2]); g.add(drawn(k.geo()));
  for (const [x, r] of [[-1.1, 1.25], [2.3, .8]]) for (const z of [-1.1, 1.1]) { const w = new T.Group(), q = new Kit(); q.add(G.cyl, C.ink, [0, 0, 0], [r, .5, r], [Math.PI / 2, 0, 0]).add(G.cyl, C.corn, [0, 0, 0], [r * .55, .56, r * .55], [Math.PI / 2, 0, 0]); for (let i = 0; i < 3; i++) q.add(G.box, C.ink, [0, 0, 0], [r * .16, r, .6], [0, 0, i / 3 * Math.PI]); w.add(drawn(q.geo())); w.position.set(x, r, z); w.userData.r = r; g.add(w); g.wheels.push(w); } return g;
}
const FLUFF = '#ffd53d';
