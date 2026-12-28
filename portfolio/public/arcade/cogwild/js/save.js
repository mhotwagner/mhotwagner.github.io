// Three saves on this device, one for each robot.
import { starters } from './parts.js'; import { startLook } from './bot.js';
const KEY = 'cogwild-1-'; let at = null, doc = null, timer;
export const blank = () => ({ v: 1, name: '', look: startLook(), own: starters(), arms: ['clamps', 'boxer'], scrap: 0, gears: {}, flags: {}, quests: {}, track: null, woken: 0, house: null, mods: {}, pos: null, met: {}, time: 0, broke: {} });
export function peek(i) { try { const d = JSON.parse(localStorage.getItem(KEY + i)); return d?.v ? { ...blank(), ...d } : null; } catch { return null; } }
export function open(i) { at = i; doc = peek(i) || blank(); return doc; }
export const D = () => doc; export const slot = () => at;
export const touch = () => { clearTimeout(timer); timer = setTimeout(flush, 400); };
export let blocked = false;
export function flush() { clearTimeout(timer); if (doc && at !== null) try { localStorage.setItem(KEY + at, JSON.stringify(doc)); blocked = false; } catch { blocked = true; } }
export function wipe(i) { try { localStorage.removeItem(KEY + i); } catch { /* nothing saved */ } if (at === i) { doc = null; at = null; } }
export const flag = k => doc?.flags[k]; export const setFlag = (k, v = 1) => { doc.flags[k] = v; touch(); };
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
