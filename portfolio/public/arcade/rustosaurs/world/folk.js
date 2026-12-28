// The people of the world, the new troublemakers, and the props their stories need. Same box lines as models.js.
// `eyes` are googly. `dots` are small dark eyes that blink: [x, y, z, radius].
const M = {};
const limb = (x, z, w, h, d, c, foot, toe = 1) => ({ pivot: [x + w / 2, h, z + d / 2], boxes: [`${x} 0 ${z} ${w} ${h + 1} ${d} ${c} r`, `${x} 0 ${z} ${w} 2 ${d + toe} ${foot} r`] });
const four = (x, zf, zb, w, h, d, c, f) => ({ legFR: limb(-x - w, zf, w, h, d, c, f), legFL: limb(x, zf, w, h, d, c, f), legBR: limb(-x - w, zb, w, h, d, c, f), legBL: limb(x, zb, w, h, d, c, f) });

M.hero = {
  size: .05, tall: 1.2, colors: { s: '#1fa7b8', o: '#ffb727', k: '#f0b98d', h: '#5a3520', d: '#23202f', b: '#f4efe6', r: '#e8503a', m: '#8a2f2a', c: '#f08a72' },
  parts: {
    legR: limb(-4, -2, 4, 5, 4, 's', 'd', 2), legL: limb(0, -2, 4, 5, 4, 's', 'd', 2),
    body: { pivot: [0, 5, 0], boxes: ['-5 4 -3 10 9 7 s e', '-4 4 -3 8 7 6 s r', '-5 5 -3 10 1 6 o r', '-1 5 3 2 1 1 b', '-2 8 3 4 2 1 o', '-4 6 -6 8 6 4 b r', '-3 8 -7 6 2 1 r', '-4 11 -3 2 1 6 b m'] },
    armR: { pivot: [-5, 11, 0], boxes: ['-7 6 -1 3 6 3 s r', '-7 5 -1 3 2 3 k r'] }, armL: { pivot: [5, 11, 0], boxes: ['4 6 -1 3 6 3 s r', '4 5 -1 3 2 3 k r'] },
    head: { pivot: [0, 12, 0], boxes: ['-6 12 -5 12 11 11 k e', '-5 13 -4 10 8 9 k r', '-7 16 -1 2 3 2 k m', '-6 17 -6 12 7 11 h e', '-6 14 -6 12 8 5 h e', '-6 19 2 7 3 4 h r', '1 20 2 5 3 3 h r', '1 23 -2 2 2 2 h', '-1 16 5 2 2 2 k', '-2 14 5 4 1 1 m', '-5 15 4 2 1 1 c m'] },
    eyes: { pivot: [0, 17.6, 0], in: 'head', dots: [[2.5, 17.6, 5.1, 1.15]], boxes: [] },
  } };

// ---------------------------------------------------------------- Mossy Hollow
M.fern = { size: .062, tall: 1.5, colors: { a: '#7fae6a', b: '#e8dcae', f: '#d96f4e', p: '#8a4f9e', q: '#b57ac6', g: '#ffc62b', w: '#6a4326', d: '#4d7a44', m: '#7a2f38' }, parts: {
  legR: limb(-4, -2, 3, 4, 4, 'a', 'd'), legL: limb(1, -2, 3, 4, 4, 'a', 'd'),
  body: { pivot: [0, 4, 0], boxes: ['-6 3 -5 12 12 10 a e', '-4 4 2 8 8 3 b e', '-6 9 -5 12 5 11 p e', '-6 9 -4 12 1 9 q r', '-1 10 5 2 2 1 g', '-1 13 -6 2 3 2 f', '-1 9 -7 2 4 3 f', '-1 5 -7 2 4 3 f'] },
  tail: { pivot: [0, 5, -5], boxes: ['-2 3 -9 4 4 5 a r', '-1 3 -12 2 2 4 a', '-3 5 -11 1 2 1 b m'] },
  head: { pivot: [0, 15, 1], boxes: ['-4 14 -3 8 8 8 a e', '-3 14 2 6 5 6 a e', '-2 14 6 4 1 1 m', '-2 17 7 1 1 1 d m', '-1 21 -3 2 3 3 f', '-1 20 1 2 2 2 f', '-4 18 4 3 1 1 g', '1 18 4 3 1 1 g', '-4 20 4 3 1 1 g m', '-1 19 5 2 1 1 g'] },
  eyes: { pivot: [0, 19, 4], in: 'head', dots: [[2.4, 19.4, 4.6, 1.05]], boxes: [] },
  armR: { pivot: [-5, 11, 1], boxes: ['-7 6 0 3 6 3 p r', '-7 5 1 2 2 2 a', '-7 0 3 1 13 1 w', '-8 12 3 3 2 1 w'] }, armL: { pivot: [5, 11, 1], boxes: ['4 6 0 3 6 3 p r', '5 5 1 2 2 2 a'] } } };
M.pip = { size: .06, tall: 1, colors: { a: '#ffb02e', b: '#fff0c0', f: '#ff5a5f', d: '#e07f1a', p: '#2f8fe0', m: '#8a2f2a' }, parts: {
  legR: limb(-3, -1, 2, 4, 2, 'd', 'd', 2), legL: limb(1, -1, 2, 4, 2, 'd', 'd', 2),
  body: { pivot: [0, 4, 0], boxes: ['-4 3 -4 8 7 8 a e', '-3 3 1 6 5 3 b e', '-3 4 -6 6 5 3 p r', '-2 6 -7 4 1 1 b'] },
  tail: { pivot: [0, 5, -4], boxes: ['-1 4 -9 2 2 6 a', '-1 5 -11 2 2 3 f'] },
  head: { pivot: [0, 9, 0], boxes: ['-5 9 -4 10 9 9 a e', '-2 10 4 4 3 4 a r', '-2 10 4 4 1 4 m', '-1 17 -2 2 3 2 f', '-1 17 1 2 2 2 f', '-3 17 -1 1 2 1 f m'] },
  eyes: { pivot: [0, 14, 4], in: 'head', dots: [[2.7, 14, 3.6, 1.5]], boxes: [] },
  armR: { pivot: [-4, 8, 1], boxes: ['-6 6 1 3 2 2 a'] }, armL: { pivot: [4, 8, 1], boxes: ['3 6 1 3 2 2 a'] } } };
