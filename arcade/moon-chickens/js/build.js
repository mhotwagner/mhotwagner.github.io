// The barn: drag parts from the tray onto the rocket, or tap one and it finds its own place.
import * as T from 'three';
import { PARTS, MAX_STACK, engine, split } from './data.js';
import { partMesh, sideMesh, sideHalf } from './parts.js';
import { sfx } from './sound.js';
const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), -1.5), hit = new T.Vector3(), mouse = new T.Vector2();
export const copyPlan = p => ({ top: p.top, items: p.items.map(i => ({ id: i.id, side: i.side })) });
export class Barn {
  // host: { cam, bench (where dragged parts hang, turned so up is up), base() (how high the rocket sits), ship (the group the rocket hangs in), view (RocketView), owned(id), changed(), hint(text), toss(mesh, x, y) }
  constructor(host) { this.h = host; this.plan = { top: null, items: [] }; this.past = []; this.drag = null; this.gap = -1; this.gapH = 0; this.sel = null; }
  // ---- one picked part: { it } or { it, side } or { top }. Moving, removing and placing go by it ----
  row() { return this.sel?.it ? this.plan.items.indexOf(this.sel.it) : -1; }
  pick(g) { const s = !g || g.coop ? null : g.top ? { top: true } : { it: this.plan.items[g.row], side: !!g.side }, same = s && this.sel && s.top === this.sel.top && s.it === this.sel.it && s.side === this.sel.side; this.sel = same ? null : s; this.h.picked(); }
  holds(i) { return i && !split(i.id); } // can a side part hang here?
  next(dir) { const s = this.sel, n = this.row(), it = this.plan.items; if (!s || n < 0) return -1; let k = n + dir; if (s.side) while (it[k] && !this.holds(it[k])) k += dir; return it[k] ? k : -1; }
  shift(dir) { const k = this.next(dir), n = this.row(), it = this.plan.items, s = this.sel; if (k < 0) return sfx.no(); this.keep(); const a = it[n], b = it[k]; if (s.side) { const was = b.side; b.side = a.side; a.side = was; s.it = b; } else { it[n] = b; it[k] = a; } sfx.snap(); this.h.changed(); this.h.picked(); }
  remove() { const s = this.sel; if (!s) return; const n = this.row(), id = s.top ? this.plan.top : s.side ? s.it.side : s.it.id, y = s.top ? 0 : this.h.view.rows[n].y; this.keep(); if (s.top) this.plan.top = null; else if (s.side) s.it.side = null; else this.plan.items.splice(n, 1); this.sel = null; const g = new T.Group(); if (PARTS[id].kind === 'side') { const m = sideMesh(id); m.children.forEach(h => h.position.x = h.userData.s * sideHalf(1.45)); g.add(m); } else g.add(partMesh(id)); sfx.off(); this.h.changed(); this.h.toss(g, 0, this.h.base() + this.h.view.position.y + y); this.h.picked(); }
  load(plan) { this.sel = null; this.plan = copyPlan(plan); this.past = []; this.h.changed(true); }
  // Undo keeps copies, so the parts on the rocket stay the same objects.
  keep() { this.past.push(copyPlan(this.plan)); if (this.past.length > 40) this.past.shift(); }
  swap(plan) { this.stop(); this.keep(); this.plan = copyPlan(plan); sfx.snap(); this.h.changed(); }
  undo() { const p = this.past.pop(); if (!p) return sfx.no(); this.plan = p; this.sel = null; sfx.off(); this.h.changed(); }
  // ---- one tap ----
  tap(id) {
    const P = PARTS[id], it = this.plan.items; if (P.kind === 'body' && it.length >= MAX_STACK && !engine(id)) { sfx.no(); return this.h.hint('That’s tall enough! Take something off first.'); }
    const s = this.sel; if (s && P.kind !== 'top' && (s.it || P.kind === 'body')) { // somewhere special: under the picked part, or hanging on it
      const n = this.row(); if (P.kind === 'side' && !this.holds(it[n])) { sfx.no(); return this.h.hint('Side parts need something bigger to hold on to.'); } if (P.kind === 'body' && it.length >= MAX_STACK) { sfx.no(); return this.h.hint('That’s tall enough! Take something off first.'); }
      this.keep(); if (P.kind === 'side') it[n].side = id; else it.splice(n + 1, 0, { id, side: null }); this.sel = null; sfx.snap(); if (id === 'cow') sfx.moo(); this.h.changed(); return this.h.picked();
    } this.keep();
    if (P.kind === 'top') this.plan.top = this.plan.top === id ? null : id;
    else if (P.kind === 'side') { let n = -1; const free = i => i.side !== id && !split(i.id) && !engine(i.id); for (let i = it.length - 1; i >= 0 && n < 0; i--) if (!it[i].side && free(it[i])) n = i; for (let i = it.length - 1; i >= 0 && n < 0; i--) if (free(it[i])) n = i; if (n < 0) { this.past.pop(); sfx.no(); return this.h.hint('Side parts need a can or a silo to hold on to.'); } it[n].side = id; }
    else { const last = it[it.length - 1], pushes = last && engine(last.id); if (engine(id) && pushes) last.id = id, it[it.length - 1] = { ...last }; else if (pushes && !split(id)) it.splice(it.length - 1, 0, { id, side: null }); else { if (it.length >= MAX_STACK) it.pop(); it.push({ id, side: null }); } }
    sfx.snap(); if (id === 'cow') sfx.moo(); this.h.changed();
  }
  // ---- dragging ----
  spot(x, y) { mouse.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(mouse, this.h.cam); ray.ray.intersectPlane(plane, hit); return hit.applyQuaternion(this.h.bench.quaternion.clone().invert()); }
  grab(x, y) { // a finger on the rocket: which part?
    mouse.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(mouse, this.h.cam); this.h.view.updateWorldMatrix(true, true); const all = ray.intersectObject(this.h.view, true); if (!all.length) return null;
    for (let o = all[0].object; o; o = o.parent) { if (o === this.h.view.coop) return { coop: true }; if (o.userData.part === 'top') return { top: this.plan.top }; if (o.userData.side) return { side: o.userData.side, row: this.h.view.rows.findIndex(r => r.sideMesh === o) }; const n = this.h.view.rows.findIndex(r => r.g === o); if (n >= 0) return { row: n }; } return null;
  }
  begin(id, x, y, from = null) { this.drag = { id, from, x0: x, y0: y, live: false, item: null }; }
  lift() {
    const d = this.drag; d.live = true; this.sel = null; this.h.picked(); this.keep(); const f = d.from; d.item = { id: d.id, side: null }; if (f) { if (f.top) this.plan.top = null; else if (f.side) this.plan.items[f.row].side = null; else { d.item = this.plan.items[f.row]; this.plan.items.splice(f.row, 1); } this.h.changed(); } sfx.lift();
    d.kind = PARTS[d.id].kind; d.g = new T.Group(); if (d.kind === 'side') { const s = sideMesh(d.id); s.children.forEach(h => h.position.x = h.userData.s * sideHalf(1.45)); d.g.add(s); d.s = s; } else { d.g.add(partMesh(d.id)); if (d.item.side) { const s = sideMesh(d.item.side); s.children.forEach(h => h.position.x = h.userData.s * sideHalf(PARTS[d.id].r)); d.g.add(s); } } this.h.bench.add(d.g);
  }
  move(x, y) {
    const d = this.drag; if (!d) return; if (!d.live) { if (Math.hypot(x - d.x0, y - d.y0) < 9) return; if (d.from?.coop) return; this.lift(); }
    const p = this.spot(x, y), v = this.h.view, base = this.h.base() + v.position.y - (this.lifted || 0), h = PARTS[d.id].h || 3, near = Math.abs(p.x) < 4.8 && !this.h.off(x, y); let at = null, sy = 0; this.gap = -1;
    if (near && d.kind === 'body' && this.plan.items.length < MAX_STACK) { let n = 0; for (const r of v.rows) if (base + r.to - PARTS[r.it.id].h / 2 > p.y) n++; at = n; this.gap = n; this.gapH = h; sy = n < v.rows.length ? v.rows[n].to : -v.len; }
    if (near && d.kind === 'top' && p.y > base - 6) { at = 'top'; sy = 0; }
    if (near && d.kind === 'side') { let best = 1e9; v.rows.forEach((r, i) => { if (split(r.it.id)) return; const q = Math.abs(base + r.y - PARTS[r.it.id].h / 2 - p.y); if (q < best) { best = q; at = i; } }); if (best > 6) at = null; if (at !== null) { const r = v.rows[at]; sy = r.to - Math.min(.3, PARTS[r.it.id].h * .1); d.s.children.forEach(k => k.position.x = k.userData.s * sideHalf(PARTS[r.it.id].r)); } }
    if (at !== d.at) { if (at !== null) sfx.click(); d.at = at; } d.sy = at === null ? null : sy; d.to = [at === null ? p.x : 0, p.y + h / 2, at === null ? 3 : 0]; if (!d.placed) { d.g.position.set(p.x, p.y + h / 2, 3); d.placed = true; }
  }
  tick(dt) { const d = this.drag; const up = this.gap >= 0 ? this.gapH : 0; this.lifted = (this.lifted || 0) + (up - (this.lifted || 0)) * (1 - Math.exp(-dt * 18)); if (d?.live && d.to) { if (d.sy !== null) d.to[1] = this.h.base() + this.h.view.position.y + d.sy; const k = 1 - Math.exp(-dt * 24); d.g.position.x += (d.to[0] - d.g.position.x) * k; d.g.position.y += (d.to[1] - d.g.position.y) * k; d.g.position.z += (d.to[2] - d.g.position.z) * k; d.g.rotation.z = Math.max(-.4, Math.min(.4, (d.to[0] - d.g.position.x) * -.08)); } }
  end() {
    const d = this.drag; this.drag = null; this.gap = -1; if (!d) return; if (!d.live) { if (d.from) { if (d.from.coop) sfx.bawk(); else if (d.id === 'cow') sfx.moo(); else sfx.click(); this.pick(d.from); } else this.tap(d.id); return; }
    this.h.bench.remove(d.g); if (d.at === null || d.at === undefined) { sfx.off(); this.h.toss(d.g, d.g.position.x, d.g.position.y); if (!d.from) this.past.pop(); return; }
    if (d.at === 'top') this.plan.top = d.id; else if (d.kind === 'side') this.plan.items[d.at].side = d.id; else this.plan.items.splice(d.at, 0, d.item); sfx.snap(); if (d.id === 'cow') sfx.moo(); this.h.changed();
  }
  // Put a whole rocket together piece by piece.
  async show(kit) { this.sel = null; this.h.picked(); this.keep(); const run = this.run = {}; this.plan = { top: null, items: [] }; this.h.changed(); for (const it of kit.items) { await new Promise(r => setTimeout(r, 130)); if (this.run !== run) return; this.plan.items.push({ ...it, side: null }); sfx.snap(); this.h.changed(); } for (const [i, it] of kit.items.entries()) if (it.side) { await new Promise(r => setTimeout(r, 130)); if (this.run !== run) return; this.plan.items[i].side = it.side; sfx.snap(); this.h.changed(); } this.plan.top = kit.top; sfx.snap(); this.h.changed(); }
  stop() { this.run = null; this.sel = null; if (this.drag?.g) this.h.bench.remove(this.drag.g); this.drag = null; this.gap = -1; }
}
