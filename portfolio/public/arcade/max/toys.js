// Small clay-like building blocks, Max himself, and the six "bullies" that end up on his head.
const Toys = (() => {
  if (!window.THREE) return null;
  const T = THREE, geos = {}, mats = {};
  const geo = (key, make) => geos[key] || (geos[key] = make());
  const mat = (color, o = {}) => {
    const key = color + JSON.stringify(o);
    if (!mats[key]) { mats[key] = new T.MeshStandardMaterial({ color, roughness: .72, ...o }); mats[key].userData.plain = !Object.keys(o).length; }
    return mats[key];
  };
  const glow = color => mats['g' + color] || (mats['g' + color] = new T.MeshBasicMaterial({ color }));
  const mesh = (g, m, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = mesh(r < .34 ? geo('bead', () => new T.SphereGeometry(1, 14, 10)) : geo('ball', () => new T.SphereGeometry(1, 28, 20)), c, x, y, z);
    o.scale.set(r * sx, r * sy, r * sz);
    return o;
  };
  const box = (w, h, d, c, x, y, z) => mesh(geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), c, x, y, z);
  const cyl = (a, b, h, c, x, y, z, n = 32) => mesh(geo(`c${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n)), c, x, y, z);
  const cone = (r, h, c, x, y, z, n = 24) => mesh(geo(`k${r},${h},${n}`, () => new T.ConeGeometry(r, h, n)), c, x, y, z);
  const ring = (r, t, c, x, y, z) => {
    const o = mesh(geo(`t${r},${t}`, () => new T.TorusGeometry(r, t, 12, 36)), c, x, y, z);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const pill = (r, l, c, x, y, z) => mesh(geo(`p${r},${l}`, () => new T.CapsuleGeometry(r, l, 6, 16)), c, x, y, z);
  const group = (...kids) => { const g = new T.Group(); kids.forEach(k => g.add(k)); return g; };
  const paint = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
    return t;
  };
  const eyes = (y, z, gap, r, look = .55) => {
    const g = new T.Group();
    for (const s of [-1, 1]) {
      g.add(ball(r, '#ffffff', s * gap, y, z));
      g.add(ball(r * .55, '#1c1022', s * gap, y, z + r * look));
      g.add(ball(r * .18, glow('#ffffff'), s * gap + r * .18, y + r * .24, z + r * (look + .5)));
    }
    return g;
  };

  // Folds all plain-coloured parts of a toy into one mesh, so an iPad draws it in one go.
  const clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
  function bake(root, parts = root.children.slice()) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), found = [];
    parts.forEach(p => p.traverse(o => { if (o.isMesh && o.material.userData && o.material.userData.plain) found.push(o); }));
    if (!found.length) return root;
    let nv = 0, ni = 0;
    found.forEach(o => { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
    const m = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3();
    let a = 0, b = 0;
    for (const o of found) {
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, c = o.material.color, n = pos.count;
      m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(P, (a + i) * 3);
        v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3);
        C[(a + i) * 3] = c.r; C[(a + i) * 3 + 1] = c.g; C[(a + i) * 3 + 2] = c.b;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[b++] = a + g.index.getX(i); else for (let i = 0; i < n; i++) I[b++] = a + i;
      a += n; o.removeFromParent();
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setIndex(new T.BufferAttribute(I, 1));
    root.add(mesh(g, clay));
    return root;
  }

  // Every bully stands on y = 0, faces +z, and is about one unit tall.
  const bullies = {
    ladybug() {
      const g = group(ball(.55, '#e8232f', 0, .42, 0, 1, .82, 1.1), ball(.3, '#1c1022', 0, .42, .56), ball(.565, '#1c1022', 0, .42, 0, .05, .82, 1.1));
      for (const [x, z] of [[.28, .2], [-.28, .2], [.32, -.22], [-.32, -.22]]) g.add(ball(.11, '#1c1022', x, .72, z));
      for (const s of [-1, 1]) for (const z of [-.3, 0, .3]) { const l = pill(.05, .22, '#1c1022', s * .55, .16, z); l.rotation.z = s * .7; g.add(l); }
      g.add(eyes(.58, .72, .16, .13));
      return g;
    },
    cat() {
      const c = '#6d6a8a', g = group(ball(.36, c, 0, .4, -.1, 1, 1, 1.35), ball(.33, c, 0, .82, .28), ball(.12, '#f3e9ff', 0, .73, .56, 1.5, .8, .7), ball(.045, '#ff7fa8', 0, .78, .66));
      for (const s of [-1, 1]) {
        const e = cone(.12, .26, c, s * .19, 1.13, .26, 4); e.rotation.z = -s * .2; g.add(e);
        for (const z of [.18, -.38]) g.add(pill(.09, .16, c, s * .2, .15, z));
      }
      const t = pill(.07, .62, c, 0, .75, -.62); t.rotation.x = -.35; g.add(t, eyes(.88, .52, .14, .1));
      return g;
    },
    rex() {
      const c = '#3fae49', g = group(ball(.34, c, 0, .52, -.05, 1, 1.15, 1.1), ball(.2, '#d8f2a0', 0, .47, .2, 1, 1.4, .8), ball(.27, c, 0, 1.02, .2), box(.36, .17, .42, c, 0, 1.0, .46), box(.32, .07, .36, '#c93b4b', 0, .87, .4));
      for (let i = -2; i < 3; i++) { const t = cone(.035, .09, '#ffffff', i * .075, .89, .64, 6); t.rotation.x = Math.PI; g.add(t); }
      const tail = cone(.22, .85, c, 0, .4, -.62); tail.rotation.x = -1.95; g.add(tail);
      for (const s of [-1, 1]) {
        g.add(pill(.12, .22, c, s * .22, .2, 0), ball(.14, c, s * .22, .07, .1, 1, .55, 1.4));
        const a = pill(.045, .13, c, s * .28, .68, .3); a.rotation.x = 1.1; g.add(a);
      }
      for (let i = 0; i < 4; i++) { const p = cone(.08, .18, '#ffd23c', 0, 1.24 - i * .2, -.02 - i * .16, 4); p.rotation.x = -.6 - i * .2; g.add(p); }
      g.add(eyes(1.17, .34, .15, .085));
      return g;
    },
    robot() {
      const c = '#e9503f', m = '#b9c4d6', g = group(box(.7, .5, .45, c, 0, .52, 0), box(.52, .36, .4, m, 0, .98, 0), box(.42, .22, .03, '#1c1022', 0, 1.0, .2), cyl(.02, .02, .16, m, 0, 1.23, 0, 8), ball(.06, glow('#ffd23c'), 0, 1.34, 0));
      for (const s of [-1, 1]) {
        g.add(ball(.05, glow('#7cf3ff'), s * .1, 1.01, .22), box(.2, .28, .26, m, s * .2, .14, 0), ball(.13, m, s * .43, .68, 0), pill(.07, .28, m, s * .47, .45, .04), ball(.1, c, s * .47, .24, .06));
      }
      [['#ffd23c', -.15], ['#7cf3ff', 0], ['#8ee06b', .15]].forEach(([k, x]) => g.add(ball(.05, glow(k), x, .58, .23)));
      return g;
    },
    whale() {
      const c = '#2f6fd6', g = group(ball(.62, c, 0, .5, 0, 1, .82, 1.25), ball(.56, '#dff1ff', 0, .36, .1, .98, .7, 1.2));
      for (const s of [-1, 1]) {
        const f = ball(.24, c, s * .68, .3, .1, 1.2, .25, .7); f.rotation.z = -s * .5; g.add(f);
        const t = ball(.26, c, s * .2, .92, -.98, 1.1, .25, .7); t.rotation.y = s * .6; g.add(t);
      }
      const st = pill(.14, .45, c, 0, .68, -.8); st.rotation.x = -.8; g.add(st, eyes(.58, .62, .3, .1));
      for (const [x, y] of [[0, 1.2], [-.14, 1.34], [.14, 1.34]]) g.add(ball(.08, '#bfe9ff', x, y, .1));
      return g;
    },
    ufo() {
      const g = group(ball(.72, '#a9b6cf', 0, .42, 0, 1, .28, 1), ball(.36, '#8ee06b', 0, .72, 0, .8, .95, .8), ring(.6, .07, '#7a4bd8', 0, .42, 0), eyes(.84, .24, .12, .1));
      const d = ball(.46, mat('#bff4ff', { transparent: true, opacity: .32, roughness: .1 }), 0, .66, 0); d.castShadow = false; g.add(d);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(ball(.07, glow(i % 2 ? '#ffd23c' : '#ff6fae'), Math.sin(a) * .68, .36, Math.cos(a) * .68)); }
      return g;
    }
  };

  // Small rolling troublemakers that turn up at every size.
  function grump(c) {
    const g = group(ball(.5, c, 0, .5, 0), eyes(.62, .4, .17, .14));
    for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 14 * 2, k = Math.sqrt(1 - y * y), a = i * 2.4, q = cone(.12, .28, '#2a1430', Math.sin(a) * k * .56, .5 + y * .56, Math.cos(a) * k * .56, 6); if (Math.cos(a) * k > .6 && y > -.3) continue; q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.sin(a) * k, y, Math.cos(a) * k)); g.add(q); }
    for (const s of [-1, 1]) { const b = box(.3, .07, .08, '#2a1430', s * .17, .82, .5); b.rotation.z = s * .45; g.add(b); }
    return bake(g);
  }

  function hero() {
    const root = new T.Group(), body = new T.Group(), skin = '#ff6a13', tum = '#ffd9a8';
    const letter = paint(256, 256, (c, w, h) => {
      c.fillStyle = tum; c.beginPath(); c.ellipse(w / 2, h / 2, w * .47, h * .48, 0, 0, 7); c.fill();
      c.fillStyle = '#2a1430'; c.font = `400 ${h * .62}px "Titan One","Arial Rounded MT Bold",Arial Black,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', w / 2, h * .54);
    });
    const blob = ball(.62, skin, 0, .84, 0, 1, 1.28, .95);
    const badge = new T.Mesh(new T.SphereGeometry(.632, 24, 18, Math.PI / 2 - .72, 1.44, 1.44, .96), new T.MeshStandardMaterial({ map: letter, transparent: true, roughness: .7 }));
    badge.position.copy(blob.position); badge.scale.set(1, 1.28, .95);
    const face = new T.Group(); face.add(eyes(1.36, .36, .21, .185, .5));
    const mouth = ball(.17, '#7a1230', 0, 1.06, .545, 1.25, .28, .4), tongue = ball(.09, '#ff7f9f', 0, 1.02, .6, 1.2, .3, .4);
    face.add(mouth, tongue);
    const horns = [-1, 1].map(s => { const h = cone(.12, .32, '#29b7c9', s * .38, 1.66, 0); h.rotation.z = -s * .5; return h; });
    const arms = [-1, 1].map(s => { const p = new T.Group(); p.position.set(s * .58, .9, .05); const a = pill(.115, .24, skin, s * .06, -.14, 0); a.rotation.z = s * .5; p.add(a); return p; });
    const feet = [-1, 1].map(s => ball(.2, '#d94f05', s * .28, .12, .08, 1, .62, 1.35));
    body.add(blob, badge, face, ...horns, ...arms);
    const head = new T.Group(); head.position.y = 1.6; body.add(head);
    root.add(body, ...feet);
    return { root, body, blob, badge, face, mouth, tongue, arms, feet, head, redraw: () => { letter.needsUpdate = true; } };
  }
  return { T, mat, glow, mesh, ball, box, cyl, cone, ring, pill, group, paint, eyes, bullies, grump, hero, geo, bake };
})();