M.moss = { size: .085, tall: 2, colors: { a: '#6f8fc9', b: '#dfe8f7', f: '#5aa04a', w: '#fff6e0', y: '#e8c25a', r: '#c94a38', d: '#4a669a', m: '#7a2f38', n: '#8a5a34' }, parts: {
  legR: limb(-5, -2, 4, 4, 5, 'a', 'd'), legL: limb(1, -2, 4, 4, 5, 'a', 'd'),
  body: { pivot: [0, 4, 0], boxes: ['-7 3 -6 14 13 12 a e', '-5 4 2 10 9 5 b e', '-7 4 -5 14 4 11 n e', '-4 8 5 1 6 1 n m', '-6 12 -5 5 3 5 f e'] },
  tail: { pivot: [0, 5, -5], boxes: ['-2 3 -10 4 4 5 a r'] },
  head: { pivot: [0, 15, 1], boxes: ['-7 15 -3 14 10 3 f e', '-5 14 -2 10 9 9 a e', '-3 14 5 6 5 5 w e', '-2 14 9 4 1 1 m', '-1 18 9 2 2 2 w', '-4 20 5 2 2 3 w m', '-7 22 -5 14 1 13 y e', '-7 22 -5 14 1 13 y r', '-4 22 -2 8 4 8 y e', '-4 23 -2 8 1 8 r r'] },
  eyes: { pivot: [0, 18, 5], in: 'head', dots: [[3.4, 18.4, 5.9, .95]], boxes: [] },
  armR: { pivot: [-7, 13, 0], boxes: ['-10 6 -2 4 8 4 a e', '-10 5 -1 3 3 3 a r'] }, armL: { pivot: [7, 13, 0], boxes: ['6 6 -2 4 8 4 a e', '7 5 -1 3 3 3 a r'] } } };
M.thornmum = null;

// ---------------------------------------------------------------- Cog Harbor
M.barnacle = { size: .066, tall: 1.7, colors: { a: '#e0a52b', b: '#b57a1c', g: '#bfe9f2', n: '#22345e', w: '#f4efe6', s: '#4f9a6a', t: '#3a7a52', r: '#c94a38', k: '#2a2638' }, parts: {
  legR: limb(-4, -2, 3, 4, 4, 'b', 'k'), legL: limb(1, -2, 3, 4, 4, 'b', 'k'),
  body: { pivot: [0, 4, 0], boxes: ['-6 3 -5 12 11 10 n e', '-5 4 -4 10 8 8 n r', '-1 5 5 2 1 1 a', '-1 8 5 2 1 1 a', '-6 11 -4 3 2 8 a m'] },
  head: { pivot: [0, 13, 0], boxes: ['-6 13 -5 12 10 11 a e', '-4 15 4 8 7 2 b e', '-3 16 5 6 5 1 g r', '-4 12 3 8 4 3 s e', '-3 10 4 6 3 2 t e', '-1 9 4 2 2 2 s', '-7 16 -1 1 4 4 b m', '-5 21 -4 10 3 9 w e', '-5 21 3 10 1 4 n r', '-1 22 4 2 1 1 a'] },
  eyes: { pivot: [0, 18.4, 6], in: 'head', dots: [[1.6, 18.6, 5.8, .85]], boxes: [] },
  armR: { pivot: [-6, 11, 0], boxes: ['-8 5 -1 3 7 3 n r', '-9 3 -1 4 2 3 r r'] }, armL: { pivot: [6, 11, 0], boxes: ['5 5 -1 3 7 3 n r', '5 3 -1 4 2 3 r r'] } } };
M.tilly = { size: .07, tall: 1.3, colors: { a: '#ff8fb0', b: '#d9dfe8', d: '#2a2638', w: '#ffffff', t: '#e0a565', c: '#a8683c', r: '#e8412f', m: '#8a2f2a' }, parts: {
  legR: limb(-4, -1, 2, 4, 2, 'b', 'r', 2), legL: limb(2, -1, 2, 4, 2, 'b', 'r', 2),
  body: { pivot: [0, 4, 0], boxes: ['-7 4 -4 14 11 9 a r', '-6 5 -4 12 9 9 a', '-7 4 -4 14 2 9 b r', '-5 14 -2 10 2 2 d', '-5 14 2 10 2 2 d', '-4 4 5 8 6 1 w r', '-3 6 5 6 1 1 r', '-2 8 5 4 1 1 m', '-5 9 5 2 1 1 r m', '7 9 0 1 2 2 d'] },
  eyes: { pivot: [0, 11.6, 5], dots: [[2.7, 11.6, 5, 1.15]], boxes: [] },
  toast: { pivot: [0, 10, 0], boxes: ['-4 11 -2 8 6 1 t r', '-4 11 -2 8 5 1 c r', '-3 12 -2 6 4 1 t', '-4 11 2 8 6 1 t r'] },
  armR: { pivot: [-7, 10, 0], boxes: ['-9 5 0 2 6 2 b', '-9 4 0 2 2 2 w'] }, armL: { pivot: [7, 10, 0], boxes: ['7 5 0 2 6 2 b', '7 4 0 2 2 2 w'] } } };
M.bucket = { size: .062, tall: .9, colors: { a: '#8fa3b5', b: '#6b7f92', r: '#e8412f', d: '#2a2638', y: '#ffc62b', w: '#dfe6ee' }, parts: {
  ...four(1, 2, -4, 2, 4, 2, 'b', 'd'), body: { pivot: [0, 4, 0], boxes: ['-4 4 -5 8 6 10 a r', '-4 5 -5 8 4 10 a', '-4 8 -5 8 1 10 b r', '-3 9 3 6 1 2 r'] },
  tail: { pivot: [0, 8, -5], boxes: ['-1 8 -7 1 4 1 d', '-1 11 -7 2 2 2 r'] },
  head: { pivot: [0, 10, 4], boxes: ['-4 10 2 8 7 7 a r', '-3 10 7 6 4 4 w r', '-1 12 10 2 2 2 d', '-6 11 3 2 6 3 b m', '-3 17 4 6 1 3 b'] }, eyes: { pivot: [0, 15, 8], in: 'head', dots: [[2, 15, 8.4, 1]], boxes: [] } } };
