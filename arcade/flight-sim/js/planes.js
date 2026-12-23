// Every plane part: how it looks, what it does, how you get it. Add a part by adding one entry here.
import * as T from 'three';
import { Kit, G, loft, slab, toy, metal, glow, plain, V, TAU } from './util.js';

export const SLOTS = [['body', 'Body'], ['nose', 'Nose'], ['wings', 'Wings'], ['engine', 'Engine'], ['zap', 'Zapper'], ['paint', 'Paint'], ['trail', 'Trail']];
// price: bolts. gift: comes from a mission. Nothing set: you start with it.
export const PARTS = {
  body: {
    bug:    { name: 'Tin Bug', say: 'Tough and friendly', tough: 5 },
    brick:  { name: 'Block Buster', say: 'Snapped together. Super tough', tough: 8, price: 60 },
    dino:   { name: 'Spikeback', say: 'Rawr. Turns a bit quicker', tough: 6, turn: .12, price: 140 },
    saucer: { name: 'Saucer', say: 'Borrowed from some new friends', tough: 7, turn: .15, speed: 6, gift: 'moon' },
  },
  nose: {
    round: { name: 'Button', say: 'Boop' },
    shark: { name: 'Shark', say: 'Bites bots you bump into', ram: 3, gift: 'bots' },
    drill: { name: 'Drill', say: 'Bump bots to bits', ram: 5, price: 90 },
    rex:   { name: 'Chomper', say: 'Eats bots whole', ram: 8, price: 220 },
  },
  wings: {
    plank:  { name: 'Planks', say: 'Good all round', turn: 0 },
    double: { name: 'Double Decker', say: 'Turns on a dime', turn: .32, speed: -4, gift: 'rings' },
    dart:   { name: 'Darts', say: 'Built for speed', turn: -.05, speed: 14, gift: 'canyon' },
    flap:   { name: 'Flappers', say: 'They really flap', turn: .22, speed: 4, gift: 'eggs' },
  },
  engine: {
    prop:   { name: 'Propeller', say: 'Putt putt putt', speed: 0, boost: 0 },
    jets:   { name: 'Twin Jets', say: 'Whoosh', speed: 8, boost: 28, gift: 'cork' },
    rocket: { name: 'Moon Rocket', say: 'Can reach space', speed: 10, boost: 55, space: true, gift: 'boss' },
  },
  zap: {
    splat:   { name: 'Splat Gun', say: 'Paint everything' },
    triple:  { name: 'Triple Splat', say: 'Three times the mess', gift: 'pop' },
    hotdog:  { name: 'Hot Dogs', say: 'They follow the bots', price: 120 },
    bubble:  { name: 'Bubbles', say: 'Slow, huge, floaty', price: 180 },
  },
  paint: {
    red: { name: 'Red', c: ['#ef3e36', '#fff3dc'] }, blue: { name: 'Blue', c: ['#1d74e8', '#ffd23c'] }, green: { name: 'Green', c: ['#35b04a', '#f4ffd8'] }, sun: { name: 'Yellow', c: ['#ffc21a', '#e8442e'] },
    pink: { name: 'Pink', c: ['#ff5fa2', '#ffffff'], price: 15 }, purple: { name: 'Purple', c: ['#7a45e0', '#8df0d0'], price: 15 }, teal: { name: 'Teal', c: ['#0fb0a6', '#ff8a3c'], price: 15 },
    black: { name: 'Midnight', c: ['#2a2d3e', '#ff4f3a'], price: 30 }, white: { name: 'Rocket White', c: ['#f6f7fb', '#f0532d'], price: 30 }, gold: { name: 'Gold', c: ['#f2b21c', '#7a3d00'], price: 250, metal: true },
  },
  trail: {
    white: { name: 'Cloud', c: ['#ffffff'] }, rainbow: { name: 'Rainbow', c: ['#ff4b4b', '#ff9d2e', '#ffe23c', '#4bd964', '#37a5ff', '#a45bff'], price: 50 },
    fire: { name: 'Fire', c: ['#fff29a', '#ffb02e', '#ff5a1f', '#c62c12'], price: 70 }, slime: { name: 'Slime', c: ['#b7ff3c', '#5fd31f'], price: 40 },
  },
};
export const STARTER = { body: 'bug', nose: 'round', wings: 'plank', engine: 'prop', zap: 'splat', paint: 'red', trail: 'white' };
export function statsOf(b) {
  const p = SLOTS.map(([s]) => PARTS[s][b[s]] || {}), sum = k => p.reduce((a, x) => a + (x[k] || 0), 0), cruise = 60 + sum('speed');
  return { cruise, boost: cruise + 58 + sum('boost'), turn: 1.12 + sum('turn'), tough: sum('tough') || 5, ram: sum('ram'), space: p.some(x => x.space) };
}

