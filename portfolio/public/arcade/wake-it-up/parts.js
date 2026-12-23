// How each part looks and moves. Local +y points out from whatever the part is stuck to.
const LEG = 1.45, WHEEL_R = .62, key = (x, y, z) => x + ',' + y + ',' + z;
function partMesh(it) {
  const [t, x, y, z, nx, ny, nz, c] = it, n = V(nx, ny, nz), g = new T.Group(), col = COLORS[c ?? 0], own = d => col === 0xffffff ? d : col, u = g.userData; u.it = it; u.t = t; u.n = n; u.cool = 0;
  g.position.set(x, y, z);
  if (t === 'Brick') { add(g, 'brickS', col); return g; }
  const face = new T.Quaternion().setFromUnitVectors(UP, n);
  if (t === 'Leg' || t === 'Wheel') {
    u.dir = ny ? V(0, ny, 0) : V(0, -1, 0); u.o = ny ? V(x, y - ny * .5, z) : V(x, y, z);
    add(g, 'cyl', 0x5b3a78, -nx * .28, -ny * .2, -nz * .28, .16, .5, .16).quaternion.copy(face);
    if (t === 'Leg') { u.len = LEG; add(g, 'ball', 0x5b3a78, 0, ny ? -ny * .3 : 0, 0, .3); u.shin = add(g, 'cyl', own(0xff8a1f), 0, 0, 0, .19, 1, .19); u.foot = group(g); add(u.foot, 'half', 0x2a1238, 0, 0, .14, .34, .3, .48); for (const s of [-.2, 0, .2]) add(u.foot, 'cone', 0xffffff, s, .07, .6, .07, .2, .07, 1.57); }
    else { u.len = ny ? 1.15 : WHEEL_R + .16; u.wheel = group(g); add(u.wheel, 'cyl', 0x2a1238, 0, 0, 0, WHEEL_R, .46, WHEEL_R, 0, 0, Math.PI / 2); add(u.wheel, 'cyl', 0xffd12e, 0, 0, 0, .33, .5, .33, 0, 0, Math.PI / 2); for (let i = 0; i < 8; i++) add(u.wheel, 'box', 0x43215a, 0, Math.cos(i * .785) * WHEEL_R, Math.sin(i * .785) * WHEEL_R, .48, .13, .2, i * .785); }
    pose(g, u.len * .93, 0); return g;
  }
  const f = group(g); f.quaternion.copy(face); u.f = f;
  if (t === 'Rocket') { add(f, 'cyl', own(0xdfe6f5), 0, -.12, 0, .33, .62, .33); add(f, 'torus', 0xffd12e, 0, .16, 0, .33, .33, .4, Math.PI / 2); add(f, 'cyl', 0x5b3a78, 0, .3, 0, .26, .22, .26); u.fire = add(f, 'cone', glow(0xffd12e), 0, .95, 0, .26, 1.2, .26); add(u.fire, 'cone', glow(0xff6a1f), 0, .12, 0, 1.35, .7, 1.35); u.fire.visible = false; for (const s of [-1, 1]) add(f, 'box', 0xe5264f, s * .38, -.1, 0, .2, .5, .08); }
  if (t === 'Spring') { if (ny < 0) { u.dir = V(0, -1, 0); u.o = V(x, y + .5, z); u.len = 1.12; } u.coil = group(f, 0, -.5, 0); for (let i = 0; i < 5; i++) add(u.coil, 'torus', 0xb9c3d6, 0, .12 + i * .17, 0, .28, .28, .3, Math.PI / 2 + .12); add(u.coil, 'cyl', own(0xe5264f), 0, .98, 0, .42, .16, .42); }
  if (t === 'Wing') { u.flap = group(f, 0, -.5, 0); for (let i = 0; i < 3; i++) add(u.flap, 'ball', i % 2 ? 0xffffff : col, 0, .75 - i * .08, -i * .34 + .2, .1, .95 - i * .2, .3); if (!nx) f.rotateY(Math.PI / 2); }
  if (t === 'Eye') { add(f, 'ball', 0xffffff, 0, -.2, 0, .43); u.pupil = add(f, 'ball', 0x2a1238, 0, .14, 0, .2, .13, .2); u.lid = add(f, 'half', 0x5b3a78, 0, -.2, 0, .46, .46, .46, nz * -1.8); u.lid.visible = !!nz; }
  if (t === 'Jaws') for (const s of [-1, 1]) { const j = group(f, 0, -.5, 0); u[s > 0 ? 'j1' : 'j0'] = j; add(j, 'box', own(0xe5264f), 0, .55, s * .22, .92, 1.05, .34); for (let i = -1; i < 2; i++) for (const e of [.45, .85]) add(j, 'cone', 0xffffff, i * .3, e, s * .02, .1, .26, .1, s > 0 ? -1.57 : 1.57); j.rotation.x = s * .25; }
  if (t === 'Hammer') { u.arm = group(f, 0, -.5, 0); add(u.arm, 'cyl', 0xffd9a0, 0, .6, 0, .11, 1.2, .11); add(u.arm, 'cyl', own(0xe5264f), 0, 1.3, 0, .42, .9, .42, Math.PI / 2); for (const s of [-1, 1]) add(u.arm, 'cyl', 0xffd12e, 0, 1.3, s * .45, .46, .16, .46, Math.PI / 2); }
  if (t === 'Drill') { add(f, 'cyl', own(0xffd12e), 0, -.32, 0, .44, .34, .44); u.spin = group(f, 0, -.1, 0); add(u.spin, 'cone', 0xc8d2e4, 0, .5, 0, .4, 1.2, .4); for (let i = 0; i < 4; i++) add(u.spin, 'torus', 0x66758a, 0, .1 + i * .22, 0, .36 - i * .08, .36 - i * .08, .3, Math.PI / 2 + .3); }
  if (t === 'Cannon') { add(f, 'ball', 0x34204a, 0, -.25, 0, .42); u.barrel = group(f, 0, -.1, 0); add(u.barrel, 'cyl', own(0x2b9bf0), 0, .3, 0, .32, 1, .32); add(u.barrel, 'torus', 0xffd12e, 0, .8, 0, .32, .32, .5, Math.PI / 2); add(u.barrel, 'cyl', 0x1a1024, 0, .81, 0, .25, .06, .25); }
  if (t === 'Magnet') { add(f, 'box', 0xe5264f, 0, -.28, 0, .9, .36, .36); for (const s of [-1, 1]) { add(f, 'box', 0xe5264f, s * .3, .08, 0, .3, .7, .36); add(f, 'box', 0xf4f6ff, s * .3, .5, 0, .3, .26, .36); } }
  if (t === 'Prop') { add(f, 'cyl', 0x5b3a78, 0, -.2, 0, .14, .6, .14); u.spin = group(f, 0, .16, 0); add(u.spin, 'ball', 0xffd12e, 0, 0, 0, .2); for (let i = 0; i < 3; i++) { const b = group(u.spin); b.rotation.y = i * 2.094; add(b, 'box', own(0xe5264f), .66, 0, 0, 1.05, .07, .32, .35); } }
  if (t === 'Laser') { add(f, 'cyl', 0x34204a, 0, -.15, 0, .34, .7, .34); add(f, 'torus', 0xc8d2e4, 0, .15, 0, .32, .32, .4, Math.PI / 2); u.lens = add(f, 'ball', glow(0xff2b4e), 0, .2, 0, .25); }
  if (t === 'Honker') { add(f, 'ball', own(0xe5264f), 0, -.3, 0, .34); u.bell = group(f, 0, -.1, 0); add(u.bell, 'cyl', 0xffb400, 0, .2, 0, .1, .7, .1); add(u.bell, 'cone', 0xffb400, 0, .62, 0, .48, .6, .48, Math.PI); add(u.bell, 'cyl', 0x5a3a00, 0, .92, 0, .4, .02, .4); }
  if (t === 'Shield') { add(f, 'cyl', 0x34204a, 0, -.35, 0, .4, .3, .4); u.lens = add(f, 'ball', glow(0x66e8ff), 0, .02, 0, .3); add(f, 'torus', 0xc8d2e4, 0, -.12, 0, .36, .36, .4, Math.PI / 2); }
  return g;
}
// Set a leg or wheel so it reaches d along its direction; ph is how far it has travelled
function pose(g, d, ph, lift = 0) {
  const u = g.userData, s = u.dir.y, off = u.o.y - g.position.y;
  if (u.t === 'Leg') { const sw = Math.sin(ph) * lift, up = Math.max(0, Math.cos(ph)) * lift * .7, y = off + s * (d - up - .02), dx = u.o.x - g.position.x; u.foot.position.set(dx, y, sw); u.foot.rotation.x = s > 0 ? Math.PI : 0; const a = V(dx, off, 0), b = V(dx, y - s * .1, sw); u.shin.position.copy(a).add(b).multiplyScalar(.5); u.shin.scale.y = Math.max(.1, a.distanceTo(b)); u.shin.quaternion.setFromUnitVectors(UP, b.sub(a).normalize()); }
  else if (u.t === 'Wheel') { u.wheel.position.y = off + s * (d - WHEEL_R); u.wheel.rotation.x = ph; }
}
// Build a whole creature. Every leg grows until it reaches the floor and the belly clears it. Returns how high the middle stands.
function buildInto(g, items) {
  for (const i of items) g.add(partMesh(i)); let low = 0, rest = 0;
  for (const c of g.children) { const u = c.userData; low = Math.max(low, !u.dir ? .75 - c.position.y : u.dir.y < 0 ? u.len * .93 - u.o.y : 0); }
  for (const c of g.children) { const u = c.userData; if (u.t === 'Leg' && u.dir.y < 0) { u.len = clamp((low + u.o.y) / .93, LEG * .7, 5.5); pose(c, u.len * .93, 0); } }
  for (const c of g.children) { const u = c.userData; rest = Math.max(rest, u.dir && u.dir.y < 0 ? u.len * .93 - u.o.y : .5 - c.position.y); } return rest;
}
// Move the parts. s: {speed, power, clock, dt, awake}
function liven(g, s) {
  const u = g.userData, k = s.clock, on = s.awake && s.power; u.cool = Math.max(0, u.cool - s.dt);
  if (u.dir && s.awake && u.t !== 'Spring') { u.ph = (u.ph || 0) + s.speed * s.dt * (u.t === 'Leg' ? 2.4 : 1 / WHEEL_R); const side = (u.it[1] > 0 ? Math.PI : 0) + u.it[3] * 1.7, air = u.on === false; u.t === 'Leg' ? pose(g, u.d ?? u.len * .93, u.ph + side + (air ? k * 14 : 0), Math.min(.45, s.speed * .12) + (air ? .3 : 0)) : pose(g, u.d ?? u.len * .93, u.ph); }
  if (u.fire) { u.fire.visible = on; u.fire.scale.y = 1.1 + Math.random() * .6; }
  if (u.coil) u.coil.scale.y = s.awake && u.cool ? 1 + Math.sin(u.cool / .55 * Math.PI) * .9 : 1;
  if (u.flap) u.flap.rotation.z = Math.sin(k * (on ? 24 : s.awake ? 5 : 2)) * (on ? .75 : .1);
  if (u.pupil) { const b = Math.sin(k * .9 + g.position.x) > .985 ? .12 : 1; u.pupil.position.set(Math.sin(k * 1.1) * .1, .14, Math.cos(k * .7) * .1); u.pupil.scale.set(.2, .13, .2 * b); }
  if (u.j0) { u.chomp = Math.max(0, (u.chomp || 0) - s.dt * 3); const a = u.chomp ? Math.abs(Math.sin(u.chomp * 9)) * .55 : on ? .35 + Math.sin(k * 26) * .33 : .2 + Math.sin(k * 2) * .07; u.j0.rotation.x = -a; u.j1.rotation.x = a; }
  if (u.arm) { const q = u.cool / .7; u.arm.rotation.x = q > 0 ? (q > .55 ? (1 - q) / .45 : q / .55) * 1.75 : -.25 + Math.sin(k * 3) * .05; }
  if (u.spin) u.spin.rotation.y += s.dt * (on || u.busy ? 38 : s.awake ? 7 : 1.5);
  if (u.barrel) { u.barrel.position.y = -.1 - Math.max(0, u.cool - .3) * 1.4; }
  if (u.lens) u.lens.scale.setScalar(.25 + (on ? Math.random() * .12 : Math.sin(k * 4) * .02));
  if (u.bell) u.bell.scale.setScalar(1 + Math.max(0, u.cool - .6) * (.8 + Math.sin(k * 60) * .3));
}
// Little pictures for buttons and the shelf
function picture(list, px, bg) {
  const s = new T.Scene(), g = new T.Group(); s.environment = scene.environment; s.add(new T.HemisphereLight(0xffffff, 0xd9b0a0, 1.6)); const l = new T.DirectionalLight(0xffffff, 2.4); l.position.set(3, 6, 5); s.add(l, g); buildInto(g, list); for (const c of g.children) c.userData.fire?.removeFromParent();
  const b = new T.Box3().setFromObject(g), c = b.getCenter(V()), r = b.getBoundingSphere(new T.Sphere()).radius, cm = new T.PerspectiveCamera(30, 1, .1, 99); cm.position.copy(c).add(V(.62, .42, .8).normalize().multiplyScalar(r * 3.4)); cm.lookAt(c); s.background = bg ? new T.Color(bg) : null;
  const old = renderer.getClearAlpha(); renderer.setClearAlpha(0); renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.render(s, cm); const url = $('c').toDataURL(bg ? 'image/jpeg' : 'image/png', .8); renderer.setClearAlpha(old); fit(); return url;
}
function fit() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