M.snailby = { size: .075, tall: 1.6, colors: { a: '#c7a0e8', b: '#f0dcff', s: '#ff9d3a', t: '#ffd07a', u: '#d8652a', w: '#fff4dc', r: '#e8412f', d: '#5a3520', y: '*#ffe9a8', m: '#8a2f2a' }, parts: {
  body: { pivot: [0, 0, 0], boxes: ['-4 0 -10 8 3 22 a e', '-4 0 -8 8 2 18 b e', '-3 1 7 6 9 5 a e'] },
  shell: { pivot: [0, 3, -2], boxes: ['-6 2 -9 12 14 14 s e', '-7 6 -6 14 7 8 t e', '-7 8 -4 14 4 4 u e', '-3 4 4 6 7 2 d r', '-2 5 5 4 5 1 y', '-5 14 -5 2 6 2 u', '-4 11 5 8 1 2 r', '-4 11 5 2 1 2 w', '0 11 5 2 1 2 w'] },
  head: { pivot: [0, 9, 9], boxes: ['-4 8 6 8 7 7 a e', '-2 9 12 4 1 1 m', '-3 14 8 1 5 1 a m', '-3 14 6 6 1 6 d r', '-2 15 7 4 3 4 d r'] }, eyes: { pivot: [0, 19, 8], in: 'head', dots: [[2.5, 19.5, 8.6, 1.3]], boxes: [] } } };
M.rustler = { size: .062, tall: 1.5, colors: { a: '#8b8590', b: '#3a3444', w: '#f0ebe4', c: '#7a4fa0', e: '#5d3a80', r: '#e8412f', g: '#d9dfe8', m: '#2a2430', y: '#ffc62b' }, parts: {
  legR: limb(-4, -2, 3, 5, 4, 'b', 'm'), legL: limb(1, -2, 3, 5, 4, 'b', 'm'),
  body: { pivot: [0, 5, 0], boxes: ['-5 4 -4 10 11 8 c e', '-6 3 -4 12 6 9 c e', '-1 5 4 1 8 1 e', '-3 13 -3 6 2 7 r r', '1 9 4 1 1 1 y', '1 6 4 1 1 1 y'] },
  tail: { pivot: [0, 6, -4], boxes: ['-2 5 -8 4 4 4 a r', '-2 5 -11 4 4 3 b r', '-2 5 -14 4 4 3 a r', '-1 6 -16 3 3 3 b r'] },
  head: { pivot: [0, 14, 0], boxes: ['-5 14 -4 10 9 9 a e', '-5 17 1 10 3 4 b e', '-2 14 4 4 4 4 w e', '-1 16 7 2 2 2 m', '-5 15 6 4 1 1 b m', '-6 16 6 2 1 1 b m', '-5 21 -1 3 3 2 a m', '-3 22 -2 6 2 5 m r', '-5 23 -1 2 7 3 r m', '-5 29 -1 2 2 3 g m', '-4 23 -1 8 2 3 r r'] },
  eyes: { pivot: [0, 18.5, 4], in: 'head', eyes: [[2, 18.6, 4.3, 1.15]], boxes: [] },
  armR: { pivot: [-5, 12, 0], boxes: ['-8 6 -1 3 7 3 c r', '-8 5 -1 3 2 3 b r'] }, armL: { pivot: [5, 12, 0], boxes: ['5 6 -1 3 7 3 c r', '5 5 -1 3 2 3 b r'] } } };

// ---------------------------------------------------------------- troublemakers
M.rustling = { size: .06, tall: .95, colors: { a: '#d9662f', b: '#a8431f', g: '#9aa3b2', d: '#5b6170', w: '#fff6e0', y: '*#ffe04a', s: '#c9a86a' }, parts: {
  legR: limb(-3, -1, 2, 3, 3, 'b', 'b'), legL: limb(1, -1, 2, 3, 3, 'b', 'b'),
  body: { pivot: [0, 3, 0], boxes: ['-4 2 -3 8 7 7 a e', '-3 4 -7 6 6 5 s e', '-1 9 -6 2 1 2 b'] },
  head: { pivot: [0, 8, 0], boxes: ['-5 8 -3 10 8 8 a e', '-10 11 0 5 2 1 a m', '-8 12 0 3 1 1 b m', '-3 9 4 6 1 1 w', '-1 11 4 2 2 2 b', '-4 14 -3 8 4 7 g r', '-5 14 -4 10 1 9 d r', '-1 18 0 2 1 2 d'] }, eyes: { pivot: [0, 12.5, 4], in: 'head', eyes: [[2.2, 12.6, 4, 1.1]], boxes: [] },
  armR: { pivot: [-4, 7, 0], boxes: ['-6 4 0 2 4 2 a'] }, armL: { pivot: [4, 7, 0], boxes: ['4 4 0 2 4 2 a'] } } };
M.magmole = { size: .08, tall: 1.3, colors: { a: '#5b5470', b: '#8d86a6', r: '#e8412f', g: '#d9dfe8', p: '#ff9ab8', w: '#fff6e0', e: '#a8683c', f: '#8a5230' }, parts: {
  mound: { pivot: [0, 0, 0], boxes: ['-7 0 -7 14 3 14 e e', '-5 1 -5 10 3 10 f e', '3 2 2 3 2 3 e e', '-6 1 -4 3 2 3 f e'] },
  body: { pivot: [0, 0, 0], boxes: ['-5 0 -4 10 14 9 a e', '-3 2 2 6 8 3 b e'] },
  head: { pivot: [0, 10, 0], boxes: ['-1 10 4 2 2 3 p', '-2 8 4 1 1 1 w m', '-4 13 -1 2 5 3 r m', '-4 13 -1 8 2 3 r r', '-4 17 -1 2 2 3 g m'] }, eyes: { pivot: [0, 11, 4], dots: [[2.4, 11.4, 3.7, .8]], boxes: [] },
  armR: { pivot: [-5, 8, 1], boxes: ['-9 5 0 5 4 3 a r', '-10 4 1 1 2 1 w', '-9 3 3 1 2 1 w', '-7 3 3 1 2 1 w'] }, armL: { pivot: [5, 8, 1], boxes: ['4 5 0 5 4 3 a r', '9 4 1 1 2 1 w', '8 3 3 1 2 1 w', '6 3 3 1 2 1 w'] } } };
M.mimic = { size: .09, tall: 1.2, colors: { a: '#a85c2f', b: '#ffc22e', d: '#5a2f1c', g: '#5a1230', w: '#fffbe8', p: '#ff6f91', r: '#c94a38' }, parts: {
  legR: { pivot: [-3, 2, 0], hideAsleep: true, boxes: ['-5 -2 0 2 4 2 r', '-6 -2 0 3 1 4 r'] }, legL: { pivot: [3, 2, 0], hideAsleep: true, boxes: ['3 -2 0 2 4 2 r', '3 -2 0 3 1 4 r'] },
  body: { pivot: [0, 0, 0], boxes: ['-5 0 -4 10 5 8 a', '-5 0 -4 1 5 8 b m', '-4 4 -3 8 1 6 g', '-1 2 4 2 3 1 b'] },
  jawtop: { pivot: [0, 5, -4], boxes: ['-5 5 -4 10 3 8 a r', '-5 5 -4 10 2 8 a', '-5 5 -4 1 3 8 b m', '-1 5 4 2 2 1 b'] },
  teeth: { pivot: [0, 5, -4], in: 'jawtop', hideAsleep: true, eyes: [[2.6, 9.2, 2.4, 1.5]], boxes: ['-4 4 3 1 1 1 w m', '-2 4 3 1 1 1 w m'] },
  tongue: { pivot: [0, 4, 0], hideAsleep: true, boxes: ['-1 4 2 3 1 5 p r', '-1 3 6 3 2 1 p'] } } };