const dark = '#2b2f3a', steel = '#c3cad6', cream = '#fff3dc', skin = '#f3b98b';
const glass = new T.MeshStandardMaterial({ color: '#bfeaff', roughness: .05, metalness: .1, transparent: true, opacity: .38, envMapIntensity: 1.6 });
const golden = new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .85, envMapIntensity: 1.5 });

function pilot() {
  const k = new Kit();
  k.add(G.ball, '#8a5a34', { s: [.56, .56, .56], p: [0, .1, 0] }).add(G.ball, skin, { s: [.46, .42, .46], p: [0, 0, -.18] });
  for (const x of [-.2, .2]) k.add(G.cyl, dark, { s: [.19, .16, .19], p: [x, .12, -.56], r: [Math.PI / 2, 0, 0] }).add(G.cyl, '#9fe6ff', { s: [.14, .18, .14], p: [x, .12, -.57], r: [Math.PI / 2, 0, 0] });
  k.add(G.box, dark, { s: [1.02, .1, .7], p: [0, .12, -.15] }).add(G.ball, '#5b7fa8', { s: [.6, .45, .45], p: [0, -.55, 0] });
  const g = new T.Group(); g.add(k.mesh());
  const scarf = new T.Mesh(new T.PlaneGeometry(.34, 2.2, 1, 10).rotateX(-Math.PI / 2).translate(0, 0, 1.1), new T.MeshStandardMaterial({ color: '#ff3d2e', side: T.DoubleSide, roughness: .8 }));
  scarf.position.set(.1, -.28, .3); g.add(scarf); g.userData.scarf = scarf; return g;
}

