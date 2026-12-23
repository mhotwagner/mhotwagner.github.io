// One saved world, kept as small records so two devices can play in the same world and join up.
// Records: world (shared progress), hero-<id>, make-<id> (things the boys made), isle-<id> (islands they built).
const KEY = 'rustosaurs-1'; let docs = {}, db = null, dirty = new Set(), listeners = [], busy = false;
export const fresh = () => ({ t: 0, e: 0, bonked: {}, freed: {}, built: {}, paid: {}, opened: {}, broke: {}, parts: {}, bonkers: { stick: 1 }, hats: {}, hearts: 0, fixed: 0, visited: {}, days: {}, told: {}, items: {}, map: {}, own: {}, pick: {} });
try { docs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
export let blocked = false;
docs.world = { ...fresh(), ...docs.world };
export const get = id => docs[id];
export const list = kind => Object.values(docs).filter(d => d.k === kind && !d.gone).sort((a, b) => a.born - b.born);
export const world = () => docs.world;
export const onChange = f => listeners.push(f);
let timer;
export function put(id, d) { d.t = Date.now(); d.e = docs.world.e; docs[id] = d; dirty.add(id); clearTimeout(timer); timer = setTimeout(flush, 250); return d; }
export const touch = () => put('world', docs.world);
export const keep = id => { dirty.add(id); clearTimeout(timer); timer = setTimeout(flush, 250); };
export function flush() { clearTimeout(timer); try { localStorage.setItem(KEY, JSON.stringify(docs)); blocked = false; } catch { blocked = true; } }
// Shared progress only ever grows, so joining two copies means keeping the bigger number everywhere.
export function merge(a, b) { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === 'object' ? merge(a[k] || {}, v) : typeof v === 'number' ? Math.max(a[k] || 0, v) : v; return o; }
export function take(id, d) {
  if (!d || typeof d !== 'object') return false; const w = docs.world, e = d.e || 0; if (e < w.e) return false;
  if (id === 'world') { if (e > w.e) { docs = { world: { ...fresh(), ...d } }; return true; } const m = merge(w, d), ch = JSON.stringify({ ...m, t: 0 }) !== JSON.stringify({ ...w, t: 0 }); docs.world = m; return ch; }
  if (docs[id] && (docs[id].t || 0) >= (d.t || 0) && d.k !== 'home') return false; if (d.k === 'home' && docs[id]) { const m = mixHome(docs[id], d), ch = JSON.stringify(m) !== JSON.stringify(docs[id]); docs[id] = m; return ch; } docs[id] = d; return true;
}
// Two copies of one house: the newer furniture wins, and every present either copy holds is kept until it has been opened.
export function mixHome(a, b) { const n = (b.t || 0) > (a.t || 0) ? b : a, opened = { ...a.opened, ...b.opened }, gifts = {}; for (const g of [...(a.gifts || []), ...(b.gifts || [])]) if (!opened[g.id]) gifts[g.id] = g; return { ...n, opened, gifts: Object.values(gifts) }; }
export function startOver() { const e = docs.world.e + 1; docs = { world: { ...fresh(), e } }; put('world', docs.world); flush(); push(); }
// ---- the same world on every device this account opens the page on (only where the page is given a database)
const okId = /^(world|hero-[a-z]+|make-[a-z0-9]+|isle-[a-z0-9]+|home-[a-z]+)$/;
async function push() { if (!db || busy) return; busy = true; try { for (const id of [...dirty]) { dirty.delete(id); if (docs[id]) try { await db.doc('save/' + id).set({ v: JSON.stringify(docs[id]) }); } catch (e) { dirty.add(id); throw e; } } } catch {} busy = false; }
export async function connect() {
  try { db = await self.claude?.use?.('db'); if (!db) return false; } catch { return false; }
  let first = true;
  db.collection('save').onSnapshot(s => {
    const changed = []; for (const d of s.docs) { if (!okId.test(d.id)) continue; let v; try { v = JSON.parse(d.data().v); } catch { continue; } if (d.id !== 'world') { if (take(d.id, v)) changed.push(d.id); } else { if (take('world', v)) changed.unshift('world'); } }
    if (first && !s.metadata?.fromCache) { first = false; const there = new Set(s.docs.map(d => d.id)); for (const id in docs) if (docs[id].t && !there.has(id)) dirty.add(id); if (docs.world.t) dirty.add('world'); setInterval(push, 4000); }
    if (changed.length) { flush(); listeners.forEach(f => f(changed)); }
  }, () => {});
  return true;
}
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); push(); } });

// ---- for grown-ups: the whole world as text, and creations that ship with the game
export const dump = () => JSON.stringify({ rustosaurs: 1, docs });
export function restore(text) { const d = JSON.parse(text); if (d.rustosaurs !== 1 || !d.docs?.world) throw new Error('not a world code'); const e = docs.world.e + 1, out = {}; for (const [k, v] of Object.entries(d.docs)) if (okId.test(k) && v && typeof v === 'object') out[k] = { ...v, e, t: Date.now() }; out.world = { ...fresh(), ...out.world }; docs = out; for (const k in docs) dirty.add(k); flush(); push(); }
// two worlds become one, and nobody loses anything
export function join(text) { const d = JSON.parse(text); if (d.rustosaurs !== 1 || !d.docs?.world) throw new Error('not a world code'); const e = docs.world.e; for (const [k, v] of Object.entries(d.docs)) if (okId.test(k) && v && typeof v === 'object') { take(k, { ...v, e }); dirty.add(k); } flush(); push(); }
export const seed = (id, d) => { if (!docs[id]) docs[id] = { ...d, t: 1, e: 0 }; };
