// Six nested places. Each is built at the scale where Max is about 1.5 units tall,
// and sits inside the next one at one tenth of its size.
const Stages = (() => {
  if (!Toys) return null;
  const { T, mat, glow, mesh, ball, box, cyl, cone, ring, pill, group, paint, bullies } = Toys;
  const TAU = Math.PI * 2;
  const candy = ['#ff4f81', '#ffd23c', '#35c3e8', '#7be05a', '#a46bff', '#ff8a2a'];
  const Stages_ = ['cake', 'table', 'garden', 'town', 'planet', 'space'];
  let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const pick = a => a[Math.floor(rnd(0, a.length))];

  function stage(o) {
    const s = { group: new T.Group(), snacks: [], solids: [], slots: [], R: 16, height: () => 0, ...o };
    s.add = (m, x = 0, z = 0, y = 0) => { m.position.set(x, s.height(x, z) + y, z); s.group.add(m); return m; };
    s.solid = (m, x, z, r, y = 0) => { s.add(m, x, z, y); s.solids.push({ m, x, z, r, w: 0, s: 1, lift: 1 }); return m; };
    // A slot is a glowing outline that wants one particular thing. gold = lights a candle, otherwise a hidden extra.
    s.slot = (type, x, z, o = {}) => { s.slots.push({ type, x, z, y: 0, s: 1, rot: [0, 0, 0], effect: 'still', gold: true, ...o }); };
    s.scatter = (n, make, min = 4, y = .1, names = ['thing']) => {
      for (let i = 0; i < n; i++) for (let t = 0; t < 60; t++) {
        const a = rnd(0, TAU), d = Math.sqrt(rnd((min / s.R) ** 2, .86)) * s.R, x = Math.sin(a) * d, z = Math.cos(a) * d;
        if (s.avoid && s.avoid(x, z)) continue;
        if (s.slots.some(q => Math.hypot(q.x - x, q.z - z) < 2.2)) continue;
        if (s.solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + .9) || s.snacks.some(q => Math.hypot(q.x - x, q.z - z) < 1.5)) continue;
        const m = make(i); s.add(m, x, z, y); m.rotation.y = rnd(0, TAU);
        s.snacks.push({ type: names[i % names.length], m, x, z, y: s.height(x, z) + y, t: rnd(0, 6), eaten: 0 });
        break;
      }
    };
    s.bullyAt = (kind, x, z, size) => {
      const m = bullies[kind](); m.scale.setScalar(size); s.add(m, x, z);
      s.bully = { kind, m, x, z, size, hx: x, hz: z, mood: 0, t: 0, a: 0 };
    };
    s.finish = () => {
      const moving = new Set([...s.snacks, ...s.solids, ...(s.bully ? [s.bully] : []), ...(s.cars || [])].map(q => q.m));
      const still = s.group.children.filter(c => !moving.has(c));
      moving.forEach(m => { const { position: p, quaternion: q, scale: k } = m, was = [p.clone(), q.clone(), k.clone()]; p.set(0, 0, 0); q.identity(); k.set(1, 1, 1); s.group.remove(m); Toys.bake(m); s.group.add(m); p.copy(was[0]); q.copy(was[1]); k.copy(was[2]); });
      Toys.bake(s.group, still);
      const n = Stages_.indexOf(s.name), box3 = new T.Box3(), v = new T.Vector3();
      [['s', s.snacks], ['b', s.solids]].forEach(([c, list]) => list.forEach((q, i) => {
        const p = q.m.position.clone(), r = q.m.quaternion.clone(); q.m.position.set(0, 0, 0); q.m.quaternion.identity(); q.m.updateMatrixWorld(true);
        box3.setFromObject(q.m).getSize(v); q.m.position.copy(p); q.m.quaternion.copy(r);
        q.id = n + c + i; q.h = v.y; q.rad = Math.max(v.x, v.z) / 2; q.type = q.type || 'big'; if (c === 'b') q.name = q.id;
      }));
      return s;
    };
    return s;
  }

  function cake() {
    const s = stage({ name: 'cake', R: 14.6, sky: ['#ff8fb8', '#ffe1cf'], light: '#fff1e0', step: 0 });
    const frost = '#ff9cc4', cream = '#fff3e2';
    s.group.add(cyl(16, 16, .8, frost, 0, -.4, 0, 72), cyl(15.6, 15.6, 4.2, '#c9793f', 0, -2.9, 0, 72), cyl(15.9, 15.9, .8, cream, 0, -5.2, 0, 72), cyl(15.6, 15.6, 4.4, '#c9793f', 0, -7.8, 0, 72));
    for (let i = 0; i < 44; i++) {
      const a = i / 44 * TAU, l = 1 + (i * 7 % 5) * .55;
      s.group.add(pill(.95, l, frost, Math.sin(a) * 15.6, -.7 - l / 2, Math.cos(a) * 15.6));
    }
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU, g = group(ball(1.5, cream, 0, .5, 0, 1, .6, 1), ball(1.05, cream, 0, 1.2, 0, 1, .65, 1), cone(.6, 1.1, cream, 0, 2, 0));
      g.position.set(Math.sin(a) * 15.3, 0, Math.cos(a) * 15.3); s.group.add(g);
    }
    s.candles = [];
    for (let i = 0; i < 6; i++) {
      const a = (i + .5) / 6 * TAU, c = candy[i];
      const tall = i === 5 ? 4.6 : 11, wax = mesh(new T.CylinderGeometry(.85, .85, tall, 28), new T.MeshStandardMaterial({ roughness: .6, map: paint(64, 64, (x, w, h) => { x.fillStyle = '#fffaf2'; x.fillRect(0, 0, w, h); x.fillStyle = c; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(0, h * (k + .5)); x.lineTo(w, h * (k + 1.5) - h * .5 + h * .5); x.lineTo(w, h * (k + 2) - h * 0); x.lineTo(0, h * (k + 1)); x.fill(); } }, 1, i === 5 ? 2 : 5) }), 0, tall / 2, 0);
      const flame = group(ball(.72, glow('#ff9a1f'), 0, .8, 0, 1, 1.7, 1), ball(.46, glow('#fff3a8'), 0, .5, .42, 1, 1.45, 1));
      flame.position.y = tall + .9; flame.children.forEach(f => { f.castShadow = false; });
      const g = group(wax, ball(1.25, cream, 0, .15, 0, 1, .4, 1), cyl(.08, .08, .9, '#2a1430', 0, tall + .4, 0, 8), flame);
      s.solid(g, Math.sin(a) * 9.4, Math.cos(a) * 9.4, 1.1);
      s.solids[s.solids.length - 1].lift = 0;
      s.candles.push({ g, flame, top: tall + 1.6, on: 0, want: 0, x: Math.sin(a) * 9.4, z: Math.cos(a) * 9.4 });
    }
    const berry = r => {
      const g = group(ball(r, '#e8232f', 0, r * .85, 0, 1, 1.05, 1));
      for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .25 + (i % 5) * .32, k = Math.sqrt(Math.max(0, 1 - ((y - .85) / 1.05) ** 2)); g.add(ball(r * .055, '#ffd98a', Math.sin(a) * k * r, y * r, Math.cos(a) * k * r)); }
      for (let i = 0; i < 6; i++) { const l = ball(r * .42, '#3f9d3a', Math.sin(i / 6 * TAU) * r * .38, r * 1.83, Math.cos(i / 6 * TAU) * r * .38, 1, .22, .5); l.rotation.y = i / 6 * TAU + 1.57; g.add(l); }
      return g;
    };
    s.berry = berry;
    s.solid(berry(1.9), -4.6, -3.6, 1.9); s.solid(berry(1.5), 11.2, .3, 1.5); s.solid(berry(1.7), -11.3, .8, 1.7);
    s.slot('star', s.candles[5].x, s.candles[5].z, { y: 4.4, s: 1.9, effect: 'flame' });
    s.slot('tree', 7.6, -8.4, { s: 1.9, gold: false });
    s.scatter(30, i => { const p = pill(.2, .62, candy[i % 6], 0, .12, 0); p.rotation.z = Math.PI / 2; return group(p); }, 3, .16, ['sprinkle']);
    s.bullyAt('ladybug', 4.5, -6.5, 2.6);
    s.inNext = [0, 1.06, 0]; s.land = [2.6, 0, 2.3]; s.shell = 1.9;
    return s.finish();
  }

  function table() {
    const s = stage({ name: 'table', R: 15.4, sky: ['#5cc3ee', '#dff6ff'], light: '#fff6e0', step: 1 });
    const cloth = paint(64, 64, (c, w, h) => { c.fillStyle = '#fffdf7'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(33,166,178,.5)'; c.fillRect(0, 0, w / 2, h); c.fillRect(0, 0, w, h / 2); }, 9, 9);
    const top = mesh(new T.CylinderGeometry(16, 16, .5, 72), [mat('#21a6b2'), new T.MeshStandardMaterial({ map: cloth, roughness: .85 }), mat('#8a5a34')], 0, -.25, 0);
    s.group.add(top, cyl(15.3, 15.3, .9, '#8a5a34', 0, -.95, 0, 48), cyl(1.6, 2.4, 11, '#8a5a34', 0, -6.8, 0));
    for (let i = 0; i < 48; i++) s.group.add(ball(1.05, '#21a6b2', Math.sin(i / 48 * TAU) * 15.8, -.75, Math.cos(i / 48 * TAU) * 15.8, 1, 1.1, 1));
    s.group.add(cyl(2.5, 1.9, .14, '#ffffff', 0, .05, 0, 48));
    const mug = c => { const h = ring(.75, .2, c, 1.55, 1.5, 0); h.rotation.x = 0; return group(cyl(1.4, 1.2, 2.8, c, 0, 1.4, 0), cyl(1.2, 1.2, .1, '#6b3a1e', 0, 2.78, 0), h); };
    s.solid(mug('#ffd23c'), -7, -4, 1.7); s.solid(mug('#ff4f81'), 8.5, 5.5, 1.7);
    s.solid(group(box(2.2, 3.8, 1.7, '#7be05a', 0, 1.9, 0), box(2.24, 1.3, 1.74, '#ffffff', 0, 1.9, 0), ball(.55, '#ff8a2a', 0, 1.9, .75, 1, 1, .5), cyl(.3, .3, .06, '#2a1430', .3, 3.82, .1, 16)), 6.5, -6.5, 1.6);
    s.solids[s.solids.length - 1].lift = 0;
    s.slot('sprinkle', 6.8, -6.4, { y: 3.8, s: 2.1, rot: [0, 0, 1.35], effect: 'juice' });
    s.group.add(cyl(1.5, 1.3, .14, '#ffd23c', -3, .07, 11.6, 40)); s.slot('car', -3, 11.6, { y: .14, s: 1.35, gold: false, effect: 'drive' });
    s.solid(group(cyl(2.7, 1.9, .3, '#ffffff', 0, .15, 0), ...[0, 1, 2, 3].map(i => { const d = ring(.8, .42, ['#ff9cc4', '#6b3a1e', '#fff3e2', '#ff9cc4'][i], i % 2 * .3, .65 + i * .62, 0); return d; })), -8.5, 6, 2.6);
    const kinds = [
      () => { const g = group(cyl(.55, .55, .2, '#d9974f', 0, .1, 0)); for (let i = 0; i < 6; i++) g.add(ball(.09, '#4a2412', Math.sin(i * 2.4) * .34, .22, Math.cos(i * 2.4) * .34)); return g; },
      () => group(cyl(.42, .3, .45, candy[Math.floor(rnd(0, 6))], 0, .22, 0, 16), ball(.46, '#ff9cc4', 0, .55, 0, 1, .7, 1), ball(.14, '#e8232f', 0, .93, 0)),
      () => { const g = group(); for (let i = 0; i < 7; i++) g.add(ball(.23, '#8b4bd6', Math.sin(i * 2.4) * .27, .22 + (i > 3 ? .3 : 0), Math.cos(i * 2.4) * .27)); g.add(cyl(.04, .04, .4, '#3f9d3a', 0, .8, 0, 6)); return g; },
      () => group(ball(.36, '#e8232f', 0, .5, 0, 1.08, .8, 1.08), ball(.27, '#e8232f', 0, .28, 0, 1, 1, 1), ball(.24, '#3f9d3a', 0, .78, 0, 1.2, .35, 1.2), cyl(.03, .03, .2, '#3f9d3a', 0, .9, 0, 6))
    ];
    kinds.push(() => group(ring(.42, .2, '#ff9cc4', 0, .24, 0), ...[0, 1, 2, 3, 4, 5].map(i => ball(.06, candy[i], Math.sin(i * 1.05) * .42, .43, Math.cos(i * 1.05) * .42))));
    s.scatter(30, i => kinds[i % 5](), 5, .1, ['cookie', 'cupcake', 'grapes', 'berry', 'donut']);
    s.bullyAt('cat', -2, -9.5, 3.4);
    s.inNext = [0, 1.36, 0]; s.land = [2.7, 0, 2.6]; s.shell = 1.9;
    return s.finish();
  }

  const tree = (h, c = '#3f9d3a') => group(cyl(h * .07, h * .1, h * .45, '#8a5a34', 0, h * .2, 0, 12), ball(h * .3, c, 0, h * .6, 0), ball(h * .22, c, h * .2, h * .5, h * .06), ball(h * .2, c, -h * .18, h * .52, -h * .05), ball(h * .2, c, 0, h * .84, 0));
  const house = (k, wall, roof) => {
    const r = cone(k * .86, k * .6, roof, 0, k * 1.1, 0, 4); r.rotation.y = Math.PI / 4;
    return group(box(k, k * .82, k, wall, 0, k * .41, 0), r, box(k * .22, k * .4, .04 * k, '#7a3b1d', 0, k * .2, k * .5), box(k * .2, k * .2, .04 * k, '#ffe9a0', -k * .3, k * .48, k * .5), box(k * .2, k * .2, .04 * k, '#ffe9a0', k * .3, k * .48, k * .5), box(k * .14, k * .4, k * .14, '#c4573a', k * .26, k * 1.15, -k * .1));
  };

  function garden() {
    const s = stage({ name: 'garden', R: 17.4, sky: ['#49b4f0', '#e6f8ff'], light: '#fff8e4', step: 2 });
    s.group.add(cyl(19.6, 19.6, .8, '#79c84b', 0, -.4, 0, 72));
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * TAU; if (Math.cos(a) < -.86) continue;
      const p = group(box(.75, 2, .2, '#ffffff', 0, 1, 0), cone(.53, .5, '#ffffff', 0, 2.25, 0, 4)); p.children[1].rotation.y = Math.PI / 4; p.children[1].scale.z = .3;
      p.position.set(Math.sin(a) * 19, 0, Math.cos(a) * 19); p.rotation.y = a; s.group.add(p);
    }
    const h = house(11, '#ffe2b0', '#d9483b'); s.solid(h, 0, -21, 7.6);
    s.solid(tree(6), -10, -7, 1.1); s.solid(tree(7, '#57b03c'), 11, -8, 1.2); s.solid(tree(5.4), 12.5, 6, 1); s.solid(tree(6.4, '#57b03c'), -12.5, 7, 1.1);
    s.solid(group(cyl(3, 3, .7, '#4a7fe0', 0, .35, 0), cyl(2.7, 2.7, .1, '#7fdcff', 0, .68, 0), ball(.5, '#ffd23c', .8, .95, .5), ball(.3, '#ffd23c', .8, 1.4, .7)), -6.5, 11, 3.1);
    for (let i = 0; i < 60; i++) { const a = rnd(0, TAU), d = rnd(4, 18), f = group(cyl(.03, .03, .4, '#3f9d3a', 0, .2, 0, 5), ball(.13, pick(candy), 0, .42, 0, 1, .6, 1)); s.add(f, Math.sin(a) * d, Math.cos(a) * d); }
    s.solid(group(cyl(.16, .2, 2.3, '#8a5a34', 0, 1.15, 0, 12), box(1.5, .12, 1.5, '#8a5a34', 0, 2.3, 0)), -7, .6, .45); s.solids[s.solids.length - 1].lift = 0;
    s.slot('house', -7, .6, { y: 2.36, s: 1.25, effect: 'birds' });
    s.group.add(cyl(1.6, 1.8, .25, '#b9c4d6', 7.2, .12, 7.6, 32)); s.slot('rocket', 7.2, 7.6, { y: .3, s: 1.7, gold: false, effect: 'launch' });
    const gift = c => { const g = group(box(.9, .75, .9, c, 0, .38, 0), box(.92, .77, .2, '#ffffff', 0, .38, 0), box(.2, .77, .92, '#ffffff', 0, .38, 0)); for (const q of [-1, 1]) { const b = ring(.17, .06, '#ffffff', q * .17, .9, 0); b.rotation.x = 0; g.add(b); } return g; };
    const kinds = [
      i => gift(candy[i % 6]),
      () => group(ball(.5, '#ffffff', 0, .5, 0), ring(.44, .1, '#ff4f81', 0, .5, 0), ring(.36, .1, '#35c3e8', 0, .82, 0), ring(.36, .1, '#ffd23c', 0, .2, 0)),
      () => group(cyl(.14, .19, .5, '#fff3e2', 0, .25, 0, 14), ball(.42, '#e8232f', 0, .5, 0, 1, .7, 1), ball(.09, '#ffffff', .2, .72, .15), ball(.09, '#ffffff', -.16, .75, .1), ball(.08, '#ffffff', 0, .72, -.2)),
      i => group(ball(.42, candy[(i * 3) % 6], 0, 1.35, 0, 1, 1.2, 1), cyl(.015, .015, .95, '#ffffff', 0, .45, 0, 5))
    ];
    s.scatter(28, i => kinds[i % 4](i), 4.6, .1, ['gift', 'ball', 'mushroom', 'balloon']);
    s.bullyAt('rex', 5.5, -9, 3.2);
    s.inNext = [0, .1, 0]; s.land = [2.9, 0, 2.4]; s.shell = 2.15;
    return s.finish();
  }

  function town() {
    const s = stage({ name: 'town', R: 17.2, sky: ['#3aa0e8', '#ffeecb'], light: '#fff0cf', step: 3 });
    s.group.add(cyl(19.4, 19.6, .7, '#8fd05a', 0, -.35, 0, 72));
    for (const r of [5.2]) { const m = mesh(new T.RingGeometry(r - .75, r + .75, 72), '#5c5a70', 0, .02, 0); m.rotation.x = -Math.PI / 2; s.group.add(m); const l = mesh(new T.RingGeometry(r - .06, r + .06, 72), '#ffe9a0', 0, .035, 0); l.rotation.x = -Math.PI / 2; s.group.add(l); }
    for (let i = 0; i < 4; i++) { const r = box(1.5, .03, 6.2, '#5c5a70', Math.sin((i + .5) / 4 * TAU) * 8.7, .01, Math.cos((i + .5) / 4 * TAU) * 8.7); r.rotation.y = (i + .5) / 4 * TAU; s.group.add(r); }
    const RAIL = 12.2;
    for (const q of [-.42, .42]) { const m = ring(RAIL + q, .06, '#8d93a8', 0, .14, 0); s.group.add(m); }
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, b = box(1.4, .09, .4, '#a8703f', Math.sin(a) * RAIL, .05, Math.cos(a) * RAIL); b.rotation.y = a; s.group.add(b); }
    s.avoid = (x, z) => Math.abs(Math.hypot(x, z) - RAIL) < 1.5;
    const wheels = (g, broken) => { for (const x of [-.45, .45]) for (const z of [-.5, .5]) { if (broken && x > 0 && z > 0) continue; const w = cyl(.24, .24, .14, '#2a1430', x, .4, z, 18); w.rotation.z = Math.PI / 2; g.add(w); } return g; };
    const engine = wheels(group(box(.95, .4, 1.8, '#d9483b', 0, .7, 0), box(.9, .95, .7, '#d9483b', 0, 1.2, -.5), box(1.1, .14, .9, '#ffd23c', 0, 1.74, -.5), cyl(.2, .16, .6, '#2a1430', 0, 1.5, .55, 16), cyl(.3, .2, .2, '#ffd23c', 0, 1.85, .55, 16), Toys.eyes(1.02, .82, .2, .15)), true);
    const boiler = cyl(.42, .42, 1.1, '#29a0d8', 0, 1.05, .4, 24); boiler.rotation.x = Math.PI / 2; engine.add(boiler);
    s.rail = RAIL;
    s.cars = [engine, ...['#ffd23c', '#7be05a', '#a46bff'].map(c => wheels(group(box(.95, .5, 1.6, c, 0, .78, 0), box(.75, .06, 1.4, '#8a5a34', 0, 1.04, 0))))].map((m, i) => { s.add(m); return { m, i }; });
    s.stuck = 2.72;
    s.slot('cookie', Math.sin(s.stuck) * RAIL, Math.cos(s.stuck) * RAIL, { host: 'engine', at: [.5, .55, .5], s: .95, rot: [0, 0, -Math.PI / 2], effect: 'train' });
    s.group.add(cyl(1.1, 1.3, .7, '#ffffff', 0, .35, 8.7, 32), cyl(1.35, 1.45, .2, '#c9b6e8', 0, .1, 8.7, 32)); s.slot('cupcake', 0, 8.7, { y: .7, s: 2.3, gold: false, effect: 'spin' });
    const tower = (w, h, c) => {
      const win = paint(64, 64, (x, a, b) => { x.fillStyle = c; x.fillRect(0, 0, a, b); x.fillStyle = '#fff2b8'; for (const i of [8, 38]) for (const j of [8, 38]) x.fillRect(i, j, 18, 18); }, 2, Math.round(h * .8));
      const side = new T.MeshStandardMaterial({ map: win, roughness: .6 }), top = mat(c);
      return group(mesh(new T.BoxGeometry(w, h, w), [side, side, top, top, side, side], 0, h / 2, 0), box(w * .5, .4, w * .5, '#ffffff', 0, h + .2, 0), cyl(.05, .05, 1.2, '#2a1430', 0, h + .9, 0, 6), ball(.13, glow('#ff4f81'), 0, h + 1.5, 0));
    };
    [[8.6, 0, 2, 7.5, '#e9607a'], [-8.6, -.8, 2.2, 6, '#4a7fe0'], [.5, -8.7, 2.1, 9, '#8b6be0'], [-14.8, -5, 2.1, 8, '#28a99a'], [14.8, -5.500, 2.2, 6.6, '#f0913a'], [4.6, -15, 2, 8.4, '#e9607a'], [-5.6, -15, 2.2, 6.6, '#f0913a'], [-14.5, 7, 2, 5.4, '#8b6be0'], [14.8, 6.5, 2, 6.4, '#4a7fe0']].forEach(([x, z, w, h, c]) => s.solid(tower(w, h, c), x, z, w * .72));
    const car = c => { const g = group(box(.66, .3, 1.25, c, 0, .3, 0), box(.56, .28, .62, '#dff6ff', 0, .58, -.05), box(.5, .06, .55, c, 0, .74, -.05)); for (const x of [-.34, .34]) for (const z of [-.38, .38]) { const w = cyl(.17, .17, .1, '#2a1430', x, .17, z, 16); w.rotation.z = Math.PI / 2; g.add(w); } return g; };
    const bus = () => { const g = group(box(.8, .8, 1.9, '#ffc21a', 0, .6, 0), box(.84, .28, 1.7, '#dff6ff', 0, .72, 0)); for (const x of [-.4, .4]) for (const z of [-.6, .6]) { const w = cyl(.2, .2, .12, '#2a1430', x, .2, z, 16); w.rotation.z = Math.PI / 2; g.add(w); } return g; };
    const kinds = [i => car(candy[i % 6]), () => tree(1.5), i => house(.95, ['#ffe2b0', '#ffd0dc', '#d6ecff'][i % 3], ['#d9483b', '#4a7fe0', '#8b6be0'][i % 3]), i => i % 8 === 3 ? bus() : car(candy[(i + 2) % 6])];
    s.scatter(34, i => kinds[i % 4](i), 4.4, .04, ['car', 'tree', 'house', 'car']);
    s.bullyAt('robot', -3.5, -9, 3.4);
    s.inNext = [0, .7, 0]; s.land = [3.5, 0, 3]; s.shell = 2.5;
    return s.finish();
  }

  function planet() {
    const B = 34;
    const s = stage({ name: 'planet', R: 19, sky: ['#1d55c4', '#9fe0ff'], light: '#ffffff', step: 4, height: (x, z) => Math.sqrt(Math.max(0, B * B - x * x - z * z)) - B });
    const tilt = (m, x, z) => { m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, s.height(x, z) + B, z).normalize()); return m; };
    s.group.add(mesh(new T.SphereGeometry(B, 96, 64), new T.MeshStandardMaterial({ color: '#1f8fdc', roughness: .45 }), 0, -B, 0));
    const land = (x, z, r, c = '#7cc84f') => { const g = group(ball(r * 1.12, '#ffe3a0', 0, -.05, 0, 1, .16, 1), ball(r, c, 0, .02, 0, 1, .24, 1)); s.add(g, x, z); tilt(g, x, z); return g; };
    land(0, 0, 2.6);
    const peak = (h, c, snow) => group(cone(h * .55, h, c, 0, h * .42, 0, 9), cone(h * .2, h * .37, snow, 0, h * .745, 0, 9), cone(h * .36, h * .6, c, h * .42, h * .24, h * .1, 8));
    [[-8, -6, 3.2, 4.6], [9, -8, 3, 4], [-11.5, 5.500, 2.8, 3.6], [1.500, -14.5, 3.4, 5]].forEach(([x, z, r, h]) => { land(x, z, r); const m = peak(h, '#8b7aa8', '#ffffff'); s.solid(m, x, z, h * .5); tilt(m, x, z); });
    land(11, 6, 3.1, '#b8b05a'); const v = group(cyl(.8, 2.1, 3, '#7a4a3c', 0, 1.3, 0), cyl(.7, .7, .1, glow('#ff7a1a'), 0, 2.8, 0), ball(.01, '#e9e2f0', 0, 2.8, 0)); s.solid(v, 11, 6, 2); tilt(v, 11, 6);
    s.solids[s.solids.length - 1].lift = 0; s.slot('ball', 11, 6, { y: 2.3, s: 1.75, effect: 'plug' });
    land(4, 12.500, 2.2); s.slot('mushroom', 4, 12.500, { y: .4, s: 2.6, gold: false, effect: 'spin' });
    // Continents on the far side, for when the whole planet comes into view.
    for (let i = 0; i < 34; i++) { const y = 1 - (i + .5) / 34 * 2, a = i * 2.4, k = Math.sqrt(1 - y * y); if (y > .74) continue; const r = rnd(4, 9), n = new T.Vector3(Math.sin(a) * k, y, Math.cos(a) * k), m = ball(r, i % 5 ? '#7cc84f' : '#ffe3a0', 0, 0, 0, 1, .14, rnd(.6, 1.1)); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); m.position.copy(n.multiplyScalar(B)).y -= B; s.group.add(m); }
    const kinds = [
      () => { const q = cone(.42, 1, '#ffffff', 0, .95, .02, 4); q.scale.z = .15; return group(ball(.5, '#c4573a', 0, .16, 0, 1.2, .5, .55), cyl(.03, .03, 1.2, '#7a3b1d', 0, .8, 0, 6), q); },
      () => group(ball(.42, '#ffffff', 0, .8, 0), ball(.32, '#ffffff', .4, .72, 0), ball(.34, '#ffffff', -.4, .74, .05)),
      () => group(cone(.55, .95, '#e6fbff', 0, .4, 0, 6), cone(.35, .6, '#c4f0ff', .4, .25, .1, 5)),
      () => { const g = group(ball(.6, '#ffe3a0', 0, 0, 0, 1, .22, 1), cyl(.05, .07, .8, '#8a5a34', 0, .45, 0, 7)); for (let i = 0; i < 5; i++) { const l = ball(.3, '#3f9d3a', Math.sin(i / 5 * TAU) * .24, .86, Math.cos(i / 5 * TAU) * .24, .4, .18, 1); l.rotation.y = i / 5 * TAU; g.add(l); } return g; }
    ];
    s.scatter(28, i => kinds[i % 4](), 5, .05, ['boat', 'cloud', 'ice', 'palm']);
    s.snacks.forEach(k => { const y = k.m.rotation.y; tilt(k.m, k.x, k.z); k.m.rotateY(y); });
    s.bullyAt('whale', -6, 13.5, 3.2);
    s.inNext = [0, 3.7, 0]; s.land = [5.2, 0, 1.6]; s.shell = 3.7;
    return s.finish();
  }

  function space() {
    const s = stage({ name: 'space', R: 18, sky: ['#160a3a', '#4a1d7a'], light: '#ffe9ff', step: 5, stars: 1 });
    const sun = ball(3, glow('#ffc21a'), 0, .8, 0); sun.castShadow = false;
    const halo = ball(3.5, new T.MeshBasicMaterial({ color: '#ff9a1f', transparent: true, opacity: .28, depthWrite: false }), 0, .8, 0); halo.castShadow = false;
    s.solid(group(sun, halo, Toys.eyes(1.5, 2.75, .8, .45)), -9, -7, 3.6);
    const sat = group(ball(2.1, '#e8b45a', 0, .8, 0), ring(3.1, .3, '#ff8fb8', 0, .8, 0), ring(3.8, .18, '#ffd9a8', 0, .8, 0)); sat.children[1].scale.z = sat.children[2].scale.z = .25; sat.rotation.z = .35; s.solid(sat, 10, -6, 3.4);
    s.solid(group(ball(2.2, '#e9607a', 0, .8, 0), Toys.eyes(1.4, 1.95, .6, .36), ball(.3, '#7a1230', 0, .35, 2.1, 1, .5, .4)), -9.5, 6.5, 2.6); s.solids[s.solids.length - 1].lift = 0;
    s.slot('donut', -9.5, 6.5, { y: -.9, s: 6.9, squash: .5, tilt: .22, effect: 'spin' });
    s.slot('gift', 6.5, 9.5, { y: .4, s: 2.6, gold: false, effect: 'party' });
    const star = () => { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .26 : .6, a = i / 10 * TAU; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return group(mesh(Toys.geo('star', () => new T.ExtrudeGeometry(sh, { depth: .16, bevelSize: .06, bevelThickness: .06, bevelSegments: 2 })), mat('#ffd23c', { emissive: '#c07a00' }), 0, .8, 0)); };
    const kinds = [
      star,
      i => { const g = group(ball(.55, candy[i % 6], 0, .8, 0), ring(.5, .09, '#ffffff', 0, .8, 0)); g.rotation.z = .4; return g; },
      () => group(ball(.52, '#cfd2de', 0, .8, 0), ball(.16, '#a5a9bb', .25, 1.12, .3, 1, 1, .5), ball(.12, '#a5a9bb', -.2, .75, .46, 1, 1, .5)),
      () => { const r = group(pill(.24, .5, '#ffffff', 0, .85, 0), cone(.25, .4, '#ff4f81', 0, 1.42, 0), ball(.12, '#35c3e8', 0, 1, .2)); for (let i = 0; i < 3; i++) { const f = box(.06, .34, .3, '#ff4f81', Math.sin(i / 3 * TAU) * .27, .5, Math.cos(i / 3 * TAU) * .27); f.rotation.y = i / 3 * TAU; r.add(f); } r.rotation.z = .3; return r; }
    ];
    s.scatter(30, i => kinds[i % 4](i), 6, 0, ['star', 'world', 'moon', 'rocket']);
    s.bullyAt('ufo', 4.5, -8.5, 3.2);
    const glass = ball(20.500, mat('#c9a8ff', { transparent: true, opacity: .26, roughness: .05, depthWrite: false }), 0, 0, 0); glass.castShadow = glass.receiveShadow = false; glass.visible = false; s.group.add(glass); s.glass = glass;
    s.inNext = [0, 2.1, 0]; s.land = [0, 0, 5.4]; s.shell = 2.3;
    return s.finish();
  }
  return { build: { cake, table, garden, town, planet, space }, order: Stages_, reseed: n => { seed = n; } };
})();
