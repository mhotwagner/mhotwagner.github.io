// Sky: real 3D clouds ray-marched into a panorama a strip at a time, plus sun, moon, stars and the light that goes with them.
import { T, U, Pass, rng, clamp, lerp } from './util.js';

const C = (r, g, b) => [r, g, b];
// Times of day. t: 0 golden hour, .35 low sun, .6 fiery sunset, .8 dusk, 1 moonlit night
const KEYS = [
  { t: 0,   el: 17,  sun: C(5.0, 3.35, 1.75),  zen: C(.075, .20, .47), hor: C(.60, .55, .47),  glow: C(1.35, .74, .27),  fa: C(.38, .42, .44), fb: C(1.05, .66, .30), sky: C(.80, .92, 1.12), gnd: C(.52, .45, .27), lit: C(2.3, 1.85, 1.30), shd: C(.30, .36, .50), star: 0,  moon: 0,   exp: 1.0,  fog: .0011, mist: .17 },
  { t: .35, el: 9,   sun: C(4.7, 2.75, 1.25), zen: C(.070, .15, .38), hor: C(.72, .54, .42),  glow: C(1.8, .85, .28),  fa: C(.42, .38, .40), fb: C(1.45, .78, .32), sky: C(.56, .60, .82), gnd: C(.40, .28, .16), lit: C(2.5, 1.45, .75),  shd: C(.30, .28, .42), star: 0,  moon: 0,   exp: 1.05, fog: .0014, mist: .24 },
  { t: .62, el: 2.6, sun: C(3.6, 1.35, .45),  zen: C(.045, .07, .23), hor: C(.78, .32, .24),  glow: C(2.1, .62, .14),  fa: C(.34, .22, .29), fb: C(1.45, .50, .20), sky: C(.42, .37, .60), gnd: C(.30, .17, .14), lit: C(2.4, .75, .36),   shd: C(.19, .13, .26), star: .1, moon: 0,   exp: 1.2,  fog: .0016, mist: .3 },
  { t: .8,  el: -4,  sun: C(.02, .01, .02),   zen: C(.014, .025, .10), hor: C(.26, .13, .24), glow: C(.62, .20, .16),  fa: C(.10, .085, .17), fb: C(.40, .16, .17),  sky: C(.17, .18, .37), gnd: C(.09, .07, .10), lit: C(.60, .20, .25),   shd: C(.05, .045, .11), star: .6, moon: .3, exp: 1.65, fog: .0016, mist: .3 },
  { t: 1,   el: -14, sun: C(.30, .42, .70),   zen: C(.0045, .010, .034), hor: C(.030, .055, .105), glow: C(.03, .04, .07), fa: C(.022, .038, .070), fb: C(.050, .070, .11), sky: C(.085, .125, .24), gnd: C(.028, .036, .05), lit: C(.13, .17, .27), shd: C(.012, .018, .038), star: 1, moon: 1, exp: 2.1, fog: .0014, mist: .28 },
];
export function dayAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = clamp((t - a.t) / (b.t - a.t)), o = {};
  for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, j) => lerp(v, b[n][j], k)) : lerp(a[n], b[n], k);
  return o;
}

function cloudNoise(N) { // tileable 3D billow noise
  const R = rng(11), cells = f => { const a = new Float32Array(f * f * f * 3); for (let i = 0; i < a.length; i++) a[i] = R(); return a; };
  const oct = [4, 8, 16].map(f => [f, cells(f)]), out = new Uint8Array(N * N * N * 2);
  const wor = (x, y, z, f, c) => {
    x *= f; y *= f; z *= f; const X = x | 0, Y = y | 0, Z = z | 0; let m = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const a = X + i, b = Y + j, d = Z + k, q = ((((d + f) % f) * f + (b + f) % f) * f + (a + f) % f) * 3;
      const dx = a + c[q] - x, dy = b + c[q + 1] - y, dz = d + c[q + 2] - z, l = dx * dx + dy * dy + dz * dz; if (l < m) m = l;
    } return 1 - Math.min(1, Math.sqrt(m));
  };
  let n = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = wor(x / N, y / N, z / N, ...oct[0]), b = wor(x / N, y / N, z / N, ...oct[1]), c = wor(x / N, y / N, z / N, ...oct[2]);
    out[n++] = clamp(a * .62 + b * .26 + c * .12) * 255; out[n++] = clamp(b * .6 + c * .4) * 255;
  }
  const t = new T.Data3DTexture(out, N, N, N); t.format = T.RGFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const SKYFN = /* glsl */`
vec3 skyBase(vec3 d, vec3 sd){
  float e = max(d.y, 0.), s = dot(d, sd);
  float k = pow(1.-e, 5.);
  vec3 c = mix(zen, hor, k);
  float side = s*.5+.5;
  c += glow * (pow(side, 5.) * exp(-e*5.5) * .55 + pow(side, 40.) * .35 + pow(max(s,0.), 380.) * .8);
  return c;
}`;