M.rollo = { size: .085, tall: 1, colors: { a: '#3f7fc0', b: '#2c5c94', y: '#ffc62b', k: '#f0c9a0', d: '#2a2638' }, parts: {
  ...four(1, 1, -4, 2, 2, 3, 'k', 'k'), body: { pivot: [0, 5, 0], boxes: ['-5 1 -6 10 9 12 a e', '-5 2 -4 10 9 2 y e', '-5 2 0 10 9 2 y e', '-6 3 -3 12 6 6 b e'] },
  head: { pivot: [0, 5, 5], boxes: ['-3 3 4 6 5 5 k e', '-1 4 8 2 2 2 d', '-3 7 5 1 2 1 k m'] }, eyes: { pivot: [0, 6, 7], in: 'head', eyes: [[1.9, 6.5, 7.6, .95]], boxes: [] }, tail: { pivot: [0, 4, -6], boxes: ['-1 3 -9 2 2 4 b'] } } };
M.puffer = { size: .08, tall: 1.1, colors: { a: '#ff7fb0', b: '#ffd0e0', w: '#ffffff', p: '#c94a8a', m: '#7a1f4a', y: '#ffe04a' }, parts: {
  body: { pivot: [0, 5, 0], boxes: ['-5 1 -5 10 9 10 a e', '-4 1 -2 8 5 7 b e', '-7 4 -1 2 2 2 y m', '-1 10 -1 2 2 2 y', '-1 4 -7 2 2 2 y', '-5 8 -3 2 2 2 y m', '-1 3 5 2 2 1 m'] }, eyes: { pivot: [0, 7, 4], eyes: [[2.3, 7, 4.2, 1.35]], boxes: [] },
  armR: { pivot: [-5, 5, 0], boxes: ['-8 4 -1 3 3 1 p'] }, armL: { pivot: [5, 5, 0], boxes: ['5 4 -1 3 3 1 p'] } } };
M.tinknight = { size: .075, tall: 1.5, colors: { a: '#b8c0cc', b: '#7f8896', r: '#e8412f', d: '#2a2638', y: '*#ffb727', g: '#ffc62b', s: '#c4552a', t: '#8a3a22' }, parts: {
  legR: limb(-4, -1, 3, 4, 3, 'b', 'd'), legL: limb(1, -1, 3, 4, 3, 'b', 'd'),
  body: { pivot: [0, 4, 0], boxes: ['-4 4 -3 8 9 7 a r', '-4 6 -3 8 1 7 b r', '-4 9 -3 8 1 7 b r', '-5 11 -2 10 2 5 b r'] },
  head: { pivot: [0, 13, 0], boxes: ['-4 13 -3 8 7 7 a r', '-3 16 3 6 2 2 d', '-2 16 4 1 1 1 y m', '-1 20 -3 2 5 5 r e'] },
  armR: { pivot: [-5, 11, 0], boxes: ['-7 6 0 2 6 2 b', '-7 5 -1 2 2 10 g', '-7 4 7 2 4 3 g r'] }, armL: { pivot: [5, 11, 0], boxes: ['5 6 0 2 6 2 b'] },
  shield: { pivot: [4, 8, 4], boxes: ['-2 2 5 9 11 2 s r', '-1 3 6 7 9 1 t r', '1 6 7 3 3 1 g'] } } };
M.crab = { size: .17, tall: 3.2, seat: 2, wide: 3.6, rust: { a: '#b4532a', b: '#d98a4e', c: '#8a3a22', d: '#5d2c1e' }, colors: { a: '#ff6a4a', b: '#ffd0a8', c: '#e0402f', d: '#a82a28', w: '#fff6e0', m: '#5b6170', s: '#ffc62b', l: '*#fff2a0', k: '#2a2638' }, parts: {
  legFR: { pivot: [-6, 4, 3], boxes: ['-10 0 3 5 2 2 d', '-7 1 3 3 3 2 c'] }, legFL: { pivot: [6, 4, 3], boxes: ['5 0 3 5 2 2 d', '4 1 3 3 3 2 c'] }, legBR: { pivot: [-6, 4, -3], boxes: ['-10 0 -4 5 2 2 d', '-7 1 -4 3 3 2 c'] }, legBL: { pivot: [6, 4, -3], boxes: ['5 0 -4 5 2 2 d', '4 1 -4 3 3 2 c'] },
  body: { pivot: [0, 3, 0], boxes: ['-8 2 -6 16 9 12 a e', '-6 2 -3 12 4 9 b e', '-3 5 6 6 1 1 k', '-2 4 6 1 1 1 w', '1 4 6 1 1 1 w', '-3 8 3 1 5 1 c m', '-5 9 -4 2 2 2 c m'] },
  eyes: { pivot: [0, 13, 3], eyes: [[2.6, 13.4, 3.6, 1.5]], boxes: [] },
  armR: { pivot: [-7, 6, 4], boxes: ['-11 5 4 5 3 3 c r', '-15 5 5 6 6 6 a e', '-14 7 10 2 3 4 a r', '-11 6 10 2 2 3 a r'] }, armL: { pivot: [7, 6, 4], boxes: ['6 5 4 5 3 3 c r', '9 5 5 6 6 6 a e', '12 7 10 2 3 4 a r', '9 6 10 2 2 3 a r'] },
  armorbulb: { pivot: [0, 11, -2], boxes: ['-2 11 -4 4 2 4 m', '-3 13 -5 6 6 6 l e'] },
  armor1: { pivot: [0, 4, 0], boxes: ['-9 6 -4 2 4 7 m m', '-9 9 -2 1 2 1 s m'] }, armor2: { pivot: [0, 4, 0], boxes: ['-4 10 -6 8 1 4 m', '-3 11 -7 1 2 1 s m'] } } };
