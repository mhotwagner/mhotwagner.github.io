(() => {
  const $ = id => document.getElementById(id), msg = $('msg');
  if (!window.THREE || !Toys || !Stages) { msg.textContent = 'The 3D part did not load. Check the connection and open this again.'; return; }
  const { T, ball, glow, group, bullies, grump, hero, bake } = Toys;

  // ---- the rules, all in one place ----
  const S = 10;            // each size is ten times the last
  const NEED = 12;         // munches before a new size opens
  const LIFT = 2.1;        // Max can lift anything up to this tall, measured against himself
  const REACH = 3.4;
  const BOSS = [            // one per size: health, how it attacks, and the power its hat gives
    { hp: 3, move: 'charge' }, { hp: 4, move: 'leap' }, { hp: 5, move: 'ring' },
    { hp: 5, move: 'shots', shot: '#e8232f' }, { hp: 5, move: 'ring' }, { hp: 7, move: 'shots', shot: '#8ee06b' }
  ];
  const POWERS = ['fly', 'dash', 'roar', 'fist', 'splash', 'beam'];
  const WORDS = ['ONE!', 'TWO!', 'THREE!', 'FOUR!', 'FIVE!', 'SIX!!!'];
  const KEY = 'max-world-1';

  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, mod = n => ((n % 6) + 6) % 6;
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const turn = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * clamp(t); };

  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { msg.textContent = 'This device could not start 3D graphics.'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, .3, 9000);
  scene.fog = new T.Fog('#fff', 60, 900);
  const hemi = new T.HemisphereLight('#ffffff', '#c9a08a', 1.7), sun = new T.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-9, 20, 11); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 60 });
  scene.add(hemi, sun);

  // ---- hat pictures for the power button, drawn once with the game's own renderer ----
  const hatPics = (() => {
    const sc = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 20), l = new T.DirectionalLight('#fff', 2.4); l.position.set(-2, 4, 5); sc.add(l, new T.HemisphereLight('#fff', '#c9a08a', 1.8));
    c.position.set(.9, 1.35, 3.9); c.lookAt(0, .62, 0); renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.setClearColor('#ffffff', 1);
    return Stages.order.map((_, i) => { const m = bullies[['ladybug', 'cat', 'rex', 'robot', 'whale', 'ufo'][i]](); sc.add(m); renderer.render(sc, c); const u = $('c').toDataURL('image/png'); sc.remove(m); return u; });
  })();

  // ---- sky ----
  const sky = new T.Mesh(new T.SphereGeometry(6000, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b;varying vec3 p;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.25,.55,p.y)),1.);\n#include <colorspace_fragment>\n}'
  }));
  sky.renderOrder = -2; scene.add(sky);
  const dots = new Float32Array(1500);
  for (let i = 0; i < 500; i++) V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(5000).toArray(dots, i * 3);
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dots, 3)), new T.PointsMaterial({ color: '#fff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  stars.renderOrder = -1; scene.add(stars);

  // ---- the six places, in a ring: past space comes the cake again ----
  const places = Stages.order.map(n => Stages.build[n]()), START = V(0, 0, 6.4);
  const A = i => V(...places[mod(i)].inNext), cake = places[0], marble = places[5].glass; marble.visible = true;
  const SOURCE = {}; // which size each kind of thing comes from, for hints
  const library = {}; // pristine copies, so anything can be cloned, saved and brought back
  const seat = (p, m, x, z, y = 0) => { // stands something on the ground of a place, upright even on the round planet
    m.position.set(x, p.height(x, z) + y, z);
    if (p.name === 'planet') m.quaternion.setFromUnitVectors(UP, V(x, p.height(x, z) + 34, z).normalize());
  };
  places.forEach((p, i) => {
    p.i = i; p.root = p.group; scene.add(p.root); p.props = []; p.grumps = []; p.shots = []; p.waves = []; p.next = 6; p.mem = i ? V(...places[i - 1].land) : START.clone();
    p.hole = { m: null, x: places[mod(i - 1)].inNext[0], z: places[mod(i - 1)].inNext[2], r: places[mod(i - 1)].shell, w: 0 };
    p.snacks.forEach(q => { SOURCE[q.type] ??= i; }); [...p.snacks, ...p.solids].forEach(q => { const m = q.m.clone(); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.setScalar(1); library[q.id] = { m, h: q.h, rad: q.rad, type: q.type }; });
    p.bully.hp = BOSS[i].hp; p.bully.cool = 2.5; p.bully.wind = 0;
    p.bully.pips = Array.from({ length: BOSS[i].hp }, (_, n) => { const b = ball(.17, glow('#ff3b52'), 0, 0, 0); b.castShadow = false; p.root.add(b); return b; });
  });
  const make = (id, s = 1) => { const m = library[id].m.clone(); m.scale.setScalar(s); return m; };
  const sample = type => Object.keys(library).find(id => library[id].type === type);

  // ---- glowing outlines: each wants one thing, usually from another size ----
  const ghostGold = new T.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: .5, depthWrite: false }), ghostBlue = new T.MeshBasicMaterial({ color: '#8df1ff', transparent: true, opacity: .45, depthWrite: false });
  const beamGeo = new T.CylinderGeometry(.4, .4, 9, 20, 1, true), beamFade = Toys.paint(4, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  const slots = places.flatMap((p, i) => p.slots.map((q, n) => ({ ...q, k: i, p, id: i + ':' + n, done: false, open: true, t: 0 })));
  slots.forEach(q => {
    const under = q.p.solids.find(b => dist(b, q) < .6 && !q.host); q.reach = under ? under.r + .6 : 0;
    const host = q.host ? q.p.cars[0].m : q.p.root, holder = new T.Group(); host.add(holder); q.holder = holder;
    if (q.host) holder.position.set(...q.at); else { seat(q.p, holder, q.x, q.z); holder.translateY(q.y); }
    const g = make(sample(q.type)); g.traverse(o => { if (o.isMesh) { o.material = q.gold ? ghostGold : ghostBlue; o.castShadow = o.receiveShadow = false; o.renderOrder = 3; } });
    q.pose = m => { m.position.set(0, 0, 0); m.scale.set(q.s, q.s * (q.squash || 1), q.s); m.rotation.set(q.tilt || 0, 0, 0); m.rotation.x += q.rot[0]; m.rotation.y += q.rot[1]; m.rotation.z += q.rot[2]; };
    q.pose(g); q.ghost = g; holder.add(g);
    const beam = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: q.gold ? '#fff0a0' : '#a8f6ff', alphaMap: beamFade, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false, fog: false })); beam.position.y = 4.5; beam.visible = !q.host; holder.add(beam); q.beam = beam;
  });
  const slotAt = q => { if (!q.host) return q; const m = q.p.cars[0].m; return { x: m.position.x, z: m.position.z }; };
  const train = slots.find(q => q.effect === 'train'), plug = slots.find(q => q.effect === 'plug'), last = slots.find(q => q.effect === 'flame');

  // ---- Max ----
  const me = hero(); scene.add(me.root); const hands = new T.Group(); me.body.add(hands);
  const shield = ball(1.25, new T.MeshBasicMaterial({ color: '#bff4ff', transparent: true, opacity: .25, depthWrite: false }), 0, .9, 0); shield.castShadow = shield.receiveShadow = false; shield.visible = false; me.root.add(shield);
  if (document.fonts) document.fonts.load('40px "Titan One"').then(() => { const m = hero(); me.badge.material.map = m.badge.material.map; }).catch(() => {});
  const HEADS = [.86, 1.18, 1.28, 1.36, 1.02, 1.05], tower = places.map((p, i) => { const g = new T.Group(), pet = bake(bullies[p.bully.kind]()); g.add(pet); g.visible = false; return { g, i, s: 0, want: 0 }; });
  function stack() { // the hat in use rides lowest
    tower.forEach(t => { t.g.removeFromParent(); t.g.visible = false; });
    const order = [st.hat, ...st.hats.filter(h => h !== st.hat)].filter(h => h >= 0); let host = me.head, y = 0;
    order.forEach((h, n) => { const t = tower[h]; host.add(t.g); t.g.position.set(0, y, 0); t.g.visible = true; t.want = n ? .84 : .74; host = t.g; y = HEADS[h]; });
  }

  // ---- a pool of little balls: crumbs, dust, smoke, sparks and sky letters ----
  const POOL = 900, bits = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ fog: false }), POOL), specks = [];
  bits.instanceMatrix.setUsage(T.DynamicDrawUsage); bits.frustumCulled = false; scene.add(bits);
  const M4 = new T.Matrix4(), Q0 = new T.Quaternion(), col = new T.Color();
  for (let i = 0; i < POOL; i++) { bits.setColorAt(i, col.set('#fff')); specks.push({ life: 0, p: V(), v: V(), r: 0, g: 0, max: 1, to: null }); }
  let nextBit = 0;
  const speck = (p, v, r, color, life, g = 14) => { let q; for (let i = 0; i < POOL; i++) { nextBit = (nextBit + 1) % POOL; q = specks[nextBit]; if (!q.to || q.life <= 0) break; } q.p.copy(p); q.v.copy(v); q.r = r; q.g = g; q.life = q.max = life; q.to = null; bits.setColorAt(nextBit, col.set(color)); bits.instanceColor.needsUpdate = true; return q; };
  const burst = (p, n, speed, r, colors, life, g) => { for (let i = 0; i < n; i++) speck(p, V(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize().multiplyScalar(speed * (.5 + Math.random() * .6)), r * (.6 + Math.random() * .7), colors[i % colors.length], life * (.6 + Math.random() * .5), g); };
  const near = (x, y, z) => V(x - st.pos.x, y - st.pos.y, z - st.pos.z); // place coordinates to Max-centred ones

  const st = { k: 0, reached: 0, fill: 0, pos: START.clone(), vel: V(), face: 0, hop: 0, vy: 0, squash: 0, mouth: 0, shake: 0, walk: 0, foot: 0, move: null, queue: [], t: 0, idle: 9, ride: null, mode: 'play', blown: 0, night: 0, puff: 0, belly: 0, show: 0, hats: [], hat: -1, held: null, goal: null, safe: 0, stun: 0, cool: 0, fly: 0, dash: 0, party: 0, won: false, gone: [], hint: 0, throwing: 0, newHat: false };
  const here = () => places[st.k];

  // ---- saving: a short list of what is different from a fresh world ----
  const blob = () => ({ v: 1, k: st.k, reached: st.reached, hats: st.hats, hat: st.hat, won: st.won, gone: st.gone, done: slots.filter(q => q.done).map(q => q.id), props: places.flatMap(p => p.props.map(q => [q.id, p.i, +q.x.toFixed(2), +q.z.toFixed(2), +q.s.toFixed(3), +q.a.toFixed(2)])).concat(st.held ? [[st.held.id, st.k, +(st.pos.x + 1.4).toFixed(2), +st.pos.z.toFixed(2), +st.held.s.toFixed(3), 0]] : []) });
  let saveAt = 0; const save = () => { saveAt = st.t + .6; };
  const store = () => { saveAt = 0; try { localStorage.setItem(KEY, JSON.stringify(blob())); } catch (e) { /* private mode: play on without saving */ } };

  // ---- things: picking up, carrying, throwing, putting down ----
  const settle = (p, q) => { seat(p, q.m, q.x, q.z); q.m.rotateY(q.a); q.m.scale.setScalar(q.s); q.y = q.m.position.y; q.r = q.h * q.s > 1 ? q.rad * q.s * .85 : 0; };
  function addProp(k, id, x, z, s, a = 0) {
    const p = places[k], lib = library[id]; if (!lib) return null; const R = p.R - .5, d = Math.hypot(x, z); if (d > R) { x *= R / d; z *= R / d; }
    const q = { id, type: lib.type, h: lib.h, rad: lib.rad, m: make(id, s), x, z, s, a, w: 0, lift: 1 }; p.root.add(q.m); settle(p, q); p.props.push(q);
    if (p.props.length > 70) { const o = p.props.shift(); o.m.removeFromParent(); } return q;
  }
  function liftables() { // everything here, plus the tiny place at his feet that he can now reach into
    const p = here(), out = [], inner = places[mod(st.k - 1)], a = A(st.k - 1);
    p.snacks.forEach(q => { if (!q.eaten) out.push({ q, p, list: 'snacks', x: q.x, z: q.z, y: q.y, s: 1 }); });
    p.props.forEach(q => out.push({ q, p, list: 'props', x: q.x, z: q.z, y: q.y, s: q.s }));
    p.solids.forEach(q => { if (q.lift) out.push({ q, p, list: 'solids', x: q.x, z: q.z, y: p.height(q.x, q.z), s: 1 }); });
    if (st.k > 0 || st.reached >= 5) for (const list of ['props', 'solids']) inner[list].forEach(q => { if (q.lift !== 0 && q.id && q.h * q.s / S > .22) out.push({ q, p: inner, list, x: a.x + q.x / S, z: a.z + q.z / S, y: a.y + inner.height(q.x, q.z) / S, s: q.s / S, tiny: true }); });
    out.forEach(o => { o.big = Math.max(o.q.h, o.q.rad * 1.3) * o.s; });
    return out;
  }
  function grab(o) {
    if (st.held || !o) return false;
    if (o.big > LIFT) { // too big for now: he strains, and the MAX button offers the answer
      st.jolt = .6; Sound.cant(); st.face = Math.atan2(o.x - st.pos.x, o.z - st.pos.z); o.q.w = .5; $('max').classList.add('full'); setTimeout(hud, 1500); return false;
    }
    const q = o.q;
    if (o.list === 'snacks') { q.eaten = 1; q.back = 0; q.m.visible = false; }
    else { const arr = o.p[o.list]; arr.splice(arr.indexOf(q), 1); q.m.removeFromParent(); if (o.list === 'solids') st.gone.push(q.id); }
    st.held = { id: q.id, type: q.type, h: q.h, rad: q.rad, s: o.s, m: make(q.id, o.s), pop: 0 }; hands.add(st.held.m);
    st.held.m.position.set(0, -q.h * o.s * .3, .62 + q.rad * o.s * .95); hands.position.set(0, .72, 0);
    Sound.grab(); st.squash = .4; st.goal = null; hud(); save(); return true;
  }
  const letGo = () => { const h = st.held; st.held = null; h.m.removeFromParent(); return h; };
  function put(h, x, z, quiet) { // lands h at a spot in this place, or inside the tiny place if that is where it came down
    const a = A(st.k - 1), inner = places[mod(st.k - 1)], d = Math.hypot(x - a.x, z - a.z);
    if ((st.k > 0 || st.reached >= 5) && d < inner.R / S) addProp(inner.i, h.id, (x - a.x) * S, (z - a.z) * S, h.s * S, st.face);
    else addProp(st.k, h.id, x, z, h.s, st.face);
    const big = h.h * h.s > 1.2; Sound.land(big); if (big && !calm) st.shake = Math.max(st.shake, .3);
    const p = near(x, here().height(x, z) + .1, z); for (let i = 0; i < (quiet ? 5 : 12); i++) { const t = i * .55; speck(p, V(Math.sin(t) * 4, 1.4, Math.cos(t) * 4), .13, '#ffffff', .45, 3); }
    save();
  }
  const flying = [];
  function toss(x, z, hard) {
    const h = letGo(); if (!h) return; const home = slotNear(h.type, x, z, .5); const from = st.pos.clone().add(V(Math.sin(st.face) * .9, 1.1, Math.cos(st.face) * .9)), to = V(x, here().height(x, z), z), d = dist(from, to);
    const reach = st.hats.includes(3) ? 16 : 12; if (d > reach) to.sub(from).multiplyScalar(reach / d).add(from).setY(here().height(to.x, to.z));
    const m = make(h.id, h.s); here().root.add(m); m.position.copy(from); flying.push({ h, m, from, to, t: 0, dur: hard ? .2 + dist(from, to) * .035 : .28 + dist(from, to) * .05, arc: hard ? .8 : 1.6 + dist(from, to) * .12, p: here(), hard, home });
    st.face = Math.atan2(x - st.pos.x, z - st.pos.z); st.throwing = 1; Sound.toss(); hud();
  }
  function enemies() { const p = here(), b = p.bully; return [...(b.m.visible ? [{ e: b, boss: true, x: b.x, z: b.z, r: b.size * .5 }] : []), ...p.grumps.map(g => ({ e: g, x: g.x, z: g.z, r: .7 }))]; }
  const foe = (max = 12) => enemies().map(e => ({ ...e, d: dist(e, st.pos) })).filter(e => e.d < max).sort((a, b) => a.d - b.d)[0];
  function slotNear(type, x, z, r = 3.4) { return slots.find(q => q.k === st.k && !q.done && q.open && q.type === type && dist(slotAt(q), { x, z }) < Math.max(r, q.reach + (r > 1 ? 1.2 : 0))); }
  function fulfil(q, h) {
    q.done = true; q.t = 0; q.ghost.visible = q.beam.visible = false; const m = make(h.id); q.pose(m); q.m = m; q.holder.add(m); q.pop = 0;
    if (q.gold) { Sound.wish(); st.safe = 2; } else Sound.win();
    st.squash = 1; st.vy = 9; st.hop = Math.max(st.hop, .01); const a = slotAt(q), p = near(a.x, here().height(a.x, a.z) + 2, a.z); burst(p, 40, 11, .16, q.gold ? ['#ffd23c', '#ffffff', '#ff8a2a'] : ['#7cf3ff', '#ffffff', '#a46bff'], 1.2, 9);
    if (q.effect === 'train') Sound.toot(); st.hint = 0; opening(); hud(); save(); if (q === last) party();
  }
  function opening() { // the star's outline appears once the other five candles are lit
    const lit = slots.filter(q => q.gold && q.done && q !== last); last.open = lit.length === 5; last.ghost.visible = last.beam.visible = last.open && !last.done;
    slots.filter(q => q.gold).forEach(q => { const c = cake.candles[mod(q.k - 1)]; c.want = q.done ? 1 : 0; });
  }
  function use() { // the hand button: grab what is in front, or throw what he holds
    Sound.wake(); if (st.move || st.mode !== 'play') return;
    if (st.held) {
      const e = foe(st.hats.includes(3) ? 16 : 12), q = slotNear(st.held.type, st.pos.x, st.pos.z, 4.2);
      if (q) { const a = slotAt(q); return toss(a.x, a.z); }
      if (e) return toss(e.x, e.z, true); const d = 1.7 + st.held.rad * st.held.s; return toss(st.pos.x + Math.sin(st.face) * d, st.pos.z + Math.cos(st.face) * d);
    }
    const o = liftables().map(o => { const dx = o.x - st.pos.x, dz = o.z - st.pos.z, d = Math.max(0, Math.hypot(dx, dz) - o.q.rad * o.s), front = Math.cos(Math.atan2(dx, dz) - st.face); return { ...o, d, score: d - front * .8 - (slots.some(q => q.type === o.q.type && !q.done && q.open) ? .4 : 0) + (o.big > LIFT ? 2 : 0) }; }).filter(o => o.d < REACH).sort((a, b) => a.score - b.score)[0];
    if (o) { if (o.d < 1.2) grab(o); else st.goal = { x: o.x, z: o.z, stop: 1 + o.q.rad * o.s, then: () => grab(o), t: 0 }; }
    else { st.vy = 9; st.hop = .01; st.squash = .5; Sound.bump(); }
  }
  function tap() { // a quick tap on the world means "that one"
    if (st.move || st.mode !== 'play') return; ray.setFromCamera(finger0, cam);
    const at = (x, y, z, r) => { const c = near(x, y, z), d = ray.ray.distanceToPoint(c); return d < r ? d / r : 9; };
    const p = here(), e = enemies().map(e => ({ ...e, hit: at(e.x, p.height(e.x, e.z) + e.r, e.z, e.r + .5) })).sort((a, b) => a.hit - b.hit)[0];
    if (st.held) {
      if (e && e.hit < 1) return toss(e.x, e.z, true);
      const q = slots.find(q => q.k === st.k && !q.done && q.open && q.type === st.held.type && at(slotAt(q).x, p.height(slotAt(q).x, slotAt(q).z) + q.y + .6, slotAt(q).z, 1.8) < 1); if (q) { const a = slotAt(q); return toss(a.x, a.z); }
      if (ray.ray.intersectPlane(floor, hit)) toss(st.pos.x + hit.x, st.pos.z + hit.z); return;
    }
    const o = liftables().map(o => ({ ...o, hit: at(o.x, o.y + o.q.h * o.s * .5, o.z, Math.max(.55, o.big * .55)) })).filter(o => o.hit < 1).sort((a, b) => a.hit - b.hit)[0];
    if (o) { st.goal = { x: o.x, z: o.z, stop: 1.1 + o.q.rad * o.s, then: () => grab(o), t: 0 }; return; }
    if (e && e.hit < 1) { st.face = Math.atan2(e.x - st.pos.x, e.z - st.pos.z); if (st.hat >= 0) power(); return; }
    if (ray.ray.distanceToPoint(V(0, .9, 0)) < 1) { st.vy = 9; st.hop = .01; st.squash = .8; Sound.boing(); }
  }

  // ---- fighting ----
  function hurt(dx, dz, by) {
    if (st.safe > 0 || st.fly > 0 || st.move || st.mode !== 'play') return; const d = Math.hypot(dx, dz) || 1;
    st.safe = st.blink = 1.5; st.vel.set(dx / d * 14, 0, dz / d * 14); st.vy = 8; st.hop = .1; st.stun = .5; st.squash = 1; st.goal = null; Sound.boing(); Sound.ouch(); burst(V(0, 1, 0), 12, 6, .13, ['#ffd23c', '#ffffff'], .6, 10);
    if (st.fill > 0 && st.k === st.reached) { st.fill--; hud(); } // whatever he is carrying stays in his hands
  }
  function strike(t, n, from) {
    const p = here(), e = t.e, at = near(e.x, p.height(e.x, e.z) + (t.boss ? e.size * .5 : .5), e.z);
    burst(at, 14, 8, .15, ['#ffffff', '#ffd23c', '#ff8a2a'], .6, 10); if (!(t.boss && e.safe > 0)) Sound.hit(); if (!calm) st.shake = Math.max(st.shake, .3);
    if (!t.boss) { e.dead = true; Sound.pop(); burst(at, 16, 7, .14, ['#a46bff', '#ff4f81', '#35c3e8'], .8, 12); feed(2); return; }
    if (e.safe > 0) { Sound.bump(); return; } e.hp -= n; e.safe = 2.6; e.stun = 1.1; e.cool = .15; e.wind = 0; e.flat = 1; const dx = e.x - from.x, dz = e.z - from.z, d = Math.hypot(dx, dz) || 1; e.kx = dx / d * 9; e.kz = dz / d * 9; if (e.hp <= 0) beat(p);
  }
  function beat(p) {
    const b = p.bully; b.m.visible = false; b.pips.forEach(q => { q.visible = false; }); const at = near(b.x, p.height(b.x, b.z) + 1, b.z); burst(at, 60, 14, .2, colors, 1.4, 9);
    p.shots.forEach(s => s.m.removeFromParent()); p.shots = []; st.hats.push(p.i); st.hat = p.i; st.newHat = true; stack(); tower[p.i].s = 0; feed(NEED); Sound.win(); Sound.power(p.i); hud(); save();
  }
  function feed(n) { if (st.k !== st.reached || st.reached === 5 && st.loop) return; const was = st.fill; st.fill = Math.min(NEED, st.fill + n); st.belly = st.fill / NEED; if (was < NEED && st.fill === NEED) { Sound.full(); st.squash = .7; } hud(); }
  const wave = (x, z, max, mine, color, speed = 13) => { const m = new T.Mesh(waveGeo, new T.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false })); m.rotation.x = Math.PI / 2; here().root.add(m); here().waves.push({ x, z, r: .5, max, mine, m, speed, hits: new Set() }); };
  const waveGeo = new T.TorusGeometry(1, .1, 8, 48);
  function power() {
    Sound.wake(); if (st.hat < 0 || st.cool > 0 || st.move || st.mode !== 'play') return; const p = here(), kind = POWERS[st.hat]; st.cool = 1.5; st.newHat = false; Sound.power(st.hat); st.squash = .8;
    if (kind === 'fly') { st.fly = 4; st.cool = 5; st.ride = null; }
    if (kind === 'dash') { st.dash = .42; st.goal = null; st.vel.set(Math.sin(st.face) * 24, 0, Math.cos(st.face) * 24); st.safe = Math.max(st.safe, .6); }
    if (kind === 'roar') { wave(st.pos.x, st.pos.z, 8.5, 1, '#ffd23c', 20); st.mouth = 1.6; if (!calm) st.shake = .7; p.snacks.forEach(k => { if (dist(k, st.pos) < 9) k.jump = 1; }); }
    if (kind === 'fist') { const e = foe(20), m = group(ball(.42, '#e9503f', 0, 0, 0, 1, 1, 1.2), ball(.2, glow('#ffd23c'), 0, 0, -.5)); p.root.add(m); p.shots.push({ m, x: st.pos.x + Math.sin(st.face) * .9, z: st.pos.z + Math.cos(st.face) * .9, vx: Math.sin(st.face) * 17, vz: Math.cos(st.face) * 17, t: 1.4, mine: 2, aim: e && e.e }); }
    if (kind === 'splash') { wave(st.pos.x, st.pos.z, 7.5, 1, '#7fdcff', 15); burst(V(0, 2, 0), 60, 12, .16, ['#7fdcff', '#ffffff', '#2f6fd6'], 1.2, 16); const id = sample(st.k === 5 ? 'star' : 'mushroom'); for (let i = 0; i < 2; i++) { const a = st.t * 3 + i * Math.PI, x = st.pos.x + Math.sin(a) * 3.6, z = st.pos.z + Math.cos(a) * 3.6; if (!p.solids.some(q => dist(q, { x, z }) < q.r + .6) && Math.hypot(x, z) < p.R - 1) { const q = addProp(st.k, id, x, z, .55 + (i ? .35 : 0), a); if (q) q.born = 0; } } save(); }
    if (kind === 'beam') { wave(st.pos.x, st.pos.z, 11, 1, '#8ee06b', 24); p.snacks.forEach(k => { if (!k.eaten && dist(k, st.pos) < 11) k.pull = 1; }); }
    hud();
  }
  function shoot(p, b, color) { for (const a of [-.32, 0, .32]) { const f = Math.atan2(st.pos.x - b.x, st.pos.z - b.z) + a, m = group(ball(.34, glow(color), 0, 0, 0), ball(.16, glow('#ffffff'), 0, .1, .22)); p.root.add(m); p.shots.push({ m, x: b.x + Math.sin(f) * b.size * .5, z: b.z + Math.cos(f) * b.size * .5, vx: Math.sin(f) * 8, vz: Math.cos(f) * 8, t: 2.2 }); } Sound.toss(); }

  // ---- heads-up display ----
  const colors = ['#ff4f81', '#ffb21a', '#2bb4d9', '#5fc23f', '#9a5cf5', '#ff7a1a'];
  $('sizes').innerHTML = colors.map((c, i) => `<button id="s${i}" aria-label="Size ${i + 1}"><svg viewBox="0 0 30 54"><g class="f"><path d="M15 0c5 7 7 9 7 13a7 7 0 0 1-14 0c0-4 2-6 7-13z" fill="#ff8a1f"/><circle cx="15" cy="14" r="3.500" fill="#fff3a8"/></g><rect class="c" x="${9 - i * .5}" y="${40 - i * 3.200}" width="${12 + i}" height="${14 + i * 3.200}" rx="4" fill="${c}"/><path d="M15 ${40 - i * 3.200}V20" stroke="#2a1430" stroke-width="2" class="c"/><path class="st" d="M15 40l1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z" fill="#fff" stroke="#2a1430" stroke-width="1"/></svg></button>`).join('');
  function hud() {
    const play = st.mode === 'play', free = st.k < st.reached || (st.k === 5 && st.loop);
    colors.forEach((_, i) => { const gold = slots.find(q => q.k === i && q.gold), extra = slots.find(q => q.k === i && !q.gold); $('s' + i).className = [gold.done && 'on', extra.done && 'extra', i <= st.reached && 'seen', i === st.k && 'now', st.hint > 0 && st.hintAt === i && 'hint'].filter(Boolean).join(' '); });
    const b = $('max'); b.style.setProperty('--p', st.mode === 'blow' || free ? 1 : clamp(st.fill / NEED)); b.classList.toggle('full', (play && !free && st.fill >= NEED) || st.mode === 'blow');
    b.querySelector('b').hidden = st.mode === 'blow'; b.querySelector('svg').toggleAttribute('hidden', st.mode !== 'blow'); b.querySelector('b').style.color = free ? '#fff' : ''; b.setAttribute('aria-label', st.mode === 'blow' ? 'Blow out a candle' : 'MAX, grow bigger');
    b.hidden = st.mode === 'done' || st.mode === 'wait'; $('again').hidden = !(st.mode === 'done' && st.show > 9); $('sizes').hidden = !play; $('act').hidden = !play; $('min').hidden = !play || !(st.k > 0 || st.loop);
    $('act').classList.toggle('hold', !!st.held); $('iGrab').toggleAttribute('hidden', !!st.held); $('iThrow').toggleAttribute('hidden', !st.held);
    $('pow').hidden = !play || st.hat < 0; $('swap').hidden = !play || st.hats.length < 2; if (st.hat >= 0 && $('powImg').dataset.h !== String(st.hat)) { $('powImg').src = hatPics[st.hat]; $('powImg').dataset.h = st.hat; } $('pow').classList.toggle('new', st.newHat); $('pow').classList.toggle('wait', st.cool > 0);
  }

  // ---- growing and shrinking ----
  const begin = dir => {
    const from = st.k, to = mod(st.k + dir); st.ride = null; st.goal = null; st.fly = 0; st.vel.set(0, 0, 0); places[from].mem.copy(st.pos).setY(places[from].height(st.pos.x, st.pos.z));
    st.move = { dir, from, to, t: 0, wait: dir > 0 ? .5 : .12, len: calm ? .9 : dir > 0 ? 1.45 : 1.15, start: st.pos.clone() }; if (dir > 0) Sound.grow(from); else Sound.shrink();
  };
  function press() {
    Sound.wake(); if (st.move) return; if (st.mode === 'blow') return blow(); if (st.mode !== 'play') return;
    const free = st.k < st.reached || (st.k === 5 && st.loop);
    if (free || st.fill >= NEED) { st.fill = 0; if (st.k === 5) st.loop = true; begin(1); hud(); } else { st.squash = .5; Sound.bump(); here().snacks.forEach(k => { if (!k.eaten) k.jump = 1; }); }
  }
  function shrink() { Sound.wake(); if (st.move || st.mode !== 'play' || (st.k === 0 && !st.loop)) return; begin(-1); hud(); }
  function goTo(i) { if (st.move || st.mode !== 'play' || i > st.reached || i === st.k) return; st.queue = []; for (let j = st.k; j !== i; j += Math.sign(i - st.k)) st.queue.push(Math.sign(i - st.k)); begin(st.queue.shift()); }
  function arrive(mv) {
    st.k = mv.to; const p = here(), first = mv.dir > 0 && st.k > st.reached;
    if (mv.dir > 0) st.pos.set(...places[mv.from].land); else st.pos.copy(p.mem); if (first) { st.reached = st.k; st.belly = 0; } st.fill = 0; st.belly = 0; st.move = null; st.safe = 2;
    st.squash = 1; st.shake = calm ? 0 : .5 + st.k * .1; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; speck(V(Math.sin(a) * .9, .15, Math.cos(a) * .9), V(Math.sin(a) * 9, 1.6, Math.cos(a) * 9), .2, ['#ffffff', '#fff3d8'][i % 2], .6, 2); }
    p.snacks.forEach(k => { k.jump = 1; }); p.next = Math.max(p.next, 4); p.bully.cool = 2.5; if (!st.queue.length) Sound.say(WORDS[st.k]); if (st.queue.length) begin(st.queue.shift()); hud(); save();
  }

  // ---- the ending ----
  function party() { st.mode = 'wait'; st.show = 0; if (st.held) toss(st.pos.x + 2, st.pos.z); hud(); }
  function blow() {
    const c = cake.candles.find(q => q.want === 1); if (!c) return; c.want = 0; st.puff = 1; st.face = Math.atan2(c.x - st.pos.x, c.z - st.pos.z); Sound.puff(); st.blown++;
    const p = near(c.x, c.top, c.z); for (let i = 0; i < 9; i++) speck(p, V((Math.random() - .5) * 2, 2 + Math.random() * 3, (Math.random() - .5) * 2), .35, '#e9e2f0', 1.3, -1);
    if (st.blown === 6) { st.mode = 'done'; st.show = 0; st.won = true; Sound.say('Happy birthday!'); save(); } hud();
  }
  function after() { st.mode = 'play'; specks.forEach(q => { q.life = 0; q.to = null; }); st.loop = true; opening(); hud(); save(); }
  function letters(word) {
    const c = document.createElement('canvas'), W = 150, H = 60; c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = '400 56px "Titan One","Arial Rounded MT Bold","Arial Black",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, W / 2, H / 2 + 3, W - 4);
    const d = x.getImageData(0, 0, W, H).data, out = []; for (let j = 1; j < H; j += 3) for (let i = 1; i < W; i += 3) if (d[(j * W + i) * 4 + 3] > 128) out.push([i - W / 2, H / 2 - j]); return out;
  }
  function write(word) {
    const pts = letters(word), wide = cam.aspect < 1, k = wide ? .118 : .2, flying = specks.filter(q => q.to && q.life > 0);
    pts.forEach(([x, y], i) => {
      const to = V(x * k, (wide ? 20 : 14.4) + y * k, -12), color = colors[Math.floor((x + 75) / 150 * 6) % 6]; let q = flying[i];
      if (!q) { const c = cake.candles[i % 6]; q = speck(near(c.x, c.top, c.z), V((Math.random() - .5) * 26, 8 + Math.random() * 16, (Math.random() - .5) * 26), .1, color, 1e9, 0); }
      q.to = to; q.r = k * 1.35; q.lag = .6 + Math.random() * .9; q.born = st.t; bits.setColorAt(specks.indexOf(q), col.set(color).lerp(new T.Color('#ffffff'), .25));
    });
    flying.slice(pts.length).forEach(q => { q.to = null; q.life = q.max = .8; q.g = 10; }); bits.instanceColor.needsUpdate = true;
  }

  // ---- nesting: puts each visible place at the right scale around Max ----
  function frames(k, scale, pos, down, up) {
    places.forEach(p => { p.root.visible = false; }); let s = scale, p = pos.clone();
    const put = (i, s, p) => { const r = places[mod(i)].root; r.visible = true; r.scale.setScalar(s); r.position.copy(p).multiplyScalar(-s); };
    put(k, s, p); for (let i = k; i < k + up; i++) { p = p.clone().divideScalar(S).add(A(i)); s *= S; put(i + 1, s, p); }
    s = scale; p = pos.clone(); for (let i = k; i > k - down; i--) { p = p.clone().sub(A(i - 1)).multiplyScalar(S); s /= S; put(i - 1, s, p); }
  }
  const outer = k => k >= 5 ? 0 : k === 4 ? 1 : k === 3 ? 2 : 2, innerN = k => k === 1 ? 2 : 1;
  const look = { a: new T.Color(), b: new T.Color() }, FOG = [1100, 1300, 900, 1400, 9000, 9000], ELEV = [.82, .76, .7, .66, .64, .66], DIST = [13.4, 13.8, 14.4, 15, 15.6, 16];
  function atmosphere(f) {
    const i = Math.floor(f), t = f - i, p = places[mod(i)], q = places[mod(i + 1)], c = new T.Color(), n = st.night; look.a.set(p.sky[0]).lerp(c.set(q.sky[0]), t); look.b.set(p.sky[1]).lerp(c.set(q.sky[1]), t);
    look.a.lerp(c.set('#120a3c'), n); look.b.lerp(c.set('#5a2a86'), n); sky.material.uniforms.a.value.copy(look.a); sky.material.uniforms.b.value.copy(look.b); scene.fog.color.copy(look.b); scene.fog.far = mix(FOG[mod(i)], FOG[mod(i + 1)], t); scene.fog.near = scene.fog.far * .05;
    stars.material.opacity = Math.max(n, mix(p.stars || 0, q.stars || 0, t)); hemi.color.set(p.light).lerp(c.set(q.light), t); hemi.intensity = mix(1.7, .7, n); sun.intensity = mix(2.2, .5, n);
  }

  // ---- input ----
  const keys = {}, ray = new T.Raycaster(), floor = new T.Plane(V(0, 1, 0), 0), hit = V(); let finger = null, finger0 = new T.Vector2(), down = null;
  function aim() {
    if (finger && (down.walk || performance.now() - down.t > 170)) { down.walk = true; st.goal = null; ray.setFromCamera(finger, cam); if (ray.ray.intersectPlane(floor, hit)) return V(hit.x, 0, hit.z); return V(finger.x * 10, 0, -10); }
    const x = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), z = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (x || z) { st.goal = null; return V(x, 0, z).normalize().multiplyScalar(6); }
    if (st.goal) { const g = st.goal, d = V(g.x - st.pos.x, 0, g.z - st.pos.z); g.t += .016; if (d.length() < g.stop + .35 || (g.t > .5 && st.vel.length() < .8)) { st.goal = null; if (d.length() < g.stop + 1.6) { st.face = Math.atan2(d.x, d.z); g.then(); } return null; } if (g.t > 4) { st.goal = null; return null; } return d.normalize().multiplyScalar(6); }
    return null;
  }

  // ---- everything that lives in the current place ----
  function eat(k) { k.eaten = .001; k.pull = 0; st.mouth = 1; Sound.munch(st.fill); burst(V(0, .95, .3), 7, 5, .09, colors, .5, 14); feed(1); }
  function shift(p, e, ax, az, sp, dt, r) { let x = e.x + ax * sp * dt, z = e.z + az * sp * dt; for (const q of [...p.solids, p.hole, ...p.props]) { if (!q.r) continue; const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) || 1, m = q.r + r; if (d < m) { x = q.x + dx / d * m; z = q.z + dz / d * m; } } const n = Math.hypot(x, z), l = p.R - .6; if (n > l) { x *= l / n; z *= l / n; } e.x = x; e.z = z; }
  function boss(p, b, dt) {
    const c = BOSS[p.i], dx = st.pos.x - b.x, dz = st.pos.z - b.z, d = Math.hypot(dx, dz) || 1, r = b.size * .45; b.safe = Math.max(0, (b.safe || 0) - dt); b.stun = Math.max(0, (b.stun || 0) - dt); b.flat = Math.max(0, (b.flat || 0) - dt * 2); let lift = 0, spin = 0;
    if (b.stun > 0) { shift(p, b, b.kx || 0, b.kz || 0, b.stun > .8 ? 1 : 0, dt, r); spin = Math.sin(b.stun * 20) * .25; }
    else if (b.rest > 0) { b.rest -= dt; lift = Math.abs(Math.sin(b.rest * 10)) * .7; }
    else if (b.act > 0) { b.act -= dt;
      if (c.move === 'charge') shift(p, b, b.tx, b.tz, 13, dt, r);
      if (c.move === 'leap') { const t = 1 - Math.max(0, b.act) / .75; b.x = mix(b.fx, b.gx, t); b.z = mix(b.fz, b.gz, t); lift = Math.sin(t * Math.PI) * 4; if (b.act <= 0) { wave(b.x, b.z, 3.6, 0, '#ffffff', 12); Sound.land(true); if (!calm) st.shake = .3; } } }
    else if (b.wind > 0) { b.wind -= dt; b.a = turn(b.a, Math.atan2(dx, dz), dt * 8); spin = Math.sin(st.t * 60) * .07; lift = c.move === 'ring' ? (1 - b.wind / .8) * 1.6 : 0;
      if (b.wind <= 0) { b.cool = 3.4; if (c.move === 'charge') { b.act = .75; b.tx = dx / d; b.tz = dz / d; } if (c.move === 'leap') { b.act = .75; b.fx = b.x; b.fz = b.z; b.gx = st.pos.x; b.gz = st.pos.z; } if (c.move === 'ring') { wave(b.x, b.z, 9, 0, '#ff5a3c', 8.5); Sound.land(true); if (!calm) st.shake = .5; } if (c.move === 'shots') shoot(p, b, c.shot); } }
    else if (d < 11 && !st.move) { b.cool -= dt; b.a = turn(b.a, Math.atan2(dx, dz), dt * 5); if (d > (c.move === 'shots' ? 5.5 : 2)) shift(p, b, dx / d, dz / d, 2.5, dt, r); if (b.cool <= 0) { b.wind = .8; Sound.warn(); } }
    else { const hx = b.hx + Math.sin(st.t * .35) * 4 - b.x, hz = b.hz + Math.cos(st.t * .27) * 3 - b.z, h = Math.hypot(hx, hz) || 1; shift(p, b, hx / h, hz / h, Math.min(1.5, h), dt, r); b.a = turn(b.a, Math.atan2(hx, hz), dt * 4); }
    const y = p.height(b.x, b.z); b.m.position.set(b.x, y + lift + Math.abs(Math.sin(st.t * 6)) * .15, b.z); b.m.rotation.set(0, b.a, spin); const f = Math.sin(b.flat * 14) * b.flat * .3; b.m.scale.set(b.size * (1 + f), b.size * (1 - f), b.size * (1 + f));
    b.m.traverse(o => { if (o.isMesh) o.visible = !(b.safe > 0 && b.stun <= 0 && Math.floor(st.t * 10) % 5 === 0); });
    b.pips.forEach((q, n) => { q.visible = n < b.hp && d < 13; q.position.set(b.x + (n - (BOSS[p.i].hp - 1) / 2) * .46, y + b.size * 1.42 + lift, b.z); });
    if (d < r + .6 && st.hop < 1.6 && !(b.stun > 0)) { if (st.dash > 0) strike({ e: b, boss: true }, 1, st.pos); else if (!(b.rest > 0)) { hurt(dx, dz); b.rest = 1.9; b.act = b.wind = 0; b.cool = 1.6; } }
  }
  function live(p, dt) {
    for (const k of p.snacks) {
      if (k.eaten >= 1) { k.back = (k.back || 0) + dt; if (k.back > 14 && dist(k, st.pos) > 5) { k.eaten = 0; k.back = 0; k.m.visible = true; k.pop = 0; } continue; }
      if (k.eaten > 0) { k.eaten = Math.min(1, k.eaten + dt * 5.5); const e = k.eaten; k.m.position.lerp(V(st.pos.x + Math.sin(st.face) * .5, st.pos.y + .95, st.pos.z + Math.cos(st.face) * .5), e * .6); k.m.scale.setScalar(Math.max(.01, 1 - e)); if (e >= 1) k.m.visible = false; continue; }
      k.t += dt; k.jump = Math.max(0, (k.jump || 0) - dt * 1.7); k.pop = Math.min(1, (k.pop ?? 1) + dt * 4); const d = dist(k, st.pos);
      if (k.pull) { k.m.position.lerp(V(st.pos.x, st.pos.y + 1, st.pos.z), clamp(dt * 7)); if (k.m.position.distanceTo(st.pos) < 1.9) eat(k); continue; }
      k.m.position.set(k.x, k.y + Math.abs(Math.sin(k.t * 3)) * .13 + Math.sin(k.jump * Math.PI) * 1.5, k.z); k.m.scale.setScalar(k.pop * (1 + Math.sin(k.t * 6) * .03));
      const hungry = st.k === st.reached && st.fill < NEED; // once full he stops munching, so there is always something left to carry
      if (hungry && !st.goal && d < 2.4) st.mouth = Math.max(st.mouth, .75); if (hungry && !st.goal && d < 1.3 && st.hop < 1.6 && !st.ride) eat(k);
    }
    for (const q of [...p.solids, ...p.props]) { if (q.w > 0 && q.m) { q.w = Math.max(0, q.w - dt * 1.6); const s = Math.sin(q.w * 22) * q.w * .12; q.m.scale.set(q.s * (1 - s * .5), q.s * (1 + s), q.s * (1 - s * .5)); } if (q.born !== undefined && q.born < 1) { q.born = Math.min(1, q.born + dt * 2); q.m.scale.setScalar(q.s * ease(q.born)); } q.shaken = Math.max(0, (q.shaken || 0) - dt); }
    if (p.bully.m.visible) boss(p, p.bully, dt);
    // troublemakers
    p.next -= dt; if (p.next < 0 && p.grumps.length < 3 && !st.move && st.mode === 'play') { p.next = 7; const a = Math.random() * 6.28, d = p.R - 2, g = { x: Math.sin(a) * d, z: Math.cos(a) * d, m: grumpFor(p.i), roll: 0, a: 0, t: Math.random() * 6 }; if (dist(g, st.pos) > 8) { p.root.add(g.m); p.grumps.push(g); } }
    for (const g of p.grumps) { g.t += dt; const dx = st.pos.x - g.x, dz = st.pos.z - g.z, d = Math.hypot(dx, dz) || 1, chase = d < 8; g.nap = Math.max(0, (g.nap || 0) - dt); const f = chase ? Math.atan2(dx, dz) : g.t * .4, sp = g.nap ? 0 : chase ? 3.1 : 1.6; shift(p, g, Math.sin(f), Math.cos(f), sp, dt, .5); g.a = turn(g.a, f, dt * 6); g.m.position.set(g.x, p.height(g.x, g.z) + Math.abs(Math.sin(g.t * 7)) * .35, g.z); g.m.rotation.set(0, g.a, Math.sin(g.t * 7) * .2);
      if (d < 1.15 && st.hop < 1) { if (st.dash > 0 || st.fly > 0) strike({ e: g }, 1, st.pos); else if (st.safe <= 0) { hurt(dx, dz); g.nap = 1.5; } } }
    p.grumps = p.grumps.filter(g => { if (g.dead) g.m.removeFromParent(); return !g.dead; });
    // shots and shock waves, his and theirs
    for (const s of p.shots) { s.t -= dt; if (s.aim && !s.aim.dead) { const f = Math.atan2(s.aim.x - s.x, s.aim.z - s.z); s.vx = mix(s.vx, Math.sin(f) * 17, clamp(dt * 9)); s.vz = mix(s.vz, Math.cos(f) * 17, clamp(dt * 9)); } s.x += s.vx * dt; s.z += s.vz * dt; s.m.position.set(s.x, p.height(s.x, s.z) + .9, s.z); s.m.rotation.y = Math.atan2(s.vx, s.vz);
      if (s.mine) { speck(near(s.x, p.height(s.x, s.z) + .9, s.z), V(), .16, '#ffd23c', .3, 0); const e = enemies().find(e => dist(e, s) < e.r + .6); if (e) { strike(e, s.mine, st.pos); s.t = 0; } } else if (dist(s, st.pos) < .85 && st.hop < 1.3) { hurt(s.vx, s.vz); s.t = 0; } if (p.solids.some(q => dist(q, s) < q.r)) s.t = 0; }
    p.shots = p.shots.filter(s => { if (s.t <= 0) { s.m.removeFromParent(); burst(near(s.x, s.m.position.y, s.z), 5, 4, .1, ['#ffffff'], .3, 4); } return s.t > 0; });
    for (const w of p.waves) { w.r += w.speed * dt; w.m.position.set(w.x, p.height(w.x, w.z) + .35, w.z); w.m.scale.set(w.r, w.r, 3); w.m.material.opacity = .85 * (1 - w.r / w.max); if (w.mine) enemies().forEach(e => { if (!w.hits.has(e.e) && dist(e, w) < w.r + e.r) { w.hits.add(e.e); strike(e, w.mine, w); } }); else { const d = dist(st.pos, w); if (Math.abs(d - w.r) < .7 && st.hop < .7) hurt(st.pos.x - w.x, st.pos.z - w.z); } }
    p.waves = p.waves.filter(w => { if (w.r >= w.max) w.m.removeFromParent(); return w.r < w.max; });
    // an unplugged volcano keeps throwing hot rocks
    if (p.i === 4 && !plug.done) { p.lava = (p.lava ?? 2) - dt; const a = near(plug.x, 0, plug.z); if (Math.random() < dt * 9) speck(near(plug.x, p.height(plug.x, plug.z) + 3, plug.z), V((Math.random() - .5) * 3, 5 + Math.random() * 3, (Math.random() - .5) * 3), .28, ['#ff7a1a', '#ffd23c', '#5a4a52'][Math.floor(Math.random() * 3)], 1.1, 9); if (p.lava < 0 && a.length() < 15) { p.lava = 2.6; const f = Math.atan2(-a.x, -a.z) + (Math.random() - .5) * .8; const m = ball(.36, glow('#ff7a1a'), 0, 0, 0); p.root.add(m); p.shots.push({ m, x: plug.x + Math.sin(f) * 2.6, z: plug.z + Math.cos(f) * 2.6, vx: Math.sin(f) * 5.5, vz: Math.cos(f) * 5.5, t: 2.2 }); } }
  }
  const GRUMPS = ['#8b3fd6', '#c23a5c', '#3f6fd6', '#d6632f', '#2f9d8a', '#d63fa8'], grumpKit = {}, grumpFor = i => (grumpKit[i] ||= grump(GRUMPS[i])).clone();

  function flights(dt) {
    for (const f of flying) { f.t += dt / f.dur; const t = Math.min(1, f.t), p = f.p; f.m.position.lerpVectors(f.from, f.to, t); f.m.position.y += Math.sin(Math.PI * t) * f.arc; f.m.rotation.x += dt * (f.hard ? 14 : 5);
      if (p !== here() || st.move) { f.t = 1; f.lost = true; }
      const at = { x: f.m.position.x, z: f.m.position.z }, e = p === here() && !f.home && enemies().find(e => dist(e, at) < e.r + .5 + f.h.rad * f.h.s * .6 && t > .12);
      if (e) { strike(e, f.h.h * f.h.s > 1.1 ? 2 : 1, st.pos); f.hitFoe = true; f.t = 1; f.to.set(at.x, p.height(at.x, at.z), at.z); }
      if (f.t >= 1) { f.m.removeFromParent(); f.dead = true; const q = !f.hitFoe && p === here() && (f.home && !f.home.done ? f.home : slotNear(f.h.type, f.to.x, f.to.z, 2.9)); if (q) fulfil(q, f.h); else if (p === here()) { const s = p.solids.find(s => dist(s, f.to) < s.r); if (s) { s.w = 1; shakeLoose(p, s); const d = dist(s, st.pos) || 1; f.to.x = s.x + (st.pos.x - s.x) / d * (s.r + 1); f.to.z = s.z + (st.pos.z - s.z) / d * (s.r + 1); } put(f.h, f.to.x, f.to.z, true); } else addProp(p.i, f.h.id, f.to.x, f.to.z, f.h.s); } }
    for (let i = flying.length; i--;) if (flying[i].dead) flying.splice(i, 1);
  }
  function shakeLoose(p, s) { // bumping or hitting big things knocks food out of them
    if (s.shaken > 0) return; s.shaken = 9; const spare = p.snacks.filter(k => k.eaten >= 1).slice(0, 3);
    spare.forEach((k, i) => { const a = Math.atan2(st.pos.x - s.x, st.pos.z - s.z) + (i - 1) * .7; k.x = s.x + Math.sin(a) * (s.r + 1.6); k.z = s.z + Math.cos(a) * (s.r + 1.6); k.y = p.height(k.x, k.z) + .1; k.eaten = 0; k.back = 0; k.pop = 0; k.jump = 1; k.m.visible = true; }); if (spare.length) Sound.pop();
  }
  function wonders(dt) { // what each finished outline does from then on
    for (const q of slots) { q.t += dt; if (!q.done) { const s = 1 + Math.sin(st.t * 4) * .06; q.pose(q.ghost); q.ghost.scale.multiplyScalar(s); q.beam.material.opacity = .5 + Math.sin(st.t * 3) * .15; const inside = st.k === q.k || mod(st.k - 1) === q.k; q.ghost.visible = q.open && (inside || !!st.move && st.move.to === q.k); q.beam.visible = q.open && !q.host && st.k === q.k; q.beam.rotation.y += dt; continue; }
      const m = q.m; q.pop = Math.min(1, q.pop + dt * 2.2); q.pose(m); const o = 1 + Math.sin(q.pop * Math.PI) * .5; m.scale.multiplyScalar(q.pop < 1 ? o * Math.max(.2, q.pop) : 1); const mine = q.k === st.k && !st.move, base = mine && near(slotAt(q).x, q.p.height(slotAt(q).x, slotAt(q).z) + q.y, slotAt(q).z);
      if (q.effect === 'spin') m.rotation.y += st.t * .9; if (q.effect === 'party') { m.rotation.y += st.t; if (mine && Math.random() < dt * 5) burst(base.clone().setY(base.y + 2), 3, 7, .13, colors, 1, 8); }
      if (q.effect === 'juice' && mine && Math.random() < dt * 26) speck(base.clone().setY(base.y + 2), V((Math.random() - .5) * 4, 7 + Math.random() * 3, (Math.random() - .5) * 4), .16, '#ff8a2a', 1.2, 14);
      if (q.effect === 'birds' && mine && Math.random() < dt * 2.4) burst(base.clone().setY(base.y + 1.6), 1, 5, .12, ['#ffffff', '#35c3e8', '#ffd23c'], 1.6, -2);
      if (q.effect === 'drive') { const a = st.t * .8, r = 13.2; const w = V(Math.sin(a) * r, 0, Math.cos(a) * r); q.holder.position.set(w.x, .05, w.z); m.rotation.y = a + Math.PI / 2; }
      if (q.effect === 'launch') { const c = q.t % 9, y = c < 2 ? 0 : c < 5 ? (c - 2) ** 2.4 * 1.6 : Math.max(0, (9 - c) / 4) ** 2 * 22; m.position.y = y; if (mine && c > 1 && c < 8.6) speck(base.clone().setY(base.y + y), V((Math.random() - .5) * 3, -3, (Math.random() - .5) * 3), .24, ['#ff8a2a', '#ffd23c', '#ffffff'][Math.floor(Math.random() * 3)], .6, 0); }
      if (q.effect === 'flame') { m.rotation.y += st.t * 1.4; if (mine && Math.random() < dt * 14) speck(base.clone().setY(base.y + 1.6), V((Math.random() - .5) * 3, 2 + Math.random() * 2, (Math.random() - .5) * 3), .1, '#ffe066', .9, 1); }
      if (q.effect === 'plug') { m.position.y += Math.abs(Math.sin(st.t * 3)) * .12; if (mine && q.t < 4 && Math.random() < dt * 30) speck(base.clone().setY(base.y + 2), V((Math.random() - .5) * 9, 8 + Math.random() * 5, (Math.random() - .5) * 9), .2, colors[Math.floor(Math.random() * 6)], 2, 10); }
    }
    const rail = places[3]; if (train.done) rail.dist = (rail.dist || 0) + dt * .42; rail.cars.forEach(c => { const a = rail.stuck + (rail.dist || 0) - c.i * .165; c.m.position.set(Math.sin(a) * rail.rail, .02 + (train.done ? Math.abs(Math.sin(st.t * 9 + c.i)) * .04 : 0), Math.cos(a) * rail.rail); c.m.rotation.set(0, a + Math.PI / 2, 0); if (!c.i && !train.done) { c.m.rotation.z = -.09; } });
    cake.candles.forEach((c, i) => { c.on += (c.want - c.on) * clamp(dt * 5); const v = c.on < .02 || (i === 5 && last.done && c.want) ? 0 : c.on; c.flame.visible = v > 0; c.flame.scale.set(Math.max(.001, v * (1 + Math.sin(st.t * 9 + i) * .05)), Math.max(.001, v * (1 + Math.sin(st.t * 11 + i * 2) * .07)), Math.max(.001, v)); }); if (last.m) last.m.visible = cake.candles[5].want > 0 || st.mode === 'play';
  }

  function step(dt) {
    st.t += dt; if (saveAt && st.t > saveAt) store(); const p = here(); let want = null, zoom = 1, f = st.k; const cool = st.cool > 0, hinting = st.hint > 0;
    for (const n of ['safe', 'blink', 'stun', 'cool', 'fly', 'dash', 'hint', 'jolt']) st[n] = Math.max(0, (st[n] || 0) - dt); if (cool && !st.cool) hud(); wonders(dt); flights(dt);
    if (!st.move) {
      want = st.mode === 'play' ? aim() : null; st.idle = want ? 0 : st.idle + dt; if (st.dash > 0) want = null;
      if (st.ride) { const c = st.ride.car; st.ride.t += dt; st.pos.x = c.m.position.x; st.pos.z = c.m.position.z; st.hop = 1.86; st.vy = 0; st.face = turn(st.face, c.m.rotation.y, dt * 8); if (want && st.ride.t > .8 && !st.ride.held) { st.vel.copy(V(want.x, 0, want.z).normalize().multiplyScalar(8)); st.vy = 6; st.ride = null; st.rideWait = 1.2; } if (st.ride && !want) st.ride.held = false; }
      else {
        const d = want ? Math.hypot(want.x, want.z) : 0, top = st.fly > 0 ? 11 : 7.4, sp = want && !st.stun && d > .5 ? Math.min(top, d * 2.4) : 0, tx = d ? want.x / d * sp : 0, tz = d ? want.z / d * sp : 0, g = st.stun || st.dash ? 1.5 : 11;
        st.vel.x += (tx - st.vel.x) * clamp(dt * g); st.vel.z += (tz - st.vel.z) * clamp(dt * g); st.pos.x += st.vel.x * dt; st.pos.z += st.vel.z * dt; if (sp > .4) st.face = turn(st.face, Math.atan2(tx, tz), dt * 12);
        if (st.fly <= 0) for (const q of [...p.solids, p.hole, ...p.props]) { if (!q.r || (q === p.hole && st.k === 0 && !q.r)) continue; const ex = st.pos.x - q.x, ez = st.pos.z - q.z, e = Math.hypot(ex, ez) || 1, r = q.r + .62; if (e < r) { st.pos.x = q.x + ex / e * r; st.pos.z = q.z + ez / e * r; const into = -(st.vel.x * ex + st.vel.z * ez) / e; if (into > 3 && !(q.w > .25) && !st.goal) { q.w = 1; if (q.m) shakeLoose(p, q); st.vel.x += ex / e * into * 1.3; st.vel.z += ez / e * into * 1.3; st.squash = Math.max(st.squash, .6); Sound.bump(); } } }
        const r = Math.hypot(st.pos.x, st.pos.z); if (r > p.R) { st.pos.x *= p.R / r; st.pos.z *= p.R / r; }
        if (st.fly > 0) { st.hop += (3 + Math.sin(st.t * 5) * .2 - st.hop) * clamp(dt * 5); st.vy = 0; } else { st.vy -= 26 * dt; st.hop = Math.max(0, st.hop + st.vy * dt); if (!st.hop) { if (st.vy < -7) st.squash = 1; st.vy = 0; } }
        st.rideWait = Math.max(0, (st.rideWait || 0) - dt); if (p.cars && train.done && !st.rideWait && !st.stun && !st.fly) for (const c of p.cars) if (dist(c.m.position, st.pos) < 1.35) { st.ride = { car: c, t: 0, held: !!finger }; st.goal = null; Sound.toot(); st.squash = 1; break; }
      }
      st.pos.y = p.height(st.pos.x, st.pos.z) + st.hop; live(p, dt); frames(st.k, 1, st.pos, innerN(st.k), outer(st.k));
      // carrying the right thing near its outline is enough: it leaps into place
      if (st.held && !st.stun) { const q = slotNear(st.held.type, st.pos.x, st.pos.z, 3); if (q) { const a = slotAt(q); toss(a.x, a.z); } }
      // stuck for a while: the candle for the size he needs starts to wiggle
      const open = slots.find(q => q.k === st.k && q.gold && !q.done && q.open) || (last.open && !last.done ? last : slots.find(q => q.gold && !q.done && q.open && q.k <= st.reached)); st.puzzled = (st.puzzled || 0) + dt; if (open && st.puzzled > 14 && st.mode === 'play') { st.puzzled = 0; st.hint = 4; st.hintAt = st.held && st.held.type === open.type ? open.k : SOURCE[open.type]; hud(); } if (hinting && !st.hint) hud();
    } else {
      const mv = st.move; mv.t += dt; const u = ease(clamp((mv.t - mv.wait) / mv.len)), hop = Math.sin(Math.PI * u) * 2.2;
      if (mv.dir > 0) { const s = S ** (1 - u), w = (S ** u - 1) / (S - 1), L = V(...places[mv.from].land); L.y = places[mv.to].height(L.x, L.z); const p = mv.start.clone().divideScalar(S).add(A(mv.from)).lerp(L, w); p.y += hop / s; f = mv.from + u; frames(mv.to, s, p, 2, mv.to === 5 ? 0 : outer(mv.to)); const pre = clamp(mv.t / mv.wait); zoom = 1 + pre * .4 * (1 - u) + Math.sin(Math.PI * u) * 1.05; st.jitter = u < .05 ? pre : 0; }
      else { const s = S ** u, w = (1 - S ** -u) / (1 - 1 / S), end = places[mv.to].mem.clone().divideScalar(S).add(A(mv.to)), p = mv.start.clone().lerp(end, w); p.y += hop * .5 / s; f = mv.from - u; frames(mv.from, s, p, 2, u > .5 ? 0 : outer(mv.from)); zoom = 1 - Math.sin(Math.PI * u) * .55; }
      st.vel.multiplyScalar(.8); if (mv.t >= mv.wait + mv.len) { arrive(mv); st.jitter = 0; }
    }
    marble.visible = !(st.k === 5 && !st.move);
    const partying = st.mode !== 'play'; st.party += ((partying ? 1 : 0) - st.party) * clamp(dt * 1.8);
    if (st.mode === 'wait' && (st.show += dt) > 2.4) { st.mode = 'blow'; st.blown = 0; hud(); }
    if (st.mode === 'wait' || st.mode === 'blow') { st.pos.lerp(V(0, 0, 5.4), clamp(dt * 3)); }
    if (st.mode === 'done') { const was = st.show; st.show += dt; st.night = clamp(st.show / 1.6); const at = t => was < t && st.show >= t; if (at(1)) { Sound.song(); write('MAX'); } if (at(7)) { write(window.CAKE || 'MAX'); hud(); } if (at(9.01)) hud(); if (was > 7 && Math.floor(was / 5) !== Math.floor(st.show / 5)) write(Math.floor(st.show / 5) % 2 ? window.CAKE || 'MAX' : 'MAX'); if (st.show > 2 && Math.floor(was * 1.5) !== Math.floor(st.show * 1.5)) { burst(V((Math.random() - .5) * 34, 12 + Math.random() * 14, -20 - Math.random() * 8), 34, 13, .22, [colors[Math.floor(Math.random() * 6)], '#ffffff'], 1.5, 5); Sound.pop(); } if (st.show > 1 && !st.hop) { st.vy = 8; st.hop = .01; st.squash = .8; } }
    else st.night = Math.max(0, st.night - dt * 2);
    pose(dt, zoom); particles(dt); view(dt, f);
  }
  function pose(dt, zoom) {
    const sp = Math.hypot(st.vel.x, st.vel.z), h = st.held; st.walk += dt * (4 + sp * 1.5) * (sp > .6 && !st.hop ? 1 : 0); const foot = Math.floor(st.walk / Math.PI); if (foot !== st.foot) { st.foot = foot; if (sp > .8 && !st.move && !st.ride) { Sound.step(st.k, foot % 2); if (st.k > 2 && !calm) st.shake = Math.max(st.shake, .05 * (st.k - 1)); if (st.k > 1) speck(V((foot % 2 - .5) * .7, .1, 0), V(0, 1, 0), .22, '#ffffff', .35, 0); } }
    for (const [n, r] of [['squash', 2.6], ['mouth', 3.4], ['puff', 1.8], ['throwing', 4]]) st[n] = Math.max(0, st[n] - dt * r); const sq = Math.sin(st.squash * 9) * st.squash * .28, breathe = Math.sin(st.t * 2.6) * .015, bob = Math.abs(Math.sin(st.walk)) * .1 * clamp(sp / 3), shiver = (st.jitter || 0) + (st.jolt > 0 ? .7 : 0);
    me.root.rotation.y = st.face; me.root.scale.setScalar(zoom); me.root.visible = !(st.blink > 0 && Math.floor(st.t * 12) % 4 === 0 && !st.move); me.body.position.set(shiver * Math.sin(st.t * 70) * .07, bob, 0); me.body.scale.set(1 - sq * .6, 1 + sq + breathe, 1 - sq * .6); me.body.rotation.set(clamp(sp / 8) * .16 + (st.fly > 0 ? .35 : 0) + st.throwing * .3, 0, Math.sin(st.walk) * .07 * clamp(sp / 3));
    const fat = 1 + st.belly * .26; me.blob.scale.set(.62 * fat, .62 * 1.28, .59 * fat); me.badge.scale.set(fat, 1.28, .95 * fat); me.face.position.z = st.belly * .1; const up = st.move || st.hop > .3 || st.ride || st.mode === 'done';
    me.arms.forEach((a, i) => { const s = i ? 1 : -1; a.position.x = s * .58 * fat; if (h || st.throwing > .5) a.rotation.set(-1.45, 0, s * .15); else a.rotation.set(Math.sin(st.walk + i * Math.PI) * .8 * clamp(sp / 4), 0, s * (up ? 2.3 : .1 + st.belly * .5)); });
    if (h) { h.pop = Math.min(1, h.pop + dt * 6); h.m.scale.setScalar(h.s * (1 + Math.sin(h.pop * Math.PI) * .3)); h.m.rotation.y = Math.sin(st.t * 2) * .15; }
    me.feet.forEach((o, i) => { o.position.z = .08 + Math.sin(st.walk + i * Math.PI) * .26 * clamp(sp / 4); o.position.y = .12 + Math.max(0, Math.cos(st.walk + i * Math.PI)) * .16 * clamp(sp / 4); }); const open = Math.max(Math.min(1.5, st.mouth), st.move ? .8 : 0), o = st.puff; me.mouth.scale.set(mix(.21, .12, o), mix(.05 + open * .17, .13, o), .08); me.tongue.visible = o < .1; me.tongue.position.y = 1.02 - open * .08;
    tower.forEach(t => { if (!t.g.visible) return; t.s += (t.want - t.s) * clamp(dt * 7); t.g.scale.setScalar(Math.max(.001, t.s)); t.g.rotation.x += (clamp(sp / 8) * -.1 + Math.sin(st.walk + t.i) * .04 * clamp(sp / 4) - t.g.rotation.x) * clamp(dt * 6); t.g.rotation.z += (Math.sin(st.t * 3) * .035 * (t.i % 2 ? 1 : -1) - t.g.rotation.z) * clamp(dt * 6); }); shield.visible = st.fly > 0;
  }
  function particles(dt) {
    specks.forEach((q, i) => {
      if (q.life <= 0) { if (q.dead) return; q.dead = true; M4.makeScale(0, 0, 0); bits.setMatrixAt(i, M4); return; } q.dead = false; q.life -= dt;
      if (q.to) { const age = st.t - q.born - q.lag; if (age > 0) { q.p.lerp(q.to, clamp(dt * 4)); q.v.multiplyScalar(.9); } else q.v.y -= 9 * dt; } else q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt);
      const r = q.r * (q.to ? 1 + Math.sin(st.t * 5 + i) * .22 : clamp(q.life / q.max * 1.8)); M4.compose(q.p, Q0, V(r, r, r)); bits.setMatrixAt(i, M4);
    }); bits.instanceMatrix.needsUpdate = true;
  }
  const thin = new Map(), glass = m => { if (!thin.has(m)) { const c = m.clone(); c.transparent = true; c.opacity = .28; c.depthWrite = false; thin.set(m, c); } return thin.get(m); };
  function clear() {
    const p = here(), c = cam.position;
    for (const q of [...p.solids, ...p.props]) { if (!q.m || !q.r) continue; const g = near(q.x, p.height(q.x, q.z), q.z), top = g.y + q.h * q.s; let block = false;
      if (!st.move && g.z > .3 && g.z < c.z) { const t = g.z / c.z, side = Math.abs(g.x - c.x * t), high = 1 + (c.y - 1) * t; block = side < q.r + .7 && top > high - .9; }
      if (block !== !!q.thin) { q.thin = block; q.m.traverse(o => { if (!o.isMesh) return; if (block) { o.userData.solid = o.material; o.material = Array.isArray(o.material) ? o.material.map(glass) : glass(o.material); } else if (o.userData.solid) { o.material = o.userData.solid; o.userData.solid = null; } }); }
    }
  }
  function view(dt, f) {
    atmosphere(f); const i = mod(Math.floor(f)), j = mod(i + 1), t = f - Math.floor(f), tall = cam.aspect < 1 ? 1.32 : 1, w = ease(clamp(st.party)), el = mix(mix(ELEV[i], ELEV[j], t), .5, w), D = mix(mix(DIST[i], DIST[j], t), 29, w) * tall * (1 + st.night * .16), ly = mix(1 + st.hats.length * .21, 2.6 + st.hats.length * .2, w) + st.night * 4.4;
    st.shake = Math.max(0, st.shake - dt * 1.5); const sh = st.shake * .5; cam.position.set((Math.random() - .5) * sh, Math.sin(el) * D + ly * .6 + (Math.random() - .5) * sh, Math.cos(el) * D); cam.lookAt(0, ly, mix(-.6, -2, w)); cam.updateMatrixWorld(); clear(); sky.position.copy(cam.position); stars.position.copy(cam.position);
    const lesson = st.mode === 'play' && !st.hats.length && !st.move && (st.held || !!foe(9)); if (lesson !== st.lesson) { st.lesson = lesson; $('act').classList.toggle('new', lesson); } // until the first win, the hand button bounces when it would help
    $('hand').toggleAttribute('hidden', !(st.idle > 5 && !st.move && st.mode === 'play' && st.fill < NEED && !st.ride && !st.held && st.reached === 0));
  }

  // ---- buttons, fingers, keys ----
  const at = e => { const r = $('c').getBoundingClientRect(); return new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
  $('c').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); if (st.mode === 'blow') { blow(); return; } try { $('c').setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } finger = at(e); finger0.copy(finger); down = { t: performance.now(), id: e.pointerId, x: e.clientX, y: e.clientY, walk: false }; });
  $('c').addEventListener('pointermove', e => { if (finger && e.pointerId === down.id) { finger = at(e); if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 16) down.walk = true; } });
  $('c').addEventListener('pointerup', e => { if (!finger || e.pointerId !== down.id) return; finger = null; if (!down.walk) tap(); }); $('c').addEventListener('pointercancel', () => { finger = null; });
  addEventListener('keydown', e => { if (e.target.closest?.('button') && /^( |Enter)$/.test(e.key)) return; keys[e.key] = 1; if (/Arrow|^ $/.test(e.key)) e.preventDefault(); if (e.repeat) return; ({ Enter: press, m: press, n: shrink, ' ': () => st.mode === 'blow' ? blow() : use(), f: power, e: swap })[e.key]?.(); });
  addEventListener('keyup', e => { delete keys[e.key]; }); addEventListener('blur', () => { finger = null; for (const k in keys) delete keys[k]; });
  document.addEventListener('gesturestart', e => e.preventDefault()); $('c').addEventListener('contextmenu', e => e.preventDefault());
  function swap() { if (st.hats.length < 2) return; st.hat = st.hats[(st.hats.indexOf(st.hat) + 1) % st.hats.length]; st.newHat = false; Sound.grab(); stack(); hud(); save(); }
  $('max').onclick = press; $('min').onclick = shrink; $('act').onclick = use; $('pow').onclick = power; $('swap').onclick = swap; colors.forEach((_, i) => { $('s' + i).onclick = () => goTo(i); });
  $('mute').onclick = () => { Sound.wake(); $('wave').style.opacity = Sound.toggle() ? 1 : 0; }; $('again').onclick = after;
  $('menu').onclick = () => { $('sheet').hidden = false; $('close').focus(); }; $('close').onclick = () => { $('sheet').hidden = true; }; $('unlock').onclick = () => { st.reached = 5; $('sheet').hidden = true; hud(); save(); };
  let sure = 0; $('wipe').onclick = () => { if (!sure) { sure = 1; $('wipe').textContent = 'Tap again to erase everything'; setTimeout(() => { sure = 0; $('wipe').textContent = 'Start the whole world over'; }, 4000); return; } sure = 0; $('wipe').textContent = 'Start the whole world over'; $('sheet').hidden = true; load(null); store(); };

  // ---- starting, from a saved world or a fresh one ----
  function load(d) {
    d = d && d.v === 1 ? d : {}; const list = x => Array.isArray(x) ? x : []; const hats = [...new Set(list(d.hats).filter(h => h >= 0 && h < 6))];
    if (st.held) letGo(); flying.splice(0).forEach(f => f.m.removeFromParent()); specks.forEach(q => { q.life = 0; q.to = null; });
    Object.assign(st, { k: clamp(d.k | 0, 0, 5), reached: clamp(d.reached | 0, 0, 5), hats, hat: hats.includes(d.hat) ? d.hat : hats.length ? hats[hats.length - 1] : -1, won: !!d.won, loop: !!d.won, gone: [], fill: 0, belly: 0, mode: 'play', move: null, queue: [], ride: null, goal: null, show: 0, hop: 0, vy: 0, party: 0, night: 0, safe: 2, blink: 0, fly: 0, cool: 0, dash: 0, stun: 0, newHat: false }); st.reached = Math.max(st.reached, st.k);
    places.forEach((p, i) => {
      p.props.forEach(q => q.m.removeFromParent()); p.props = []; p.grumps.forEach(g => g.m.removeFromParent()); p.grumps = []; p.shots.forEach(g => g.m.removeFromParent()); p.shots = []; p.waves.forEach(g => g.m.removeFromParent()); p.waves = []; p.next = i ? 5 : 16; p.dist = 0;
      p.snacks.forEach(q => { q.eaten = 0; q.m.visible = true; q.pop = 1; q.pull = 0; }); p.fresh ||= p.solids.slice(); p.solids = p.fresh.filter(q => { const out = q.lift && list(d.gone).includes(q.id); if (out) { q.m.removeFromParent(); st.gone.push(q.id); } else p.root.add(q.m); return !out; });
      const b = p.bully; b.x = b.hx; b.z = b.hz; b.hp = BOSS[i].hp; b.stun = b.act = b.wind = b.rest = 0; b.cool = 2.5; b.m.visible = !hats.includes(i); b.pips.forEach(q => { q.visible = false; }); p.mem = i ? V(...places[i - 1].land) : START.clone();
    });
    slots.forEach(q => { if (q.m) { q.m.removeFromParent(); q.m = null; } q.done = list(d.done).includes(q.id); q.t = 0; q.pop = 1; q.open = true; q.ghost.visible = !q.done; q.beam.visible = !q.done && !q.host; if (!q.host) { seat(q.p, q.holder, q.x, q.z); q.holder.translateY(q.y); } if (q.done) { q.m = make(sample(q.type)); q.pose(q.m); q.holder.add(q.m); } });
    list(d.props).forEach(a => { if (Array.isArray(a) && library[a[0]] && places[a[1]] && a.slice(2).every(Number.isFinite)) addProp(...[a[1], a[0], a[2], a[3], clamp(a[4], .02, 100), a[5]]); });
    st.pos.copy(here().mem); st.vel.set(0, 0, 0); opening(); if (last.done && !st.won) st.won = st.loop = true; stack(); hud();
  }
  function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 50 : 42; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();
  let last_ = 0, running = true; const loop = now => { if (!running) return; const dt = Math.min(.05, (now - last_) / 1000 || .016); last_ = now; step(dt); renderer.render(scene, cam); requestAnimationFrame(loop); };
  const start = d => { let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* nothing saved, or not allowed */ } load(d && d.v ? d : saved); msg.remove(); requestAnimationFrame(loop); };
  addEventListener('pagehide', store); const hot = window.claude?.hot; hot?.snapshot?.(blob);
  window.game = { st, step, load, blob, press, shrink, use, power, swap, goTo, grab, toss, liftables, foe, strike, places, slots, renderer, scene, cam, draw: () => renderer.render(scene, cam), stop: () => { running = false; } };
  hot?.ready ? hot.ready(start) : start(hot?.data);
})();
