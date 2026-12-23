// The block editor. Whatever is made here is stored the same way for a creature or a bonker, and the game brings it to life.
import * as T from './three.module.min.js';
import { MODELS, BONKERS } from '../world/index.js';
import { fill, K, unK, meshVoxels, CRAYONS, EYE, B36, GRID, pack, unpack, madeModel, plain } from './vox.js';
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const SVG = { lift: '<path d="M4 20h16M12 16V4M6 10l6-6 6 6"/>', ramp: '<path d="M3 20h18V6z"/>', add: '<path d="M12 4v16M4 12h16"/>', cut: '<path d="M5 5l14 14M19 5L5 19"/>', paint: '<path d="M14 4l6 6-9 9H5v-6z"/>', mirror: '<path d="M12 3v18M8 7L3 12l5 5M16 7l5 5-5 5"/>', undo: '<path d="M9 5L4 10l5 5M4 10h10a6 6 0 010 11h-3"/>', turn: '<path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/>' };
export const svg = n => { const s = el('span'); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${SVG[n]}</svg>`; return s.firstChild; };
const rgb = h => { h = h.replace('*', ''); return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }, nearest = hex => { const a = rgb(hex); let b = 0, bd = 1e9; CRAYONS.forEach((c, i) => { const q = rgb(c), d = a.reduce((s, v, k) => s + (v - q[k]) ** 2, 0); if (d < bd) { bd = d; b = i; } }); return B36[b]; };

// Any shipped model can be the starting point: squeeze it into the grid and match its colours to the crayons.
function fromModel(id) {
  if (id === 'egg') { const v = new Map(); for (const [k] of fill(['4 0 7 8 9 8 a e', '5 0 8 6 1 6 a'])) v.set(k, B36[2]); for (const [x, y, z] of [[5, 6, 14], [10, 6, 14]]) v.set(K(x, y, z), EYE); for (const x of [5, 9]) for (const i of [0, 1]) v.set(K(x + i, 0, 12), B36[1]); return v; }
  const m = MODELS[id], hold = !!BONKERS[id], all = new Map(), eyes = [];
  for (const [n, p] of Object.entries(m.parts)) { if (n.startsWith('armor')) continue; for (const [k, c] of fill(p.boxes)) all.set(k, m.colors[c]); for (const e of p.eyes || []) eyes.push(e, [-e[0], e[1], e[2]]); }
  let lo = [99, 99, 99], hi = [-99, -99, -99]; for (const k of all.keys()) unK(k).forEach((p, i) => { lo[i] = Math.min(lo[i], p); hi[i] = Math.max(hi[i], p + 1); });
  const f = Math.max(1, (hi[1] - lo[1]) / GRID[1], (hi[2] - lo[2]) / GRID[2], Math.max(-lo[0], hi[0]) / 8), off = [8, hold ? 0 : -lo[1] / f, hold ? 11 : (GRID[2] - (hi[2] - lo[2]) / f) / 2 - lo[2] / f], v = new Map();
  const put = (x, y, z, c, r = Math.floor) => { const a = r(x / f + off[0]), b = r(y / f + off[1]), d = r(z / f + off[2]); if (a >= 0 && b >= 0 && d >= 0 && a < GRID[0] && b < GRID[1] && d < GRID[2]) v.set(K(a, b, d), c); };
  for (const [k, c] of all) put(...unK(k), nearest(c)); for (const e of eyes) put(e[0] - (e[0] > 0 ? .3 : -.3), e[1], e[2] - .3, EYE); return v;
}

export class Maker {
  constructor(root, ui) {
    this.root = root; this.ui = ui; this.scene = new T.Scene(); this.scene.background = new T.Color('#ffb84d'); this.scene.fog = new T.Fog('#ffb84d', 60, 120); this.cam = new T.PerspectiveCamera(34, 1, .5, 200);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xd08040, 1.9)); const l = new T.DirectionalLight(0xfff0d0, 3); l.position.set(-14, 30, 20); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, far: 90 }); l.shadow.bias = -.001; l.shadow.normalBias = .1; this.scene.add(l);
    const d = new T.Mesh(new T.CylinderGeometry(15, 16, 1.5, 48), new T.MeshStandardMaterial({ color: '#fff4dc', roughness: .9 })); d.position.set(0, -.76, 0); d.receiveShadow = true; this.scene.add(d); const g = new T.GridHelper(1, 1); g.visible = false;
    const pts = []; for (let i = 0; i <= 16; i++) pts.push(i - 8, .01, -11, i - 8, .01, 11); for (let i = 0; i <= 22; i++) pts.push(-8, .01, i - 11, 8, .01, i - 11); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); this.scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#e0b878' })));
    const nose = new T.Mesh(new T.ConeGeometry(1.1, 2, 3), new T.MeshStandardMaterial({ color: '#d8451f' })); nose.rotation.x = Math.PI / 2; nose.position.set(0, .1, 13); nose.scale.z = .2; this.scene.add(nose);
    this.mesh = new T.Mesh(new T.BufferGeometry(), plain()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.scene.add(this.mesh);
    this.ghost = new T.Mesh(new T.BoxGeometry(1.06, 1.06, 1.06), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5 })); this.ghost.visible = false; this.scene.add(this.ghost);
    this.ray = new T.Raycaster(); this.floor = new T.Plane(new T.Vector3(0, 1, 0), 0); this.a = .6; this.e = .5; this.z = 1; this.crayon = B36[0]; this.tool = 'add'; this.mir = true;
  }
  preview(id) { return madeModel({ id: 'pv-' + id, vox: pack(fromModel(id)), kind: 'creature', big: 0 }); }
  open(kind, from, old, done, cancel) {
    this.kind = kind; this.old = old; this.done = done; this.cancel = cancel; this.v = old ? unpack(old.vox) : fromModel(from); this.hist = []; this.big = old?.big ?? 0; this.move = old?.move || 'hop'; this.job = old?.job || 'friend'; this.a = .6; this.e = kind === 'bonker' ? .15 : .42; this.z = 1; this.tool = 'add'; this.root.hidden = false; this.draw(); this.rebuild(); this.ui.play('tap');
    const cv = this.cv = document.getElementById('c'); this.old3 = [cv.onpointerdown, cv.onpointermove, cv.onpointerup, cv.onpointercancel]; const P = this.P = new Map(); let moved = 0, start = null, spread = 0;
    cv.onpointerdown = e => { P.set(e.pointerId, [e.clientX, e.clientY]); moved = P.size > 1 ? 99 : 0; start = P.size === 1 ? this.pick(e) : null; if (this.tool === 'paint' && start?.cell) { this.push(); this.apply(start); this.painting = true; } spread = 0; try { cv.setPointerCapture(e.pointerId); } catch {} };
    cv.onpointermove = e => { const q = P.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.hover(e); return; } const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) this.z = Math.max(.5, Math.min(1.6, this.z * spread / d)); spread = d; } if (this.painting) { const p = this.pick(e); if (p?.cell) this.apply(p); return; } if (moved > 9) { this.a -= dx * .009 / P.size; this.e = Math.max(-.1, Math.min(1.45, this.e + dy * .007 / P.size)); this.ghost.visible = false; } };
    cv.onpointerup = cv.onpointercancel = e => { if (!P.delete(e.pointerId)) return; if (this.painting) { this.painting = false; return; } if (moved <= 9 && e.type === 'pointerup') { const p = this.pick(e); if (p) { this.push(); this.apply(p); } } };
    cv.onwheel = e => { this.z = Math.max(.5, Math.min(1.6, this.z * (1 + e.deltaY * .001))); };
  }
  close() { this.root.hidden = true; this.root.replaceChildren(); [this.cv.onpointerdown, this.cv.onpointermove, this.cv.onpointerup, this.cv.onpointercancel] = this.old3; this.cv.onwheel = null; }
  push() { this.hist.push(pack(this.v)); if (this.hist.length > 60) this.hist.shift(); }
  pick(e) {
    const c = this.cv, p = new T.Vector2(e.clientX / c.clientWidth * 2 - 1, 1 - e.clientY / c.clientHeight * 2); this.ray.setFromCamera(p, this.cam); const h = this.ray.intersectObject(this.mesh)[0], toCell = q => [Math.floor(q.x + 8), Math.floor(q.y), Math.floor(q.z + 11)];
    if (h) { const n = h.face.normal, m = Math.abs(n.x) > .9 || Math.abs(n.y) > .9 || Math.abs(n.z) > .9 ? n : null; if (!m) { let b = null, bd = 9; for (const [k, col] of this.v) if (col === EYE) { const q = unK(k), d = Math.hypot(q[0] + .5 - h.point.x - 8, q[1] + .5 - h.point.y, q[2] + .5 - h.point.z - 11); if (d < bd) { bd = d; b = q; } } return b && { cell: b, next: null }; } return { cell: toCell(h.point.clone().addScaledVector(n, -.4)), next: toCell(h.point.clone().addScaledVector(n, .4)) }; }
    const q = this.ray.ray.intersectPlane(this.floor, new T.Vector3()); return q ? { cell: null, next: toCell(q.setY(.4)) } : null;
  }
  hover(e) { const p = this.pick(e), c = p && (this.tool === 'add' ? p.next : p.cell); this.ghost.visible = !!c && this.in(c); if (c) { this.ghost.position.set(c[0] - 7.5, c[1] + .5, c[2] - 10.5); this.ghost.material.color.set(this.tool === 'cut' ? '#ff3b2a' : this.crayon === EYE ? '#fff' : CRAYONS[B36.indexOf(this.crayon)]); } }
  in(c) { return c.every((n, i) => n >= 0 && n < GRID[i]); }
  apply(p) {
    const c = this.tool === 'add' ? p.next : p.cell; if (!c || !this.in(c)) return; const set = q => { const k = K(...q); if (this.tool === 'cut') this.v.delete(k); else if (this.tool === 'add' || this.v.has(k)) this.v.set(k, this.crayon); }; set(c); if (this.mir) set([15 - c[0], c[1], c[2]]); this.ui.play(this.tool === 'cut' ? 'erase' : 'place'); this.rebuild(); this.ghost.visible = false; this.pop = .12;
  }
  rebuild() { const m = madeModel({ id: 'mk-live', vox: pack(this.v), kind: 'creature', big: 0 }), eyes = m.parts.body.rawEyes; this.mesh.geometry.dispose(); const col = Object.fromEntries([...CRAYONS.map((c, i) => [B36[i], c]), [EYE, '#fff']]); this.mesh.geometry = meshVoxels(this.v, col, 1, [8, 0, 11], eyes, .05); }
  step(dt) { const w = innerWidth, h = innerHeight, dock = this.root.querySelector('.dock')?.offsetHeight || 0, r = (w / h < 1 ? 46 / Math.max(.45, w / h) * .82 : 44) * this.z; this.cam.aspect = w / h; this.cam.setViewOffset(w, h, 0, dock * .42, w, h); this.cam.updateProjectionMatrix(); const y = 6; this.cam.position.set(Math.sin(this.a) * Math.cos(this.e) * r, y + Math.sin(this.e) * r, Math.cos(this.a) * Math.cos(this.e) * r); this.cam.lookAt(0, y, 0); this.pop = Math.max(0, (this.pop || 0) - dt); this.mesh.scale.setScalar(1 + this.pop * .25); }
  draw() {
    const { icon, play, speak } = this.ui, press = (b, on) => { b.setAttribute('aria-pressed', on); return b; }, tool = (id, lab) => press(el('button', { className: 'tool', onclick: () => { this.tool = id; play('tap'); this.draw(); } }, svg(id), lab), this.tool === id);
    const dots = CRAYONS.map((c, i) => { const b = el('button', { className: 'dot', onclick: () => { this.crayon = B36[i]; if (this.tool === 'cut') this.tool = 'add'; play('tap'); this.draw(); } }); b.style.background = c; b.setAttribute('aria-label', 'Colour ' + (i + 1)); return press(b, this.crayon === B36[i]); });
    const eye = press(el('button', { className: 'dot', onclick: () => { this.crayon = EYE; if (this.tool === 'cut') this.tool = 'add'; play('tap'); this.draw(); } }, el('i', { className: 'eye' })), this.crayon === EYE); eye.style.cssText = 'background:#fff4dc;display:grid;place-items:center'; eye.setAttribute('aria-label', 'Eye');
    const top = el('div', { className: 'bar top' }, el('div', { className: 'grp' }, el('button', { textContent: 'Back', onclick: () => { this.close(); this.cancel(); } }), ...(this.old ? [(() => { const b = el('button', { textContent: 'Delete' }); b.onclick = () => { if (!b.armed) { b.armed = true; b.textContent = 'Really?'; return; } this.close(); this.done({ ...this.old, gone: 1 }); }; return b; })()] : [])), el('button', { id: 'fin', textContent: this.kind === 'bonker' ? 'Bonk with it!' : 'Bring it to life!', onclick: () => this.kind === 'bonker' ? this.finish() : this.ask() }));
    this.root.replaceChildren(top, el('div', { className: 'dock' }, el('div', { className: 'row' }, ...dots, eye), el('div', { className: 'row' }, tool('add', 'Add'), tool('cut', 'Take'), tool('paint', 'Paint'), press(el('button', { className: 'tool', onclick: () => { this.mir = !this.mir; play('tap'); this.draw(); } }, svg('mirror'), 'Twin'), this.mir), el('button', { className: 'tool', onclick: () => { const h = this.hist.pop(); if (h !== undefined) { this.v = unpack(h); this.rebuild(); play('erase'); } } }, svg('undo'), 'Undo'))));
  }
  ask() {
    if (!this.v.size) return this.ui.play('clonk'); const { play, speak } = this.ui, pick = (arr, cur, f) => el('div', { className: 'row' }, ...arr.map(([v, l]) => { const b = el('button', { textContent: l, onclick: () => { f(v); play('tap'); this.ask2(); } }); b.style.fontSize = '24px'; b.setAttribute('aria-pressed', v === cur); return b; }));
    this.ask2 = () => { const jobs = this.move === 'still' ? [] : [pick([['friend', 'Friend'], ['baddie', 'Baddie']], this.job, v => { this.job = v; })]; const box = el('div', { className: 'dock' }, pick([[0, 'Small'], [1, 'Big'], [2, 'HUGE']], this.big, v => { this.big = v; }), pick([['hop', 'Hops'], ['walk', 'Stomps'], ['fly', 'Flies'], ['still', 'Statue']], this.move, v => { this.move = v; }), ...jobs, el('div', { className: 'row' }, el('button', { textContent: 'Back', onclick: () => { this.draw(); } }), el('button', { id: 'fin', textContent: 'Wake up!', onclick: () => this.finish() }))); this.root.replaceChildren(box); }; this.ask2(); speak('Is it a friend, or a baddie?');
  }
  finish() { if (!this.v.size) return this.ui.play('clonk'); const now = Date.now(), m = { ...(this.old || { id: 'make-' + now.toString(36), born: now }), k: 'make', kind: this.kind, vox: pack(this.v) }; if (this.kind === 'creature') Object.assign(m, { big: this.big, move: this.move, job: this.move === 'still' ? 'friend' : this.job }); this.close(); this.done(m); }
}