M.thorn = { size: .17, tall: 3.3, seat: 2.4, wide: 3.4, rust: { a: '#a8512c', b: '#d98a4e', f: '#7a3420', t: '#5d2c1e' }, colors: { a: '#5cb87a', b: '#f0e6b8', f: '#ff9d5a', s: '#ffd23b', w: '#fff6e0', t: '#3f8a58', m: '#4a5a3a', n: '#2f3f28', p: '#ff79b8' }, parts: {
  ...four(2, 3, -6, 4, 5, 4, 'a', 't'),
  body: { pivot: [0, 5, 0], boxes: ['-7 4 -9 14 12 18 a e', '-5 4 -6 10 4 13 b e', '-1 15 -7 2 5 4 f', '-1 16 -2 2 6 4 f', '-1 15 3 2 5 4 f', '-1 19 -6 2 2 2 s', '-1 21 -1 2 2 2 s', '-1 19 4 2 2 2 s'] },
  tail: { pivot: [0, 9, -8], boxes: ['-3 7 -13 6 5 6 a r', '-2 8 -18 4 4 6 a r', '-4 10 -17 2 3 2 w m', '-4 10 -14 2 3 2 w m'] },
  head: { pivot: [0, 9, 8], eyes: [[3.3, 12, 13, 1.3, .8, .2, .8]], boxes: ['-4 7 6 8 7 7 a e', '-3 7 9 6 5 8 a e', '-2 7 16 4 1 1 t', '-4 13 9 3 2 2 p e'] },
  armor1: { pivot: [0, 5, 0], boxes: ['-8 6 -5 1 1 12 m m', '-8 9 -7 1 1 14 m m', '-9 7 -3 1 2 1 s m', '-9 10 0 1 2 1 s m', '-8 12 -4 2 1 9 n m'] }, armor2: { pivot: [0, 5, 0], boxes: ['-6 14 -5 12 1 1 m', '-6 14 1 12 1 1 m', '-5 15 -5 1 2 1 s m', '-5 15 1 1 2 1 s m'] } } };
M.machine = { size: .19, tall: 4.6, wide: 3.4, colors: { a: '#7a4fa0', b: '#5d3a80', g: '#9aa3b2', d: '#2a2638', r: '#e8412f', w: '#d9dfe8', y: '#ffc62b', e: '*#ffe04a', c: '#8b8590', k: '#3a3444' }, parts: {
  legR: { pivot: [-5, 2, 0], boxes: ['-8 0 -7 4 5 14 d r', '-8 1 -6 4 3 2 g', '-8 1 -1 4 3 2 g', '-8 1 4 4 3 2 g'] }, legL: { pivot: [5, 2, 0], boxes: ['4 0 -7 4 5 14 d r', '4 1 -6 4 3 2 g', '4 1 -1 4 3 2 g', '4 1 4 4 3 2 g'] },
  body: { pivot: [0, 4, 0], boxes: ['-6 3 -6 12 9 12 a r', '-6 4 -5 12 7 11 a', '-6 7 -6 12 1 12 y r', '-4 8 5 3 3 2 e m', '-4 4 5 8 2 2 d', '-3 4 6 1 2 1 w m', '-1 4 6 1 2 1 w m', '-5 12 -5 2 4 2 g m', '-5 16 -5 2 1 2 d m'] },
  head: { pivot: [0, 12, 0], boxes: ['-3 12 -2 6 5 6 c e', '-3 14 2 6 2 2 k', '-1 13 4 2 1 1 w'] }, eyes: { pivot: [0, 15, 3], in: 'head', eyes: [[1.3, 15.3, 3.6, .8]], boxes: [] },
  magnet: { pivot: [0, 12, -3], boxes: ['-1 12 -4 2 8 2 g', '-6 20 -4 12 3 3 r r', '-7 21 -4 3 6 3 r m', '-7 26 -4 3 2 3 w m'] },
  armR: { pivot: [-7, 9, 2], boxes: ['-10 6 1 4 3 8 g r', '-11 5 8 6 5 4 d r'] }, armL: { pivot: [7, 9, 2], boxes: ['6 6 1 4 3 8 g r', '5 5 8 6 5 4 d r'] },
  armor1: { pivot: [0, 4, 0], boxes: ['-8 6 -4 2 5 8 g m', '-9 8 -2 1 2 2 y m'] }, armor2: { pivot: [0, 4, 0], boxes: ['-5 3 7 10 1 1 g', '-5 11 6 10 1 1 g'] } } };
M.baby = { size: .07, tall: 1, seat: .85, colors: { a: '#5cb87a', b: '#fff0c0', f: '#ff9d5a', t: '#3f8a58', w: '#fff', m: '#8a2f2a' }, parts: {
  ...four(1, 1, -4, 3, 3, 3, 'a', 't'), body: { pivot: [0, 3, 0], boxes: ['-4 2 -5 8 7 10 a e', '-3 2 -2 6 3 7 b e', '-1 9 -4 2 2 2 f', '-1 9 0 2 2 2 f'] }, tail: { pivot: [0, 5, -5], boxes: ['-1 4 -9 2 2 5 a', '-1 5 -10 2 1 2 f'] },
  head: { pivot: [0, 7, 3], boxes: ['-5 7 1 10 9 9 a e', '-3 7 7 6 4 4 b e', '-1 8 10 2 1 1 m', '-1 15 3 2 2 3 f', '-4 6 -1 2 2 2 w m'] }, eyes: { pivot: [0, 12, 8], in: 'head', dots: [[2.8, 12, 8.6, 1.5]], boxes: [] } } };

