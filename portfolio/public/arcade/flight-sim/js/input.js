// Fingers, keys, game controllers and tilt, all boiled down to one small object.
import { clamp } from './util.js';
export const inp = { x: 0, y: 0, fire: false, boost: false, go: true, how: 'keys' };
export const opts = { flip: false, tilt: false };
const keys = new Map(), press = {}; let stick = null, tilt = null, zero = null, els, onTrick, onLand, onMenu; const hold = { fire: new Set(), boost: new Set() };
export function setup(o) {
  els = o; onTrick = o.trick; onLand = o.land; onMenu = o.menu;
  // Keys go by the letter printed on them, then by position. keys: physical key -> what it means, oldest first, so the newest wins.
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && !e.target.readOnly || e.metaKey || e.ctrlKey) return; const k = /^[a-z]$/i.test(e.key) ? 'Key' + e.key.toUpperCase() : e.code; if (/Arrow|Space/.test(k)) e.preventDefault(); if (keys.has(e.code)) return; keys.set(e.code, k); if (e.repeat) return; inp.how = 'keys'; document.body.classList.remove('touch'); if (['KeyE', 'KeyX', 'Enter'].includes(k)) onTrick(); if (k === 'KeyL') onLand(); if (k === 'Escape' || k === 'KeyP') onMenu(); });
  addEventListener('keyup', e => e.key === 'Meta' ? keys.clear() : keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); drop(); }); // a Mac never reports letters lifted while Command is down
  const pad = o.pad; pad.addEventListener('pointerdown', e => { if (stick) return; stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; pad.setPointerCapture(e.pointerId); if (e.pointerType !== 'mouse') { inp.how = 'touch'; document.body.classList.add('touch'); } show(e); });
  pad.addEventListener('pointermove', e => { if (stick && e.pointerId === stick.id) show(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (stick && e.pointerId === stick.id) { stick = null; o.knob.style.opacity = 0; } });
  const btn = (el, k) => { el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); hold[k].add(e.pointerId); el.classList.add('down'); if (e.pointerType !== 'mouse') document.body.classList.add('touch'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, e => { hold[k].delete(e.pointerId); if (!hold[k].size) el.classList.remove('down'); }); };
  btn(o.fire, 'fire'); btn(o.boost, 'boost'); o.trickBtn.addEventListener('pointerdown', e => { e.preventDefault(); onTrick(); });
  for (const n of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
}
function drop() { stick = null; hold.fire.clear(); hold.boost.clear(); els?.fire.classList.remove('down'); els?.boost.classList.remove('down'); if (els) els.knob.style.opacity = 0; }
export { drop as release };
const R = 62;
function show(e) {
  let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy);
  if (d > R) { stick.x += dx * (1 - R / d); stick.y += dy * (1 - R / d); dx *= R / d; dy *= R / d; } // the stick follows a wandering thumb
  stick.vx = dx / R; stick.vy = -dy / R; const k = els.knob; k.style.opacity = 1; k.style.transform = `translate(${stick.x}px,${stick.y}px)`; k.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
}
const curve = v => { const a = Math.abs(v); return a < .08 ? 0 : Math.sign(v) * Math.pow((a - .08) / .92, 1.35); };
// Tilting: hold the iPad how you like, that becomes "level". Needs a page opened directly in Safari.
export async function useTilt() {
  try { if (typeof DeviceOrientationEvent === 'undefined') return false; if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') return false; } catch { return false; }
  return new Promise(res => { let ok = false; const f = e => { if (e.beta === null) return; tilt = e; if (!ok) { ok = true; zero = null; opts.tilt = true; res(true); } }; addEventListener('deviceorientation', f); setTimeout(() => { if (!ok) { removeEventListener('deviceorientation', f); res(false); } }, 1200); });
}
export const levelTilt = () => zero = null;
function tiltXY() {
  const rad = Math.PI / 180, b = tilt.beta * rad, g = tilt.gamma * rad; // gravity in device axes, then turned to match the screen
  const gx = Math.sin(g) * Math.cos(b), gy = -Math.sin(b), gz = -Math.cos(b) * Math.cos(g), a = ((screen.orientation?.angle ?? window.orientation) || 0) * rad;
  const X = gx * Math.cos(a) - gy * Math.sin(a), Y = gx * Math.sin(a) + gy * Math.cos(a);
  const roll = Math.atan2(X, Math.hypot(Y, gz)), lean = Math.atan2(-Y, -gz); if (zero === null) zero = lean;
  let dl = lean - zero; if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI; return [clamp(roll / .5, -1, 1), clamp(dl / .42, -1, 1)];
}
export function poll() {
  const k = (...a) => [...keys.values()].some(c => a.includes(c)) ? 1 : 0, way = (plus, minus) => { let v = 0; for (const c of keys.values()) if (plus.includes(c)) v = 1; else if (minus.includes(c)) v = -1; return v; }; let x = way(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), y = way(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']), f = k('Space'), b = k('ShiftLeft', 'ShiftRight', 'KeyZ');
  if (stick && stick.vx !== undefined) { x = curve(stick.vx); y = curve(stick.vy); } else if (opts.tilt && tilt && !x && !y) { [x, y] = tiltXY(); x = curve(x); y = curve(y); }
  let gp = null; try { gp = [...navigator.getGamepads()].find(g => g); } catch { /* not allowed here */ }
  if (gp) { const ax = gp.axes, B = i => gp.buttons[i]?.pressed; if (Math.hypot(ax[0], ax[1]) > .15) { x = curve(ax[0]); y = curve(-ax[1]); } f ||= B(0) || B(7); b ||= B(2) || B(6); for (const [i, fn] of [[1, onTrick], [3, onLand], [9, onMenu]]) { if (B(i) && !press[i]) fn(); press[i] = B(i); } }
  inp.x = clamp(x, -1, 1); inp.y = clamp(opts.flip ? -y : y, -1, 1); inp.fire = !!f || hold.fire.size > 0; inp.boost = !!b || hold.boost.size > 0; return inp;
}