const bodies = {
  bug(A, B) {
    const k = new Kit();
    k.add(loft([[-3.1, 1.15, 1.15], [-2.4, 1.38, 1.4], [-1, 1.5, 1.52], [.6, 1.38, 1.4, .05], [2.4, .95, 1, .2], [4, .5, .6, .4], [4.8, .25, .35, .5]], 22), (x, y, z) => y < -.42 + z * .1 ? B : Math.abs(z - 2.1) < .3 ? B : A);
    return { mesh: k, seat: [0, 1.35, -.35], glass: [1.05, 1.05, 1.35], nose: -3.05, noseR: 1.15, tail: [0, .75, 4.1], wing: [1.2, -.1, -.4] };
  },
  brick(A, B) {
    const k = new Kit(), b = new T.BoxGeometry(1, 1, 1);
    k.add(b, A, { s: [2.7, 1.5, 3], p: [0, -.35, -1.5] }).add(b, B, { s: [2.7, .75, 5.6], p: [0, -1.45, 0] }).add(b, A, { s: [2.1, 1.5, 2.4], p: [0, 0, 1.6] }).add(b, B, { s: [1.3, 1, 2], p: [0, .4, 3.8] });
    const st = (x, y, z, c) => k.add(G.cyl, c, { s: [.3, .28, .3], p: [x, y, z] });
    for (const z of [-2.6, -1.8]) for (const x of [-.9, 0, .9]) st(x, .5, z, A);
    for (const z of [.9, 1.7, 2.4]) for (const x of [-.6, .6]) st(x, .86, z, A);
    for (const z of [3.3, 4.2]) st(0, 1, z, B);
    return { mesh: k, seat: [0, 1.05, -.5], glass: [1, 1, 1.1], nose: -3, noseR: 1.05, tail: [0, .8, 4.2], wing: [1.3, -.4, -.4] };
  },
  dino(A, B) {
    const k = new Kit();
    k.add(loft([[-3.1, 1.1, 1.1], [-2.2, 1.35, 1.4], [-.4, 1.65, 1.6, -.05], [1.6, 1.25, 1.2, .1], [3.4, .7, .7, .35], [5.2, .3, .3, .75], [6.2, .1, .1, 1.1]], 20), (x, y, z) => y < -.4 + z * .13 ? B : (Math.sin(z * 2.6) > .72 ? shade(A, .78) : A));
    for (let i = 0; i < 6; i++) { const z = 1 + i * .85, s = 1 - Math.abs(i - 1.2) * .14; k.add(G.cone, B, { s: [.18, 1.15 * s, .5 * s], p: [0, 1.55 - i * .1 + .1 * s, z], r: [.25, 0, 0] }); }
    for (const x of [-1, 1]) k.add(G.ball, shade(A, .85), { s: [.42, .75, .6], p: [x * 1.05, -1.35, .9] }).add(G.ball, B, { s: [.4, .22, .55], p: [x * 1.05, -2, .65] });
    return { mesh: k, seat: [0, 1.42, -.5], glass: [1.05, 1.05, 1.3], nose: -3.05, noseR: 1.1, tail: [0, .8, 3.9], wing: [1.35, 0, -.4], legs: true };
  },
  saucer(A, B) {
    const k = new Kit(), pts = [[0, -1], [1.6, -.95], [2.6, -.45], [3.3, 0], [2.7, .4], [1.5, .8], [0, .95]].map(p => new T.Vector2(...p));
    k.add(new T.LatheGeometry(pts, 30), (x, y) => y > .02 ? A : B, { p: [0, 0, .3] });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.add(G.ball, i % 2 ? '#fff6a8' : '#8dffcf', { s: .26, p: [Math.cos(a) * 2.75, .36, .3 + Math.sin(a) * 2.75] }); }
    k.add(loft([[-3.2, .95, .7], [-1.5, 1.1, .8], [0, 1.1, .8]], 16), A).add(loft([[2, .7, .5], [4.4, .4, .4, .4]], 12), A);
    return { mesh: k, seat: [0, 1.2, 0], glass: [1.2, 1.15, 1.2], nose: -3.1, noseR: .85, tail: [0, .65, 3.9], wing: [2.4, 0, .3] };
  },
};
export function shade(c, k) { return '#' + new T.Color(c).multiplyScalar(k).getHexString(); }

const noses = {
  round(A, B, r) { return new Kit().add(G.ball, B, { s: [r, r, .75 * r], p: [0, 0, 0] }).add(G.ball, '#ff4433', { s: .34, p: [0, 0, -.8 * r] }); },
  shark(A, B, r) {
    const k = new Kit(); k.add(loft([[-2.5, .12, .12, .25], [-1.9, r * .5, r * .5, .16], [-.9, r * .9, r * .85, .05], [0, r, r]], 20), (x, y) => y < -.05 ? '#ffffff' : A);
    k.add(G.ball, '#a5122a', { s: [r * .72, r * .3, .9], p: [0, -.38, -1.02] });
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.2; for (const u of [1, -1]) k.add(G.cone6, '#ffffff', { s: [.14, .34, .14], p: [Math.sin(a) * r * .82, -.38 + u * .2, -.75 - Math.cos(a) * 1.02], r: [u > 0 ? Math.PI : 0, 0, 0] }); }
    for (const x of [-1, 1]) k.add(G.ball, '#ffffff', { s: .3, p: [x * r * .68, .42, -1] }).add(G.ball, '#101018', { s: .17, p: [x * r * .84, .46, -1.12] }).add(G.box, A, { s: [.5, .12, .4], p: [x * r * .72, .68, -1.02], r: [0, 0, x * -.5] });
    return k;
  },
  drill(A, B, r) {
    const k = new Kit(); k.add(G.cyl, B, { s: [r, .5, r], r: [Math.PI / 2, 0, 0], p: [0, 0, -.2] }); return k;
  },
  rex(A, B, r) {
    const g = '#4fae3c', d = '#3b8a2d', k = new Kit();
    k.add(loft([[-3, .55, .35, .35], [-2.4, .82, .55, .4], [-1.3, 1, .75, .5], [-.3, 1.15, 1, .35], [.5, 1, .9, .1]], 18, 2.5), (x, y) => y > .75 ? d : g);
    for (const x of [-1, 1]) {
      k.add(G.ball, g, { s: [.42, .42, .5], p: [x * .72, 1.12, -.95] }).add(G.ball, '#fff7c9', { s: .33, p: [x * .86, 1.18, -1.1] }).add(G.ball, '#101010', { s: [.13, .24, .16], p: [x * 1.04, 1.2, -1.28] }).add(G.ball, d, { s: .12, p: [x * .3, .72, -2.92] });
      for (let i = 0; i < 5; i++) k.add(G.cone6, '#fffdf2', { s: [.14, .42, .14], p: [x * (.62 + i * .06), -.02, -2.7 + i * .42], r: [Math.PI, 0, 0] });
    }
    return k;
  },
};
const jaw = () => { const k = new Kit(), g = '#4fae3c'; k.add(loft([[-2.7, .48, .22, -.1], [-1.6, .78, .32, -.1], [0, .85, .4, 0]], 16, 2.5), (x, y) => y > .02 ? '#c23a4a' : g); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) k.add(G.cone6, '#fffdf2', { s: [.12, .36, .12], p: [x * (.42 + i * .07), .22, -2.4 + i * .42] }); return k; };

