// The island builder. It edits the same LAND and STUFF maps that shipped places are written in.
import * as T from './three.module.min.js';
import { THINGS, CREATURES, LAND } from '../world/index.js';
import { G, scene, cam, reloadStuff, defOf, surf } from './game.js';
import * as S from './save.js';
import { svg } from './maker.js';
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; }, CAST = [...'06789αβγδεζηθικλμνξπρστυφχψωБГДЖЗИЙЛПУФЦЧШЩЭЮЯ'];
export class Builder {
  constructor(root, ui) { this.root = root; this.ui = ui; this.tab = 'land'; this.brush = { land: 'g' }; this.ray = new T.Raycaster(); this.mark = new T.Mesh(new T.BoxGeometry(1.04, .1, 1.04), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5, depthTest: false })); this.mark.visible = false; this.mark.renderOrder = 7; this.vx = this.vz = 0; }
  open(done) {
    this.done = done; this.p = G.place; this.hist = []; G.mode = 'build'; G.cursor = { x: G.heroes[0].x, z: G.heroes[0].z }; this.root.hidden = false; scene.add(this.mark); this.draw(); G.ground.stuffAt = null;
    const cv = this.cv = document.getElementById('c'); this.keep = [cv.onpointerdown, cv.onpointermove, cv.onpointerup, cv.onpointercancel]; const P = new Map(); let was = null;
    cv.onpointerdown = e => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size > 1) { if (this.stroke) { this.undo(true); } this.stroke = false; return; } this.push(); this.stroke = true; this.last = ''; this.paint(e); try { cv.setPointerCapture(e.pointerId); } catch {} };
    cv.onpointermove = e => { const q = P.get(e.pointerId); if (!q) { this.at(e); return; } const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; if (P.size > 1) { G.cursor.x -= dx * .016; G.cursor.z -= dy * .02; this.clamp(); } else if (this.stroke) this.paint(e); };
    cv.onpointerup = cv.onpointercancel = e => { P.delete(e.pointerId); if (this.stroke && !P.size) { this.stroke = false; this.save(); } };
  }
  close() { this.save(); this.root.hidden = true; this.mark.removeFromParent(); [this.cv.onpointerdown, this.cv.onpointermove, this.cv.onpointerup, this.cv.onpointercancel] = this.keep; G.mode = 'play'; for (const h of G.heroes) { if (surf(h.x, h.z) < 0) { h.x = G.start.x; h.z = G.start.z; } h.y = Math.max(h.y, surf(h.x, h.z)); h.safe = null; } this.done(); }
  save() { this.p.touched = 1; S.put('isle-' + this.p.id, this.p); }
  push() { this.hist.push(JSON.stringify([this.p.land, this.p.stuff, this.p.cast])); if (this.hist.length > 40) this.hist.shift(); }
  undo(quiet) { const h = this.hist.pop(); if (!h) return; [this.p.land, this.p.stuff, this.p.cast] = JSON.parse(h); this.dirty = true; if (!quiet) { this.ui.play('erase'); this.save(); } }
  pan(x, z) { this.vx = x; this.vz = z; }
  clamp() { G.cursor.x = Math.max(0, Math.min(G.gw, G.cursor.x)); G.cursor.z = Math.max(0, Math.min(G.gh, G.cursor.z)); }
  at(e) { const c = this.cv; this.ray.setFromCamera(new T.Vector2(e.clientX / c.clientWidth * 2 - 1, 1 - e.clientY / c.clientHeight * 2), cam); let r = null; for (const h of [1.3, .4, 0]) { const q = this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -h), new T.Vector3()); if (!q) continue; r = [Math.round(q.x), Math.round(q.z)]; if (Math.abs(G.ground.h(...r) - h) < .3) break; } if (r) { this.mark.visible = true; this.mark.position.set(r[0], Math.max(0, G.ground.h(...r)) + .06, r[1]); } return r; }
  paint(e) {
    const r = this.at(e); if (!r) return; const [x, y] = r, key = x + ',' + y; if (key === this.last) return; this.last = key; const p = this.p; if (x < 1 || y < 1 || x >= p.land[0].length - 1 || y >= p.land.length - 1) return; const cur = p.land[y][x], st = p.stuff[y][x], b = this.brush, put = (g, c) => { g[y] = g[y].slice(0, x) + c + g[y].slice(x + 1); };
    const keep = G.spots.some(s => (s.start || s.rocket) && Math.abs(s.x - x) <= 1 && Math.abs(s.z - y) <= 1);
    if (b.land) { if (keep && (b.land === '.' || b.land === '#')) return this.ui.play('clonk'); put(p.land, b.land); if ((b.land === '.' || b.land === '#') && !p.spots[st]) put(p.stuff, ' '); }
    else if (b.up) { if (LAND[cur.toLowerCase()] && !keep) put(p.land, cur === cur.toLowerCase() ? cur.toUpperCase() : cur.toLowerCase()); else return; }
    else if (b.rub) { if (keep || p.spots[st]) return; if (st === ' ') return; put(p.stuff, ' '); }
    else if (b.put) { if (keep || cur === '.' || cur === '#') return this.ui.play('clonk'); let c = b.put; if (b.cast) { c = Object.keys(p.cast).find(k => p.cast[k] === b.put); if (!c) { c = CAST.find(k => !p.cast[k]); if (!c) return; p.cast[c] = b.put; } } put(p.stuff, c); }
    this.dirty = true; this.ui.play(b.rub ? 'erase' : 'place');
  }
  step(dt) { G.cursor.x += (this.vx + (this.sx || 0)) * dt * 9; G.cursor.z += (this.vz + (this.sy || 0)) * dt * 9; this.clamp(); if (this.dirty) { this.dirty = false; G.ground.rebuild(); reloadStuff(); } this.mark.material.opacity = .4 + Math.sin(performance.now() / 160) * .15; }
  draw() {
    const { icon, play } = this.ui, same = b => JSON.stringify(b) === JSON.stringify(this.brush), btn = (b, inner, lab, sw) => { const q = el('button', { onclick: () => { this.brush = b; play('tap'); this.draw(); } }, ...(inner ? [inner] : [])); if (sw) { q.className = 'sw'; q.style.background = sw; } q.setAttribute('aria-label', lab); q.setAttribute('aria-pressed', same(b)); return q; }, im = id => el('img', { src: icon(id), alt: '' });
    const strips = { land: () => [...Object.entries(LAND).filter(([, l]) => !l.inside).map(([k, l]) => btn({ land: k }, null, l.name, l.top[0])), btn({ land: '.' }, null, 'sea', '#19b5bd'), btn({ land: '#' }, im('rock'), 'cliff'), btn({ up: 1 }, svg('lift'), 'raise or lower'), btn({ land: '/' }, svg('ramp'), 'ramp')], things: () => Object.entries(THINGS).filter(([, t]) => t.build).map(([k, t]) => btn({ put: t.key }, im(t.model), k)),
      creatures: () => { const add = el('button', { onclick: () => { this.root.hidden = true; this.ui.make(m => { G.mode = 'build'; this.root.hidden = false; if (m?.kind === 'creature') this.brush = { put: m.id, cast: 1 }; this.tab = 'creatures'; this.dirty = true; this.draw(); }); } }, svg('add')); add.style.background = '#d8451f'; add.style.color = '#fff'; add.setAttribute('aria-label', 'Make a new one'); return [add, ...S.list('make').filter(m => m.kind === 'creature').map(m => btn({ put: m.id, cast: 1 }, im(m.id), m.id)), ...Object.entries(CREATURES).filter(([k]) => S.world().bonked[k]).map(([k, c]) => btn({ put: c.key }, im(c.model), k))]; } };
    const tab = (id, pic, lab) => { const b = el('button', { className: 'tool', onclick: () => { this.tab = id; play('tap'); this.draw(); } }, im(pic), lab); b.setAttribute('aria-pressed', this.tab === id); return b; }, rub = btn({ rub: 1 }, svg('cut'), 'rub out'); rub.className = 'tool'; rub.append('Rub out');
    const old = this.root.querySelector('.strip')?.scrollLeft || 0, was = this.shown; const strip = el('div', { className: 'strip' }, ...strips[this.tab]()); const pad = el('div', { className: 'stick' }, el('i')); pad.style.cssText = 'position:absolute;margin:0;left:18px;bottom:190px;pointer-events:auto;touch-action:none'; const mv = e => { if (!e.buttons && e.pointerType === 'mouse') return; const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); this.sx = x / l; this.sy = y / l; pad.firstChild.style.transform = `translate(${this.sx * 36}px,${this.sy * 36}px)`; }; pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); mv(e); }; pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) mv(e); }; pad.onpointerup = pad.onpointercancel = () => { this.sx = this.sy = 0; pad.firstChild.style.transform = ''; };
    this.root.replaceChildren(el('div', { className: 'bar top' }, el('div', { className: 'grp' }, el('button', { className: 'tool', onclick: () => this.undo() }, 'Undo')), el('button', { id: 'fin', textContent: 'Play it!', onclick: () => { play('tada'); this.close(); } })), pad, el('div', { className: 'dock' }, strip, el('div', { className: 'row' }, tab('land', 'shroom', 'Land'), tab('things', 'tree', 'Things'), tab('creatures', 'trike', 'Creatures'), rub))); if (was === this.tab) strip.scrollLeft = old; this.shown = this.tab;
  }
}
// For grown-ups: write an island out in exactly the format of the files in world/places.
export function exportPlace(p) {
  const q = r => "    '" + r.replace(/'/g, "\\'") + "',", used = new Set(p.stuff.join('')), cast = Object.fromEntries(Object.entries(p.cast).filter(([k]) => used.has(k)));
  return `export default {\n  id: '${p.id}', name: 'New Island', sky: '${p.sky}', sea: ${JSON.stringify(p.sea)},\n  land: [\n${p.land.map(q).join('\n')}\n  ],\n  stuff: [\n${p.stuff.map(q).join('\n')}\n  ],\n  spots: { '@': { start: true }, 'R': { rocket: true } },\n  cast: ${JSON.stringify(cast)},\n};\n`;
}