// ---------------------------------------------------------------- story props
M.egg = { size: .08, colors: { a: '#fff0d0', b: '#ff9d5a', c: '#5cb87a' }, parts: { body: { boxes: ['-5 0 -5 10 13 10 a e', '-6 3 -1 3 3 3 b e', '2 5 2 4 4 4 c e', '-2 9 1 4 3 4 b e', '-4 6 -5 4 3 3 c e'] } } };
M.nest = { size: .1, colors: { a: '#a87446', b: '#c9985a', l: '#7ecb4a' }, parts: { body: { boxes: ['-8 0 -8 16 4 16 a e', '-6 0 -6 12 3 12 b r', '-5 1 -5 10 3 10 -', '-7 2 3 6 1 1 b', '3 2 -7 1 1 6 b', '-6 2 -4 2 1 2 l', '4 2 3 2 1 2 l'] } } };
M.honk = { size: .08, colors: { a: '#a34fd0', b: '#c98cf0', g: '#4fb54a', y: '#ffc62b' }, parts: { body: { boxes: ['-4 0 -4 8 8 8 a e', '-2 3 1 3 3 3 b e', '-1 8 -1 2 2 2 g', '0 8 0 4 1 2 g', '-2 2 3 4 3 3 y e'] } } };
M.spring = { size: .07, colors: { a: '#d9dfe8', b: '#9aa3b2', r: '#e8412f' }, parts: { body: { boxes: ['-4 0 -4 8 1 8 a r', '-4 3 -4 8 1 8 a r', '-4 6 -4 8 1 8 a r', '-4 9 -4 8 1 8 a r', '-2 0 -2 4 10 4 -', '-4 1 2 2 2 2 b', '2 4 -4 2 2 2 b', '-4 7 -4 2 2 2 b', '-3 10 -3 6 2 6 r r'] } } };
M.lens = { size: .08, colors: { a: '#ffc62b', b: '*#c8f4ff', d: '#b57a1c' }, parts: { body: { boxes: ['-5 0 -1 10 10 3 a e', '-4 1 -1 8 8 3 b e', '-1 -2 0 2 3 1 d'] } } };
M.xmark = { size: .1, colors: { a: '#c94a38', b: '#8a5230' }, parts: { body: { boxes: ['-6 0 -6 12 1 12 b e', ...[-4, -3, -2, -1, 0, 1, 2, 3].flatMap(i => [`${i} 1 ${i} 2 1 2 a`, `${i} 1 ${-i - 1} 2 1 2 a`])] } } };
M.print = { size: .06, colors: { a: '#a8512c' }, parts: { body: { boxes: ['-2 0 -3 4 1 5 a e', '-3 0 2 1 1 2 a m', '-1 0 3 2 1 2 a'] } } };
M.present = { size: .085, colors: { a: '#e8412f', y: '#ffd23b', w: '#fff4dc' }, parts: { body: { boxes: ['-5 0 -5 10 8 10 a', '-5 6 -5 10 2 10 w', '-1 0 -5 2 8 10 y', '-5 0 -1 10 8 2 y'] }, lid: { pivot: [0, 8, 0], boxes: ['-6 8 -6 12 2 12 a r', '-1 8 -6 2 2 12 y', '-6 8 -1 12 2 2 y', '-4 10 -1 3 3 2 y e', '1 10 -1 3 3 2 y e'] } } };
M.sign = { size: .08, colors: { a: '#8a5a34', b: '#d39858', c: '#ffc62b' }, parts: { body: { boxes: ['-1 0 -1 2 16 2 a', '-6 8 1 13 5 1 b r', '6 9 1 3 3 1 b', '-4 10 2 8 1 1 c'] } } };
M.lighthouse = { size: .17, colors: { w: '#fff4dc', r: '#e8412f', d: '#2a2638', g: '#8f8a9c', k: '#5b6170', y: '#ffc62b', t: '#22345e' }, parts: { body: { boxes: ['-8 0 -8 16 3 16 g e', '-8 0 -8 16 2 16 g r', '-6 2 -6 12 8 12 w e', '-6 2 -6 12 6 12 w r', '-5 8 -5 10 6 10 r r', '-5 14 -5 10 6 10 w r', '-4 20 -4 8 6 8 r r', '-6 26 -6 12 1 12 d r', '-6 27 -6 1 2 1 d m', '-6 27 5 1 2 1 d m', '-3 27 -3 6 1 6 k r', '-4 33 -4 8 2 8 t r', '-3 35 -3 6 2 6 t r', '-1 37 -1 2 3 2 y', '-3 27 -3 1 6 1 k m', '-3 27 2 1 6 1 k m', '-2 3 5 4 6 2 d r', '-1 16 5 2 2 1 d'] } } };
M.station = { size: .15, colors: { a: '#3f7fc0', b: '#2c5c94', w: '#fff4dc', r: '#e8412f', o: '#c98a4b', p: '#bfae90', d: '#5a3520', y: '*#ffe9a8' }, parts: { body: { boxes: ['-14 0 -4 28 2 9 p r', '-7 2 -4 14 8 6 w r', '-7 2 -4 14 7 6 w', '-9 10 -6 18 2 11 a r', '-7 12 -5 14 1 9 b r', '-5 13 -3 10 1 5 b r', '-2 2 2 4 6 1 d', '-6 5 2 3 3 1 y m', '-11 2 1 1 5 1 d m', '-12 4 0 3 1 3 o m', '-2 14 0 4 4 1 r r', '-1 15 1 2 2 1 w'] } } };
M.engine = { size: .15, colors: { r: '#e8412f', d: '#2a2638', y: '#ffc62b', b: '#22345e', w: '#fff4dc', g: '#9aa3b2', l: '*#fff2a0' }, parts: { body: { boxes: ['-5 2 -9 10 2 20 d r', '-4 4 -1 8 8 11 r e', '-4 5 -1 8 6 11 r r', '-4 5 9 8 6 2 y e', '-5 4 -9 10 10 8 b r', '-4 9 -8 10 3 6 l', '-4 9 -8 8 3 6 l m', '-6 14 -10 12 2 10 r r', '-1 12 6 2 5 2 d', '-2 16 5 4 2 4 y r', '-1 12 2 2 2 2 y', '-1 6 11 2 3 1 l', '-4 1 10 8 3 2 g r'] }, w1: { pivot: [0, 2, -6], boxes: ['-6 0 -8 2 4 4 y m'] }, w2: { pivot: [0, 2, 0], boxes: ['-6 0 -2 2 4 4 y m'] }, w3: { pivot: [0, 2, 7], boxes: ['-6 0 5 2 4 4 y m'] } } };
M.wagon = { size: .15, colors: { g: '#3f9a5a', d: '#2a2638', y: '#ffc62b', w: '#d39858' }, parts: { body: { boxes: ['-5 2 -8 10 2 16 d r', '-5 4 -8 10 5 16 g r', '-4 5 -7 8 5 14 -', '-4 4 -7 8 1 14 w', '-5 8 -8 1 1 16 y m'] }, w1: { pivot: [0, 2, -5], boxes: ['-6 0 -7 2 4 4 y m'] }, w3: { pivot: [0, 2, 5], boxes: ['-6 0 3 2 4 4 y m'] } } };
M.rail = { size: .1, colors: { a: '#8a5a34', g: '#b8c0cc', p: '#c2b7a0' }, parts: { body: { boxes: ['-5 0 -6 10 1 12 p e', '-4 0 -5 2 1 10 a', '2 0 -5 2 1 10 a', '-5 1 -4 10 1 1 g', '-5 1 3 10 1 1 g'] } } };
M.boat = { size: .15, colors: { a: '#e8412f', b: '#fff4dc', w: '#c98a4b', d: '#8a5a34', s: '#fff4dc', t: '#27b8c9' }, parts: { body: { boxes: ['-5 0 -9 10 5 18 a e', '-5 3 -8 10 2 16 b e', '-4 3 -7 8 3 14 w e', '-3 4 -6 6 3 12 -', '-1 4 -1 1 16 1 d', '0 7 -1 1 12 7 s r', '0 9 -1 1 2 7 t'] } } };