const W = { // [outline of the right wing], thickness
  plank: [[0, -1.35], [4.6, -1.05], [5.5, -.5], [5.6, .35], [4.8, .9], [0, 1.15]],
  dart: [[0, -2.6], [1, -2], [4.9, 2], [5, 2.9], [2.4, 2.4], [0, 2.7]],
};
function wing(type, side, A, B, spread) {
  const k = new Kit(), g = new T.Group(), s = [side, 1, 1];
  if (type === 'plank') {
    k.add(slab(W.plank, .34, .12), A, { s }).add(slab([[3.1, -1.2], [4, -1.13], [4, 1.02], [3.1, 1.06]], .38, .12), B, { s });
    k.add(G.ball, side > 0 ? '#5dff8a' : '#ff4b4b', { s: .2, p: [side * 5.6, 0, -.1] });
  } else if (type === 'double') {
    for (const y of [-.75, 1.75]) k.add(slab([[0, -1.1], [4.5, -1.05], [5, -.6], [5, .5], [4.5, .95], [0, 1]], .24, .1), y < 0 ? A : B, { s, p: [0, y, 0] });
    for (const x of [1.6, 4.1]) k.add(G.cyl, '#8a5a34', { s: [.09, 2.5, .09], p: [side * x, .5, -.6] }).add(G.cyl, '#8a5a34', { s: [.09, 2.5, .09], p: [side * x, .5, .55] });
    for (const r of [.76, -.76]) k.add(G.cyl, steel, { s: [.03, 3.5, .03], p: [side * 2.85, .5, -.6], r: [0, 0, r] });
    if (side > 0) k.add(slab([[-1.5, -1.1], [.1, -1.1], [.1, 1], [-1.5, 1]].map(p => [p[0] * 1.1, p[1]]), .24, .1), B, { p: [-.05, 1.75, 0] });
    else k.add(slab([[-1.5, -1.1], [.1, -1.1], [.1, 1], [-1.5, 1]].map(p => [p[0] * 1.1, p[1]]), .24, .1), B, { p: [1.6, 1.75, 0] });
  } else if (type === 'dart') {
    k.add(slab(W.dart, .24, .1), A, { s }).add(slab([[1.9, -.7], [2.6, -.06], [4, 2.62], [2.6, 2.4]], .3, .1), B, { s });
    k.add(loft([[-1.2, .05, .05], [-.6, .2, .2], [1.4, .2, .2], [1.9, .1, .1]], 10), dark, { p: [side * 4.95, 0, 2] });
  } else { // flap: two bones and skin, hinged at the shoulder and the elbow
    const sk = shade(A, .92), inner = new Kit(), outer = new Kit();
    inner.add(slab([[0, -1], [2.9, -1.5], [2.9, 1.3], [1.6, .9], [0, 1.7]], .12, .05), sk, { s }).add(G.cyl, B, { s: [.22, 3.1, .22], p: [side * 1.45, .05, -1.25], r: [0, side * .17, Math.PI / 2] });
    outer.add(slab([[0, -1.5], [2.2, -.9], [4.3, 1.4], [2.6, .7], [1.5, 1.5], [0, 1.3]], .1, .05), sk, { s }).add(G.cyl, B, { s: [.17, 2.4, .17], p: [side * 1.1, .05, -1.2], r: [0, side * -.27, Math.PI / 2] }).add(G.cyl, B, { s: [.12, 3.1, .12], p: [side * 3.25, .05, .25], r: [0, side * -.83, Math.PI / 2] });
    for (const z of [-1.9, -1.6]) outer.add(G.cone6, cream, { s: [.12, .5, .12], p: [side * .1, 0, z], r: [-Math.PI / 2, 0, 0] });
    const o = new T.Group(); o.add(outer.mesh()); o.position.x = side * 2.85; g.add(inner.mesh(), o); g.userData.elbow = o; g.userData.flap = side; return g;
  }
  g.add(k.mesh(spread)); return g;
}