export function makeSky(renderer, q) {
  const W = q.sky, H = W / 4, N3 = cloudNoise(q.noise3);
  const mk = () => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, depthBuffer: false });
  const rt = [mk(), mk()]; let front = 0, strip = 0; const STRIPS = 24; U.uPano.value = rt[0].texture;
  const v3 = () => ({ value: new T.Vector3() });
  const u = { uN: { value: N3 }, uT: { value: 0 }, zen: v3(), hor: v3(), glow: v3(), lit: v3(), shd: v3(), sd: v3(), ld: v3() };
  const bake = new Pass(/* glsl */`
    uniform sampler3D uN; uniform float uT; uniform vec3 zen, hor, glow, lit, shd, sd, ld;
    ${SKYFN}
    const float B = .9, TP = 4.6;
    float dens(vec3 p, float det){
      float h = (p.y-B)/(TP-B); if (h<0. || h>1.) return 0.;
      vec3 w = p + vec3(uT*.012, 0., uT*.005);
      float cov = texture(uN, vec3(w.xz*.021, .37)).r;                       // where the big towers stand
      float tall = smoothstep(.42,.78,cov);
      float n = texture(uN, w*vec3(.13,.15,.13)).r*.72 + texture(uN, w*.31+.3).r*.28;
      float prof = smoothstep(0.,.05,h) * (1.-smoothstep(tall*.75, tall*.95+.09, h));
      float d = n*1.05 + cov*.80 - 1.07 + .12*(1.-h);
      d = d*prof;
      if (det>0. && d>0.) d -= (1.-texture(uN, w*.55).g)*.20*(1.-d) + (1.-texture(uN, w*1.6).g)*.07;
      return clamp(d*7., 0., 1.);
    }
    void main(){
      float az = (uv.x-.5)*6.2831853, e = uv.y*uv.y*1.5707963;
      vec3 d = vec3(sin(az)*cos(e), sin(e), -cos(az)*cos(e));
      vec3 col = skyBase(d, sd); 
      float T = 1.; vec3 acc = vec3(0.);
      if (d.y > .008) {
        float y = d.y + .035;                                                // gentle earth curve keeps far clouds above the horizon
        float t0 = B/y, t1 = min(TP/y, t0+16.);
        const int NS = 44; float dt = (t1-t0)/float(NS);
        float t = t0 + dt*fract(sin(dot(gl_FragCoord.xy, vec2(12.98,78.2)))*43758.5);
        float mu = dot(d, ld), hg = mix(.55, 2.6, pow(max(mu,0.), 7.)), far = 0.;
        for (int i=0;i<NS;i++){
          vec3 p = vec3(d.x*t, y*t, d.z*t); float a = dens(p, 1.);
          if (a > .01) {
            float L = 0.; for (int j=1;j<=4;j++) L += dens(p + ld*(.11*float(j*j)*.6+.05) + vec3(0.,.05*float(j),0.), 0.);
            float beer = exp(-L*1.15)*.85 + exp(-L*.28)*.15;
            float pw = 1.-exp(-a*5.);
            float h = (p.y-B)/(TP-B);
            vec3 c = lit*beer*hg*mix(.55,1.,pw) + shd*(.65+h*1.5);
            float al = 1.-exp(-a*dt*5.5); far += T*al*t;
            acc += T*al*c; T *= 1.-al; if (T<.02) break;
          }
          t += dt;
        }
        float fa = 1.-T; if (fa>.001) { far /= fa; float hz = 1.-exp(-far*.030); acc = mix(acc, skyBase(d, sd)*fa, hz); }
        // high thin streaks
        float ci = texture(uN, vec3((d.xz/(d.y+.16)*mat2(.8,.6,-.6,.8))*vec2(.15,.075)+uT*.0004, .8)).r; ci = smoothstep(.55,.95,ci)*smoothstep(.04,.3,d.y);
        col += (lit*(.10+.35*pow(max(mu,0.),4.)))*ci*.55;
      }
      o = vec4(col*T + acc, T);
    }`, u);

  // the dome that the camera actually sees: panorama + sun disc, moon, stars at full sharpness
  const du = { map: { value: rt[0].texture }, uTime: U.uTime, sd: u.sd, md: v3(), sunC: v3(), star: { value: 0 }, moon: { value: 0 }, hor: u.hor, uFlame: U.uFlame, uClear: { value: 0 } };
  const domeMat = new T.ShaderMaterial({ uniforms: du, side: T.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix)*position, 1.); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 d; uniform sampler2D map; uniform float uTime, star, moon, uClear; uniform vec3 sd, md, sunC, hor; uniform vec4 uFlame;
    float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){
      vec3 n = normalize(d); float e = asin(clamp(n.y,0.,1.)); float az = atan(n.x, -n.z)/6.2831853 + .5;
      vec4 s = textureLod(map, vec2(az, sqrt(e/1.5707963)), 0.); vec3 c = s.rgb; float T = s.a;
      float up = smoothstep(0.,.02,n.y);
      if (star > .02) {
        vec3 q = n*210., id = floor(q), f = fract(q)-.5; float r = h3(id);
        float tw = .65+.35*sin(uTime*(1.+r*4.)+r*90.);
        float st = smoothstep(.988,1.,r)*smoothstep(.34,.0,length(f))*tw*(.4+2.6*fract(r*713.));
        vec3 ax = normalize(vec3(.55,.35,.75)); float b = dot(n, ax);
        float band = exp(-b*b*22.); float dust = vn(n*7.)*.6+vn(n*15.)*.4;
        float mw = band*smoothstep(.25,.85,dust)*(.6+.6*vn(n*33.));
        vec3 q2 = n*520.; float r2 = h3(floor(q2)); st += band*smoothstep(.972,1.,r2)*smoothstep(.45,.0,length(fract(q2)-.5))*.5;
        c += T*star*up*(st*mix(vec3(1.,.82,.65),vec3(.7,.85,1.),fract(r*91.)) + mw*vec3(.075,.085,.15)*smoothstep(0.,.35,n.y));
      }
      float sm = dot(n, sd); c += T*sunC*(smoothstep(.99982,.99990,sm)*26. + pow(max(sm,0.),2600.)*2.2);
      if (moon > .01) {
        float m = dot(n, md); vec3 mx = normalize(cross(md, vec3(0,1,0))), my = cross(mx, md);
        vec2 mp = vec2(dot(n,mx),dot(n,my))/.040; float r = length(mp);
        if (m > 0.) { float disk = smoothstep(1.,.96,r); float cr = vn(vec3(mp*2.4,3.))*.55+vn(vec3(mp*6.,9.))*.3;
          c = mix(c, vec3(.95,.97,.90)*(.35+.85*smoothstep(.75,.25,cr)), disk*moon*mix(.25,1.,T));
          c += moon*vec3(.40,.50,.72)*(.30*exp(-max(r-1.,0.)*1.1)+.055*exp(-r*.16)); }
      }
      vec3 tf = normalize(uFlame.xyz - cameraPosition); c += vec3(1.,.5,.2)*uFlame.w*(pow(max(dot(n,tf),0.),10.)*.22*(1.2-T) + pow(max(dot(n,tf),0.),60.)*.25);
      gl_FragColor = vec4(c, 1.);
    }` });
  const dome = new T.Mesh(new T.SphereGeometry(1, 48, 32), domeMat); dome.frustumCulled = false; dome.renderOrder = 5;

  // light rig
  const sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x888888, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(q.shadow, q.shadow); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 2.2;
  const S = q.shadowSpan; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 420 }); sun.shadow.camera.updateProjectionMatrix();

  const pm = new T.PMREMGenerator(renderer); let env = null; const envScene = new T.Scene();
  const envDome = new T.Mesh(dome.geometry, new T.ShaderMaterial({ uniforms: { map: du.map, g: { value: new T.Vector3() }, sd: u.ld, sc: v3() }, side: T.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position*50.,1.); }',
    fragmentShader: 'varying vec3 d; uniform sampler2D map; uniform vec3 g, sd, sc; void main(){ vec3 n = normalize(d); vec3 c = textureLod(map, vec2(atan(n.x,-n.z)/6.2831853+.5, sqrt(asin(clamp(n.y,0.001,1.))/1.5707963)), 0.).rgb; c = mix(g*.5, c, smoothstep(-.04,.02,n.y)); gl_FragColor = vec4(min(c, vec3(6.)), 1.); }' }));
  envScene.add(envDome);

  const o = { dome, sun, hemi, day: null, t: -1, exposure: 1, env: null, bakes: 0, sunAz: -.42,
    set(t) {
      this.t = t; const k = this.day = dayAt(t), e = k.el * Math.PI / 180, az = this.sunAz;
      const s = u.sd.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e));
      const me = .62, ma = .5; du.md.value.set(Math.sin(ma) * Math.cos(me), Math.sin(me), -Math.cos(ma) * Math.cos(me));
      const night = t > .8; U.uSunDir.value.copy(night ? du.md.value : s); if (!night && s.y < .045) { U.uSunDir.value.y = .045; U.uSunDir.value.normalize(); }
      u.ld.value.copy(U.uSunDir.value); U.uGlowDir.value.copy(night && t > .92 ? du.md.value : s).setY(Math.max(.02, s.y * .5)).normalize();
      for (const n of ['zen', 'hor', 'glow', 'lit', 'shd']) u[n].value.fromArray(k[n]);
      const f = smoothAbs(t); sun.color.setRGB(...k.sun.map(v => v * f)); sun.intensity = 1; U.uSunCol.value.copy(sun.color);
      hemi.color.setRGB(...k.sky); hemi.groundColor.setRGB(...k.gnd); hemi.intensity = 1.15;
      U.uFogA.value.setRGB(...k.fa); U.uFogB.value.setRGB(...k.fb); U.uFogD.value = k.fog; U.uMist.value = k.mist;
      du.sunC.value.set(...k.sun).multiplyScalar(k.el > -2 ? clamp((k.el + 2) / 3) : 0); du.star.value = k.star; du.moon.value = k.moon; this.exposure = k.exp;
      envDome.material.uniforms.g.value.fromArray(k.gnd);
    },
    bakeStrip(n = 1) { // a slice of the panorama per frame, then swap
      const back = rt[1 - front]; if (strip === 0) u.uT.value = U.uTime.value;
      const w = W / STRIPS, a = renderer.autoClear; renderer.autoClear = false;
      back.scissorTest = true; back.scissor.set(Math.floor(strip * w), 0, Math.ceil(w * n) + 1, H); bake.draw(renderer, back); back.scissorTest = false; renderer.autoClear = a;
      strip += n; if (strip >= STRIPS) { strip = 0; front = 1 - front; du.map.value = U.uPano.value = rt[front].texture; this.bakes++; return true; } return false;
    },
    bakeAll() { strip = 0; this.bakeStrip(STRIPS); this.updateEnv(); },
    updateEnv() { const n = pm.fromScene(envScene, 0, .1, 200); if (env) env.dispose(); env = n; this.env = n.texture; },
    follow(p) { // keep the shadow box around the player, snapped so shadows don't shimmer
      const s = S * 2 / q.shadow * 4, d = U.uSunDir.value, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s;
      sun.target.position.set(x, 0, z); sun.position.set(x + d.x * 200, d.y * 200, z + d.z * 200); sun.target.updateMatrixWorld();
    } };
  const smoothAbs = t => t < .8 ? 1 : clamp((t - .8) / .12); // light fades out at dusk, then the moon takes over
  return o;
}
