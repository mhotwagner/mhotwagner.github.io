// Everything you fly over: sky, sea, islands, trees, buildings, clouds, the moon.
import * as T from 'three';
import { V, G, Kit, loft, slab, toy, matte, metal, glow, plain, rng, noise, fbm, clamp, lerp, smooth, damp, TAU, canvasTex, rand } from './util.js';
import { ISLES, RUNWAY, LAKE, BAR, CRATER, canyonX, height, normal, isleAt } from './land.js';

export const FLOATS = [[-60, 190, -520, 46], [55, 235, -610, 34], [-190, 250, -640, 38], [-20, 300, -730, 26], [150, 170, -500, 22]];
export const CORK = 226;
export const MOON = { x: 0, y: 1950, z: -500, r: 170 };
const PAL = {
  day:    { top: '#1470e0', mid: '#5fbcf7', low: '#d3f1ff', sun: '#fff1cf', sunI: 3.1, sky: '#b9e2ff', gnd: '#8aa56a', hemi: 1.35, sea: '#0a5fae', shoal: '#35d6cf', star: 0, dir: [.55, .62, .45] },
  sunset: { top: '#4a3fa3', mid: '#ef7f86', low: '#ffc98a', sun: '#ffb066', sunI: 3.2, sky: '#ffb9a8', gnd: '#7a5a72', hemi: 1.1, sea: '#3a4a94', shoal: '#e79a9a', star: .12, dir: [-.75, .26, -.55] },
  night:  { top: '#050a26', mid: '#12235c', low: '#33549a', sun: '#a9c4ff', sunI: 1.5, sky: '#5d7cd0', gnd: '#2a3560', hemi: 1.05, sea: '#0b1f52', shoal: '#2f86a8', star: 1, dir: [.35, .7, -.5] },
};