function engine(type, A, B) {
  const g = new T.Group(), k = new Kit(), jets = [];
  if (type === 'prop') {
    k.add(loft([[-.5, .7, .7], [.2, .62, .62], [.8, .3, .3]], 14), B);
    const b = new Kit(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.add(G.box, cream, { s: [.42, 2, .1], p: [-Math.sin(a) * 1.05, Math.cos(a) * 1.05, 0], r: [0, .4, a] }).add(G.box, '#ff4433', { s: [.43, .4, .12], p: [-Math.sin(a) * 1.9, Math.cos(a) * 1.9, 0], r: [0, .4, a] }); }
    b.add(G.ball, '#ffd23c', { s: .3 }); const p = b.mesh(); p.position.z = 1; g.add(p); g.userData.spin = p;
    const disc = new T.Mesh(new T.CircleGeometry(2.15, 24), new T.MeshBasicMaterial({ color: '#fff6df', transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false })); disc.position.z = 1; g.add(disc);
    jets.push([0, 0, 1.2]);
  } else if (type === 'jets') {
    for (const x of [-1, 1]) { k.add(loft([[-2.2, .62, .62], [-1.8, .78, .78], [.3, .72, .72], [1.1, .52, .52]], 16), (a, b, z) => z < -1.75 ? steel : A, { p: [x * 1.25, .1, -.9] }).add(G.cyl, dark, { s: [.55, .1, .55], p: [x * 1.25, .1, -3.12], r: [Math.PI / 2, 0, 0] }).add(G.cyl, dark, { s: [.47, .1, .47], p: [x * 1.25, .1, .24], r: [Math.PI / 2, 0, 0] }).add(G.box, B, { s: [.8, .2, 1.4], p: [x * .5, .1, -1] }); jets.push([x * 1.25, .1, .3]); }
  } else {
    k.add(loft([[-2.6, .3, .3], [-1.8, .85, .85], [.4, .95, .95], [1, .7, .7]], 18), (x, y, z) => Math.abs(z + .6) < .32 ? '#ff4433' : '#f4f6fb', { p: [0, .35, -.6] }).add(loft([[.3, .5, .5], [1.4, 1.05, 1.05]], 16), dark, { p: [0, .35, -.4] }).add(G.cyl, '#ff8a2e', { s: [.8, .1, .8], p: [0, .35, 1], r: [Math.PI / 2, 0, 0] });
    for (const x of [-1, 1]) { k.add(loft([[-2.4, .08, .08], [-1.6, .45, .45], [.6, .45, .45], [1.1, .55, .55]], 14), (a, b, z) => z < -1.5 ? '#ff4433' : '#f4f6fb', { p: [x * 1.5, -.1, -.3] }); jets.push([x * 1.5, -.1, .9]); }
    jets.push([0, .35, 1.1, 1.8]);
  }
  g.add(k.mesh());
  g.userData.flames = jets.map(([x, y, z, s = 1]) => { // flame: two nested cones
    const f = new T.Group(); f.add(new T.Mesh(fg, fl1), new T.Mesh(fg, fl2)); f.children[1].scale.set(.55, .55, .6); f.position.set(x, y, z); f.userData.s = s * (type === 'prop' ? .7 : 1); f.visible = false; g.add(f); return f;
  });
  return g;
}
const fg = new T.ConeGeometry(.55, 3.2, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 1.6);
const fl1 = new T.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .8, depthWrite: false, blending: T.AdditiveBlending }), fl2 = new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .95, depthWrite: false, blending: T.AdditiveBlending });

