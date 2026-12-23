// Particles (spray, smoke, sparks, fire), flying scraps, fireflies.
import { T, U, GL_FOG, rng, clamp } from './util.js';
export function makeFx(scene, max) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(max * 4), B = new Float32Array(max * 4), C = new Float32Array(max * 4), at = (n, a) => { const b = new T.InstancedBufferAttribute(a, 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b); return b; };
  const aA = at('a', A), aB = at('b', B), aC = at('c', C), amb = { value: new T.Color() };
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, uniforms: { ...U, amb },
    vertexShader: `attribute vec4 a, b, c; varying vec2 q; varying vec4 col; varying vec3 w; varying vec2 m; varying vec3 X, Y;
      void main(){ q = position.xy; col = b; m = c.xy; float s = sin(c.z), k = cos(c.z); vec2 p = vec2(q.x*k-q.y*s, q.x*s+q.y*k); X = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); Y = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec3 Xr = X*k + Y*s, Yr = -X*s + Y*k; X = Xr; Y = Yr; w = a.xyz + (Xr*q.x + Yr*q.y)*a.w; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 q; varying vec4 col; varying vec3 w; varying vec2 m; varying vec3 X, Y; uniform vec3 uSunDir, uSunCol, amb; ${GL_FOG}
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ float r = length(q); if (r>1.) discard; float a; vec3 c = col.rgb;
        if (m.x < .5) { // lit puff
          float n = vn(q*1.9+m.y*37.)*.6 + vn(q*4.3+m.y*11.)*.4; a = smoothstep(1.,.25,r + (n-.5)*.75)*col.a; vec3 N = normalize(X*q.x + Y*q.y + cross(X,Y)*sqrt(max(1.-r*r,.05)) + vec3(0.,.3,0.));
          vec3 L = uSunCol*(dot(N,uSunDir)*.38+.42)*.42 + amb*.75; vec3 fl = uFlame.xyz - w; float fd = length(fl); float ft = smoothstep(-.35,1.,dot(N,fl/fd)); L += mix(vec3(1.,.34,.08),vec3(1.,.72,.40),ft)*uFlame.w*(ft*.92+.08)*9000./(1300.+fd*fd); float bump_ = smoothstep(.25,.8,n); c = airlight(c*L*(.35+bump_*.95), w, cameraPosition); gl_FragColor = vec4(c*a, a); }
        else if (m.x < 1.5) { a = pow(1.-r, 1.8)*col.a; gl_FragColor = vec4(c*a, 0.); }                 // glow
        else { a = smoothstep(1.,.75,r)*col.a; vec3 L = uSunCol*.34 + amb*.9; float sp = smoothstep(.45,.0,length(q-vec2(-.3,.35))); c = airlight(c*L + uSunCol*sp*.8, w, cameraPosition); gl_FragColor = vec4(c*a, a); } }` });
  const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 8; scene.add(mesh);
  const P = []; let seed = 1; const R = Math.random;
  const o = { amb, mesh, P,
    add(p) { if (P.length < max) P.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, gs: 0, r: 1, g: 1, b: 1, a: 1, l: 1, t: 0, k: 0, grav: 0, drag: 0, rot: R() * 6, vr: 0, id: (seed = (seed * 16807) % 2147483647) / 2147483647, fadeIn: 0 }, p)); },
    update(dt, cam) {
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.l || (p.grav && p.y < -.1 && p.vy < 0)) { P[i] = P[P.length - 1]; P.pop(); continue; }
        p.vy -= p.grav * dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.gs * dt; p.rot += p.vr * dt; }
      const c = cam.position; for (const p of P) p.d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; P.sort((a, b) => b.d - a.d);
      P.forEach((p, i) => { const f = 1 - p.t / p.l, a = p.a * Math.min(1, f * 1.6) * (p.fadeIn ? clamp(p.t / p.fadeIn) : 1); i *= 4; A[i] = p.x; A[i + 1] = p.y; A[i + 2] = p.z; A[i + 3] = p.s; B[i] = p.r; B[i + 1] = p.g; B[i + 2] = p.b; B[i + 3] = a; C[i] = p.k; C[i + 1] = p.id; C[i + 2] = p.rot; });
      g.instanceCount = P.length; aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true; },
    splash(x, z, k = 1) { for (let i = 0; i < 9 + 9 * k; i++) { const a = R() * 6.28, v = R() * 2.6 * k; this.add({ x, y: .1, z, vx: Math.cos(a) * v, vy: (2 + R() * 4.5) * Math.sqrt(k), vz: Math.sin(a) * v, grav: 9.8, s: .05 + R() * .07 * k, k: 2, r: .8, g: .95, b: 1, a: .75, l: 1.6 }); } for (let i = 0; i < 4 * k; i++) this.add({ x: x + (R() - .5) * k, y: .2 * k, z: z + (R() - .5) * k, vy: 1.8 * k, vx: (R() - .5) * k, vz: (R() - .5) * k, s: .3 * k, gs: 1.1 * k, r: 1, g: 1, b: 1, a: .38, l: .8, drag: 1.5 }); },
    juice(x, y, z, col = [1, .42, .02], n = 14, k = 1) { for (let i = 0; i < n; i++) this.add({ x, y, z, vx: (R() - .5) * 9 * k, vy: (R() - .2) * 7 * k, vz: (R() - .5) * 9 * k, grav: 11, s: (.06 + R() * .12) * k, k: 2, r: col[0], g: col[1], b: col[2], a: 1, l: 1.2 }); },
    boom(x, y, z, k = 1) {
      this.add({ x, y, z, s: 3.4 * k, gs: 7 * k, k: 1, r: 7, g: 4, b: 1.6, l: .22 });
      for (let i = 0; i < 12 * k; i++) this.add({ x, y, z, vx: (R() - .5) * 9 * k, vy: (R() - .3) * 8 * k, vz: (R() - .5) * 9 * k, s: .7 * k, gs: 1.3 * k, k: 1, r: 4.5, g: 1.5, b: .25, l: .35 + R() * .25, drag: 3 });
      for (let i = 0; i < 9 * k; i++) this.add({ x, y, z, vx: (R() - .5) * 6 * k, vy: (R() - .1) * 5 * k, vz: (R() - .5) * 6 * k, s: .5 * k, gs: 1.5 * k, r: .32, g: .30, b: .30, a: .75, l: 1 + R() * .8, drag: 2, fadeIn: .12, vr: R() - .5 });
      for (let i = 0; i < 16 * k; i++) this.add({ x, y, z, vx: (R() - .5) * 22, vy: (R() - .25) * 17, vz: (R() - .5) * 22, grav: 9, s: .07 + R() * .07, k: 1, r: 9, g: 5, b: 1.5, l: .5 + R() * .7 }); },
    hearts(x, y, z) { for (let i = 0; i < 8; i++) this.add({ x: x + (R() - .5) * 2, y, z: z + (R() - .5) * 2, vy: 1.5 + R(), s: .16, k: 1, r: 5, g: .8, b: 1.6, l: 1.6 }); },
  };
  // scraps: gears, plates and springs that tumble, float a moment and sink
  const NS = 90, geos = [new T.BoxGeometry(.5, .08, .36), new T.CylinderGeometry(.22, .22, .09, 9), new T.CylinderGeometry(.05, .05, .7, 6)], sm = new T.MeshStandardMaterial({ metalness: .7, roughness: .4 }), inst = geos.map(q => { const m = new T.InstancedMesh(q, sm, NS / 3); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < NS / 3; i++) m.setColorAt(i, new T.Color()); scene.add(m); return m; });
  const S = Array.from({ length: NS }, () => ({ l: 0, p: new T.Vector3(0, -50, 0), v: new T.Vector3(), r: new T.Vector3(), w: new T.Vector3(), s: 1 })); let si = 0; const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), SC = new T.Vector3();
  o.scrap = (x, y, z, n, col, k = 1) => { for (let i = 0; i < n; i++) { const id = si, s = S[si]; si = (si + 1) % NS; s.l = 5; s.p.set(x, y, z); s.v.set((R() - .5) * 13, 4 + R() * 9, (R() - .5) * 13).multiplyScalar(.7 + k * .3); s.w.set(R() * 14 - 7, R() * 14 - 7, R() * 14 - 7); s.s = k * (.6 + R() * .8); s.hit = 0; const c = i % 3 ? col : [.5, .5, .55]; inst[id % 3].setColorAt(id / 3 | 0, new T.Color(...c)); inst[id % 3].instanceColor.needsUpdate = true; } };
  o.scraps = (dt, water, stamp) => { S.forEach((s, id) => { if (s.l > 0) { s.l -= dt; if (s.p.y > 0 || s.v.y > 0) { s.v.y -= 13 * dt; } else { if (!s.hit) { s.hit = 1; stamp(s.p.x, s.p.z, .7, -.25, .5); } s.v.multiplyScalar(Math.exp(-3 * dt)); s.v.y = s.l > 2.4 ? (0 - s.p.y) * 3 : -.6; s.w.multiplyScalar(.96); } s.p.addScaledVector(s.v, dt); s.r.addScaledVector(s.w, dt); } else s.p.y = -50;
    inst[id % 3].setMatrixAt(id / 3 | 0, M.compose(s.p, Q.setFromEuler(E.set(s.r.x, s.r.y, s.r.z)), SC.setScalar(s.s))); }); inst.forEach(m => m.instanceMatrix.needsUpdate = true); };
  // fireflies
  { const r = rng(44), n = 420, p = [], h = []; for (let i = 0; i < n; i++) { p.push((r() - .5) * 90, .6 + r() * 4.5, 86 + r() * 150); h.push(r()); } const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); fg.setAttribute('h', new T.Float32BufferAttribute(h, 1));
    const ff = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, k: { value: 0 }, px: { value: 500 } }, vertexShader: 'attribute float h; uniform float uTime, px; varying float a; void main(){ vec3 p = position + vec3(sin(uTime*.4+h*60.),sin(uTime*.7+h*90.)*.5,cos(uTime*.5+h*40.))*1.3; a = pow(max(sin(uTime*(.8+h)+h*99.),0.),5.); vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v; gl_PointSize = clamp(px*.16/-v.z,1.5,40.); }', fragmentShader: 'varying float a; uniform float k; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(2.2,3.,.5)*pow(max(1.-r,0.),2.)*a*k*2.,1.); }' })); scene.add(ff); o.flies = ff; }
  return o;
}
