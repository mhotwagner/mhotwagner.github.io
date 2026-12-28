// The Five Towers in Red Canyon: five very different climbs, five beacons, and one big surprise.
import { T, inked, MAT } from './ink.js'; import { G, tell } from './state.js'; import { D, setFlag, touch } from './save.js'; import { AT, box, drum, height } from './land.js'; import { SHAPE, finger, palm } from './props.js';
import { deck, single, sized, smashable, stairs, use } from './world.js'; import { addFoe } from './foes.js'; import { burst, puff, word, spark } from './fx.js'; import { play } from './sound.js'; import { letGo, pickUp } from './hero.js'; import { ease, lerp, rnd, TAU } from './util.js';

const C = AT.hand, Y = 11, R = 4.6; export const TOP = Y + 5;
export const TOWERS = [{ n: 'Thumb', x: 24, z: 7, h: 17 }, { n: 'One', x: 15.5, z: -17, h: 24 }, { n: 'Two', x: 3, z: -23.5, h: 31 }, { n: 'Three', x: -10.5, z: -21.5, h: 27 }, { n: 'Four', x: -21.5, z: -12.5, h: 19 }].map((t, i) => ({ ...t, i, X: C.x + t.x, Z: C.z + t.z, top: Y + t.h }));
export const lit = () => TOWERS.filter(t => D().flags['lit' + t.i]).length;
let H;
export function buildHand() {
  H = G.hand = { fingers: [], fires: [], wave: 0 }; H.palm = single(palm(false), C.x, Y, C.z); drum(C.x, Y - 1, C.z, 21.8, 6); stairs(C.x - 2, C.z + 31.4, Y, TOP, Math.PI, 9, 'step', 1);
  for (const t of TOWERS) { const g = new T.Group(); g.position.set(t.X, Y, t.Z); const m = inked(finger(t.h, R, false)); g.add(m); G.scene.add(g); t.g = g; t.m = m; drum(t.X, Y - 1, t.Z, R, t.h + 1); single('beacon', 0, t.h, 0, 0, 1, g); drum(t.X, t.top, t.Z, .7, 1.5); const f = single('beaconfire', 0, t.h, 0, 0, 1, g, { cast: false, line: null }); f.visible = false; H.fires.push(f); use({ x: t.X, y: t.top, z: t.Z, r: 3.4, icon: 'fire', label: () => D().flags['lit' + t.i] ? null : t.i === 0 && !G.hero.carry?.spark ? 'Needs a spark' : 'Light it!', fn: () => light(t) }); }
  const steps = (t, a0, da, y0, dy, n, w = 2.6) => { for (let i = 0; i < n; i++) { const a = a0 + i * da, r = R + 1.15; deck(t.X + Math.cos(a) * r, y0 + i * dy, t.Z + Math.sin(a) * r, w, .5, 2.5, -a, i % 2 ? 'plank' : 'step'); } };
  // Thumb: an easy winding stair, but you must carry a spark up past the pillow throwers
  steps(TOWERS[0], 2.6, .5, TOP + .35, 1, 12, 3); H.spark = { x: C.x - 4, y: TOP, z: C.z + 10, spark: true, lift: .3, g: single('ball', C.x - 4, TOP + .7, C.z + 10, 0, .8) }; H.spark.home = { x: H.spark.x, y: TOP, z: H.spark.z }; G.carry.push(H.spark);
  // One: bounce, bounce, bounce
  const t1 = TOWERS[1]; const pad = (x, y, z, v) => { const p = { x, y, z, v, g: single('bouncer', x, y, z) }; G.pads.push(p); return p; }; pad(C.x + 7, TOP, C.z - 9, 22); deck(t1.X - 5.6, 23, t1.Z + 1, 4.6, .6, 4.6, 0, 'slab'); pad(t1.X - 6, 23.6, t1.Z + 1.4, 22); deck(t1.X - 1, 30, t1.Z + 5.8, 4.6, .6, 4.4, 0, 'slab'); pad(t1.X - 1, 30.6, t1.Z + 6.2, 19);
  // Two: a fan that blows you up, once you move the sleeper off it
  const t2 = TOWERS[2], fx = t2.X + .5, fz = t2.Z + 9; H.fanBase = single('fan', fx, TOP, fz); H.fan = single('blades', fx, TOP + .75, fz); H.draft = { x: fx, z: fz, r: 2.7, y0: TOP, y1: t2.top + 4, v: 11, on: !!D().flags.fan }; G.drafts.push(H.draft); if (!D().flags.fan) { H.sitter = addFoe('snorer', fx, fz, { y: TOP + .8, hx: fx, hz: fz, once: true, stays: true, tag: 'fan' }); }
  // Three: a running jump from the top of Two. Little ledges catch you if you miss.
  const t3 = TOWERS[3]; steps(t3, .2, .55, t3.top - 6.4, 1.5, 5, 3); deck((t2.X + t3.X) / 2, t2.top - 1.3, (t2.Z + t3.Z) / 2, 2.4, .4, 2.4, .2, 'plank');
  // Four: the first step is as high as a tall house...
  steps(TOWERS[4], 2.5, .62, Y + 7.2, 1.42, 8, 3); smashable('crate', C.x - 14, C.z + 6, { y: TOP }); smashable('barrel', C.x - 12, C.z + 9, { y: TOP }); smashable('tv', C.x + 10, C.z + 8, { y: TOP }); smashable('crate', C.x + 14, C.z - 2, { y: TOP });
  for (const [k, x, z, y] of [['dozer', 4, 8, TOP], ['dozer', -10, 0, TOP], ['lobber', 14, 4, TOP], ['husher', -4, -6, TOP], ['lobber', 26, 7, Y + 17]]) addFoe(k, C.x + x, C.z + z, { y });
  // the way in is blocked
  const g = AT.gate; for (const [x, z] of [[0, 0], [-1.5, 4.4], [1.5, -4.4], [-3, 8.4], [3, -8.4]]) smashable('boulder', g.x + x, g.z + z); if (D().flags.hand) awaken(true); D().flags.lit0 && (H.spark.used = true); show();
}
function show() { TOWERS.forEach((t, i) => { H.fires[i].visible = !!D().flags['lit' + i]; }); H.spark.g.visible = !H.spark.used; }
function light(t) { if (D().flags['lit' + t.i]) return; if (t.i === 0) { const c = G.hero.carry; if (!c?.spark) { G.ui.toast('This one needs a spark. Look on the big round rock.'); play('no'); return; } letGo(G.hero); c.used = true; c.x = 0; c.z = -900; } setFlag('lit' + t.i); show(); play('beacon'); burst(t.X, t.top + 2.4, t.Z, 16, ['#fff39a', '#ffd93b', '#7ffcff'], { up: 9 }); word('FWOOSH!', t.X, t.top + 4.4, t.Z, { col: '#ff9a2e', size: 3 }); tell('lit', lit()); }
export function awaken(now) { for (const t of TOWERS) { t.m.geometry = finger(t.h, R, true); t.m.ink.geometry = t.m.geometry; if (!now) for (let i = 0; i < 4; i++) { burst(t.X, Y + t.h * (i + .5) / 4, t.Z, 9, ['#e0683f', '#ec7a48', '#a6d948'], { s: .7, sp: 9, spread: R }); puff(t.X, Y + t.h * i / 4, t.Z, 4, { s: 1.4, sp: 7, life: 1.4 }); } } H.palm.geometry = palm(true); H.palm.ink.geometry = H.palm.geometry; H.awake = true; }
export const wiggle = t => { H.wave = t; };
export function stepHand(dt) {
  if (!H) return; const h = G.hero; H.fan.rotation.y += dt * (H.draft.on ? 16 : 0); if (H.draft.on && Math.hypot(h.x - H.draft.x, h.z - H.draft.z) < 20) play('fan', 0, .35); for (const p of G.pads) { p.sq = lerp(p.sq || 0, 0, ease(8, dt)); p.g.scale.y = 1 + Math.sin((p.sq || 0) * 20) * (p.sq || 0); }
  for (const f of H.fires) if (f.visible) { f.scale.setScalar(1 + Math.sin(G.t * 9 + f.position.y) * .08); f.rotation.y += dt * 2; } const s = H.spark; if (!s.used) { if (!s.held && s.lost && G.t - s.lost > 12) { Object.assign(s, s.home); s.lost = 0; } s.g.position.set(s.x, s.y + .7 + Math.sin(G.t * 3) * .06, s.z); s.g.rotation.y += dt; if (!s.held && Math.random() < dt * 8) spark(s.x, s.y + .8, s.z, 1, ['#8dffef'], { up: 2 }); }
  if (H.wave > 0) { H.wave -= dt; const k = Math.min(1, H.wave) * Math.min(1, 7 - Math.min(7, H.wave) + .0); TOWERS.forEach((t, i) => { const a = Math.sin(G.t * 2.1 + i * .75) * .2 * k + .12 * k, d = Math.atan2(t.x, t.z); t.g.rotation.set(-Math.cos(d) * a, 0, Math.sin(d) * a); }); } else if (H.wave !== null) { H.wave = null; TOWERS.forEach(t => t.g.rotation.set(0, 0, 0)); }
}
export const openFan = () => { H.draft.on = true; setFlag('fan'); };