function zapper(type) {
  const k = new Kit();
  if (type === 'splat' || type === 'triple') for (const x of type === 'triple' ? [-.6, 0, .6] : [0]) k.add(G.cyl, dark, { s: [.2, 1.7, .2], p: [x, 0, -.6], r: [Math.PI / 2, 0, 0] }).add(G.cyl, '#ffd23c', { s: [.28, .3, .28], p: [x, 0, -1.45], r: [Math.PI / 2, 0, 0] }).add(G.ball, ['#35d0ff', '#ff5fa2', '#a8ff3c'][Math.round(x / .6) + 1], { s: .36, p: [x, .05, .3] });
  if (type === 'hotdog') for (const x of [-.55, .55]) k.add(loft([[-1, .28, .26], [-.9, .42, .36], [.9, .42, .36], [1, .28, .26]], 12), '#e9b064', { p: [x, 0, -.2] }).add(loft([[-1.35, .1, .1], [-1.2, .22, .22], [1.1, .22, .22], [1.25, .1, .1]], 10), '#d6452c', { p: [x, .24, -.2] }).add(G.box, '#ffd23c', { s: [.09, .08, 1.8], p: [x, .47, -.2] });
  if (type === 'bubble') k.add(G.cyl, '#ff5fa2', { s: [.28, 1.4, .28], p: [0, 0, 0], r: [Math.PI / 2, 0, 0] }).add(new T.TorusGeometry(.5, .13, 8, 18), '#8df0ff', { p: [0, 0, -1] }).add(G.ball, '#8df0ff', { s: .42, p: [0, .1, .6] });
  return k.mesh();
}