// ---------------------------------------------------------------- village houses
M.mushhouse = { size: .16, colors: { r: '#e2574c', w: '#fff4dc', d: '#6a4326', y: '*#ffe9a8', p: '#ffd9c0', g: '#7ecb4a' }, parts: { body: { boxes: ['-6 0 -6 12 9 12 w e', '-5 0 -5 10 8 10 w r', '-10 7 -10 20 10 20 r e', '-9 7 -9 18 1 18 p e', '-7 13 2 4 3 4 w e', '4 12 3 4 4 4 w e', '-1 15 -2 4 2 4 w e', '-9 10 -4 2 4 4 w e', '-2 0 4 4 6 2 d r', '1 3 6 1 1 1 y', '-6 3 3 3 3 2 y r', '4 3 3 2 3 2 y r', '5 13 -5 2 6 2 d'] } } };
M.stumphouse = { size: .16, colors: { a: '#8a5a34', b: '#a87446', t: '#d8b07a', g: '#5aa04a', l: '#7ecb4a', d: '#4a2c1a', y: '*#ffe9a8' }, parts: { body: { boxes: ['-7 0 -7 14 11 14 a r', '-9 0 -8 18 3 16 a e', '-7 4 -7 2 7 14 b m', '-6 11 -6 12 1 12 t e', '-8 10 -8 16 3 16 g e', '-6 12 -6 12 3 12 l e', '-2 0 6 4 7 2 d r', '-6 5 6 3 3 1 y r', '3 5 6 3 3 1 y r', '4 13 -3 3 6 3 a'] } } };
M.bakery = { size: .16, colors: { a: '#ffcf8a', b: '#e0a565', p: '#ff8fb0', w: '#fff4dc', d: '#8a4a5a', y: '*#ffe9a8', c: '#c98a4b' }, parts: { body: { boxes: ['-8 0 -6 16 10 12 a r', '-8 0 -6 16 2 12 b r', '-9 9 -7 18 3 14 p r', '-7 12 -5 14 2 10 p r', '-9 8 6 3 2 3 p', '-6 8 6 3 2 3 w', '-3 8 6 3 2 3 p', '0 8 6 3 2 3 w', '3 8 6 3 2 3 p', '6 8 6 3 2 3 w', '-6 3 5 6 4 2 y r', '2 0 5 4 7 2 d r', '-3 13 0 7 6 3 c e', '-2 15 1 1 3 3 b', '1 15 1 1 3 3 b'] } } };
M.nethut = { size: .16, colors: { a: '#4f8fb8', b: '#fff4dc', r: '#d8451f', d: '#5a3520', y: '*#ffe9a8', o: '#ff9d3a', g: '#8f8a9c' }, parts: { body: { boxes: ['-8 0 -6 16 2 12 d r', '-7 2 -5 14 8 10 a r', '-7 4 -5 14 1 10 b r', '-7 7 -5 14 1 10 b r', '-9 9 -7 18 2 14 r r', '-8 11 -5 16 2 10 r r', '-7 13 -3 14 2 6 r r', '-2 2 4 4 6 2 d r', '-6 5 4 3 3 2 y r', '3 5 4 3 3 2 y r', '7 4 5 3 3 2 o e', '-9 4 4 3 3 2 b e'] } } };
// a hero's home: tent, cottage, big house, castle. "s" and "o" take the owner's suit colours
const home = boxes => ({ size: .16, colors: { s: '#1fa7b8', o: '#ffb727', w: '#fff4dc', p: '#f0d9b0', d: '#6a4326', y: '*#ffe9a8', g: '#8f8a9c', k: '#5a3520', l: '#7ecb4a' }, parts: { body: { boxes } } });
M.home0 = home(['-7 0 -7 14 1 12 k r', '-6 1 -6 12 2 10 s', '-5 3 -6 10 2 10 o', '-4 5 -6 8 2 10 s', '-3 7 -6 6 2 10 o', '-2 9 -6 4 2 10 s', '-1 11 -6 2 1 11 d', '-2 1 2 4 6 3 k', '-1 1 3 2 4 3 -', '5 0 4 2 4 1 d', '4 4 4 4 3 1 w r']);
M.home1 = home(['-8 0 -7 16 2 12 g r', '-7 2 -6 14 8 10 w r', '-7 2 -6 14 1 10 p r', '-9 9 -8 18 2 14 s r', '-8 11 -7 16 2 11 s r', '-6 13 -6 12 2 8 s r', '-4 15 -5 8 1 5 o r', '-2 2 3 4 6 2 d r', '1 4 5 1 1 1 o', '-6 4 3 3 3 2 y r', '3 4 3 3 3 2 y r', '-6 3 5 3 1 1 l', '3 3 5 3 1 1 l', '4 12 -5 3 6 3 g', '4 18 -5 3 1 3 k']);
M.home2 = home(['-10 0 -8 20 2 14 g r', '-9 2 -7 18 9 11 w r', '-10 10 -8 20 2 14 d r', '-8 12 -6 16 7 9 p r', '-10 18 -8 20 2 13 s r', '-8 20 -7 16 2 11 s r', '-6 22 -6 12 2 8 o r', '-2 2 3 4 7 2 d r', '-8 5 3 4 4 2 y r', '4 5 3 4 4 2 y r', '-6 14 2 3 4 2 y r', '3 14 2 3 4 2 y r', '-2 13 2 4 5 2 d r', '-4 12 3 8 1 3 d', '6 20 -6 3 6 3 g', '-9 4 4 1 1 1 l m', '9 2 -3 3 5 5 l e', '-12 2 -3 3 5 5 l e']);
M.home3 = home(['-11 0 -9 22 3 16 g r', '-7 3 -7 14 12 11 w r', '-8 15 -8 16 2 13 g r', '-8 17 4 2 2 1 g m', '-4 17 4 2 2 1 g m', '-1 17 4 2 2 1 g', '-12 0 -4 6 18 8 w e', '6 0 -4 6 18 8 w e', '-12 2 -3 6 14 6 w r', '6 2 -3 6 14 6 w r', '-13 17 -5 8 2 10 g e', '5 17 -5 8 2 10 g e', '-12 19 -4 6 4 8 s e', '6 19 -4 6 4 8 s e', '-10 22 -1 2 5 2 s', '8 22 -1 2 5 2 s', '-10 26 0 4 2 1 o', '8 26 0 4 2 1 o', '-3 3 3 6 8 2 d r', '-2 12 3 4 2 2 o r', '-10 8 3 2 4 2 y r', '8 8 3 2 4 2 y r', '-5 17 -6 10 6 7 w r', '-6 22 -7 12 3 9 s r', '-4 25 -6 8 3 6 s r', '-1 28 -4 2 4 2 o', '-2 18 0 4 3 2 y r']);