export class World {
  constructor(scene, renderer, progress) {
    this.scene = scene; this.r = renderer; this.t = 0; this.solids = []; this.anim = []; this.growth = {};
    this.pal = this.mix('day'); this.space = 0;
  }
  mix(name) { const p = PAL[name], o = {}; for (const k in p) o[k] = typeof p[k] === 'string' ? new T.Color(p[k]) : Array.isArray(p[k]) ? V(...p[k]).normalize() : p[k]; o.name = name; return o; }
  setTime(name) { this.want = this.mix(name); this.timeName = name; }
  // built in steps so the loading bar can move
  *build() {
    this.light(); yield; this.sky(); yield; this.sea(); yield;
    for (const k of ['home', 'bar', 'volcano', 'canyon', 'dino', 'junk', 'frost']) { this.isle(k); yield; }
    this.trees(); yield; this.home(); yield; this.beach(); yield; this.sights(); yield; this.clouds(); this.floats(); yield; this.moon(); this.environment();
  }
  light() {
    const s = this.sun = new T.DirectionalLight('#fff', 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 620 }); s.shadow.bias = -.0006; s.shadow.normalBias = .6;
    this.hemi = new T.HemisphereLight('#fff', '#888', 1.2); this.scene.add(s, s.target, this.hemi); this.scene.fog = new T.Fog('#fff', 500, 2600);
  }
  sky() {
    const p = this.pal, u = this.skyU = { top: { value: p.top.clone() }, mid: { value: p.mid.clone() }, low: { value: p.low.clone() }, sunC: { value: p.sun.clone() }, dir: { value: p.dir.clone() }, star: { value: 0 }, space: { value: 0 }, t: { value: 0 } };
    this.dome = new T.Mesh(new T.SphereGeometry(5000, 32, 20), new T.ShaderMaterial({
      uniforms: u, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `uniform vec3 top,mid,low,sunC,dir;uniform float star,space,t;varying vec3 d;
        float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
        void main(){vec3 n=normalize(d);float y=max(n.y,0.);
          vec3 c=mix(low,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.8,y));
          float s=max(dot(n,dir),0.);
          c+=sunC*(pow(s,6.)*.16+pow(s,60.)*.3)*(1.-space);
          vec3 sp=mix(vec3(.004,.005,.02),vec3(.035,.012,.075),pow(max(0.,1.-abs(n.y*.8+n.x*.5)),4.));
          vec3 g=floor(n*150.),f=fract(n*150.)-.5;float r=h(g);
          float st=step(.988,r)*smoothstep(.42,.05,length(f))*(.6+.4*sin(t*2.+r*900.));
          c=mix(c,sp,space);c+=vec3(1.,.95,.85)*st*max(star*smoothstep(.05,.4,n.y),space)*1.4;
          c+=sunC*smoothstep(.9988,.9993,s)*2.5;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.scene.add(this.dome);
  }
  sea() {
    const N = 640, S = 4400, d = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = clamp((height((i + .5) / N * S - S / 2, (j + .5) / N * S - S / 2) + 30) * 6, 0, 255);
    const map = new T.DataTexture(d, N, N, T.RedFormat); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true;
    // tiling ripples
    const M = 256, w = new Uint8Array(M * M * 4), R = rng(5), waves = Array.from({ length: 26 }, (_, i) => { const f = 1 + Math.floor(i / 3), a = R() * TAU; return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), R() * TAU, 1 / (1 + f * .55)]; });
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { let gx = 0, gy = 0, H = 0; for (const [a, b, p, k] of waves) { const s = (a * x + b * y) / M * TAU + p; gx += Math.cos(s) * a * k; gy += Math.cos(s) * b * k; H += Math.sin(s) * k; } w.set([clamp(128 + gx * 11, 0, 255), clamp(128 + gy * 11, 0, 255), clamp(128 + H * 26, 0, 255), 255], (y * M + x) * 4); }
    const rip = new T.DataTexture(w, M, M); rip.wrapS = rip.wrapT = T.RepeatWrapping; rip.magFilter = T.LinearFilter; rip.minFilter = T.LinearMipmapLinearFilter; rip.generateMipmaps = true; rip.anisotropy = 4; rip.needsUpdate = true;
    const p = this.pal, u = this.seaU = { map: { value: map }, rip: { value: rip }, t: { value: 0 }, deep: { value: p.sea.clone() }, shoal: { value: p.shoal.clone() }, low: this.skyU.low, mid: this.skyU.mid, sunC: this.skyU.sunC, dir: this.skyU.dir, fade: { value: 1 } };
    const m = this.water = new T.Mesh(new T.CircleGeometry(4600, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({
      uniforms: u, fog: false,
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform sampler2D map,rip;uniform float t,fade;uniform vec3 deep,shoal,low,mid,sunC,dir;varying vec3 w;
        void main(){vec2 p=w.xz;float dist=length(cameraPosition-w);vec2 uv=p/${S}.+.5;
          float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float D=30.-texture2D(map,uv).r*42.5*inb;if(inb<.5)D=30.;
          vec3 a=texture2D(rip,p/90.+vec2(t*.012,t*.02)).xyz-.5,b=texture2D(rip,p/37.-vec2(t*.03,t*.011)).xyz-.5,c0=texture2D(rip,p/420.+vec2(t*.004,-.003*t)).xyz-.5;
          float cl=smoothstep(1800.,60.,dist);vec3 n=normalize(vec3((a.x+b.x*.8)*.55*cl+c0.x*.3,1.,(a.y+b.y*.8)*.55*cl+c0.y*.3));
          vec3 v=normalize(cameraPosition-w);
          vec3 c=mix(shoal,deep,smoothstep(1.5,24.,D+c0.z*7.));c=mix(vec3(.93,.95,.8)*shoal*1.25+vec3(.07),c,smoothstep(-.5,4.5,D));
          c*=.9+.5*(a.z*.6+b.z*.5)*cl+.22*c0.z;
          float fr=pow(1.-max(dot(n,v),0.),4.);c=mix(c,mix(low,mid,.45),fr*.62);
          float sp=pow(max(dot(reflect(-v,n),dir),0.),150.);c+=sunC*sp*1.5;
          float cap=smoothstep(.19,.3,a.z*.6+b.z*.6)*smoothstep(700.,120.,dist)*.5*smoothstep(9.,20.,D);c=mix(c,vec3(1.),cap);
          float band=sin(D*2.1-t*1.3+a.z*5.)*.5+.5;float foam=smoothstep(3.6,.2,D)*smoothstep(.45,.8,band+b.z*.7)+smoothstep(.75,.1,D);c=mix(c,vec3(1.),clamp(foam,0.,1.)*.85);
          float f=smoothstep(700.,4200.,dist);c=mix(c,low,f);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; this.scene.add(m);
  }
  isle(k) {
    const i = ISLES[k], bar = k === 'bar', hx = bar ? 95 : i.r * 1.12, hz = bar ? 560 : i.r * 1.12, nx = bar ? 26 : 104, nz = bar ? 150 : 104;
    const H = new Float32Array((nx + 1) * (nz + 1)), P = [], C = [], X = a => i.x - hx + 2 * hx * a / nx, Z = b => i.z - hz + 2 * hz * b / nz, c = new T.Color(), nn = V(), A = V(), B = V();
    for (let b = 0; b <= nz; b++) for (let a = 0; a <= nx; a++) H[b * (nx + 1) + a] = height(X(a), Z(b));
    const at = (a, b) => [X(a), H[b * (nx + 1) + a], Z(b)];
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const q = [at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)], d = Math.abs(q[0][1] - q[3][1]) < Math.abs(q[1][1] - q[2][1]);
      for (const f of d ? [[0, 2, 3], [0, 3, 1]] : [[0, 2, 1], [1, 2, 3]]) {
        const [p, r, s] = f.map(n => q[n]); if (Math.max(p[1], r[1], s[1]) < -11) continue;
        A.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); B.set(s[0] - p[0], s[1] - p[1], s[2] - p[2]); nn.crossVectors(A, B).normalize();
        const mx = (p[0] + r[0] + s[0]) / 3, my = (p[1] + r[1] + s[1]) / 3, mz = (p[2] + r[2] + s[2]) / 3;
        this.tint(k, mx, my, mz, nn.y, c); P.push(...p, ...r, ...s); for (let z = 0; z < 3; z++) C.push(c.r, c.g, c.b);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, matte); m.receiveShadow = true; m.castShadow = k !== 'home' && k !== 'bar'; this.scene.add(m);
  }
  tint(k, x, y, z, ny, c) {
    const i = ISLES[k], n = fbm(x * .02, z * .02), j = noise(x * .37, z * .37), lx = x - i.x, lz = z - i.z, r = Math.hypot(lx, lz);
    const set = (a, b, t) => c.set(a).lerp(tmp.set(b), clamp(t));
    if (y < 2.4) return set('#f3dfae', '#d9bf87', smooth(2, -9, y));
    if (k === 'home') { if (ny < .72) return set('#a58c72', '#8b7462', j); set('#6cc04a', '#3f9a3b', n * 1.5 - .25 + j * .2); if (y < 5) c.lerp(tmp.set('#f3dfae'), 1 - smooth(3, 5.5, y + j)); }
    else if (k === 'bar') { set('#f7e7bd', '#ecd6a0', j); if (y > 5.6 && n > .42) c.set(j > .5 ? '#8fc458' : '#79b14d'); }
    else if (k === 'dino') { if (ny < .68) return set('#8d7a5c', '#6d6048', j); set('#4caf3e', '#1f7a3c', n * 1.7 - .35 + j * .2); if (r > 0 && Math.hypot(lx - LAKE.x, lz - LAKE.z) < 118) c.lerp(tmp.set('#c7a86a'), .55); }
    else if (k === 'canyon') { const b = Math.round(y / 8.5); set(['#e2703a', '#f09a55', '#c9502f', '#f3bd78', '#d9633a'][((b % 5) + 5) % 5], '#b5482b', j * .25); if (ny > .88 && y > 50) c.lerp(tmp.set('#eec183'), .6); if (y < 14 && ny > .7) set('#f0c98a', '#e0ae6c', j); }
    else if (k === 'volcano') { const s = Math.atan2(lz, lx), lava = r > CRATER.r - 8 && y > 26 && (Math.abs(Math.sin(s * 2.5 + Math.sin(r * .03) * .35)) < .085); if (r < CRATER.r - 6) set('#5a3436', '#ff6a1f', smooth(168, 122, y)); else if (lava) c.set(j > .5 ? '#ff7a1a' : '#ffae2b').multiplyScalar(1.7); else { set('#5b4a50', '#3d3238', j); if (y < 70 && ny > .62) c.lerp(tmp.set('#6fae4a'), smooth(70, 24, y + n * 30)); } }
    else if (k === 'junk') { set('#b9875a', '#8a6248', n * 1.4 - .2 + j * .3); if (j > .92) c.set('#8f8a86'); }
    else { if (ny < .6) return set('#7f93ad', '#5f7391', j); set('#ffffff', '#d5e8fb', n * .9 + j * .2 - .1); if (y < 13) set('#d9eefb', '#b7d6ee', j); }
    return c;
  }
  scatter(geo, spots, mat = matte, shadow = true) { // spots: [x,y,z,scale,rot]
    const m = new T.InstancedMesh(geo, mat, spots.length), q = new T.Quaternion(), M = new T.Matrix4(), up = V(0, 1, 0), c = new T.Color();
    spots.forEach(([x, y, z, s, r = 0, tint = 1], i) => { m.setMatrixAt(i, M.compose(V(x, y, z), q.setFromAxisAngle(up, r), V(s, s, s))); m.setColorAt(i, c.setScalar(tint)); });
    m.castShadow = shadow; m.computeBoundingSphere(); this.scene.add(m); return m;
  }
  trees() {
    const R = rng(77), kinds = {
      round: new Kit().add(G.cyl6, '#7a5233', { s: [.5, 4, .5], p: [0, 2, 0] }).add(G.rock, '#4fae3f', { s: [2.9, 2.6, 2.9], p: [0, 5.6, 0], flat: 1 }).add(G.rock, '#6cc552', { s: [2, 1.8, 2], p: [.7, 7.4, .3], flat: 1 }).geo(),
      pine: new Kit().add(G.cyl6, '#5e4433', { s: [.5, 3, .5], p: [0, 1.5, 0] }).add(G.cone6, '#2f7a57', { s: [3, 4.6, 3], p: [0, 4.6, 0], flat: 1 }).add(G.cone6, '#e9f6ff', { s: [2.4, 4, 2.4], p: [0, 7.2, 0], flat: 1 }).geo(),
      palm: (() => { const k = new Kit(); for (let i = 0; i < 5; i++) k.add(G.cyl6, i % 2 ? '#a57a4c' : '#93693f', { s: [.46 - i * .04, 2, .46 - i * .04], p: [i * i * .09, 1 + i * 1.85, 0], r: [0, 0, -i * .07] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add(slab([[0, -.25], [2, -.75], [4.2, 0], [2, .75], [0, .25]], .1, 0), i % 2 ? '#3fa34a' : '#57bb4f', { p: [1.5, 9.7, 0], r: [0, a, i % 2 ? -.35 : -.05] }); } k.add(G.gem, '#8a5a2b', { s: .45, p: [1.9, 9.1, .4] }).add(G.gem, '#8a5a2b', { s: .45, p: [1.2, 9.1, -.4] }); return k.geo(); })(),
      jungle: new Kit().add(G.cyl6, '#6b4a30', { s: [.8, 11, .8], p: [0, 5.5, 0] }).add(G.rock, '#2f8f3c', { s: [5.2, 2.3, 5.2], p: [0, 11.5, 0], flat: 1 }).add(G.rock, '#45ab45', { s: [3.6, 2, 3.6], p: [1, 13.6, .5], flat: 1 }).geo(),
      cactus: new Kit().add(G.cyl6, '#3f9a55', { s: [.7, 6, .7], p: [0, 3, 0] }).add(G.cyl6, '#3f9a55', { s: [.45, 2.6, .45], p: [1.7, 4.2, 0] }).add(G.cyl6, '#3f9a55', { s: [.45, 1.6, .45], p: [1, 3, 0], r: [0, 0, 1.57] }).add(G.cyl6, '#3f9a55', { s: [.45, 2, .45], p: [-1.5, 3.4, 0] }).add(G.cyl6, '#3f9a55', { s: [.45, 1.4, .45], p: [-.9, 2.5, 0], r: [0, 0, 1.57] }).add(G.gem, '#ff6fb1', { s: .5, p: [0, 6.2, 0] }).geo(),
      scrap: new Kit().add(G.box, '#c9603a', { s: [5, 2.5, 3], p: [0, 1.2, 0], r: [0, .4, .15] }).add(G.cyl6, '#8d99a6', { s: [1.5, 3.5, 1.5], p: [3, 1.5, 2], r: [.3, 0, .3] }).add(new T.TorusGeometry(1.6, .6, 6, 10), '#3a3f4c', { p: [-2.6, 1.2, 2.2], r: [1.2, 0, 0] }).add(G.box, '#e0b43a', { s: [2, 2, 2], p: [-1, 3.2, 0], r: [.5, .5, 0] }).geo(),
      hut: new Kit().add(G.box, '#fff4e0', { s: [8, 5, 7], p: [0, 6, 0] }).add(new T.CylinderGeometry(.6, 6.6, 3.6, 4), '#ff7a66', { p: [0, 10.2, 0], r: [0, Math.PI / 4, 0], flat: 1 }).add(G.box, '#38b3c9', { s: [2, 3.2, .3], p: [0, 5.2, 3.6] }).add(G.box, '#7a5a40', { s: [9.6, .5, 9.6], p: [0, 3.4, 0] }).add(G.box, '#7a5a40', { s: [.6, 6, .6], p: [-3.5, .8, -3] }).add(G.box, '#7a5a40', { s: [.6, 6, .6], p: [3.5, .8, -3] }).add(G.box, '#7a5a40', { s: [.6, 6, .6], p: [-3.5, .8, 3] }).add(G.box, '#7a5a40', { s: [.6, 6, .6], p: [3.5, .8, 3] }).geo(),
    }, out = {}, put = (k, x, z, s) => { const y = height(x, z); (out[k] ||= []).push([x, y - .3, z, s, R() * TAU, .85 + R() * .3]); }, n = V();
    const fill = (isle, kind, count, ok, s0, s1) => { const i = ISLES[isle]; for (let a = 0; a < count * 4 && count; a++) { const x = i.x + (R() * 2 - 1) * i.r, z = i.z + (R() * 2 - 1) * i.r, y = height(x, z); if (y < 3.4 || normal(x, z, n).y < .8 || !ok(x - i.x, z - i.z, y)) continue; put(kind, x, z, lerp(s0, s1, R())); count--; } };
    const clearHome = (x, z) => (Math.abs(x) > 62 || Math.abs(z) > 225) && !(x > 50 && x < 130 && z > 30 && z < 170);
    fill('home', 'palm', 230, (x, z, y) => clearHome(x, z) && y < 14, .8, 1.3); fill('home', 'round', 210, (x, z, y) => clearHome(x, z) && y > 11 && noise(x * .02, z * .02) > .42, .8, 1.4);
    fill('dino', 'jungle', 420, (x, z, y) => y > 8 && noise(x * .015, z * .015) > .36 && Math.hypot(x - LAKE.x, z - LAKE.z) > 145, .8, 1.5); fill('dino', 'palm', 130, (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) > 135, .8, 1.3);
    fill('volcano', 'round', 170, (x, z, y) => y < 46, .8, 1.3); fill('canyon', 'cactus', 150, () => true, .8, 1.6); fill('frost', 'pine', 330, (x, z, y) => y < 75, .9, 1.7); fill('junk', 'scrap', 120, (x, z) => Math.hypot(x, z) > 80, .8, 1.8);
    for (let z = BAR.z0 + 20; z < BAR.z1 - 10; z += 7) { if (Math.abs(z - BAR.inlet) < 60) continue; const x = BAR.x(z) + (R() - .5) * 56; if (height(x, z) > 4) put(z % 6 < 1.4 && Math.abs(z - 60) > 25 ? 'hut' : 'palm', x, z, z % 6 < 1.4 ? .8 : .8 + R() * .5); }
    for (const k in out) this.scatter(kinds[k], out[k]);
  }
  add(o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); this.scene.add(o); return o; }
  solid(x, y, z, r, tag) { const s = { p: V(x, y, z), r, tag }; this.solids.push(s); return s; }
  home() {
    // runway
    const tex = canvasTex(256, 2048, (c, w, h) => {
      c.fillStyle = '#4a5162'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`; c.fillRect(Math.random() * w, Math.random() * h, 3, 14); }
      c.fillStyle = '#fff'; c.fillRect(10, 0, 8, h); c.fillRect(w - 18, 0, 8, h); for (let y = 330; y < h - 330; y += 120) c.fillRect(w / 2 - 6, y, 12, 64);
      for (const y of [40, h - 180]) for (let i = 0; i < 6; i++) c.fillRect(34 + i * 33, y, 20, 140);
    });
    const run = new T.Mesh(new T.PlaneGeometry(RUNWAY.w * 2, RUNWAY.half * 2 + 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); run.receiveShadow = true; this.add(run, 0, RUNWAY.y + .12, 0);
    const lamps = new Kit(); for (let z = -155; z <= 155; z += 15.5) for (const x of [-17, 17]) lamps.add(G.gem, z < 0 ? '#7dffb0' : '#ffe27a', { s: .5, p: [x, RUNWAY.y + .6, z] }); this.scene.add(lamps.mesh(glow, false));
    const k = new Kit(), y = 9;
    // hangar: a big striped barrel roof
    const roof = new T.CylinderGeometry(19, 19, 40, 24, 1, true, 0, Math.PI); roof.rotateZ(Math.PI / 2); roof.rotateX(-Math.PI / 2); roof.rotateY(0);
    k.add(roof, (x, yy, z) => Math.floor((x + 200) / 5) % 2 ? '#ef4a3c' : '#fff3dc', { p: [76, y, 95], s: [1, .82, 1] }).add(G.box, '#ffdf8c', { s: [.8, 12, 34], p: [96, y + 6, 95] });
    this.scene.add(new T.Mesh(k.geo(), dbl)); this.solid(80, y + 4, 95, 18);
    const w = new Kit();
    w.add(G.box, '#5b6b80', { s: [26, .4, 24], p: [46, y + .1, 95] });
    // tower
    w.add(new T.CylinderGeometry(3.2, 5, 26, 10), (x, yy) => Math.floor(yy / 5) % 2 ? '#ff6a4a' : '#fff6e6', { p: [-46, y + 13, 40] }).add(new T.CylinderGeometry(8, 6, 7, 10), '#8fe3ff', { p: [-46, y + 29, 40] }).add(new T.CylinderGeometry(9, 9, 1.2, 10), '#26304a', { p: [-46, y + 33, 40] }).add(new T.CylinderGeometry(8, 8, 1.2, 10), '#26304a', { p: [-46, y + 25.4, 40] });
    this.scene.add(w.mesh()); this.solid(-46, y + 29, 40, 9); this.solid(-46, y + 12, 40, 5);
    const dish = new Kit().add(new T.SphereGeometry(3, 14, 8, 0, TAU, 0, 1.1), '#ffd23c', { r: [1.2, 0, 0], p: [0, 2, 0] }).add(G.cyl, '#26304a', { s: [.3, 3, .3], p: [0, .5, 0] }).mesh(dbl); this.add(dish, -46, y + 34, 40); this.anim.push(t => dish.rotation.y = t * 1.2);
    const sock = new Kit(); for (let i = 0; i < 5; i++) sock.add(G.cyl, i % 2 ? '#fff' : '#ff6a13', { s: [1.1 - i * .13, 1.6, 1.1 - i * .13], p: [.8 + i * 1.6, 0, 0], r: [0, 0, 1.57] }); const sm = sock.mesh(); this.add(sm, 28, y + 9, -40); this.scene.add(new Kit().add(G.cyl, '#fff', { s: [.2, 9, .2], p: [28, y + 4.5, -40] }).mesh()); this.anim.push(t => { sm.rotation.y = .4 + Math.sin(t * .7) * .3; sm.rotation.z = -.15 + Math.sin(t * 2.3) * .08; });
    // things that appear on Home Island as jobs get done
    const grow = (id, x, z, make) => { const g = new T.Group(); make(g); g.visible = false; this.add(g, x, height(x, z) - .3, z); this.growth[id] = g; };
    grow('rings', -110, 60, g => { g.add(new Kit().add(new T.CylinderGeometry(4, 6.5, 22, 8), '#fff3dc', { p: [0, 11, 0] }).add(G.cone, '#e8442e', { s: [6, 7, 6], p: [0, 25, 0] }).mesh()); const b = new Kit(); for (let i = 0; i < 4; i++) b.add(G.box, i % 2 ? '#fff' : '#ffd23c', { s: [3, 14, .4], p: [-Math.sin(i * Math.PI / 2) * 8, Math.cos(i * Math.PI / 2) * 8, 0], r: [0, 0, i * Math.PI / 2] }); const m = b.mesh(); m.position.set(0, 21, 6); g.add(m); this.anim.push(t => m.rotation.z = t * .8); });
    grow('pop', -130, -70, g => { const k = new Kit(), cs = ['#ff4b4b', '#ffd23c', '#37a5ff', '#4bd964', '#ff8ad0', '#a45bff']; k.add(new T.TorusGeometry(20, .8, 8, 36), '#fff', { p: [0, 0, 0] }); for (let i = 0; i < 6; i++) k.add(G.box, '#fff', { s: [.6, 40, .6], r: [0, 0, i * Math.PI / 6] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.add(G.ball, cs[i % 6], { s: 2.6, p: [Math.cos(a) * 20, Math.sin(a) * 20, 1.5] }); } const m = k.mesh(); m.position.y = 25; g.add(m, new Kit().add(G.box, '#ef4a3c', { s: [1.4, 27, 1.4], p: [-6, 12, -2], r: [0, 0, -.45] }).add(G.box, '#ef4a3c', { s: [1.4, 27, 1.4], p: [6, 12, -2], r: [0, 0, .45] }).mesh()); this.anim.push(t => m.rotation.z = t * .25); });
    grow('eggs', 110, -90, g => { const k = new Kit(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.add(G.cyl6, '#8a5a34', { s: [.7, 6, .7], p: [Math.cos(a) * 19, 3, Math.sin(a) * 19] }); } k.add(new T.TorusGeometry(19, .5, 6, 28), '#a5733f', { r: [1.57, 0, 0], p: [0, 4.5, 0] }); g.add(k.mesh(), this.triceratops('#ff9a4a')); });
    grow('boss', 120, 10, g => { g.add(new Kit().add(G.cyl, '#5b6b80', { s: [16, 1.2, 16], p: [0, 1, 0] }).add(loft([[-24, .3, .3], [-17, 3.6, 3.6], [-6, 4.4, 4.4], [12, 4, 4], [15, 2.6, 2.6]], 20), (x, yy) => yy > 34 || Math.abs(yy - 16) < 2 ? '#ff4b3a' : '#f7f8fc', { r: [-Math.PI / 2, 0, 0], p: [0, 18, 0] }).add(slab([[3, -3], [9, 6], [9, 10], [3, 5]], .8), '#ff4b3a', { r: [Math.PI / 2, 0, 0], p: [0, 11, 0] }).add(slab([[3, -3], [9, 6], [9, 10], [3, 5]], .8), '#ff4b3a', { r: [Math.PI / 2, Math.PI, 0], p: [0, 11, 0], s: [1, 1, 1] }).add(G.box, '#ffb52e', { s: [3, 34, 3], p: [-12, 17, 0] }).add(G.box, '#ffb52e', { s: [10, 1, 2], p: [-7, 28, 0] }).mesh()); });
  }
  grow(id, pop) { const g = this.growth[id]; if (!g || g.visible) return; g.visible = true; if (pop) { g.scale.setScalar(.01); g.userData.pop = 0; } }
  beach() {
    // arched bridge over the lagoon, high enough to fly under
    const k = new Kit(), x0 = 318, x1 = 462, z = 60;
    for (let i = 0; i <= 16; i++) { const u = i / 16, x = lerp(x0, x1, u), y = 7 + Math.sin(u * Math.PI) * 24, a = Math.atan(Math.cos(u * Math.PI) * 24 * Math.PI / (x1 - x0)); k.add(G.box, '#f3f0e6', { s: [10.4, 1.4, 11], p: [x, y, z], r: [0, 0, a] }).add(G.box, '#38b3c9', { s: [10.4, 1.4, .6], p: [x, y + 1.6, z - 5.2], r: [0, 0, a] }).add(G.box, '#38b3c9', { s: [10.4, 1.4, .6], p: [x, y + 1.6, z + 5.2], r: [0, 0, a] }); if (i % 4 === 0 && i !== 8) k.add(G.box, '#d9d3c4', { s: [3, y + 9, 7], p: [x, (y - 9) / 2, z] }); }
    this.scene.add(k.mesh());
    for (const u of [.12, .25, .75, .88]) this.solid(lerp(x0, x1, u), 3, z, 6);
    // lighthouse by the inlet
    const L = new Kit(), lx = 500, lz = 168, ly = height(lx, lz) - 1; L.add(new T.CylinderGeometry(3.4, 6, 40, 14), (x, y) => Math.floor((y - ly) / 8) % 2 ? '#ff4b3a' : '#fffdf5', { p: [lx, ly + 20, lz] }).add(new T.CylinderGeometry(5, 5, 1, 14), '#26304a', { p: [lx, ly + 40, lz] }).add(G.cyl, '#fff3a0', { s: [2.6, 5, 2.6], p: [lx, ly + 43, lz] }).add(G.cone, '#26304a', { s: [4.4, 4, 4.4], p: [lx, ly + 47.5, lz] }); this.scene.add(L.mesh()); this.solid(lx, ly + 30, lz, 6); this.solid(lx, ly + 44, lz, 5); this.solid(lx, ly + 14, lz, 7);
    const beam = new T.Mesh(new T.ConeGeometry(11, 210, 20, 1, true).translate(0, -120, 0).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff4b0', transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); this.add(beam, lx, ly + 43, lz); this.anim.push(t => { beam.rotation.y = t * .5; beam.material.opacity = this.timeName === 'day' ? 0 : .1; beam.visible = beam.material.opacity > 0; });
    // sailboats
    this.boats = ['#ff5a4a', '#ffd23c', '#37a5ff', '#ff8ad0', '#fff', '#7ce08a'].map((c, i) => { const m = new T.Mesh(boatGeo(c), dbl); m.castShadow = true; this.scene.add(m); const b = { m, x: i < 3 ? 410 : 640, z: -160 + i * 120, a: i, r: i < 3 ? 20 : 70, s: i < 3 ? .1 : .06 }; this.anim.push(t => { const a = t * b.s + b.a; m.position.set(b.x + Math.cos(a) * b.r * .8, .4 + Math.sin(t * 1.3 + i) * .3, b.z + Math.sin(a) * b.r * 1.3); m.rotation.set(Math.sin(t * 1.1 + i) * .05, -a + Math.PI, Math.sin(t * .9 + i) * .08); }); return b; });
    // dolphins leaping offshore
    const dol = new Kit().add(loft([[-3.2, .12, .12, -.1], [-2.5, .35, .3], [-1.4, .85, .85], [.4, .8, .85], [2.4, .25, .3], [3.2, .1, .1]], 12), (x, y) => y < -.3 ? '#e8f3fb' : '#5d8fb8').add(slab([[-1.5, .4], [0, -.5], [1.5, .4], [0, .1]], .12, 0), '#5d8fb8', { p: [0, 0, 3.2] }).add(slab([[0, -.7], [1, .7], [0, .5]], .12, 0), '#5d8fb8', { r: [0, 0, 1.57], p: [0, .75, 0] }).geo();
    this.dolphins = Array.from({ length: 6 }, (_, i) => { const m = new T.Mesh(dol, toy); m.castShadow = true; m.scale.setScalar(1.35); this.scene.add(m); this.anim.push(t => { const u = (t * .32 + i * .17) % 1, a = t * .045 + i * .02, r = 105 + (i % 3) * 6, cx = 720, cz = 120, arc = Math.sin(u * TAU); m.position.set(cx + Math.cos(a) * r, arc * 5.5 - 1.5, cz + Math.sin(a) * r * 2); m.rotation.set(Math.cos(u * TAU) * .95, -Math.atan2(Math.cos(a) * 2, -Math.sin(a)) - Math.PI / 2, 0, 'YXZ'); }); return m; });
  }
  triceratops(c = '#5fa8d8') {
    const d = '#fff3d6', k = new Kit(); k.add(loft([[-3.6, 1.5, 1.5], [-1.5, 2.6, 2.5], [2, 2.6, 2.5], [4.5, 1.2, 1.2], [8, .25, .25, -.8]], 14), c, { p: [0, 4.4, 0] }).add(loft([[-4, .35, .4, -.6], [-2.6, 1, 1], [0, 1.6, 1.5]], 14), c, { p: [0, 4.9, -3.4] }).add(G.cyl, '#ff7f5c', { s: [2.9, .5, 2.9], r: [1.15, 0, 0], p: [0, 6.4, -3.6] }).add(G.cone, d, { s: [.35, 2.6, .35], r: [-1.2, 0, 0], p: [.9, 6.7, -6] }).add(G.cone, d, { s: [.35, 2.6, .35], r: [-1.2, 0, 0], p: [-.9, 6.7, -6] }).add(G.cone, d, { s: [.3, 1.1, .3], r: [-.6, 0, 0], p: [0, 5.6, -6.9] });
    for (const x of [-1.6, 1.6]) for (const z of [-2, 2.6]) k.add(G.cyl, c, { s: [.75, 3.4, .75], p: [x, 1.6, z] }); for (const x of [-1.25, 1.25]) k.add(G.ball, '#101010', { s: .24, p: [x, 5.5, -5] }); return k.mesh();
  }
  sights() {
    // stone arches across the canyon
    const c = ISLES.canyon; this.arches = [-230, -90, 60, 205].map(z => { const x = c.x + canyonX(z), k = new Kit(); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, rr = 26; k.add(G.gem, i % 3 ? '#d9633a' : '#f09a55', { s: [8.4, 7.4, 8.6], p: [Math.cos(a) * rr * 1.2, 24 + Math.sin(a) * rr, 0], r: [a * 3, a * 2, 0], flat: 1 }); } const s = Math.cos(z * .0125) * .775 + Math.cos(z * .031) * .55, m = k.mesh(matte); m.rotation.y = Math.atan(s); this.add(m, x, 4, c.z + z); for (const a of [.9, 1.25, 1.57, 1.9, 2.25]) this.solid(x + Math.cos(a) * 31, 28 + Math.sin(a) * 26, c.z + z, 7); return { x, y: 24, z: c.z + z }; });
    // lava, and the giant cork in the volcano
    const lava = new T.Mesh(new T.CircleGeometry(56, 32).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: this.lavaU = { t: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 p;float n(vec2 q){return sin(q.x+sin(q.y*1.3+t))*sin(q.y+sin(q.x*.9-t*.7));}void main(){float v=n(p*.13)+.5*n(p*.29+3.);vec3 c=mix(vec3(1.,.14,.01),vec3(1.,.75,.12),smoothstep(-.5,1.1,v));gl_FragColor=vec4(c*1.15,1.);
#include <colorspace_fragment>
}` })); this.add(lava, CRATER.x, CRATER.y, CRATER.z);
    const cork = new Kit().add(new T.CylinderGeometry(60, 48, 46, 22), (x, y, z) => ['#d9a066', '#cf9259', '#e2ad74', '#b87d48'][Math.floor(noise(x * .2 + 9, z * .2 + y * .3) * 4)], { p: [0, 0, 0], flat: 1 }).add(new T.TorusGeometry(56, 3, 8, 24), '#e8442e', { r: [1.57, 0, 0], p: [0, 14, 0] }).mesh(matte); this.cork = this.add(cork, CRATER.x, CORK, CRATER.z);
    // yeti
    const y = new Kit(), b = '#eef7ff'; y.add(G.ball, b, { s: [5, 6.5, 4.4], p: [0, 8, 0] }).add(G.ball, b, { s: [3.6, 3.6, 3.4], p: [0, 15.5, 0] }).add(G.ball, '#7fb4e6', { s: [2.5, 2.2, 1], p: [0, 15.2, 2.9] }).add(G.ball, b, { s: [2, 3.6, 2.2], p: [-2.6, 2.4, 0] }).add(G.ball, b, { s: [2, 3.6, 2.2], p: [2.6, 2.4, 0] }); for (const x of [-1, 1]) y.add(G.ball, '#fff', { s: .65, p: [x, 16, 3.6] }).add(G.ball, '#111', { s: .35, p: [x, 16, 4.15] }).add(G.cone, '#fff', { s: [.3, .9, .3], p: [x * .7, 13.7, 3.8], r: [Math.PI, 0, 0] }).add(G.cone, '#ffd9a0', { s: [.7, 2.4, .7], p: [x * 2.6, 18.6, 0], r: [0, 0, -x * .5] });
    const ye = new T.Group(); ye.add(y.mesh(matte)); this.yetiArms = [-1, 1].map(s => { const a = new Kit().add(G.ball, b, { s: [1.7, 4.8, 1.7], p: [0, -3.8, 0] }).add(G.ball, '#7fb4e6', { s: 1.7, p: [0, -8, 0] }).mesh(matte); a.position.set(s * 4.8, 11.5, 0); ye.add(a); return a; }); const yx = -820 + 40, yz = 850 + 40; ye.scale.setScalar(1.6); this.yeti = this.add(ye, yx, height(yx, yz) - .5, yz); this.solid(yx, ye.position.y + 14, yz, 9, 'yeti');
    this.anim.push((t, p) => { const near = p.distanceTo(ye.position) < 200; ye.rotation.y = Math.atan2(p.x - yx, p.z - yz); this.yetiArms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (near ? 2.6 + Math.sin(t * 9 + i * 3) * .35 : .25); }); ye.position.y = height(yx, yz) - .5 + (near ? Math.abs(Math.sin(t * 5)) * 3 : 0); });
    // spinning gears and a crane on Scrap Island
    for (const [x, z, s, v] of [[-120, -60, 20, .4], [-86, -74, 13, -.62], [140, 60, 24, .3]]) { const g = new Kit(); g.add(new T.CylinderGeometry(1, 1, .24, 20), '#c98b3a', { s: [s, s * .8, s], r: [1.57, 0, 0] }).add(G.cyl, '#6d7885', { s: [s * .4, s * .26, s * .4], r: [1.57, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(G.box, '#c98b3a', { s: [s * .24, s * .28, s * .19], p: [Math.cos(a) * s * 1.06, Math.sin(a) * s * 1.06, 0], r: [0, 0, a + 1.57] }); } const m = g.mesh(metal); const X = ISLES.junk.x + x, Z = ISLES.junk.z + z; this.add(m, X, height(X, Z) + s * .7, Z); this.solid(X, m.position.y, Z, s * .95); this.anim.push(t => m.rotation.z = t * v); }
    // sea serpent, out west of home
    const se = this.serpent = new T.Group(), sc = '#38b48b'; const hd = new Kit().add(loft([[-7, 1.4, .9, .4], [-4, 2.6, 1.9, .6], [0, 3, 2.8], [3, 2, 2]], 14), sc); for (const x of [-1, 1]) hd.add(G.ball, '#fff', { s: 1.1, p: [x * 1.9, 2.6, -1.4] }).add(G.ball, '#111', { s: .6, p: [x * 2.2, 2.8, -2.3] }).add(G.cone, '#ffd23c', { s: [.5, 3, .5], p: [x * 1.2, 4, 1], r: [.4, 0, 0] }); hd.add(G.ball, '#e83e3e', { s: [3.4, 1, 2.4], p: [0, 4.2, 1.2] }).add(G.ball, '#fff', { s: .9, p: [0, 5.4, 1.2] });
    const h = hd.mesh(); se.add(h); this.humps = Array.from({ length: 9 }, (_, i) => { const m = new Kit().add(G.ball, i % 2 ? sc : '#2f9d78', { s: [3.2 - i * .24, 3.2 - i * .24, 3.6] }).add(G.cone, '#ffd23c', { s: [.4, 2.2, 1.3], p: [0, 3.4 - i * .24, 0] }).mesh(); se.add(m); return m; }); this.scene.add(se);
    this.anim.push(t => { const p = (a, o) => o.set(-480 + Math.cos(a) * 170, 0, 170 + Math.sin(a) * 130), a = t * .13; p(a, h.position); h.position.y = 9 + Math.sin(t) * 1.2; h.rotation.y = -Math.atan2(Math.cos(a) * 130, -Math.sin(a) * 170) - Math.PI / 2; this.humps.forEach((m, i) => { p(a - .035 - i * .038, m.position); m.position.y = i === 0 ? 4.5 : Math.sin(t * 2 - i * 1.15) * 3.4 - .6; m.rotation.y = h.rotation.y; }); });
  }
  clouds() {
    const R = rng(11), spots = [], M = new T.Matrix4(), q = new T.Quaternion(); this.cloudBits = [];
    for (let i = 0; i < 52; i++) { const a = R() * TAU, d = 250 + R() * 1750, cx = Math.cos(a) * d, cz = Math.sin(a) * d, cy = 260 + R() * 170, s = 16 + R() * 22; if (Math.hypot(cx - CRATER.x, cz - CRATER.z) < 130) continue; const n = 5 + Math.floor(R() * 5); for (let j = 0; j < n; j++) { const u = j / (n - 1) * 2 - 1, r = s * (1.05 - Math.abs(u) * .6) * (.75 + R() * .5); spots.push([cx + u * s * 2.4, cy + r * .28, cz + (R() - .5) * s * 1.1, r]); } this.cloudBits.push({ x: cx, y: cy, z: cz, r: s * 1.5 }); }
    const m = this.cloudMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), new T.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#9fb8d8', emissiveIntensity: .32, envMapIntensity: .5 }), spots.length); spots.forEach(([x, y, z, r], i) => m.setMatrixAt(i, M.compose(V(x, y, z), q, V(r, r * .68, r)))); m.frustumCulled = false; this.scene.add(m);
  }
  floats() {
    const k = new Kit(), R = rng(3), leaf = []; this.falls = [];
    for (const [x, y, z, r] of FLOATS) {
      k.add(new T.ConeGeometry(1, 1.5, 11, 4), (a, b) => noise(a * .1, b * .16) > .5 ? '#9b7f68' : '#7f6656', { s: [r, r, r], p: [x, y - r * .75, z], r: [Math.PI, 0, 0], flat: 1 }).add(new T.CylinderGeometry(1, 1, .16, 11), '#68c04d', { s: [r * 1.03, r, r * 1.03], p: [x, y + r * .05, z], flat: 1 });
      for (let i = 0; i < r / 3; i++) { const a = R() * TAU, d = r * .75 * Math.sqrt(R()); leaf.push([x + Math.cos(a) * d, y + r * .1, z + Math.sin(a) * d, .7 + R() * .6]); }
      this.solid(x, y - r * .3, z, r * .82); this.solid(x, y - r * .95, z, r * .4);
    }
    this.scene.add(k.mesh(matte)); this.scatter(new Kit().add(G.cyl6, '#7a5233', { s: [.5, 4, .5], p: [0, 2, 0] }).add(G.rock, '#ff9ecb', { s: [3, 2.7, 3], p: [0, 5.6, 0], flat: 1 }).add(G.rock, '#ffc4de', { s: [2, 1.8, 2], p: [.7, 7.4, .3], flat: 1 }).geo(), leaf);
    const [x, y, z, r] = FLOATS[0], u = { t: { value: 0 } }, w = new T.Mesh(new T.PlaneGeometry(13, y, 1, 1), new T.ShaderMaterial({ uniforms: u, transparent: true, side: T.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float t;varying vec2 v;void main(){float s=sin(v.x*38.+sin(v.y*9.+t*3.)*1.2)*.5+.5,f=fract(v.y*6.+t*1.4+sin(v.x*17.)*.3);vec3 c=mix(vec3(.45,.8,.97),vec3(1.),s*.55+step(.72,f)*.35);gl_FragColor=vec4(c,(.55+s*.35)*smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x));\n#include <colorspace_fragment>\n}' })); this.add(w, x, y / 2 + 3, z + r * 1.02); this.anim.push(t => u.t.value = t); this.fall = { x, z: z + r * 1.02 };
  }
  moon() {
    const g = new T.Group(), geo = new T.IcosahedronGeometry(1, 24), P = geo.attributes.position, R = rng(21), v = V(), cr = Array.from({ length: 26 }, () => [V(R() - .5, R() - .5, R() - .5).normalize(), .08 + R() * .22]); const C = [], c = new T.Color();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let h = 1, sh = 0; for (const [d, r] of cr) { const a = v.angleTo(d) / r; if (a < 1.25) { h += r * (a < 1 ? -.11 * (1 - a * a) + .02 * a : .02 * (1.25 - a) * 4); sh = Math.max(sh, a < 1 ? 1 - a * .7 : 0); } } v.multiplyScalar(h); P.setXYZ(i, v.x, v.y, v.z); c.set('#f4eed6').lerp(tmp.set('#a9a3b8'), sh * .75); C.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#6a6580', emissiveIntensity: .12, envMapIntensity: .2, color: '#8f8a99' })); m.scale.setScalar(MOON.r); g.add(m); this.add(g, MOON.x, MOON.y, MOON.z); this.moonG = g; this.solid(MOON.x, MOON.y, MOON.z, MOON.r + 1, 'moon');
    // the moon's locals: a dinosaur in a space helmet, and a flag
    const d = this.triceratops('#b58cff'), hel = new T.Mesh(new T.SphereGeometry(4.6, 20, 14), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: .3, roughness: .05, fog: false })); hel.position.set(0, 6, -5); d.add(hel); d.position.set(26, MOON.r - 1, 60); const at = (o, x, z) => { const n = V(x, 1, z).normalize(); o.position.copy(n).multiplyScalar(MOON.r - .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), n); g.add(o); }; at(d, .15, .32); d.scale.setScalar(1.4); this.moonDino = d;
    at(new Kit().add(G.cyl, '#dfe5ee', { s: [.4, 18, .4], p: [0, 9, 0] }).add(G.box, '#ff4b3a', { s: [10, 6, .3], p: [5, 15, 0] }).add(G.ball, '#ffd23c', { s: [1.6, 1.6, .4], p: [5, 15, 0] }).mesh(), -.1, .25);
    // rocks and rings up in space
    const rock = [], r2 = rng(8); for (let i = 0; i < 90; i++) { const a = r2() * TAU, q = 330 + r2() * 260; rock.push([MOON.x + Math.cos(a) * q, MOON.y - 60 + (r2() - .5) * 190, MOON.z + Math.sin(a) * q, 3 + r2() * 10, r2() * 6, .7 + r2() * .5]); } this.rocks = this.scatter(new Kit().add(G.rock, '#9a86b8', { flat: 1, s: [1, .8, 1.1] }).geo(), rock, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: '#3a3050' }), false); this.rocks.visible = false;
  }
  environment() { // reflections for shiny things
    const pm = new T.PMREMGenerator(this.r), s = new T.Scene(), d = this.dome.clone(); s.add(d); s.add(new T.Mesh(new T.CircleGeometry(4000, 24).rotateX(-Math.PI / 2).translate(0, -300, 0), new T.MeshBasicMaterial({ color: '#4f9fb8' }))); this.scene.environment = pm.fromScene(s, 0, 1, 9000).texture; pm.dispose();
  }
  ground(x, z) { return height(x, z); }
  hit(p) { for (const s of this.solids) { if (s.off) continue; const R = s.r + 1.8; if (Math.abs(p.x - s.p.x) < R && Math.abs(p.y - s.p.y) < R && Math.abs(p.z - s.p.z) < R) { const d = p.distanceTo(s.p); if (d < R) return { n: p.clone().sub(s.p).divideScalar(d || 1), s, d: R - d }; } } return null; }
  update(dt, pos, cam) {
    const t = this.t += dt; for (const f of this.anim) f(t, pos);
    for (const k in this.growth) { const g = this.growth[k]; if (g.userData.pop < 1) { const u = g.userData.pop = Math.min(1, g.userData.pop + dt / 1.1); g.scale.setScalar(1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2)); } }
    if (this.want) { const p = this.pal, w = this.want, k = 1 - Math.exp(-dt * 1.1); for (const a in w) if (w[a].isColor) p[a].lerp(w[a], k); else if (w[a].isVector3) p[a].lerp(w[a], k).normalize(); else if (typeof w[a] === 'number') p[a] = lerp(p[a], w[a], k); }
    const p = this.pal, sp = this.space = smooth(640, 1150, cam.position.y), u = this.skyU;
    u.top.value.copy(p.top); u.mid.value.copy(p.mid); u.low.value.copy(p.low); u.sunC.value.copy(p.sun); u.dir.value.copy(p.dir); u.star.value = p.star; u.space.value = sp; u.t.value = t; this.dome.position.copy(cam.position);
    this.seaU.t.value = t; this.seaU.deep.value.copy(p.sea); this.seaU.shoal.value.copy(p.shoal); this.water.position.set(cam.position.x, 0, cam.position.z); this.lavaU.t.value = t * 1.5;
    this.sun.color.copy(p.sun); this.sun.intensity = p.sunI; this.sun.position.copy(pos).addScaledVector(p.dir, 320); this.sun.target.position.copy(pos); this.hemi.color.copy(p.sky); this.hemi.groundColor.copy(p.gnd); this.hemi.intensity = p.hemi;
    this.scene.fog.color.copy(p.low).lerp(p.mid, .25); this.scene.fog.near = lerp(520, 1500, sp); this.scene.fog.far = lerp(2900, 5200, sp); this.scene.environmentIntensity = lerp(1, .5, p.star);
    this.rocks.visible = sp > .3; this.cloudMesh.visible = cam.position.y < 1300;
  }
}
const tmp = new T.Color();
const dbl = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide, envMapIntensity: .6 });
function boatGeo(c) {
  return new Kit().add(loft([[-6, .2, .3, .7], [-3, 1.7, 1.1, .3], [2, 2, 1.2, .2], [4.6, 1.6, 1, .3]], 12), '#fffaf0').add(G.cyl, '#8a5a34', { s: [.18, 14, .18], p: [0, 7.5, -.8] })
    .add(slab([[0, 0], [11.5, 0], [0, 5]], .12, 0), c, { r: [0, 0, Math.PI / 2], p: [0, 2.4, -.5] }).add(slab([[0, 0], [9.5, 0], [0, -4.4]], .12, 0), '#fff', { r: [0, 0, Math.PI / 2], p: [0, 2.4, -1.1] }).geo();
}