// Build a whole plane. Children keep their names so they can fly apart and snap back together.
export function buildPlane(b) {
  const g = new T.Group(), pc = PARTS.paint[b.paint] || PARTS.paint.red, [A, B] = pc.c, mat = pc.metal ? golden : toy;
  const bd = bodies[b.body](A, B), piece = (name, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); o.name = name; o.userData.home = o.position.clone(); g.add(o); return o; };
  piece('body', bd.mesh.mesh(mat));
  // tail feathers
  const t = new Kit(), [tx, ty, tz] = bd.tail;
  t.add(slab([[0, -.9], [2.1, -.1], [2.2, .75], [0, .8]], .2, .08), A).add(slab([[0, -.9], [2.1, -.1], [2.2, .75], [0, .8]], .2, .08), A, { s: [-1, 1, 1] });
  t.add(slab([[0, -1.2], [1.9, .1], [2.1, .9], [0, .9]], .2, .08), (x, y, z) => y > 1.35 ? B : A, { r: [0, 0, Math.PI / 2] });
  piece('tail', t.mesh(mat), tx, ty, tz - .3);
  const p = piece('pilot', pilot(), ...bd.seat);
  const c = new T.Mesh(new T.SphereGeometry(1, 20, 12, 0, TAU, 0, Math.PI * .55), glass); c.scale.set(...bd.glass); piece('glass', c, bd.seat[0], bd.seat[1] - .55, bd.seat[2]);
  const nose = new T.Group(); nose.add(noses[b.nose](A, B, bd.noseR).mesh(mat));
  if (b.nose === 'drill') { const d = new Kit(), r = bd.noseR; d.add(G.cone, steel, { s: [r * .95, 3, r * .95], p: [0, 0, -1.7], r: [-Math.PI / 2, 0, 0] }); for (let i = 0; i < 16; i++) { const u = i / 16, a = u * 14; d.add(G.box, '#ffb52e', { s: [.5, .16, .24], p: [Math.cos(a) * r * .9 * (1 - u), Math.sin(a) * r * .9 * (1 - u), -.3 - u * 2.7], r: [0, 0, a] }); } const m = d.mesh(metal); nose.add(m); g.userData.drill = m; }
  if (b.nose === 'rex') { const j = jaw().mesh(); j.position.set(0, -.3, .1); nose.add(j); g.userData.jaw = j; }
  piece('nose', nose, 0, 0, bd.nose);
  const [wx, wy, wz] = bd.wing; g.userData.wings = [];
  for (const s of [-1, 1]) g.userData.wings.push(piece('wing', wing(b.wings, s, A, B, mat), s * wx, wy, wz));
  const en = piece('engine', engine(b.engine, A, B), tx, ty - (b.engine === 'prop' ? .28 : .5), tz + (b.engine === 'prop' ? .9 : -.1));
  piece('zap', zapper(b.zap), 0, bd.legs ? -1.75 : -1.65, -1.5);
  if (!bd.legs) { const w = new Kit(); for (const s of [-1, 1]) w.add(G.cyl, dark, { s: [.5, .3, .5], p: [s * 1.15, 0, 0], r: [0, 0, Math.PI / 2] }).add(G.cyl, steel, { s: [.22, .34, .22], p: [s * 1.15, 0, 0], r: [0, 0, Math.PI / 2] }).add(G.cyl, steel, { s: [.09, 1.1, .09], p: [s * .95, .5, 0], r: [0, 0, s * .4] }); piece('wheels', w.mesh(), 0, -1.75, .2); }
  g.userData.scarf = p.userData.scarf; g.userData.engine = en; g.userData.tip = b.wings === 'flap' ? 6.4 : 5.4 + wx;
  return g;
}

// Moving bits: propeller, flaps, scarf, jaw, flames, and the pieces when the plane pops apart.
export function animatePlane(g, dt, s) {
  const u = g.userData; u.t = (u.t || 0) + dt; const t = u.t;
  if (u.engine.userData.spin) u.engine.userData.spin.rotation.z += dt * (8 + s.speed * .55);
  for (const f of u.engine.userData.flames) { f.visible = !!s.boosting; const k = f.userData.s * (.85 + Math.random() * .4); f.scale.set(k, k, k * 1.25); }
  if (u.drill) u.drill.rotation.z -= dt * 12;
  if (u.jaw) { u.chomp = Math.max(0, (u.chomp || 0) - dt * 3); u.jaw.rotation.x = .12 + .1 * Math.sin(t * 2) + Math.abs(Math.sin(u.chomp * 9)) * .5; }
  for (const w of u.wings) if (w.userData.flap) { const a = Math.sin(t * (s.boosting ? 15 : 7.5)), r = s.speed > 5 ? 1 : .25; w.rotation.z = w.userData.flap * (.12 + a * .42 * r); w.userData.elbow.rotation.z = w.userData.flap * (Math.sin(t * (s.boosting ? 15 : 7.5) - .9) * .5 * r - .08); }
  const P = u.scarf.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); P.setY(i, Math.sin(t * 13 - z * 3) * .16 * z * .6 - (s.speed < 5 ? z * .5 : 0)); } P.needsUpdate = true;
  const b = s.burst || 0; // 0 together, 1 fully apart
  g.children.forEach((c, i) => { if (!c.userData.home) return; const a = i * 2.4, h = c.userData.home; c.position.set(h.x + Math.cos(a) * b * 7, h.y + (Math.sin(a * 1.7) * 4 + 3) * b, h.z + Math.sin(a) * b * 7); if (b || c.userData.off) { c.rotation.x = b * (3 + i); c.rotation.y = b * (5 - i); c.userData.off = b > 0; if (!c.userData.flap) c.rotation.z = 0; } });
}