// ---------------------------------------------------------------- more props, scenery, tools and hats
M.bulb = { size: .13, colors: { m: '#5b6170', l: '*#fff2a0' }, parts: { body: { boxes: ['-2 0 -2 4 3 4 m r', '-3 2 -3 6 7 6 l e'] } } };
const map = half => ({ size: .08, colors: { p: '#f3dba8', b: '#c99a5a', r: '#e8412f', g: '#5aa04a' }, parts: { body: { boxes: half ? ['0 0 0 7 11 1 p', '1 8 1 4 1 1 b', '3 3 1 1 1 1 r', '4 4 1 1 1 1 r', '5 5 1 1 1 1 r', '3 5 1 1 1 1 r', '5 3 1 1 1 1 r', '6 0 1 1 11 1 b'] : ['-7 0 0 7 11 1 p', '-7 0 1 1 11 1 b', '-5 6 1 3 3 1 g', '-4 3 1 2 1 1 b', '-2 3 1 1 1 1 b', '-1 4 1 1 1 1 b'] } } });
M.mapa = map(0); M.mapb = map(1);
M.gate = { size: .15, colors: { a: '#7a4a3a', b: '#5b6170', r: '#e8412f', y: '#ffc62b' }, parts: { body: { boxes: ['-20 0 -1 40 16 3 b r', '-19 1 1 38 3 1 a', '-19 11 1 38 3 1 a', ...[-17, -11, -5, 1, 7, 13].map(x => `${x} 0 1 4 17 2 a r`), '-5 5 2 10 6 2 y r', '-2 6 3 4 3 1 r'] } } };
M.bigshroom = { size: .15, colors: { p: '#b56ad8', q: '#e0b0f5', w: '#fff4dc', g: '#d9c8ea' }, parts: { body: { boxes: ['-2 0 -2 4 13 4 w e', '-3 0 -3 6 3 6 w e', '-8 11 -8 16 7 16 p e', '-7 11 -7 14 1 14 g e', '-5 15 1 4 3 4 q e', '2 14 -4 4 3 4 q e', '-1 16 -4 3 2 3 q e', '4 12 3 3 3 3 q e', '5 0 2 2 4 2 w', '3 3 1 5 3 5 p e'] } } };
M.fernleaf = { size: .08, colors: { g: '#3fa060', l: '#62c274' }, parts: { body: { boxes: ['0 0 0 1 3 1 g', '0 3 1 1 1 3 g', '0 4 3 1 1 3 l', '0 3 6 1 1 1 l', '1 2 0 3 1 1 l', '3 3 0 3 1 1 g', '6 2 0 1 1 1 g', '-3 2 0 3 1 1 g', '-5 3 0 3 1 1 l', '0 3 -3 1 1 3 l', '0 4 -5 1 1 3 g', '-2 3 2 2 1 1 l', '1 3 -2 2 1 1 g'] } } };
M.barrel = { size: .1, colors: { a: '#b06a3a', b: '#8a5030', m: '#7f8896' }, parts: { body: { boxes: ['-4 0 -4 8 9 8 a e', '-3 0 -3 6 9 6 a r', '-4 2 -4 8 1 8 m e', '-4 6 -4 8 1 8 m e', '-3 9 -3 6 1 6 b e'] } } };
M.starfish = { size: .07, colors: { a: '#ff8f5a', b: '#ffc49a' }, parts: { body: { boxes: ['-1 0 -1 3 1 3 b', '0 0 2 1 1 3 a', '0 0 -4 1 1 3 a', '2 0 0 3 1 1 a', '-4 0 0 3 1 1 a', '-1 0 3 3 1 1 a'] } } };
const held = (colors, boxes) => ({ size: .075, colors, parts: { body: { pivot: [0, 1.5, 0], boxes } } });
M.carrot = held({ o: '#ff8f1f', d: '#e0701a', g: '#4fb54a', l: '#7ecb4a' }, ['-1 0 -1 2 3 2 g', '0 0 0 1 4 1 l', '-3 3 -3 6 9 6 o e', '-2 11 -2 4 4 4 o e', '-1 14 -1 2 3 2 d', '-3 6 2 2 1 1 d m', '-1 9 3 2 1 1 d']);
M.anchor = held({ a: '#5b6170', b: '#8e95a3', r: '#e8412f' }, ['-1 0 -1 2 12 2 b', '-1 0 -1 2 3 2 r', '-1 3 -4 2 2 8 a', '-1 11 -5 2 2 10 a r', '-1 9 -6 2 3 2 a', '-1 9 4 2 3 2 a', '-1 12 -2 2 2 4 a']);
const hat = (colors, boxes) => ({ size: .072, colors, parts: { body: { pivot: [0, 9, 0], boxes } } });
M.flower = hat({ g: '#5aa04a', p: '#ff79b8', y: '#ffd23b', w: '#ffffff', b: '#8a6fe0' }, ['-5 15 -5 10 1 10 g r', '-4 15 -4 8 1 8 -', '-2 15 4 4 2 2 p e', '-1 16 5 2 1 2 y', '3 15 1 2 2 4 w e', '-5 15 1 2 2 4 b e', '3 15 -4 2 2 3 y e', '-5 15 -4 2 2 3 p e', '-2 15 -5 4 2 2 w e']);
M.captain = hat({ n: '#22345e', w: '#ffffff', y: '#ffc62b', d: '#14203e' }, ['-5 15 -5 10 2 10 n r', '-6 17 -6 12 3 11 w e', '-4 14 4 8 1 3 d r', '-1 16 5 3 3 1 y', '0 19 5 1 1 1 y']);

delete M.thornmum;
for (const [id, m] of Object.entries(M)) m.id = id;
export const FOLK = M;
